"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { ForumDoor, ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { useWallet } from "@/components/WalletProvider";
import {
  anchorTransaction, can, checkLength, LIMITS, longDay, roundSentence, roundTimeline, SLUG, sortNominations,
  STAGE_LABEL, STATUS_LABEL, suggestSlug, type Cycle, type Nomination, type Round,
} from "@/lib/forum";
import type { SignPrompt } from "@/lib/wallets";

// El ciclo de vida de un ranking: la cinta de la ronda (postular, curar,
// lista final), las postulaciones con sus apoyos y, para el equipo, la
// curación, el cierre de la lista y su huella en XRPL.
export default function RankingCycle({ community, ranking }: { community: string; ranking: string }) {
  const { member, available, ready } = useForum();
  const [cycle, setCycle] = useState<Cycle | null>(null);
  const [now, setNow] = useState(0);
  const path = `rankings/${encodeURIComponent(community)}/${encodeURIComponent(ranking)}`;

  const load = useCallback(async () => {
    try {
      setCycle(await forumApi<Cycle>(`${path}/ciclo`));
      setNow(Date.now());
    } catch (err) {
      if ((err as ForumProblem).code === "not_found" || (err as ForumProblem).code === "no_server") setCycle(null);
    }
  }, [path]);

  useEffect(() => { void load(); }, [load, member]);

  if (!ready || !available || !cycle) return null;
  const round = cycle.current_round;
  const last = cycle.rounds.filter((r) => r.list_closed_at).at(-1);
  const nominations = sortNominations(cycle.nominations);

  return (
    <section className="card cycle" id="ciclo" aria-labelledby="ciclo-titulo">
      <h2 id="ciclo-titulo">
        {round ? (round.kind === "founding" ? "Arma la lista fundadora" : "Ronda de miembros nuevos") : "Cómo se arma la lista"}
      </h2>
      <p className="cycle-sentence">{roundSentence(round, now, cycle.next_new_member_round_at)}</p>
      {round && <Ribbon round={round} now={now} />}

      {round && round.phase !== "upcoming" && (
        <>
          <h3>Postulaciones de esta ronda</h3>
          {nominations.length === 0 ? (
            <p className="note">Todavía nadie postula. {round.phase === "nomination" ? "Puedes ser la primera persona." : ""}</p>
          ) : (
            <ol className="nominations">
              {nominations.map((n) => (
                <NominationRow key={n.id} n={n} round={round} all={nominations} onChange={load} />
              ))}
            </ol>
          )}
          {round.phase === "nomination" && (member ? <Nominate path={path} onDone={load} /> : <ForumDoor why="para postular o apoyar" />)}
        </>
      )}

      {can(member, "admin") && round && <CloseRound path={path} round={round} now={now} onDone={load} />}
      {last && <ListProof round={last} path={path} onDone={load} />}

      {round && <p className="note">
        Etapa: {STAGE_LABEL[cycle.ranking.stage]}. Plazos provisionales: {cycle.rules.nomination_days} días para postular
        y {cycle.rules.curation_days} para curar; se ajustan con la experiencia. Postular y apoyar es gratis y no toca la cadena.
      </p>}
    </section>
  );
}

/** La cinta: dos tramos de la ronda y una marca de hoy. Lo memorable del ciclo. */
function Ribbon({ round, now }: { round: Round; now: number }) {
  const t = roundTimeline(round, now);
  if (!t) return null;
  const pct = Math.round(t.progress * 100);
  return (
    <figure className="ribbon" aria-label={`Ronda ${round.number}: ${pct}% del camino recorrido`}>
      <div className="ribbon-track">
        {t.segments.map((s) => (
          <div key={s.phase} className={`ribbon-seg seg-${s.phase}${round.phase === s.phase ? " is-now" : ""}`}
               style={{ flexGrow: s.share } as CSSProperties}>
            <span className="ribbon-label">{s.phase === "nomination" ? "Postular" : "Curar"}</span>
            <span className="ribbon-dates">hasta el {longDay(s.end)}</span>
          </div>
        ))}
        <div className={`ribbon-end${round.list_closed_at ? " is-done" : ""}`}>
          <span className="ribbon-label">Lista final</span>
        </div>
        {!round.list_closed_at && pct > 0 && pct < 100 && (
          <span className="ribbon-today" style={{ "--at": `${pct}%` } as CSSProperties} aria-hidden="true">Hoy</span>
        )}
      </div>
    </figure>
  );
}

