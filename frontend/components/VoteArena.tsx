"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LayoutGroup, motion } from "motion/react";
import { fetchVoteVerdict, fetchWalletStatus } from "@/lib/api";
import { VOTO_A_LA_VISTA_MS } from "@/lib/alDia";
import { alCambiarEleccion, eleccionDe, elecciones, olvidarEleccion, type Eleccion } from "@/lib/eleccion";
import { displayName, duration } from "@/lib/explorer";
import { colorEn } from "@/lib/palette";
import { clearPractice, onPracticeChange, readPractice, writePractice } from "@/lib/practice";
import { withPlaces } from "@/lib/places";
import { carreraMasCerrada, rivalidad } from "@/lib/rivalidad";
import { unir, type Sugerencia } from "@/lib/siguiente";
import { cue } from "@/lib/sound";
import type { RankingRow } from "@/lib/types";
import {
  emptyStatus, formatXrp, myVotes, pagoDelVotoLibre, pagoNuevo, practiceStatus, practiceVote, verdictFromStatus, waitText, withPracticeVotes,
  faltaParaMover,
  type PracticeRules, type PracticeVote, type WalletStatus,
} from "@/lib/vote";
import { esperarVeredicto, NO_ENTRO, resultadoDe, type Resultado } from "@/lib/veredicto";
import AnimatedNumber from "./AnimatedNumber";
import BotonDeReporte, { NotaDeReporte } from "./BotonDeReporte";
import Cinta from "./Cinta";
import CierreDeTemporada from "./CierreDeTemporada";
import { HojaDeCompartir, IconoCompartir } from "./Compartir";
import { Enlace, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import Rico from "./Rico";
import { FraseDeCarrera, rivalidadCorta } from "./Rivalidad";
import Avatar from "./Avatar";
import { MejorDefensa, useDefensas, useVoces, VocesDe } from "./Voces";
import VoteSheet, { type ConfirmRequest } from "./VoteSheet";
import { useWallet } from "./WalletProvider";
import { rutaDelTema } from "@/lib/rutas";

type Props = {
  galaxy: string;
  topic: string;
  title: string;
  rows: RankingRow[]; // la tabla de la temporada que corre
  season: number | null;
  /** Cuándo cierra la temporada, como lo manda el lector; sin fecha no hay cuenta regresiva. */
  seasonEndsAt?: string | null;
  projectAccount: string;
  costUnit: number;
  /** Escala k del freno por candidato (cost.py); null o ausente: sin freno. */
  priceScale?: number | null;
  cooldownSeconds: number;
  maxPaid: number;
  // Para la portada (docs/PORTADA.md): otro título, una línea bajo cada
  // nombre, una clase para el estado en reposo y la fiesta, y un aviso cada
  // vez que cambian las filas que se ven (con la hoja del voto abierta o no).
  heading?: string;
  summary?: ReactNode;
  className?: string;
  rowNote?: (row: RankingRow) => ReactNode;
  onShown?: (rows: RankingRow[], sheetOpen: boolean) => void;
  highlight?: string | null; // candidato que destella (la chispa o la ola)
  // "Sigue votando" (lib/siguiente.ts): a dónde invitar cuando un voto queda
  // confirmado. `siguienteDe` da la invitación propia del candidato votado
  // (en la portada, el tema del tema) y va antes que la lista general.
  siguientes?: Sugerencia[];
  siguienteDe?: (row: RankingRow) => Sugerencia | null;
  // El reporte de un toque en cada fila (docs/REPORTE_RAPIDO.md). La portada no lo lleva.
  reportable?: boolean;
  // Colores del tema entero (lib/palette.ts, coloresDeRanking).
  colores?: Record<string, string>;
  /** Muestra debajo la cinta del fan (docs/CINTA.md). */
  conCinta?: boolean;
};

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const nowSeconds = () => Math.floor(Date.now() / 1000);

// Donde se vota: la tabla de la temporada con un botón por candidato. Al
// confirmarse un voto, las filas se reacomodan solas. Explorar no pide wallet;
// la wallet se pide hasta que alguien toca "Votar".
/** Espera a que se refresque el estado de la wallet, pero no más de unos segundos. */
async function refreshAtMost(refresh: () => Promise<void>, ms = 5000): Promise<void> {
  await Promise.race([refresh().catch(() => undefined), pause(ms)]);
}

export default function VoteArena({
  galaxy, topic, title, rows, season, seasonEndsAt, projectAccount, costUnit, priceScale, cooldownSeconds, maxPaid,
  heading, summary, className, rowNote, onShown, highlight, siguientes, siguienteDe, colores, reportable = false, conCinta,
}: Props) {
  const todos = useTextos();
  const t = todos.voto.mesa;
  const p = todos.permanencia;
  const wallet = useWallet();
  const router = useRouter();
  const practice = wallet.connector.practice;
  const account = wallet.account;
  const chainId = wallet.chain.id;
  // Con sesión se pide lo propio; sin ella, lo público, que con el voto oculto viene vacío.
  const conSesion = wallet.votesFrom === "sesion";
  const [ledger, setLedger] = useState<PracticeVote[]>([]);
  const [remote, setRemote] = useState<WalletStatus | null>(null);
  const [remoteKnown, setRemoteKnown] = useState(true);
  const [target, setTarget] = useState<string | null>(null);
  const [shared, setShared] = useState<string | null>(null); // el candidato que se está compartiendo
  const [now, setNow] = useState(0);
  const [guardada, setGuardada] = useState<Eleccion | null>(null); // la elección sin wallet (docs/BIENVENIDA.md)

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
    const load = () => setGuardada(eleccionDe(elecciones(), galaxy, topic, season));
    load();
    return alCambiarEleccion(load);
  }, [galaxy, topic, season]);

  useEffect(() => {
    if (!practice) return;
    const load = () => setLedger(readPractice(galaxy, topic, season));
    load();
    return onPracticeChange(load);
  }, [practice, galaxy, topic, season]);

  const refresh = useCallback(async () => {
    if (practice || !account) return setRemote(null);
    const found = await fetchWalletStatus(topic, account, chainId, conSesion);
    setRemoteKnown(found !== null);
    setRemote(found);
  }, [practice, account, galaxy, topic, chainId, conSesion]);
  useEffect(() => { void refresh(); }, [refresh]);

  const status = useMemo<WalletStatus>(() => {
    if (!account) return emptyStatus(maxPaid);
    if (practice) return practiceStatus(ledger, account, rules, season);
    return remote ?? emptyStatus(maxPaid);
  }, [account, practice, ledger, rules, season, remote, maxPaid]);
  const statusRef = useRef(status);
  statusRef.current = status;

  // Con votos de práctica los lugares cambian: se recalculan aquí.
  const shown = useMemo(
    () => (practice ? withPlaces(withPracticeVotes(rows, ledger), { recompute: true }) : withPlaces(rows)),
    [practice, rows, ledger],
  );
  const top = Math.max(1, ...shown.map((r) => r.votes));
  // La rivalidad sale de la misma tabla: qué carrera está más cerrada.
  const carrera = useMemo(() => carreraMasCerrada(shown), [shown]);

  // La portada escucha los cambios para decidir la fiesta.
  const shownKey = shown.map((r) => `${r.candidate}:${r.votes}:${r.position}`).join("|");
  const onShownRef = useRef(onShown);
  onShownRef.current = onShown;
  const targetRef = useRef(target);
  targetRef.current = target;
  useEffect(() => {
    onShownRef.current?.(shown, targetRef.current !== null);
    // shownKey resume `shown`: solo se avisa cuando cambian votos o lugares.
  }, [shownKey]);

  // Si el orden cambia, suena (solo si la persona encendió los sonidos de la interfaz).
  const order = shown.map((r) => r.candidate).join("|");
  const lastOrder = useRef(order);
  useEffect(() => {
    if (order !== lastOrder.current) cue("rise");
    lastOrder.current = order;
  }, [order]);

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
      return {
        ...out.verdict, position: row?.position ?? null, rank: row?.rank ?? null, candidate_votes: row?.votes ?? null,
      };
    }
    if (!account) return null;
    const before = statusRef.current;
    // El lector lee la cadena cada pocos segundos: se le pregunta hasta saber qué pasó.
    const final = await esperarVeredicto(async () => (txid
      ? fetchVoteVerdict(chainId, txid)
      // Sin el identificador del pago, se mira si la wallet ya tiene el voto.
      : { veredicto: verdictFromStatus(before, await fetchWalletStatus(topic, account, chainId, conSesion), candidate, move) }
    ), { limite, alTardar, alLeer: txid ? alLeer : undefined });
    // El estado de la wallet (precio del siguiente voto, voto gratis) se espera
    // antes de mostrar el resultado: así "Votar otra vez" ya ofrece el precio nuevo
    // y no un pago que el lector rechazaría por corto. Sin respuesta a tiempo el
    // pago puede confirmarse después, y también se pide otra vez.
    await refreshAtMost(refresh);
    if (final && final !== NO_ENTRO) {
      router.refresh(); // la tabla y las gráficas, con el voto nuevo
      // Si alguien abrió el tema segundos antes, esa lectura todavía no lo trae: se mira otra vez.
      setTimeout(() => router.refresh(), VOTO_A_LA_VISTA_MS);
    }
    return final;
  }, [practice, account, galaxy, topic, season, rules, rows, chainId, conSesion, refresh, router]);

  // ¿El lector ya cuenta el voto que se está firmando? Solo se puede saber si se
  // conoce cómo iba la wallet antes (docs/FIRMA_EN_XAMAN.md).
  const visto = useCallback(async (candidate: string, before: WalletStatus): Promise<string | null> => (
    account ? pagoNuevo(before, await fetchWalletStatus(topic, account, chainId, conSesion), candidate) : null
  ), [account, galaxy, topic, chainId, conSesion]);

  // Y al retomar uno en una página recién abierta: ¿el voto sin precio ya está ahí?
  const contado = useCallback(async (candidate: string): Promise<string | null> => (
    account ? pagoDelVotoLibre(await fetchWalletStatus(topic, account, chainId, conSesion), candidate) : null
  ), [account, topic, chainId, conSesion]);

  const resuelto = useCallback(async (txid: string, limite: number | null) => resultadoDe(await fetchVoteVerdict(chainId, txid), limite), [chainId]);

  // Si la página se recargó con un voto a medio firmar, su hoja se abre sola y lo retoma.
  const retomado = useRef(false);
  useEffect(() => {
    if (!account || practice || season === null || retomado.current) return;
    retomado.current = true;
    const voto = wallet.connector.pendingVote?.(account);
    if (voto && voto.galaxy === galaxy && voto.topic === topic && rows.some((r) => r.candidate === voto.candidate)) {
      setTarget(voto.candidate);
    }
  }, [account, practice, season, galaxy, topic, rows, wallet.connector]);

  const free = status.free_vote;
  // La elección en espera se muestra mientras no hay voto que cuente; con el voto puesto, se olvida.
  const eleccion = guardada && !free && !status.hidden && rows.some((r) => r.candidate === guardada.candidate) ? guardada : null;
  useEffect(() => {
    if (guardada && free) olvidarEleccion(galaxy, topic);
  }, [guardada, free, galaxy, topic]);
  const paidLeft = Math.max(0, status.max_paid_votes - status.paid_votes);
  const nameOf = (slug: string) => {
    const row = rows.find((r) => r.candidate === slug);
    return row ? displayName(row) : slug;
  };
  const targetRow = shown.find((r) => r.candidate === target) ?? null;
  const invitaciones = useMemo(
    () => unir({ galaxy, topic }, 3, targetRow && siguienteDe ? [siguienteDe(targetRow)] : [], siguientes ?? []),
    [galaxy, topic, targetRow, siguienteDe, siguientes],
  );
  const sharedRow = shown.find((r) => r.candidate === shared) ?? null;
  // Junto a cada candidato, quiénes hablan por él en los comentarios (solo en la página del tema).
  const voces = useVoces(galaxy, topic, Boolean(conCinta));
  const defensas = useDefensas(galaxy, topic, Boolean(conCinta));

  if (season === null) {
    return (
      <section className={`card arena ${className ?? ""}`} aria-labelledby="votar-titulo">
        <h2 id="votar-titulo">{heading ?? t.titulo}</h2>
        <p>{t.sinTemporada}</p>
      </section>
    );
  }

  return (
    <>
    <section className={`card arena ${className ?? ""}`} aria-labelledby="votar-titulo">
      <h2 id="votar-titulo">{heading ?? t.titulo}</h2>
      <CierreDeTemporada endsAt={seasonEndsAt} season={season} espera={!account || ((practice || remote !== null) && !free && !status.hidden)} principal conFecha />
      {summary}
      {!account && eleccion ? (
        <p className="summary eleccion-en-espera">
          <span><Rico frase={t.eleccionEnEspera} con={{ nombre: <strong>{nameOf(eleccion.candidate)}</strong> }} /></span>
          <span className="eleccion-acciones">
            <button type="button" onClick={() => setTarget(eleccion.candidate)} aria-haspopup="dialog">{t.hacerContar}</button>
            <button type="button" className="link-button" onClick={() => olvidarEleccion(galaxy, topic)}>{t.quitarEleccion}</button>
          </span>
        </p>
      ) : !account ? (
        <p className="summary">
          <Rico frase={t.sinWallet} con={{ guia: (texto) => <Enlace href="/guide/wallet">{texto}</Enlace> }} />
        </p>
      ) : status.hidden ? (
        <p className="summary">{todos.cuenta.oculto.entra}</p>
      ) : !free ? (
        <p className="summary">
          {t.sinVotar}
          {eleccion && (
            <>{" "}<button type="button" className="link-button" onClick={() => setTarget(eleccion.candidate)} aria-haspopup="dialog">
              {t.votarPor(nameOf(eleccion.candidate))}
            </button></>
          )}
        </p>
      ) : (
        <p className="summary">
          <Rico
            frase={t.gratisCon(faltaParaMover(free, now) === 0, waitText(faltaParaMover(free, now), todos.tiempo))}
            con={{ nombre: <strong>{nameOf(free.candidate)}</strong> }}
          />{" "}
          {t.pagados(paidLeft, status.max_paid_votes, formatXrp(status.next_cost_drops, todos.localidad))}{" "}
          <Enlace href="/my-votes">{p.misVotos.enlace}</Enlace>
        </p>
      )}
      {carrera && (
        <p className="arena-race">
          <span aria-hidden="true">⚡ </span>
          {/* La frase va en un solo bloque: suelta, cada trozo se volvía una columna en pantallas angostas. */}
          <span><FraseDeCarrera de={carrera} nombreDe={nameOf} t={p.rivalidad} /></span>
        </p>
      )}
      {practice && (
        <p className="practice-note">
          <strong>{t.practicaFuerte}</strong> {t.practica}{" "}
          {ledger.length > 0 && (
            <button type="button" className="link-button" onClick={clearPractice}>{t.borrar}</button>
          )}
        </p>
      )}

      <LayoutGroup>
        <ol className={reportable && wallet.quickReport ? "arena-list con-reporte" : "arena-list"}>
          {shown.map((r) => {
            const mine = myVotes(status, r.candidate);
            const name = displayName(r);
            const rival = mine ? rivalidad(shown, r.candidate) : null;
            return (
              <motion.li key={r.candidate} layout style={{ "--accent": colorEn(colores, r.candidate) } as CSSProperties}
                         data-mine={mine ? "true" : undefined} data-place={r.rank}
                         data-pick={eleccion?.candidate === r.candidate ? "true" : undefined}
                         data-tied={r.tied ? "true" : undefined}
                         data-leader={r.position === 1 && r.votes > 0 ? "true" : undefined}
                         data-highlight={highlight === r.candidate ? "true" : undefined}>
                <span className="arena-place">{todos.comun.lugar(r.rank)}</span>
                <span className="arena-img">
                  <PostuladoImagen slug={r.candidate} size={52} />
                  {/* Su avatar, pegado a su elección. Solo lo ve quien votó. */}
                  {mine && wallet.address && <span className="arena-yo" aria-hidden="true"><Avatar address={wallet.address} size={24} /></span>}
                </span>
                <span className="arena-name">
                  {name}
                  {mine && (
                    <span className="arena-mine">
                      {mine.free && mine.votes === 1 ? t.tuVotoGratis : t.votosTuyos(mine.votes)}
                    </span>
                  )}
                  {!mine && eleccion?.candidate === r.candidate && (
                    <span className="arena-mine arena-pick">{t.tuEleccion} · {t.eleccionSinContar}</span>
                  )}
                  {rival && <span className="arena-rival">{rivalidadCorta(rival, p.rivalidad)}</span>}
                  {rowNote && <span className="arena-note">{rowNote(r)}</span>}
                  {defensas[r.candidate] ? <MejorDefensa defensa={defensas[r.candidate]} /> : <VocesDe voces={voces[r.candidate]} nombre={name} />}
                </span>
                <span className="arena-votes"><AnimatedNumber value={r.votes} unidad={todos.comun.unidadDeVotos} /></span>
                <span className="arena-bar" aria-hidden="true">
                  <motion.span animate={{ scaleX: r.votes / top }} initial={false} />
                </span>
                <motion.button type="button" whileTap={{ scale: 0.92 }} onClick={() => setTarget(r.candidate)}
                               aria-label={t.votarPor(name)} aria-haspopup="dialog">
                  {t.votar}
                </motion.button>
                {/* Compartir va en cada fila, con su palabra; en el celular, junto a Votar, bajo el nombre. */}
                <button type="button" className="secondary arena-share" onClick={() => { cue("tap"); setShared(r.candidate); }}
                        aria-label={todos.compartir.candidato(name)} aria-haspopup="dialog">
                  <IconoCompartir />{todos.compartir.boton}
                </button>
                {reportable && <BotonDeReporte que={{ kind: "candidate", galaxy, topic, candidate: r.candidate }} sobre={name} />}
              </motion.li>
            );
          })}
        </ol>
      </LayoutGroup>
      {reportable && <NotaDeReporte />}
      <p className="note">
        {t.reglas(
          duration(cooldownSeconds, todos.tiempo), maxPaid,
          [2, 3, 4].map((n) => formatXrp(costUnit * (n - 1) ** 2, todos.localidad)),
        )}
        {(status.price_scale ?? priceScale) ? ` ${t.freno}` : ""}
      </p>

      <VoteSheet
        season={season} seasonEndsAt={seasonEndsAt}
        row={targetRow} rows={shown} galaxy={galaxy} topic={topic} title={title}
        status={status} statusKnown={remoteKnown} statusReady={!account || Boolean(practice) || remote !== null || !remoteKnown} now={now} projectAccount={projectAccount}
        cooldownSeconds={cooldownSeconds} siguientes={invitaciones} colores={colores} confirm={confirm} visto={remote ? visto : undefined} contado={contado} resuelto={resuelto}
        onClose={() => setTarget(null)}
      />
      <HojaDeCompartir
        abierta={sharedRow !== null}
        destino={rutaDelTema(topic)}
        texto={sharedRow ? todos.compartir.textoCandidato(displayName(sharedRow), title) : ""}
        sobre={sharedRow ? displayName(sharedRow) : ""}
        onClose={() => setShared(null)}
      />
    </section>
    {conCinta && (
      <Cinta
        galaxy={galaxy} topic={topic} rows={shown} status={status} now={now} colores={colores} onVote={setTarget}
        statusKnown={practice || (remote !== null && remoteKnown)}
      />
    )}
    </>
  );
}
