"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useAsistente } from "@/components/AsistenteDePropuestas";
import { ElegirEscritura } from "@/components/ComoSeEscribio";
import { ForumDoor, ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { Enlace, useDecir, useIdioma, useRuta, useTextos } from "@/components/Idioma";
import Rico from "@/components/Rico";
import SeccionEnCamino from "@/components/SeccionEnCamino";
import { useZonaLocal } from "@/components/Fecha";
import { useWallet } from "@/components/WalletProvider";
import { confirmar } from "@/lib/confirmar";
import type { Escritura } from "@/lib/escritura";
import { fechaOficial } from "@/lib/fechas";
import {
  anchorTransaction, can, checkLength, LIMITS, roundSentence, roundTimeline, SLUG, sortProposals,
  suggestSlug, type Cycle, type Proposal, type Round,
} from "@/lib/forum";
import type { SignPrompt } from "@/lib/wallets";
import { rutaDelHilo } from "@/lib/rutas";
import { say } from "@/lib/sound";

// El ciclo de vida de un tema: la cinta de la ronda (postular, curar,
// lista final), las postulaciones con sus apoyos y, para el equipo, la
// curación, el cierre de la lista y su huella en XRPL.
export default function TopicCycle({ galaxy, topic }: { galaxy: string; topic: string }) {
  const { member, available, ready } = useForum();
  const todos = useTextos();
  const t = todos.ciclo;
  /** null: este tema no tiene rondas, o el servidor no contesta. undefined: todavía no se sabe. */
  const [cycle, setCycle] = useState<Cycle | null>();
  const [now, setNow] = useState(0);
  const zona = useZonaLocal();
  const path = `topics/${encodeURIComponent(topic)}`;

  const load = useCallback(async () => {
    try {
      setCycle(await forumApi<Cycle>(`${path}/cycle`));
      setNow(Date.now());
    } catch (err) {
      const { code } = err as ForumProblem;
      setCycle((antes) => (code === "not_found" || code === "no_server" ? null : antes ?? null));
    }
  }, [path]);

  useEffect(() => { void load(); }, [load, member]);

  if (cycle === undefined && (!ready || available)) return <SeccionEnCamino clase="cycle" titulo={t.titulo.sinRonda} />;
  if (!ready || !available || !cycle) return null;
  const round = cycle.current_round;
  const last = cycle.rounds.filter((r) => r.list_closed_at).at(-1);
  const proposals = sortProposals(cycle.proposals);

  return (
    <section className="card cycle" id="ciclo" aria-labelledby="ciclo-titulo">
      <h2 id="ciclo-titulo">
        {round ? (round.kind === "founding" ? t.titulo.fundadora : t.titulo.nuevos) : t.titulo.sinRonda}
      </h2>
      <p className="cycle-sentence">{roundSentence(round, now, cycle.next_new_member_round_at, todos, zona)}</p>
      {round && <Ribbon round={round} now={now} />}

      {round && round.phase !== "upcoming" && (
        <>
          <h3>{t.postulaciones}</h3>
          {proposals.length === 0 ? (
            <p className="note">{t.nadie} {round.phase === "proposal" ? t.primera : ""}</p>
          ) : (
            <ol className="proposals">
              {proposals.map((n) => (
                <ProposalRow key={n.id} n={n} round={round} all={proposals} onChange={load} />
              ))}
            </ol>
          )}
          {round.phase === "proposal" && (member ? <Propose path={path} sobre={{ galaxy, topic }} onDone={load} /> : <ForumDoor para="postular" />)}
        </>
      )}

      {can(member, "admin") && round && <CloseRound path={path} round={round} now={now} onDone={load} />}
      {last && <ListProof round={last} path={path} onDone={load} />}

      {round && <p className="note">
        {t.nota(todos.topic.estado[cycle.topic.stage], cycle.rules.proposal_days, cycle.rules.curation_days)}
      </p>}
    </section>
  );
}

/** La cinta: dos tramos de la ronda y una marca de hoy. Lo memorable del ciclo. */
function Ribbon({ round, now }: { round: Round; now: number }) {
  const todos = useTextos();
  const t = todos.ciclo.cinta;
  const zona = useZonaLocal();
  const line = roundTimeline(round, now);
  if (!line) return null;
  const pct = Math.round(line.progress * 100);
  return (
    <figure className="ribbon" aria-label={t.etiqueta(round.number, pct)}>
      <div className="ribbon-track">
        {line.segments.map((s) => (
          <div key={s.phase} className={`ribbon-seg seg-${s.phase}${round.phase === s.phase ? " is-now" : ""}`}
               style={{ flexGrow: s.share } as CSSProperties}>
            <span className="ribbon-label">{s.phase === "proposal" ? t.postular : t.curar}</span>
            <span className="ribbon-dates">{t.hasta(fechaOficial(s.end, todos, { zona, estilo: "corto" }))}</span>
          </div>
        ))}
        <div className={`ribbon-end${round.list_closed_at ? " is-done" : ""}`}>
          <span className="ribbon-label">{t.listaFinal}</span>
        </div>
        {!round.list_closed_at && pct > 0 && pct < 100 && (
          <span className="ribbon-today" style={{ "--at": `${pct}%` } as CSSProperties} aria-hidden="true">{t.hoy}</span>
        )}
      </div>
    </figure>
  );
}

function ProposalRow({ n, round, all, onChange }: { n: Proposal; round: Round; all: Proposal[]; onChange: () => void }) {
  const { member } = useForum();
  const todos = useTextos().ciclo;
  const t = todos.fila;
  const decir = useDecir();
  const [problem, setProblem] = useState("");
  const open = !round.list_closed_at && (n.status === "pending" || n.status === "approved");
  const mine = member?.address === n.proposed_by;

  async function toggle() {
    setProblem("");
    try {
      await forumApi(`proposals/${n.id}/support`, { method: "POST", body: { on: !n.supported } });
      onChange();
    } catch (err) {
      setProblem(decir(err));
    }
  }

  async function withdraw() {
    if (!(await confirmar({ accion: t.retirar, texto: t.confirmarRetiro(n.name || t.oculta) }))) return;
    try {
      await forumApi(`proposals/${n.id}/withdraw`, { method: "POST", body: {} });
      onChange();
    } catch (err) {
      setProblem(decir(err));
    }
  }

  return (
    <li className={`proposal status-${n.status}`}>
      <div className="proposal-main">
        {n.hidden && !n.name ? (
          // Su hilo está oculto por moderación: el público no ve el nombre ni el hilo.
          <span className="proposal-name">{t.oculta}</span>
        ) : (
          <Enlace href={rutaDelHilo(n.thread_id)} className="proposal-name">{n.name}</Enlace>
        )}
        {n.hidden && n.name && <span className="note">{t.oculta}</span>}
        <span className="proposal-status">{todos.estados[n.status]}</span>
        <span className="proposal-supports">{t.apoyos(n.supports)}</span>
        {member && open && (
          <button type="button" className={n.supported ? "secondary" : ""} aria-pressed={n.supported} onClick={toggle}>
            {n.supported ? t.apoyas : t.apoyar}<span className="sr-only"> ({n.name || t.oculta})</span>
          </button>
        )}
      </div>
      {n.reason && n.status !== "pending" && <p className="note">{t.motivoDelEquipo(n.reason)}</p>}
      {mine && n.status === "pending" && !round.list_closed_at && (
        <button type="button" className="link-button" onClick={withdraw}>{t.retirar}</button>
      )}
      {can(member, "moderator") && !round.list_closed_at && round.phase !== "upcoming"
        && (n.status === "pending" || n.status === "approved") && (
        <Curate n={n} others={all.filter((o) => o.id !== n.id && (o.status === "pending" || o.status === "approved"))} onDone={onChange} />
      )}
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
    </li>
  );
}

function Curate({ n, others, onDone }: { n: Proposal; others: Proposal[]; onDone: () => void }) {
  const todos = useTextos();
  const t = todos.ciclo.curar;
  const decir = useDecir();
  const [decision, setDecision] = useState<"approve" | "reject" | "merge" | "">("");
  const [slug, setSlug] = useState(n.slug ?? suggestSlug(n.name));
  const [into, setInto] = useState<number>(others[0]?.id ?? 0);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false); // mientras va la decisión no se manda otra

  // La lista cambia con otras decisiones: si la elegida ya no está, toma la primera vigente.
  const target = others.some((o) => o.id === into) ? into : others[0]?.id ?? 0;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const check = checkLength(reason, LIMITS.reason, todos.foro.campos.motivo, todos.foro.largo)
      || (decision === "approve" && !SLUG.test(slug) ? t.slugMalo : "")
      || (decision === "merge" && !target ? t.eligeCual : "");
    setProblem(check);
    if (check) return;
    setBusy(true);
    try {
      await forumApi(`proposals/${n.id}/decision`, {
        method: "POST", body: { decision, reason, slug: decision === "approve" ? slug : null, merge_into: decision === "merge" ? target : null },
      });
      setDecision("");
      onDone();
    } catch (err) {
      setProblem(decir(err));
    } finally {
      setBusy(false);
    }
  }

  if (!decision) {
    return (
      <span className="mod-tools">
        {n.status !== "approved" && <button type="button" className="link-button" onClick={() => setDecision("approve")}>{t.aprobar}<span className="sr-only"> ({n.name})</span></button>}
        {others.length > 0 && <button type="button" className="link-button" onClick={() => setDecision("merge")}>{t.juntarCon}<span className="sr-only"> ({n.name})</span></button>}
        <button type="button" className="link-button" onClick={() => setDecision("reject")}>{t.rechazar}<span className="sr-only"> ({n.name})</span></button>
      </span>
    );
  }
  return (
    <form className="forum-form inline-form" onSubmit={submit} noValidate>
      {decision === "approve" && (
        <>
          <label htmlFor={`slug-${n.id}`}>{t.slug}</label>
          <input id={`slug-${n.id}`} value={slug} onChange={(e) => setSlug(e.target.value)} />
        </>
      )}
      {decision === "merge" && (
        <>
          <label htmlFor={`into-${n.id}`}>{t.seJunta}</label>
          <select id={`into-${n.id}`} value={target} onChange={(e) => setInto(Number(e.target.value))}>
            {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </>
      )}
      <label htmlFor={`razon-${n.id}`}>{t.motivo}</label>
      <input id={`razon-${n.id}`} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <div className="sheet-actions">
        <button type="submit" disabled={busy}>{decision === "approve" ? t.aprobar : decision === "merge" ? t.juntar : t.rechazar}</button>
        <button type="button" className="secondary" onClick={() => setDecision("")}>{t.cancelar}</button>
      </div>
    </form>
  );
}