function NominationRow({ n, round, all, onChange }: { n: Nomination; round: Round; all: Nomination[]; onChange: () => void }) {
  const { member } = useForum();
  const [problem, setProblem] = useState("");
  const open = !round.list_closed_at && (n.status === "pending" || n.status === "approved");
  const mine = member?.address === n.nominated_by;

  async function toggle() {
    setProblem("");
    try {
      await forumApi(`postulaciones/${n.id}/apoyo`, { method: "POST", body: { on: !n.supported } });
      onChange();
    } catch (err) {
      setProblem((err as Error).message);
    }
  }

  async function withdraw() {
    if (!window.confirm(`¿Retirar la postulación de ${n.name}?`)) return;
    try {
      await forumApi(`postulaciones/${n.id}/retirar`, { method: "POST", body: {} });
      onChange();
    } catch (err) {
      setProblem((err as Error).message);
    }
  }

  return (
    <li className={`nomination status-${n.status}`}>
      <div className="nomination-main">
        <Link href={`/foro/hilo/${n.thread_id}`} className="nomination-name">{n.name}</Link>
        <span className="nomination-status">{STATUS_LABEL[n.status]}</span>
        <span className="nomination-supports">{n.supports} {n.supports === 1 ? "apoyo" : "apoyos"}</span>
        {member && open && (
          <button type="button" className={n.supported ? "secondary" : ""} aria-pressed={n.supported} onClick={toggle}>
            {n.supported ? "Apoyas" : "Apoyar"}<span className="sr-only"> a {n.name}</span>
          </button>
        )}
      </div>
      {n.reason && n.status !== "pending" && <p className="note">Motivo del equipo: {n.reason}</p>}
      {mine && n.status === "pending" && !round.list_closed_at && (
        <button type="button" className="link-button" onClick={withdraw}>Retirar mi postulación</button>
      )}
      {can(member, "moderator") && !round.list_closed_at && round.phase !== "upcoming"
        && (n.status === "pending" || n.status === "approved") && (
        <Curate n={n} others={all.filter((o) => o.id !== n.id && (o.status === "pending" || o.status === "approved"))} onDone={onChange} />
      )}
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
    </li>
  );
}

function Curate({ n, others, onDone }: { n: Nomination; others: Nomination[]; onDone: () => void }) {
  const [decision, setDecision] = useState<"approve" | "reject" | "merge" | "">("");
  const [slug, setSlug] = useState(n.slug ?? suggestSlug(n.name));
  const [into, setInto] = useState<number>(others[0]?.id ?? 0);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState("");

  // La lista cambia con otras decisiones: si la elegida ya no está, toma la primera vigente.
  const target = others.some((o) => o.id === into) ? into : others[0]?.id ?? 0;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkLength(reason, LIMITS.reason, "El motivo")
      || (decision === "approve" && !SLUG.test(slug) ? "El nombre corto lleva minúsculas, números y guiones." : "")
      || (decision === "merge" && !target ? "Elige con cuál se junta." : "");
    setProblem(check);
    if (check) return;
    try {
      await forumApi(`postulaciones/${n.id}/decision`, {
        method: "POST", body: { decision, reason, slug: decision === "approve" ? slug : null, merge_into: decision === "merge" ? target : null },
      });
      setDecision("");
      onDone();
    } catch (err) {
      setProblem((err as Error).message);
    }
  }

  if (!decision) {
    return (
      <span className="mod-tools">
        {n.status !== "approved" && <button type="button" className="link-button" onClick={() => setDecision("approve")}>Aprobar<span className="sr-only"> {n.name}</span></button>}
        {others.length > 0 && <button type="button" className="link-button" onClick={() => setDecision("merge")}>Juntar con otra<span className="sr-only"> ({n.name})</span></button>}
        <button type="button" className="link-button" onClick={() => setDecision("reject")}>Rechazar<span className="sr-only"> {n.name}</span></button>
      </span>
    );
  }
  return (
    <form className="forum-form inline-form" onSubmit={submit} noValidate>
      {decision === "approve" && (
        <>
          <label htmlFor={`slug-${n.id}`}>Nombre corto del candidato (va en los votos; no se cambia después)</label>
          <input id={`slug-${n.id}`} value={slug} onChange={(e) => setSlug(e.target.value)} />
        </>
      )}
      {decision === "merge" && (
        <>
          <label htmlFor={`into-${n.id}`}>Se junta con</label>
          <select id={`into-${n.id}`} value={target} onChange={(e) => setInto(Number(e.target.value))}>
            {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </>
      )}
      <label htmlFor={`razon-${n.id}`}>Motivo (se publica)</label>
      <input id={`razon-${n.id}`} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <div className="sheet-actions">
        <button type="submit">{decision === "approve" ? "Aprobar" : decision === "merge" ? "Juntar" : "Rechazar"}</button>
        <button type="button" className="secondary" onClick={() => setDecision("")}>Cancelar</button>
      </div>
    </form>
  );
}

