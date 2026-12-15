"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LayoutGroup, motion } from "motion/react";
import { fetchVoteVerdict, fetchWalletStatus } from "@/lib/api";
import { displayName, duration } from "@/lib/explorer";
import { colorFor } from "@/lib/palette";
import { clearPractice, onPracticeChange, readPractice, writePractice } from "@/lib/practice";
import { withPlaces } from "@/lib/places";
import { cue } from "@/lib/sound";
import type { RankingRow } from "@/lib/types";
import {
  emptyStatus, formatXrp, myVotes, practiceStatus, practiceVote, waitText, withPracticeVotes,
  type PracticeRules, type PracticeVote, type VoteVerdict, type WalletStatus,
} from "@/lib/vote";
import AnimatedNumber from "./AnimatedNumber";
import PostuladoImagen from "./PostuladoImagen";
import VoteSheet, { type ConfirmRequest } from "./VoteSheet";
import { useWallet } from "./WalletProvider";

type Props = {
  community: string;
  ranking: string;
  title: string;
  rows: RankingRow[]; // la tabla de la temporada que corre
  season: number | null;
  projectAccount: string;
  costUnit: number;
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
};

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const nowSeconds = () => Math.floor(Date.now() / 1000);

// Donde se vota: la tabla de la temporada con un botón por candidato. Al
// confirmarse un voto, las filas se reacomodan solas. Explorar no pide wallet;
// la wallet se pide hasta que alguien toca "Votar".
export default function VoteArena({
  community, ranking, title, rows, season, projectAccount, costUnit, cooldownSeconds, maxPaid,
  heading = "Vota", summary, className, rowNote, onShown, highlight,
}: Props) {
  const wallet = useWallet();
  const router = useRouter();
  const practice = wallet.connector.practice;
  const account = wallet.account;
  const chainId = wallet.chain.id;
  const [ledger, setLedger] = useState<PracticeVote[]>([]);
  const [remote, setRemote] = useState<WalletStatus | null>(null);
  const [remoteKnown, setRemoteKnown] = useState(true);
  const [target, setTarget] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  const rules = useMemo<PracticeRules>(
    () => ({ costUnit, cooldownSeconds, maxPaid, candidates: rows.map((r) => r.candidate) }),
    [costUnit, cooldownSeconds, maxPaid, rows],
  );

  // El reloj solo sirve para decir cuánto falta para mover el voto gratis.
  useEffect(() => {
    setNow(nowSeconds());
    const timer = setInterval(() => setNow(nowSeconds()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!practice) return;
    const load = () => setLedger(readPractice(community, ranking, season));
    load();
    return onPracticeChange(load);
  }, [practice, community, ranking, season]);

  const refresh = useCallback(async () => {
    if (practice || !account) return setRemote(null);
    const found = await fetchWalletStatus(community, ranking, account, chainId);
    setRemoteKnown(found !== null);
    setRemote(found);
  }, [practice, account, community, ranking, chainId]);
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

  const confirm = useCallback(async ({ candidate, move, amount, txid }: ConfirmRequest): Promise<VoteVerdict | null> => {
    if (practice) {
      await pause(1100);
      if (!account) return null;
      const out = practiceVote(
        readPractice(community, ranking, season),
        { tx: txid ?? `PRACTICA-${Date.now()}`, wallet: account, candidate, move, amount, at: nowSeconds() },
        rules,
      );
      if (out.verdict.accepted) writePractice(community, ranking, season, out.ledger);
      const row = withPracticeVotes(rows, out.ledger).find((r) => r.candidate === candidate);
      return { ...out.verdict, position: row?.position ?? null, candidate_votes: row?.votes ?? null };
    }
    if (!account) return null;
    const before = statusRef.current.votes;
    // El lector lee la cadena cada pocos segundos: se le pregunta hasta un minuto.
    for (let i = 0; i < 30; i++) {
      await pause(2000);
      let verdict: VoteVerdict | null = null;
      if (txid) {
        verdict = await fetchVoteVerdict(chainId, txid);
      } else {
        // Sin el identificador del pago, se mira si la wallet ya tiene el voto.
        const seen = await fetchWalletStatus(community, ranking, account, chainId);
        if (seen && (seen.votes > before || (move && seen.free_vote?.candidate === candidate))) {
          verdict = {
            accepted: true, reason: null, kind: move || before === 0 ? "free" : "paid", moved: move,
            moved_from: null, vote_number: move || before === 0 ? 1 : seen.paid_votes + 1, cost_drops: null, candidate,
          };
        }
      }
      if (verdict) {
        void refresh();
        router.refresh(); // la tabla y las gráficas se vuelven a pedir con el voto nuevo
        return verdict;
      }
    }
    return null;
  }, [practice, account, community, ranking, season, rules, rows, chainId, refresh, router]);

  const free = status.free_vote;
  const paidLeft = Math.max(0, status.max_paid_votes - status.paid_votes);
  const nameOf = (slug: string) => {
    const row = rows.find((r) => r.candidate === slug);
    return row ? displayName(row) : slug;
  };
  const targetRow = shown.find((r) => r.candidate === target) ?? null;

  if (season === null) {
    return (
      <section className={`card arena ${className ?? ""}`} aria-labelledby="votar-titulo">
        <h2 id="votar-titulo">{heading}</h2>
        <p>No hay una temporada abierta en este momento, así que por ahora no se puede votar.</p>
      </section>
    );
  }

  return (
    <section className={`card arena ${className ?? ""}`} aria-labelledby="votar-titulo">
      <h2 id="votar-titulo">{heading}</h2>
      {summary}
      {!account ? (
        <p className="summary">
          Tu primer voto de la temporada es gratis y lo puedes mover. Para explorar no necesitas wallet:
          solo te la pedimos cuando toques Votar. <Link href="/guia/wallet">Cómo crear una wallet de prueba</Link>.
        </p>
      ) : !free ? (
        <p className="summary">Aún no votas en esta temporada: tu primer voto es gratis.</p>
      ) : (
        <p className="summary">
          Tu voto gratis está con <strong>{nameOf(free.candidate)}</strong>
          {now >= free.can_move_at ? " y ya lo puedes mover." : `; lo podrás mover en ${waitText(free.can_move_at - now)}.`}{" "}
          {paidLeft > 0
            ? `Te quedan ${paidLeft} de ${status.max_paid_votes} votos pagados; el siguiente cuesta ${formatXrp(status.next_cost_drops)}.`
            : `Ya usaste tus ${status.max_paid_votes} votos pagados de esta temporada.`}
        </p>
      )}
      {practice && (
        <p className="practice-note">
          <strong>Modo práctica.</strong> Todavía no hay conexión con Xaman: estos votos se guardan solo en este
          navegador y no van a la cadena. Sirven para probar cómo se siente votar.{" "}
          {ledger.length > 0 && (
            <button type="button" className="link-button" onClick={clearPractice}>Borrar mis votos de práctica</button>
          )}
        </p>
      )}

      <LayoutGroup>
        <ol className="arena-list">
          {shown.map((r) => {
            const mine = myVotes(status, r.candidate);
            const name = displayName(r);
            return (
              <motion.li key={r.candidate} layout style={{ "--accent": colorFor(r.candidate) } as CSSProperties}
                         data-mine={mine ? "true" : undefined} data-place={r.rank}
                         data-tied={r.tied ? "true" : undefined}
                         data-leader={r.position === 1 && r.votes > 0 ? "true" : undefined}
                         data-highlight={highlight === r.candidate ? "true" : undefined}>
                <span className="arena-place">{r.rank}º</span>
                <span className="arena-img"><PostuladoImagen slug={r.candidate} size={52} /></span>
                <span className="arena-name">
                  {name}
                  {mine && (
                    <span className="arena-mine">
                      {mine.free && mine.votes === 1 ? "Tu voto gratis" : `${mine.votes} votos tuyos`}
                    </span>
                  )}
                  {rowNote && <span className="arena-note">{rowNote(r)}</span>}
                </span>
                <span className="arena-votes"><AnimatedNumber value={r.votes} /> {r.votes === 1 ? "voto" : "votos"}</span>
                <span className="arena-bar" aria-hidden="true">
                  <motion.span animate={{ scaleX: r.votes / top }} initial={false} />
                </span>
                <motion.button type="button" whileTap={{ scale: 0.92 }} onClick={() => setTarget(r.candidate)}
                               aria-label={`Votar por ${name}`} aria-haspopup="dialog">
                  Votar
                </motion.button>
              </motion.li>
            );
          })}
        </ol>
      </LayoutGroup>
      <p className="note">
        Voto gratis: uno por wallet en cada temporada, y se puede mover cada {duration(cooldownSeconds)}.
        Votos pagados: hasta {maxPaid} por temporada, cada uno más caro que el anterior
        ({[2, 3, 4].map((n) => formatXrp(costUnit * (n - 1) ** 2)).join(", ")}…), y quedan fijos.
        Son valores provisionales.
      </p>

      <VoteSheet
        row={targetRow} rows={shown} community={community} ranking={ranking} title={title}
        status={status} statusKnown={remoteKnown} now={now} projectAccount={projectAccount}
        cooldownSeconds={cooldownSeconds} confirm={confirm} onClose={() => setTarget(null)}
      />
    </section>
  );
}