function Propose({ path, sobre, onDone }: { path: string; sobre: { galaxy: string; topic: string }; onDone: () => void }) {
  const router = useRouter();
  const ruta = useRuta();
  const todos = useTextos();
  const t = todos.ciclo.postular;
  const idioma = useIdioma();
  const decir = useDecir();
  const [name, setName] = useState("");
  const [why, setWhy] = useState("");
  const [escritura, setEscritura] = useState<Escritura>();
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function publicar(texto: { title: string; text: string }): Promise<number> {
    const created = await forumApi<{ thread_id: number }>(`${path}/proposals`, {
      method: "POST", body: { name: texto.title, description: texto.text, lang: idioma, ...(escritura && { written: escritura }) },
    });
    setName("");
    setWhy("");
    setEscritura(undefined);
    say("chico");
    onDone();
    return created.thread_id;
  }
  const asistente = useAsistente({ kind: "candidate", sobre, escrito: { title: name, text: why }, publicar, campo: "postular-nombre" });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkLength(name, LIMITS.name, todos.foro.campos.nombre, todos.foro.largo)
      || checkLength(why, LIMITS.why, todos.foro.campos.porQue, todos.foro.largo);
    setProblem(check);
    if (check) return;
    if (asistente.encendido) return asistente.enviar();
    setBusy(true);
    try {
      router.push(ruta(rutaDelHilo(await publicar({ title: name, text: why }))));
    } catch (err) {
      setProblem(decir(err));
      setBusy(false);
    }
  }

  return (
    <form className="forum-form" onSubmit={submit} noValidate>
      <h3>{t.titulo}</h3>
      <label htmlFor="postular-nombre">{t.nombre}</label>
      <input id="postular-nombre" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
      <label htmlFor="postular-por-que">{t.porQue}</label>
      <textarea id="postular-por-que" rows={3} value={why} maxLength={2000} onChange={(e) => setWhy(e.target.value)} />
      {why.trim() && <ElegirEscritura valor={escritura} onCambio={setEscritura} />}
      <p className="note">{t.nota}</p>
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <button type="submit" disabled={busy || asistente.ocupado}>{asistente.ocupado ? todos.asistente.revisando : busy ? t.postulando : t.postular}</button>
      {asistente.panel}
    </form>
  );
}


