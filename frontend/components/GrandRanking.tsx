"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { celebrateConfirmed, celebrateSigned } from "@/lib/celebrate";
import { displayName } from "@/lib/explorer";
import {
  limitParty, mood as moodOf, partyLevel, partyReasonText, type Mood, type PartyLevel, type Snapshot,
} from "@/lib/portada";
import type { Sugerencia } from "@/lib/siguiente";
import { cue } from "@/lib/sound";
import type { Home, RankingRow } from "@/lib/types";
import CuentaAtras from "./CuentaAtras";
import Despedidas from "./Despedidas";
import { Enlace, useTextos } from "./Idioma";
import Rico from "./Rico";
import VoteArena from "./VoteArena";

type Props = {
  home: Home;
  projectAccount: string;
  costUnit: number;
  priceScale?: number | null;
  cooldownSeconds: number;
  maxPaid: number;
  /** Lo que está en tendencia, para invitar a seguir votando tras un voto. */
  siguientes?: Sugerencia[];
};

// La portada se vuelve a pedir cada 15 segundos (igual que su caché), solo
// mientras la pestaña está a la vista.
const REFRESH_MS = 15_000;
// Cuánto dura la clase de la fiesta sobre el tema.
const PARTY_CLASS_MS: Record<PartyLevel, number> = { 0: 0, 1: 1400, 2: 2600, 3: 4200, 4: 6000 };
const nowSeconds = () => Math.floor(Date.now() / 1000);

// El Gran Ranking de la portada (docs/PORTADA.md): los fans votan qué tema
// les importa más. En reposo las barras respiran; cuando llegan votos, la
// fiesta crece según lo que pasó, con una fiesta grande por minuto a lo más.
export default function GrandRanking({ home, projectAccount, costUnit, priceScale, cooldownSeconds, maxPaid, siguientes }: Props) {
  const t = useTextos();
  const T = t.portada.granRanking;
  const router = useRouter();
  const [now, setNow] = useState(0);
  const [localVoteAt, setLocalVoteAt] = useState<number | null>(null);
  const [party, setParty] = useState<{ level: PartyLevel; candidate?: string } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const previous = useRef<Snapshot | null>(null);
  const lastBigAt = useRef<number | null>(null);
  const partyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pulse = useRef({ votesLast10m: home.votes_last_10m ?? 0 });
  pulse.current.votesLast10m = home.votes_last_10m ?? 0;

  // Reloj para el reposo, y refresco de los datos mientras la página se ve.
  useEffect(() => {
    setNow(nowSeconds());
    const clock = setInterval(() => setNow(nowSeconds()), 30_000);
    const refresh = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_MS);
    return () => { clearInterval(clock); clearInterval(refresh); };
  }, [router]);

  useEffect(() => () => { if (partyTimer.current) clearTimeout(partyTimer.current); }, []);

  const onShown = useCallback((rows: RankingRow[], sheetOpen: boolean) => {
    const snapshot: Snapshot = {
      rows: rows.map((r) => ({ candidate: r.candidate, name: displayName(r), position: r.position, votes: r.votes })),
    };
    const before = previous.current;
    previous.current = snapshot;
    const found = partyLevel(before, snapshot, { votesLast10m: pulse.current.votesLast10m });
    if (found.level === 0) return;
    setLocalVoteAt(nowSeconds());
    const at = Date.now();
    if (sheetOpen) {
      // Fue el voto de esta persona: su hoja ya tiene su propia fiesta.
      lastBigAt.current = at;
      return;
    }
    const chosen = limitParty(found, at, lastBigAt.current);
    if (chosen.level >= 2) lastBigAt.current = at;
    if (chosen.level === 1) cue("rise");
    if (chosen.level === 2) celebrateSigned(2);
    if (chosen.level === 3) celebrateConfirmed(3);
    if (chosen.level === 4) celebrateConfirmed(6);
    if (chosen.level >= 2 && chosen.reason) setAnnouncement(partyReasonText(chosen.reason, T.fiesta));
    setParty({ level: chosen.level, candidate: chosen.candidate });
    if (partyTimer.current) clearTimeout(partyTimer.current);
    partyTimer.current = setTimeout(() => setParty(null), PARTY_CLASS_MS[chosen.level]);
  }, [T]);

  if (!home.topic) return null;

  const lastVote = Math.max(home.site_last_vote ?? 0, home.last_vote ?? 0, localVoteAt ?? 0) || null;
  const state: Mood = now ? moodOf(lastVote, now) : "animado";
  const topics = new Map(home.rows.map((r) => [r.candidate, r.category]));

  // Tras votar por un tema, la primera invitación es votar dentro de ese tema.
  const siguienteDe = (row: RankingRow): Sugerencia | null => {
    const category = topics.get(row.candidate);
    return category ? { galaxy: category.galaxy, topic: category.topic, title: category.title, motivo: "tema" } : null;
  };

  const rowNote = (row: RankingRow) => {
    const category = topics.get(row.candidate);
    if (!category) return null;
    const href = `/r/${encodeURIComponent(category.galaxy)}/${encodeURIComponent(category.topic)}`;
    return (
      <>
        <Rico
          frase={category.leader ? T.lider : T.sinVotos}
          con={{
            lider: <strong>{category.leader ? displayName(category.leader) : ""}</strong>,
            topic: <Enlace href={href}>{category.title}</Enlace>,
          }}
        />
        {category.topics > 1 && <>{t.comun.punto}{t.comun.topics(category.topics)}</>}
        {row.leaves_at ? <> <CuentaAtras leavesAt={row.leaves_at} /></> : null}
      </>
    );
  };

  return (
    <>
      <VoteArena
        galaxy={home.galaxy} topic={home.topic} title={home.title ?? ""}
        rows={home.rows} season={home.season ?? null} seasonEndsAt={home.season_ends_at} projectAccount={projectAccount}
        costUnit={costUnit} priceScale={priceScale} cooldownSeconds={cooldownSeconds} maxPaid={maxPaid}
        heading={home.title ?? T.tituloDeRespaldo}
        summary={
          <p className="grand-summary">
            {T.resumen}{" "}
            <span className="grand-total">{T.total(home.total_votes ?? 0, home.season)}</span>
          </p>
        }
        className={`grand mood-${state}${party ? ` party-${party.level}` : ""}`}
        rowNote={rowNote}
        onShown={onShown}
        highlight={party?.candidate ?? null}
        siguientes={siguientes} siguienteDe={siguienteDe}
      />
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
      <Despedidas departed={home.departed ?? []} />
    </>
  );
}
