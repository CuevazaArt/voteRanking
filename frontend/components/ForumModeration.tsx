"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ForumDoor, ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { ModTools } from "@/components/ForumThread";
import {
  ago, can, checkLength, describeLog, LIMITS, REPORT_REASONS, ROLE_LABEL, SLUG, suggestSlug,
  type LogEntry, type Member, type QueueItem,
} from "@/lib/forum";

const reasonLabel = (value: string) => REPORT_REASONS.find((r) => r.value === value)?.label ?? value;
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

// La cola de moderación (equipo), las herramientas del admin y el registro público.
export default function ForumModeration() {
  const { member, available } = useForum();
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
        <h1>Moderación</h1>
        <p className="lead">
          Los mensajes salen al instante y se revisan después. Lo que se oculta no se borra, y cada decisión queda aquí
          con su motivo. Nunca se publica quién reportó.
        </p>
        <ForumDoor why="si eres del equipo" />
      </header>

      {available && can(member, "moderator") && <Queue onChange={loadLog} />}
      {available && can(member, "moderator") && !can(member, "admin") && (
        <section className="card" aria-label="Pausas"><MuteForm onChange={loadLog} /></section>
      )}
      {available && can(member, "admin") && <AdminTools team={team} onChange={loadLog} />}

      {available && (
        <section className="card" aria-labelledby="equipo-titulo">
          <h2 id="equipo-titulo">El equipo</h2>
          {team.length === 0 ? <p className="note">Todavía no hay nadie nombrado.</p> : (
            <ul className="team">
              {team.map((m) => <li key={m.address}><code>{m.address}</code> {ROLE_LABEL[m.role]}</li>)}
            </ul>
          )}
        </section>
      )}

      {available && (
        <section className="card" aria-labelledby="registro-titulo">
          <h2 id="registro-titulo">Registro público</h2>
          {log === null ? <p className="note">Cargando…</p> : log.length === 0 ? (
            <p className="note">Todavía no hay decisiones.</p>
          ) : (
            <ol className="mod-log">
              {log.map((e) => (
                <li key={e.id}>
                  <strong>{describeLog(e)}</strong>
                  {e.reason && <> porque “{e.reason}”</>}
                  <span className="note">. {e.actor ? `Lo decidió ${ROLE_LABEL[e.actor_role ?? "fan"].toLowerCase()} ${short(e.actor)}` : "Fue automático"}, {ago(e.at, now)}.</span>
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
  const [items, setItems] = useState<QueueItem[] | null>(null);
  const [problem, setProblem] = useState("");
  const load = useCallback(async () => {
    try {
      setItems(await forumApi<QueueItem[]>("moderacion/cola"));
    } catch (err) {
      setProblem((err as Error).message);
      setItems([]);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const done = () => { void load(); onChange(); };

  return (
    <section className="card" aria-labelledby="cola-titulo">
      <h2 id="cola-titulo">Por revisar</h2>
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      {items === null ? <p className="note">Cargando…</p> : items.length === 0 ? (
        <p className="note">No hay reportes sin revisar.</p>
      ) : (
        <ol className="queue">
          {items.map((q) => (
            <li key={`${q.target_kind}-${q.target_id}`} className="queue-item">
              <p>
                <strong>{q.reports} {q.reports === 1 ? "reporte" : "reportes"}</strong>
                {" "}sobre {q.target_kind === "thread" ? "el hilo" : "un mensaje en"}{" "}
                <Link href={`/foro/hilo/${q.thread_id}${q.target_kind === "post" ? `#m${q.target_id}` : ""}`}>{q.thread_title}</Link>
                {q.hidden && <> (ya oculto)</>}
              </p>
              <blockquote>{q.excerpt || "Sin texto"}</blockquote>
              <p className="note">Motivos: {q.reasons.map(reasonLabel).join("; ")}. Autor: <code>{short(q.author)}</code>.</p>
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
  return (
    <section className="card" aria-labelledby="admin-titulo">
      <h2 id="admin-titulo">Herramientas del admin</h2>
      <NewRanking />
      <TeamForm team={team} onChange={onChange} />
      <MuteForm onChange={onChange} />
    </section>
  );
}

function NewRanking() {
  const router = useRouter();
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
    const check = checkLength(title, LIMITS.title, "La pregunta")
      || (!SLUG.test(c) ? "La comunidad necesita un nombre corto con minúsculas, números y guiones." : "")
      || (!SLUG.test(s) ? "El ranking necesita un nombre corto con minúsculas, números y guiones." : "");
    setProblem(check);
    if (check) return;
    setBusy(true);
    try {
      await forumApi("rankings", { method: "POST", body: {
        community: c, slug: s, title, description, community_name: communityName || null,
      } });
      router.push(`/r/${encodeURIComponent(c)}/${encodeURIComponent(s)}#ciclo`);
    } catch (err) {
      setProblem((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="forum-form" onSubmit={submit} noValidate>
      <h3>Crear un ranking</h3>
      <p className="note">Abre su ronda fundadora: 14 días para postular y 7 para curar (provisional). El nombre corto no se puede cambiar después, porque va en los votos.</p>
      <label htmlFor="r-comunidad">Comunidad</label>
      <input id="r-comunidad" value={communityName} onChange={(e) => setCommunityName(e.target.value)} placeholder="Dragones" />
      <label htmlFor="r-comunidad-slug">Nombre corto de la comunidad</label>
      <input id="r-comunidad-slug" value={community} placeholder={suggestSlug(communityName) || "dragones"}
             onChange={(e) => setCommunity(e.target.value)} />
      <label htmlFor="r-titulo">Pregunta del ranking</label>
      <input id="r-titulo" value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)} placeholder="¿Cuál es el dragón más temido?" />
      <label htmlFor="r-slug">Nombre corto del ranking</label>
      <input id="r-slug" value={slug} placeholder={suggestSlug(title) || "mas-temido"} onChange={(e) => setSlug(e.target.value)} />
      <label htmlFor="r-desc">Descripción (opcional)</label>
      <textarea id="r-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <button type="submit" disabled={busy}>Crear y abrir postulaciones</button>
    </form>
  );
}

function TeamForm({ team, onChange }: { team: Member[]; onChange: () => void }) {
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
      setProblem((err as Error).message);
    }
  }

  return (
    <form className="forum-form" onSubmit={(e) => { e.preventDefault(); void change("moderator"); }}>
      <h3>Nombrar moderación</h3>
      <label htmlFor="mod-wallet">Wallet</label>
      <input id="mod-wallet" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="r…" />
      <label htmlFor="mod-motivo">Motivo (opcional, se publica)</label>
      <input id="mod-motivo" value={reason} onChange={(e) => setReason(e.target.value)} />
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <button type="submit">Nombrar</button>
      {team.filter((m) => m.role === "moderator").map((m) => (
        <p key={m.address}>
          <code>{short(m.address)}</code>{" "}
          <button type="button" className="link-button" onClick={() => void change("fan", m.address)}>
            Quitar de moderación<span className="sr-only"> a {m.address}</span>
          </button>
        </p>
      ))}
    </form>
  );
}

function MuteForm({ onChange }: { onChange: () => void }) {
  const [address, setAddress] = useState("");
  const [days, setDays] = useState(3);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState("");
  const [done, setDone] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkLength(reason, LIMITS.reason, "El motivo");
    setProblem(check);
    if (check) return;
    const until = days > 0 ? new Date(Date.now() + days * 86_400_000).toISOString() : null;
    try {
      await forumApi("pausas", { method: "POST", body: { address: address.trim(), until, reason } });
      setDone(days > 0 ? `Pausada por ${days} días.` : "Pausa quitada.");
      onChange();
    } catch (err) {
      setProblem((err as Error).message);
    }
  }

  return (
    <form className="forum-form" onSubmit={submit} noValidate>
      <h3>Pausar una wallet</h3>
      <p className="note">Mientras dura la pausa no puede escribir, postular ni reportar. Leer sí.</p>
      <label htmlFor="pausa-wallet">Wallet</label>
      <input id="pausa-wallet" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="r…" />
      <label htmlFor="pausa-dias">Días (0 quita la pausa)</label>
      <input id="pausa-dias" type="number" min={0} max={365} value={days} onChange={(e) => setDays(Number(e.target.value))} />
      <label htmlFor="pausa-motivo">Motivo (se publica)</label>
      <input id="pausa-motivo" value={reason} onChange={(e) => setReason(e.target.value)} />
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      {done && <p role="status">{done}</p>}
      <button type="submit">Guardar pausa</button>
    </form>
  );
}