function CloseRound({ path, round, now, onDone }: { path: string; round: Round; now: number; onDone: () => void }) {
  const t = useTextos().ciclo.cierre;
  const decir = useDecir();
  const [problem, setProblem] = useState("");
  const ended = round.closes_at && Date.parse(round.closes_at) <= now;
  if (!ended) return null;

  async function close() {
    if (!(await confirmar({ accion: t.boton, texto: t.confirmar }))) return;
    try {
      await forumApi(`${path}/rounds/close`, { method: "POST", body: {} });
      onDone();
    } catch (err) {
      setProblem(decir(err));
    }
  }

  return (
    <div className="admin-step">
      <p><strong>{t.fuerte}</strong> {t.texto(round.kind === "founding")}</p>
      <button type="button" onClick={close}>{t.boton}</button>
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
    </div>
  );
}

/** La huella de la lista final: cualquiera la ve; el admin la publica desde Xaman. */
function ListProof({ round, path, onDone }: { round: Round; path: string; onDone: () => void }) {
  const { member } = useForum();
  const wallet = useWallet();
  const todos = useTextos();
  const t = todos.ciclo.huella;
  const zona = useZonaLocal();
  const decir = useDecir();
  const [projectAccount, setProjectAccount] = useState("");
  const [prompt, setPrompt] = useState<SignPrompt | null>(null);
  const [tx, setTx] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const corte = useRef<AbortController | null>(null);
  const cancelar = useTextos().wallet.cancelar;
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
    if (!wallet.connector.signAndSubmit) return setProblem(t.noPuede);
    if (!projectAccount || !memo) return setProblem(t.faltaCuenta);
    setBusy(true);
    try {
      const result = await wallet.connector.signAndSubmit(wallet.chain, anchorTransaction(projectAccount, memo), setPrompt,
                                                          { signal: (corte.current = new AbortController()).signal });
      setPrompt(null);
      if (!result.signed || !result.txid) return setProblem(t.sinFirma);
      await verify(result.txid);
    } catch (err) {
      setProblem(decir(err));
    } finally {
      setPrompt(null);
      setBusy(false);
    }
  }

  async function verify(hash: string) {
    try {
      await forumApi(`${path}/rounds/${round.number}/fingerprint`, { method: "POST", body: { tx_hash: hash.trim() } });
      setTx("");
      onDone();
    } catch (err) {
      setProblem(t.espera(decir(err).replace(/[.。]$/, "")));
      setTx(hash);
    }
  }

  return (
    <details className="list-proof">
      <summary>{t.resumen(round.number, round.list_verified)}</summary>
      <p>
        <Rico
          frase={t.cerrada}
          con={{
            fecha: fechaOficial(round.list_closed_at!, todos, { zona, hora: true }),
            huella: <code className="hash">{round.list_hash}</code>,
          }}
        />
      </p>
      {round.list_text && <pre className="list-text">{round.list_text}</pre>}
      {round.list_tx_hash ? (
        <p><Rico frase={t.publicada} con={{ tx: <code className="hash">{round.list_tx_hash}</code> }} /></p>
      ) : admin ? (
        <div className="admin-step">
          <p>{t.publica}</p>
          <button type="button" onClick={publish} disabled={busy}>{busy ? t.esperando : t.boton}</button>
          {prompt && (
            <p role="status">
              <a className="button-link" href={prompt.link} target="_blank" rel="noopener noreferrer">{t.abrir}</a>{" "}
              <button type="button" className="secondary" onClick={() => corte.current?.abort()}>{cancelar}</button>
            </p>
          )}
          <form className="forum-form inline-form" onSubmit={(e) => { e.preventDefault(); void verify(tx); }}>
            <label htmlFor={`tx-${round.number}`}>{t.yaPublicada}</label>
            <input id={`tx-${round.number}`} value={tx} onChange={(e) => setTx(e.target.value)} />
            <button type="submit" className="secondary">{t.comprobar}</button>
          </form>
          {problem && <p className="sheet-error" role="alert">{problem}</p>}
        </div>
      ) : (
        <p className="note">{t.sinPublicar}</p>
      )}
    </details>
  );
}
