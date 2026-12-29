"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { VOTO_A_LA_VISTA_MS } from "@/lib/alDia";
import { fetchVoteVerdict, fetchWalletStatus } from "@/lib/api";
import { alCambiarElVoto, avisarVoto } from "@/lib/hojaDeLaBarra";
import { olvidarMesa } from "@/lib/pedirMesa";
import { withPlaces } from "@/lib/places";
import { onPracticeChange, readPractice, writePractice } from "@/lib/practice";
import type { RankingRow } from "@/lib/types";
import {
  emptyStatus, pagoDelVotoLibre, pagoNuevo, practiceStatus, practiceVote, verdictFromStatus, withPracticeVotes,
  type PracticeRules, type PracticeVote, type WalletStatus,
} from "@/lib/vote";
import { esperarVeredicto, NO_ENTRO, resultadoDe, type Resultado } from "@/lib/veredicto";
import type { ConfirmRequest } from "./VoteSheet";
import { useWallet } from "./WalletProvider";

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const nowSeconds = () => Math.floor(Date.now() / 1000);

/** Espera a que se refresque el estado de la wallet, pero no más de unos segundos. */
async function refreshAtMost(refresh: () => Promise<void>, ms = 5000): Promise<void> {
  await Promise.race([refresh().catch(() => undefined), pause(ms)]);
}

export type ReglasDelTema = {
  galaxy: string;
  topic: string;
  /** La tabla de la temporada que corre. */
  rows: RankingRow[];
  season: number | null;
  costUnit: number;
  /** Escala k del freno por candidato (cost.py); null o ausente: sin freno. */
  priceScale?: number | null;
  cooldownSeconds: number;
  maxPaid: number;
};

/**
 * Lo que hace falta para votar en un tema: cómo va esta persona ahí, la tabla
 * con sus votos de práctica y cómo se espera el veredicto. Lo usan la mesa de la
 * página (VoteArena) y la hoja de la barra (VotoRapido).
 */