function Nominate({ path, onDone }: { path: string; onDone: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [why, setWhy] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkLength(name, LIMITS.name, "el nombre") || checkLength(why, LIMITS.why, "Por qué lo postulas");
    setProblem(check);
    if (check) return;
    setBusy(true);
    try {
      const created = await forumApi<{ thread_id: number }>(`${path}/postulaciones`, { method: "POST", body: { name, description: why } });
      setName("");
      setWhy("");
      onDone();
      router.push(`/foro/hilo/${created.thread_id}`);
    } catch (err) {
      setProblem((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="forum-form" onSubmit={submit} noValidate>
      <h3>Postular un candidato</h3>
      <label htmlFor="postular-nombre">Nombre</label>
      <input id="postular-nombre" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
      <label htmlFor="postular-por-que">Por qué debe estar en este ranking</label>
      <textarea id="postular-por-que" rows={3} value={why} maxLength={2000} onChange={(e) => setWhy(e.target.value)} />
      <p className="note">Se abre un hilo para discutirla. Al postular también la apoyas.</p>
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <button type="submit" disabled={busy}>{busy ? "Postulando…" : "Postular"}</button>
    </form>
  );
}


function CloseRound({ path, round, now, onDone }: { path: string; round: Round; now: number; onDone: () => void }) {
  const [problem, setProblem] = useState("");
  const ended = round.closes_at && Date.parse(round.closes_at) <= now;
  if (!ended) return null;

  async function close() {
    if (!window.confirm("¿Cerrar la lista final? Los aprobados entran a competir desde ahora y ya no se puede deshacer.")) return;
    try {
      await forumApi(`${path}/rondas/cerrar`, { method: "POST", body: {} });
      onDone();
    } catch (err) {
      setProblem((err as Error).message);
    }
  }

  return (
    <div className="admin-step">
      <p><strong>La curación terminó.</strong> Cierra la lista para que los aprobados empiecen a competir{round.kind === "founding" ? " y arranque la primera temporada" : ""}.</p>
      <button type="button" onClick={close}>Cerrar la lista final</button>
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
    </div>
  );
}

/** La huella de la lista final: cualquiera la ve; el admin la publica desde Xaman. */
function ListProof({ round, path, onDone }: { round: Round; path: string; onDone: () => void }) {
  const { member } = useForum();
  const wallet = useWallet();
  const [projectAccount, setProjectAccount] = useState("");
  const [prompt, setPrompt] = useState<SignPrompt | null>(null);
  const [tx, setTx] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const admin = can(member, "admin");

  useEffect(() => {
    if (!admin) return;
    forumApi<{ project_account: string }>("config")
      .then((c) => setProjectAccount(c.project_account ?? "")).catch(() => {});
  }, [admin]);

  if (!round.list_hash) return null;
  const memo = round.list_memo;

  async function publish() {
    setProblem("");
    if (!wallet.connector.signAndSubmit) return setProblem("Esta wallet no puede publicar la huella. Usa Xaman con la cuenta del proyecto.");
    if (!projectAccount || !memo) return setProblem("Falta la cuenta del proyecto en la configuración del servidor.");
    setBusy(true);
    try {
      const result = await wallet.connector.signAndSubmit(wallet.chain, anchorTransaction(projectAccount, memo), setPrompt);
      setPrompt(null);
      if (!result.signed || !result.txid) return setProblem("No se firmó. La huella sigue sin publicarse.");
      await verify(result.txid);
    } catch (err) {
      setProblem((err as Error).message);
    } finally {
      setPrompt(null);
      setBusy(false);
    }
  }

  async function verify(hash: string) {
    try {
      await forumApi(`${path}/rondas/${round.number}/huella`, { method: "POST", body: { tx_hash: hash.trim() } });
      setTx("");
      onDone();
    } catch (err) {
      setProblem(`${(err as Error).message}. Si la transacción es nueva, espera unos segundos y comprueba otra vez.`);
      setTx(hash);
    }
  }

  return (
    <details className="list-proof">
      <summary>Huella de la lista final de la ronda {round.number}{round.list_verified ? ": publicada en XRPL" : ""}</summary>
      <p>
        La lista se cerró el {longDay(round.list_closed_at!)}. Su huella SHA-256 es{" "}
        <code className="hash">{round.list_hash}</code>. Cualquiera puede rehacerla con el texto de abajo.
      </p>
      {round.list_text && <pre className="list-text">{round.list_text}</pre>}
      {round.list_tx_hash ? (
        <p>Publicada en la Testnet de XRPL en la transacción <code className="hash">{round.list_tx_hash}</code>.</p>
      ) : admin ? (
        <div className="admin-step">
          <p>Publica la huella desde Xaman con la cuenta del proyecto. Es un AccountSet sin cambios: solo cuesta la comisión de red de la Testnet.</p>
          <button type="button" onClick={publish} disabled={busy}>{busy ? "Esperando la firma…" : "Publicar la huella en XRPL"}</button>
          {prompt && (
            <p role="status">
              <a className="button-link" href={prompt.link} target="_blank" rel="noopener noreferrer">Abrir Xaman para firmar</a>
            </p>
          )}
          <form className="forum-form inline-form" onSubmit={(e) => { e.preventDefault(); void verify(tx); }}>
            <label htmlFor={`tx-${round.number}`}>¿Ya la publicaste? Pega el identificador de la transacción</label>
            <input id={`tx-${round.number}`} value={tx} onChange={(e) => setTx(e.target.value)} />
            <button type="submit" className="secondary">Comprobar</button>
          </form>
          {problem && <p className="sheet-error" role="alert">{problem}</p>}
        </div>
      ) : (
        <p className="note">Todavía no se publica en la cadena.</p>
      )}
    </details>
  );
}
