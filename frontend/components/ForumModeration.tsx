"use client";
import { useZonaLocal } from "@/components/Fecha";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ForumDoor, ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { Enlace, useDecir, useIdioma, useRuta, useTextos } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { ModTools } from "@/components/ForumThread";
import {
  ago, can, checkLength, describeLog, LIMITS, SLUG, suggestSlug,
  type LogEntry, type Member, type QueueItem,
} from "@/lib/forum";

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

// La cola de moderación (equipo), las herramientas del admin y el registro público.
export default function ForumModeration() {
  const { member, available } = useForum();
  const todos = useTextos();
  const zona = useZonaLocal();
  const t = todos.moderacion;
  const R = t.registro;
  const [log, setLog] = useState<LogEntry[] | null>(null);
  const [team, setTeam] = useState<Member[]>([]);
  const [now, setNow] = useState(0);

  const loadLog = useCallback(async () => {
    try {
      const [entries, people] = await Promise.all([
        forumApi<LogEntry[]>("moderacion/registro"), forumApi<Member[]>("equipo"),
      ]);
      setLog(entries);
      setTeam(people);
      setNow(Date.now());
    } catch (err) {
      setLog([]);
      if ((err as ForumProblem).code !== "no_server") throw err;
    }
  }, []);

  useEffect(() => { void loadLog().catch(() => {}); }, [loadLog, member]);

  return (
    <>
      <header className="forum-head">
        <h1>{t.titulo}</h1>
        <p className="lead">{t.entrada}</p>
        <ForumDoor para="equipo" />
      </header>

      {available && can(member, "moderator") && <Queue onChange={loadLog} />}
      {available && can(member, "moderator") && (
        <p className="note"><Enlace href="/foro/traducciones">{t.traducciones.titulo}</Enlace></p>
      )}
      {available && can(member, "moderator") && !can(member, "admin") && (
        <section className="card" aria-label={t.pausas}><MuteForm onChange={loadLog} /></section>
      )}
      {available && can(member, "admin") && <AdminTools team={team} onChange={loadLog} />}

      {available && (
        <section className="card" aria-labelledby="equipo-titulo">
          <h2 id="equipo-titulo">{t.equipo.titulo}</h2>
          {team.length === 0 ? <p className="note">{t.equipo.vacio}</p> : (
            <ul className="team">
              {team.map((m) => <li key={m.address}><code>{m.address}</code> {todos.foro.roles[m.role]}</li>)}
            </ul>
          )}
        </section>
      )}

      {available && (
        <section className="card" aria-labelledby="registro-titulo">
          <h2 id="registro-titulo">{R.titulo}</h2>
          {log === null ? <p className="note">{todos.comun.cargando}</p> : log.length === 0 ? (
            <p className="note">{R.vacio}</p>
          ) : (
            <ol className="mod-log">
              {log.map((e) => (
                <li key={e.id}>
                  <strong>{describeLog(e, R)}</strong>
                  {e.reason && R.porque(e.reason)}
                  <span className="note">
                    {e.actor
                      ? R.decidio(todos.foro.roles[e.actor_role ?? "fan"], short(e.actor), ago(e.at, now, todos, zona))
                      : R.automatico(ago(e.at, now, todos, zona))}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </>
  );
}

function Queue({ onChange }: { onChange: () => void }) {
  const todos = useTextos();
  const t = todos.moderacion.cola;
  const decir = useDecir();
  const motivos: Record<string, string> = todos.foro.motivos;
  const [items, setItems] = useState<QueueItem[] | null>(null);
  const [problem, setProblem] = useState("");
  const load = useCallback(async () => {
    try {
      setItems(await forumApi<QueueItem[]>("moderacion/cola"));
    } catch (err) {
      setProblem(decir(err));
      setItems([]);
    }
  }, [decir]);
  useEffect(() => { void load(); }, [load]);
  const done = () => { void load(); onChange(); };

  return (
    <section className="card" aria-labelledby="cola-titulo">
      <h2 id="cola-titulo">{t.titulo}</h2>
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      {items === null ? <p className="note">{todos.comun.cargando}</p> : items.length === 0 ? (
        <p className="note">{t.vacio}</p>
      ) : (
        <ol className="queue">
          {items.map((q) => (
            <li key={`${q.target_kind}-${q.target_id}`} className="queue-item">
              <p>
                <Rico
                  frase={q.target_kind === "thread" ? t.enHilo : t.enMensaje}
                  con={{
                    reportes: <strong>{t.reportes(q.reports)}</strong>,
                    hilo: (
                      <Enlace href={`/foro/hilo/${q.thread_id}${q.target_kind === "post" ? `#m${q.target_id}` : ""}`}>
                        {q.thread_title}
                      </Enlace>
                    ),
                  }}
                />
                {q.counting_reports !== undefined && q.counting_reports < q.reports && t.nuevas(q.reports - q.counting_reports)}
                {q.hidden && t.yaOculto}
              </p>
              <blockquote>{q.excerpt || t.sinTexto}</blockquote>
              <p className="note">
                <Rico
                  frase={t.detalle(q.reasons.map((r) => (Object.hasOwn(motivos, r) ? motivos[r] : r)).join("; "))}
                  con={{ autor: <code>{short(q.author)}</code> }}
                />
              </p>
              {q.notes.length > 0 && <ul className="note">{q.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
              <ModTools kind={q.target_kind} targetId={q.target_id} hidden={q.hidden} reported onDone={done} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function AdminTools({ team, onChange }: { team: Member[]; onChange: () => void }) {
  const t = useTextos().moderacion;
  return (
    <section className="card" aria-labelledby="admin-titulo">
      <h2 id="admin-titulo">{t.admin}</h2>
      <NewRanking />
      <TeamForm team={team} onChange={onChange} />
      <MuteForm onChange={onChange} />
    </section>
  );
}

function NewRanking() {
  const router = useRouter();
  const ruta = useRuta();
  const todos = useTextos();
  const t = todos.moderacion.ranking;
  const decir = useDecir();
  const idioma = useIdioma();
  const [community, setCommunity] = useState("");
  const [communityName, setCommunityName] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const c = community || suggestSlug(communityName);
    const s = slug || suggestSlug(title);
    const check = checkLength(title, LIMITS.title, todos.foro.campos.pregunta, todos.foro.largo)
      || (!SLUG.test(c) ? t.comunidadMala : "")
      || (!SLUG.test(s) ? t.rankingMalo : "");
    setProblem(check);
    if (check) return;
    setBusy(true);
    try {
      await forumApi("rankings", { method: "POST", body: {
        community: c, slug: s, title, description, community_name: communityName || null, lang: idioma,
      } });
      router.push(ruta(`/r/${encodeURIComponent(c)}/${encodeURIComponent(s)}#ciclo`));
    } catch (err) {
      setProblem(decir(err));
      setBusy(false);
    }
  }

  return (
    <form className="forum-form" onSubmit={submit} noValidate>
      <h3>{t.titulo}</h3>
      <p className="note">{t.nota}</p>
      <label htmlFor="r-comunidad">{t.comunidad}</label>
      <input id="r-comunidad" value={communityName} onChange={(e) => setCommunityName(e.target.value)} placeholder={t.comunidadEjemplo} />
      <label htmlFor="r-comunidad-slug">{t.comunidadCorta}</label>
      <input id="r-comunidad-slug" value={community} placeholder={suggestSlug(communityName) || t.comunidadCortaEjemplo}
             onChange={(e) => setCommunity(e.target.value)} />
      <label htmlFor="r-titulo">{t.pregunta}</label>
      <input id="r-titulo" value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)} placeholder={t.preguntaEjemplo} />
      <label htmlFor="r-slug">{t.corto}</label>
      <input id="r-slug" value={slug} placeholder={suggestSlug(title) || t.cortoEjemplo} onChange={(e) => setSlug(e.target.value)} />
      <label htmlFor="r-desc">{t.descripcion}</label>
      <textarea id="r-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <button type="submit" disabled={busy}>{t.crear}</button>
    </form>
  );
}

function TeamForm({ team, onChange }: { team: Member[]; onChange: () => void }) {
  const t = useTextos().moderacion.nombrar;
  const decir = useDecir();
  const [address, setAddress] = useState("");
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState("");

  async function change(role: "moderator" | "fan", who = address) {
    setProblem("");
    try {
      await forumApi("equipo", { method: "POST", body: { address: who.trim(), role, reason } });
      setAddress("");
      onChange();
    } catch (err) {
      setProblem(decir(err));
    }
  }

  return (
    <form className="forum-form" onSubmit={(e) => { e.preventDefault(); void change("moderator"); }}>
      <h3>{t.titulo}</h3>
      <label htmlFor="mod-wallet">{t.wallet}</label>
      <input id="mod-wallet" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="r…" />
      <label htmlFor="mod-motivo">{t.motivo}</label>
      <input id="mod-motivo" value={reason} onChange={(e) => setReason(e.target.value)} />
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <button type="submit">{t.boton}</button>
      {team.filter((m) => m.role === "moderator").map((m) => (
        <p key={m.address}>
          <code>{short(m.address)}</code>{" "}
          <button type="button" className="link-button" onClick={() => void change("fan", m.address)}>
            {t.quitar}<span className="sr-only"> ({m.address})</span>
          </button>
        </p>
      ))}
    </form>
  );
}

function MuteForm({ onChange }: { onChange: () => void }) {
  const todos = useTextos();
  const t = todos.moderacion.pausa;
  const decir = useDecir();
  const [address, setAddress] = useState("");
  const [days, setDays] = useState(3);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState("");
  const [done, setDone] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkLength(reason, LIMITS.reason, todos.foro.campos.motivo, todos.foro.largo);
    setProblem(check);
    if (check) return;
    const until = days > 0 ? new Date(Date.now() + days * 86_400_000).toISOString() : null;
    try {
      await forumApi("pausas", { method: "POST", body: { address: address.trim(), until, reason } });
      setDone(days > 0 ? t.pausada(days) : t.quitada);
      onChange();
    } catch (err) {
      setProblem(decir(err));
    }
  }

  return (
    <form className="forum-form" onSubmit={submit} noValidate>
      <h3>{t.titulo}</h3>
      <p className="note">{t.nota}</p>
      <label htmlFor="pausa-wallet">{t.wallet}</label>
      <input id="pausa-wallet" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="r…" />
      <label htmlFor="pausa-dias">{t.dias}</label>
      <input id="pausa-dias" type="number" min={0} max={365} value={days} onChange={(e) => setDays(Number(e.target.value))} />
      <label htmlFor="pausa-motivo">{t.motivo}</label>
      <input id="pausa-motivo" value={reason} onChange={(e) => setReason(e.target.value)} />
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      {done && <p role="status">{done}</p>}
      <button type="submit">{t.guardar}</button>
    </form>
  );
}