export function useVotar({ galaxy, topic, rows, season, costUnit, priceScale, cooldownSeconds, maxPaid }: ReglasDelTema) {
  const wallet = useWallet();
  const router = useRouter();
  const practice = wallet.connector.practice;
  const account = wallet.account;
  const chainId = wallet.chain.id;
  // Con sesión se pide lo propio; sin ella, lo público, que con el voto oculto viene vacío.
  const conSesion = wallet.votesFrom === "sesion";
  // De quién es el voto que se enseña. Xaman olvida la wallet a las 24 horas y la sesión dura más:
  // quien vuelve otra semana sigue viendo su voto, aunque para votar tenga que firmar de nuevo.
  const quien = account ?? (conSesion && !practice ? wallet.address : null);
  const [ledger, setLedger] = useState<PracticeVote[]>([]);
  const [leido, setLeido] = useState<{ de: string; status: WalletStatus } | null>(null);
  // Lo leído de otra wallet no cuenta: al cambiar de una a otra se espera a la nueva.
  const remote = leido && leido.de === quien ? leido.status : null;
  const [remoteKnown, setRemoteKnown] = useState(true);
  const [now, setNow] = useState(0);

  const rules = useMemo<PracticeRules>(
    () => ({
      costUnit, cooldownSeconds, maxPaid, candidates: rows.map((r) => r.candidate), priceScale,
      // En práctica, el freno por candidato parte de los votos pagados de verdad.
      candidatePaid: Object.fromEntries(rows.map((r) => [r.candidate, r.paid_votes ?? 0])),
    }),
    [costUnit, cooldownSeconds, maxPaid, rows, priceScale],
  );

  // El reloj solo sirve para decir cuánto falta para mover el voto gratis.
  useEffect(() => {
    setNow(nowSeconds());
    const timer = setInterval(() => setNow(nowSeconds()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!practice) return;
    const load = () => setLedger(readPractice(galaxy, topic, season));
    load();
    return onPracticeChange(load);
  }, [practice, galaxy, topic, season]);

  const refresh = useCallback(async () => {
    if (practice || !quien) return setLeido(null);
    const found = await fetchWalletStatus(topic, quien, chainId, conSesion);
    setRemoteKnown(found !== null);
    setLeido(found && { de: quien, status: found });
  }, [practice, quien, topic, chainId, conSesion]);
  useEffect(() => { void refresh(); }, [refresh, account]);
  // Quien entra votando conecta mientras se espera su voto: al confirmarse se pregunta con la cuenta de ese momento.
  const refrescar = useRef(refresh);
  refrescar.current = refresh;

  const status = useMemo<WalletStatus>(() => {
    if (practice) return account ? practiceStatus(ledger, account, rules, season) : emptyStatus(maxPaid);
    return remote ?? emptyStatus(maxPaid);
  }, [account, practice, ledger, rules, season, remote, maxPaid]);
  const statusRef = useRef(status);
  statusRef.current = status;

  // Con votos de práctica los lugares cambian: se recalculan aquí.
  const shown = useMemo(
    () => (practice ? withPlaces(withPracticeVotes(rows, ledger), { recompute: true }) : withPlaces(rows)),
    [practice, rows, ledger],
  );

  // El mismo tema puede estar en la página y en la hoja de la barra: si se votó en la otra, aquí se vuelve a pedir.
  const propio = useRef(false);
  useEffect(() => alCambiarElVoto((cual) => { if (cual === topic && !propio.current) void refresh(); }), [topic, refresh]);
  const avisar = useCallback(() => {
    olvidarMesa(topic);
    propio.current = true; // este ya lo sabe
    avisarVoto(topic);
    propio.current = false;
  }, [topic]);

  const confirm = useCallback(async ({ candidate, move, amount, txid, limite, alTardar, alLeer }: ConfirmRequest): Promise<Resultado | null> => {
    if (practice) {
      await pause(1100);
      if (!account) return null;
      const out = practiceVote(
        readPractice(galaxy, topic, season),
        { tx: txid ?? `PRACTICA-${Date.now()}`, wallet: account, candidate, move, amount, at: nowSeconds() },
        rules,
      );
      if (out.verdict.accepted) writePractice(galaxy, topic, season, out.ledger);
      const row = withPlaces(withPracticeVotes(rows, out.ledger), { recompute: true })
        .find((r) => r.candidate === candidate);
      avisar();
      return {
        ...out.verdict, position: row?.position ?? null, rank: row?.rank ?? null, candidate_votes: row?.votes ?? null,
        candidate_boosts: row?.paid_votes ?? null,
      };
    }
    if (!account && !txid) return null; // con el número del pago no hace falta saber de quién es
    const before = statusRef.current;
    // El lector lee la cadena cada pocos segundos: se le pregunta hasta saber qué pasó.
    const final = await esperarVeredicto(async () => (txid
      ? fetchVoteVerdict(chainId, txid)
      // Sin el identificador del pago, se mira si la wallet ya tiene el voto.
      : { veredicto: verdictFromStatus(before, await fetchWalletStatus(topic, account!, chainId, conSesion), candidate, move) }
    ), { limite, alTardar, alLeer: txid ? alLeer : undefined });
    // El estado de la wallet (precio del siguiente voto, voto gratis) se espera
    // antes de mostrar el resultado: así "Votar otra vez" ya ofrece el precio nuevo
    // y no un pago que el lector rechazaría por corto. Sin respuesta a tiempo el
    // pago puede confirmarse después, y también se pide otra vez.
    await refreshAtMost(() => refrescar.current());
    if (final && final !== NO_ENTRO) {
      router.refresh(); // la tabla y las gráficas, con el voto nuevo
      // Si alguien abrió el tema segundos antes, esa lectura todavía no lo trae: se mira otra vez.
      setTimeout(() => router.refresh(), VOTO_A_LA_VISTA_MS);
      avisar();
    }
    return final;
  }, [practice, account, galaxy, topic, season, rules, rows, chainId, conSesion, router, avisar]);

  // Quien espera una firma guarda estas preguntas y las repite un buen rato. Al volver de Xaman la
  // wallet se conoce a veces antes que la sesión: con lo de ese momento se seguía preguntando sin
  // sesión hasta el final, y a quien oculta sus votos nunca se le encontraba el suyo. Se pregunta
  // siempre con lo que se sabe ahora.
  const deAhora = useRef({ account, conSesion });
  deAhora.current = { account, conSesion };
  const comoVa = useCallback(async () => {
    const { account: cuenta, conSesion: propia } = deAhora.current;
    return cuenta ? fetchWalletStatus(topic, cuenta, chainId, propia) : null;
  }, [topic, chainId]);

  // ¿El lector ya cuenta el voto que se está firmando? Solo se puede saber si se
  // conoce cómo iba la wallet antes (docs/FIRMA_EN_XAMAN.md).
  const visto = useCallback(async (candidate: string, before: WalletStatus): Promise<string | null> => (
    pagoNuevo(before, await comoVa(), candidate)
  ), [comoVa]);

  // Y al retomar uno en una página recién abierta: ¿el voto sin precio ya está ahí?
  const contado = useCallback(async (candidate: string): Promise<string | null> => (
    pagoDelVotoLibre(await comoVa(), candidate)
  ), [comoVa]);

  const resuelto = useCallback(async (txid: string, limite: number | null) => resultadoDe(await fetchVoteVerdict(chainId, txid), limite), [chainId]);

  return {
    wallet, practice, account, now, shown, status, ledger,
    /** De quién es el voto que se enseña: la wallet conectada o la de la sesión. */
    quien,
    /** Ya se sabe cómo va esta wallet aquí. */
    sabido: remote !== null,
    /** Se preguntó cómo va y no hubo respuesta. */
    fallo: !practice && remote === null && !remoteKnown,
    /** Lo que la hoja del voto (VoteSheet) necesita, tal cual. */
    paraLaHoja: {
      status, statusKnown: remoteKnown, now, confirm, contado, resuelto,
      statusReady: !account || Boolean(practice) || remote !== null || !remoteKnown,
      visto: remote ? visto : undefined,
    },
  };
}
