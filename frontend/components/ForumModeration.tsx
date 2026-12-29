"use client";
import { useZonaLocal } from "@/components/Fecha";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ForumDoor, ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { Enlace, useDecir, useIdioma, useRuta, useTextos } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { ModTools } from "@/components/ForumThread";
import PrepararDuelo from "@/components/PrepararDuelo";
import CasosDelEquipo, { SenalesDeLosFans } from "@/components/CasosDelEquipo";
import PropuestasDelEquipo from "@/components/PropuestasDelEquipo";
import Senales from "@/components/Senales";
import ImageTray from "@/components/ImageTray";
import { useWallet } from "@/components/WalletProvider";
import type { CasosDelEquipo as VistaDeCasos } from "@/lib/cleanCount";
import { confirmar } from "@/lib/confirmar";
import {
  ago, can, checkLength, describeLog, LIMITS, SLUG, suggestSlug,
  type Cycle, type LogEntry, type Member, type QueueItem,
} from "@/lib/forum";
import { abrir, gruposDe, type ListaDeNombres } from "@/lib/nombres";
import { rutaDelHilo, rutaDelTema } from "@/lib/rutas";

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

// La cola de moderación (equipo), las herramientas del admin y el registro público.
export default function ForumModeration() {
  const { member, available } = useForum();
  const { cleanCount } = useWallet();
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
        forumApi<LogEntry[]>("moderation/log"), forumApi<Member[]>("team"),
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
      {available && can(member, "moderator") && <PropuestasDelEquipo onChange={loadLog} />}
      {available && can(member, "moderator") && <Senales />}
      {available && <ImageTray onChange={loadLog} />}
      {available && cleanCount && can(member, "moderator") && <SenalesDeLosFans />}
      {available && can(member, "moderator") && <Farms admin={can(member, "admin")} onChange={loadLog} />}
      {available && can(member, "moderator") && (
        <p className="note"><Enlace href="/jury-room/translations">{t.traducciones.titulo}</Enlace></p>
      )}
      {available && can(member, "moderator") && !can(member, "admin") && (
        <section className="card" aria-label={t.pausas}><MuteForm onChange={loadLog} /></section>
      )}
      {available && can(member, "admin") && <PrepararDuelo onChange={loadLog} />}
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
      setItems(await forumApi<QueueItem[]>("moderation/queue"));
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
                      <Enlace href={rutaDelHilo(q.thread_id, q.target_kind === "post" ? q.target_id : null)}>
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

type Cluster = {
  funder: string; wallets: number; addresses: string[]; first_seen: string | null; last_seen: string | null;
  free_votes: number; paid_votes: number; blacklisted: boolean;
};
type SanctionRow = {
  address: string; warned_at: string | null; warn_reason: string | null; banned_at: string | null;
  ban_reason: string | null; case: string;
};
type FarmsView = {
  clusters: Cluster[]; sanctions: SanctionRow[]; blacklist: { funder: string; reason: string; created_at: string }[];
  funders_pending: number; min_cluster: number;
  /** Un lector anterior a Clean Count no los manda. */
  min_cluster_set?: boolean; clean_count?: VistaDeCasos;
};

/** Granjas de wallets (docs/SANCIONES.md): grupos por cuenta de origen, una
 * advertencia y luego la expulsión. Advierte el equipo; expulsa solo el admin. */
function Farms({ admin, onChange }: { admin: boolean; onChange: () => void }) {
  const todos = useTextos();
  const t = todos.moderacion.sanciones;
  const preguntas = todos.confirmar;
  const decir = useDecir();
  const [view, setView] = useState<FarmsView | null>(null);
  const [problem, setProblem] = useState("");
  const [status, setStatus] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setView(await forumApi<FarmsView>("sanctions"));
    } catch (err) {
      setProblem(decir(err));
    }
  }, [decir]);
  useEffect(() => { void load(); }, [load]);

  async function act(run: () => Promise<string>) {
    setProblem(""); setStatus(""); setBusy(true);
    try {
      setStatus(await run());
      await load();
      onChange();
    } catch (err) {
      setProblem(decir(err));
    } finally {
      setBusy(false);
    }
  }

  const readFunders = () => act(async () => {
    const r = await forumApi<{ checked: number; with_funder: number }>("sanctions/funders", { method: "POST", body: {} });
    return t.leidas(r.checked, r.with_funder);
  });
  // Lo que expulsa o borra pregunta antes, con los botones todavía vivos: si se cancela,
  // el foco vuelve al botón que se tocó.
  const sanction = async (c: Cluster, action: "warn" | "ban") => {
    const reason = (reasons[c.funder] ?? "").trim();
    const check = checkLength(reason, LIMITS.reason, todos.foro.campos.motivo, todos.foro.largo);
    if (!check && action === "ban" && !(await confirmar({ accion: preguntas.expulsar, texto: t.confirmar }))) return;
    await act(async () => {
      if (check) throw { origen: "local", message: check };
      await forumApi("sanctions", { method: "POST", body: {
        action, addresses: c.addresses, reason, case: c.funder, funder: action === "ban" ? c.funder : null,
      } });
      return t.hecho;
    });
  };
  const lift = async (address: string) => {
    if (!(await confirmar(preguntas.sancion))) return;
    await act(async () => {
      await forumApi("sanctions", { method: "POST", body: { action: "lift", addresses: [address], reason: t.quitar } });
      return t.hecho;
    });
  };
  const unlist = async (funder: string) => {
    if (!(await confirmar(preguntas.listaNegra))) return;
    await act(async () => {
      await forumApi("sanctions/blacklist/remove", { method: "POST", body: { funder, reason: t.sacar } });
      return t.hecho;
    });
  };

  return (
    <section className="card" aria-labelledby="granjas-titulo">
      <h2 id="granjas-titulo">{t.titulo}</h2>
      <p className="note">{t.nota}</p>
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      {status && <p role="status">{status}</p>}
      {view === null ? <p className="note">{todos.comun.cargando}</p> : (
        <>
          {view.funders_pending > 0 && (
            <p>
              {t.pendientes(view.funders_pending)}{" "}
              <button type="button" className="secondary" disabled={busy} onClick={() => void readFunders()}>{t.leer}</button>
            </p>
          )}
          {view.clusters.length === 0 ? <p className="note">{t.vacio}</p> : (
            <ol className="queue">
              {view.clusters.map((c) => (
                <li key={c.funder} className="queue-item">
                  <p>
                    <Rico frase={t.grupo(c.wallets, c.free_votes, c.paid_votes)} con={{ fondeo: <code>{short(c.funder)}</code> }} />
                    {c.blacklisted && <strong> {t.enLista}</strong>}
                  </p>
                  <p className="note">{c.addresses.map(short).join(", ")}</p>
                  {!c.blacklisted && (
                    <form className="forum-form inline-form" onSubmit={(e) => { e.preventDefault(); void sanction(c, "warn"); }}>
                      <label htmlFor={`granja-${c.funder}`}>{t.motivo}</label>
                      <input id={`granja-${c.funder}`} maxLength={500} value={reasons[c.funder] ?? ""}
                             onChange={(e) => setReasons({ ...reasons, [c.funder]: e.target.value })} />
                      <div className="sheet-actions">
                        <button type="submit" disabled={busy}>{t.advertir}</button>
                        {admin && (
                          <button type="button" className="danger" disabled={busy} onClick={() => void sanction(c, "ban")}>
                            {t.expulsar}
                          </button>
                        )}
                      </div>
                    </form>
                  )}
                </li>
              ))}
            </ol>
          )}
          <CasosDelEquipo vista={view.clean_count} admin={admin} conNumero={view.min_cluster_set !== false}
                          onChange={async () => { await load(); onChange(); }} />
          {view.sanctions.length > 0 && (
            <>
              <h3>{t.sancionadas}</h3>
              <ul className="team">
                {view.sanctions.map((s) => (
                  <li key={s.address}>
                    <code>{short(s.address)}</code> {s.banned_at ? t.expulsada : t.advertida}
                    {(s.ban_reason || s.warn_reason) && <span className="note"> · {s.ban_reason || s.warn_reason}</span>}
                    {admin && (
                      <> <button type="button" className="link-button" disabled={busy} onClick={() => void lift(s.address)}>
                        {t.quitar}<span className="sr-only"> ({s.address})</span>
                      </button></>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
          {view.blacklist.length > 0 && (
            <>
              <h3>{t.listaNegra}</h3>
              <ul className="team">
                {view.blacklist.map((b) => (
                  <li key={b.funder}>
                    <code>{short(b.funder)}</code> <span className="note">· {b.reason}</span>
                    {admin && (
                      <> <button type="button" className="link-button" disabled={busy} onClick={() => void unlist(b.funder)}>
                        {t.sacar}<span className="sr-only"> ({b.funder})</span>
                      </button></>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}

function AdminTools({ team, onChange }: { team: Member[]; onChange: () => void }) {
  const t = useTextos().moderacion;
  return (
    <section className="card" aria-labelledby="admin-titulo">
      <h2 id="admin-titulo">{t.admin}</h2>
      <NewTopic />
      <TeamForm team={team} onChange={onChange} />
      <MuteForm onChange={onChange} />
      <NicknameForm onChange={onChange} />
    </section>
  );
}

type Opcion = { slug: string; nombre: string };
const NUEVA = "+"; // no puede ser un nombre corto

/** Las categorías y las galaxias que ya existen, con su nombre en el idioma de la página. */
function useGrupos() {
  const idioma = useIdioma();
  const [grupos, setGrupos] = useState<{ categorias: Opcion[]; galaxias: Opcion[] } | null>(null);
  useEffect(() => {
    let vivo = true;
    void fetch("/api/names")
      .then((r) => (r.ok ? (r.json() as Promise<ListaDeNombres>) : Promise.reject(new Error(String(r.status)))))
      .then((lista) => vivo && setGrupos(gruposDe(abrir(lista), idioma)))
      .catch(() => vivo && setGrupos({ categorias: [], galaxias: [] })); // sin la lista, se escriben a mano
    return () => { vivo = false; };
  }, [idioma]);
  return grupos;
}

// Todo tema cuelga de una categoría (docs/GLOSARIO.md). La galaxia solo se pide
// cuando la categoría es nueva: la de una que ya existe la sabe el lector.
function NewTopic() {
  const router = useRouter();
  const ruta = useRuta();
  const todos = useTextos();
  const t = todos.moderacion.topic;
  const decir = useDecir();
  const idioma = useIdioma();
  const grupos = useGrupos();
  const [categoria, setCategoria] = useState("");
  const [categoriaNombre, setCategoriaNombre] = useState("");
  const [categoriaCorta, setCategoriaCorta] = useState("");
  const [galaxia, setGalaxia] = useState("");
  const [galaxiaNombre, setGalaxiaNombre] = useState("");
  const [galaxiaCorta, setGalaxiaCorta] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const nueva = categoria === NUEVA;
  const galaxiaNueva = nueva && galaxia === NUEVA;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const c = nueva ? categoriaCorta || suggestSlug(categoriaNombre) : categoria;
    const g = galaxiaNueva ? galaxiaCorta || suggestSlug(galaxiaNombre) : galaxia;
    const s = slug || suggestSlug(title);
    const check = (!categoria ? t.sinCategoria : !SLUG.test(c) ? t.categoriaMala : "")
      || (nueva ? (!galaxia ? t.sinGalaxia : !SLUG.test(g) ? t.galaxiaMala : "") : "")
      || checkLength(title, LIMITS.title, todos.foro.campos.pregunta, todos.foro.largo)
      || (!SLUG.test(s) ? t.temaMalo : "");
    setProblem(check);
    if (check) return;
    setBusy(true);
    try {
      const { topic } = await forumApi<Cycle>("topics", { method: "POST", body: {
        category: c, slug: s, title, description, lang: idioma,
        ...(nueva ? { category_name: categoriaNombre || null, galaxy: g } : {}),
        ...(galaxiaNueva ? { galaxy_name: galaxiaNombre || null } : {}),
      } });
      router.push(ruta(`${rutaDelTema(topic.slug)}#ciclo`));
    } catch (err) {
      setProblem(decir(err));
      setBusy(false);
    }
  }

  return (
    // El aviso habla de lo que se mandó: al corregir algo, se quita.
    <form className="forum-form" onSubmit={submit} onChange={() => setProblem("")} noValidate>
      <h3>{t.titulo}</h3>
      <p className="note">{t.nota}</p>
      <label htmlFor="r-categoria">{t.categoria}</label>
      <select id="r-categoria" value={categoria} disabled={!grupos} onChange={(e) => setCategoria(e.target.value)}>
        <option value="">{t.categoriaElige}</option>
        {grupos?.categorias.map((o) => <option key={o.slug} value={o.slug}>{o.nombre}</option>)}
        <option value={NUEVA}>{t.categoriaNueva}</option>
      </select>
      {nueva && (
        <>
          <label htmlFor="r-categoria-nombre">{t.categoriaNombre}</label>
          <input id="r-categoria-nombre" value={categoriaNombre} placeholder={t.categoriaEjemplo}
                 onChange={(e) => setCategoriaNombre(e.target.value)} />
          <label htmlFor="r-categoria-slug">{t.categoriaCorta}</label>
          <input id="r-categoria-slug" value={categoriaCorta} placeholder={suggestSlug(categoriaNombre) || t.categoriaCortaEjemplo}
                 onChange={(e) => setCategoriaCorta(e.target.value)} />
          <label htmlFor="r-galaxia">{t.galaxia}</label>
          <select id="r-galaxia" value={galaxia} onChange={(e) => setGalaxia(e.target.value)}>
            <option value="">{t.galaxiaElige}</option>
            {grupos?.galaxias.map((o) => <option key={o.slug} value={o.slug}>{o.nombre}</option>)}
            <option value={NUEVA}>{t.galaxiaNueva}</option>
          </select>
        </>
      )}
      {galaxiaNueva && (
        <>
          <label htmlFor="r-galaxia-nombre">{t.galaxiaNombre}</label>
          <input id="r-galaxia-nombre" value={galaxiaNombre} placeholder={t.galaxiaEjemplo}
                 onChange={(e) => setGalaxiaNombre(e.target.value)} />
          <label htmlFor="r-galaxia-slug">{t.galaxiaCorta}</label>
          <input id="r-galaxia-slug" value={galaxiaCorta} placeholder={suggestSlug(galaxiaNombre) || t.galaxiaCortaEjemplo}
                 onChange={(e) => setGalaxiaCorta(e.target.value)} />
        </>
      )}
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
  const alQuitar = useTextos().confirmar.moderador;
  const decir = useDecir();
  const [address, setAddress] = useState("");
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false); // mientras va la solicitud no se manda otra

  /** Quitar a alguien de moderación pregunta antes. */
  async function quitar(who: string) {
    if (await confirmar({ accion: t.quitar, texto: alQuitar })) await change("fan", who);
  }

  async function change(role: "moderator" | "fan", who = address) {
    if (busy) return;
    setProblem("");
    setBusy(true);
    try {
      await forumApi("team", { method: "POST", body: { address: who.trim(), role, reason } });
      setAddress("");
      onChange();
    } catch (err) {
      setProblem(decir(err));
    } finally {
      setBusy(false);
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
      <button type="submit" disabled={busy}>{t.boton}</button>
      {team.filter((m) => m.role === "moderator").map((m) => (
        <p key={m.address}>
          <code>{short(m.address)}</code>{" "}
          <button type="button" className="link-button" disabled={busy} onClick={() => void quitar(m.address)}>
            {t.quitar}<span className="sr-only"> ({m.address})</span>
          </button>
        </p>
      ))}
    </form>
  );
}

/** Cambia por uno al azar un apodo ofensivo o que suplanta a alguien (docs/CUENTA.md). */
function NicknameForm({ onChange }: { onChange: () => void }) {
  const todos = useTextos();
  const t = todos.cuenta.apodo.equipo;
  const p = todos.moderacion.pausa;
  const decir = useDecir();
  const [address, setAddress] = useState("");
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false); // mientras va la solicitud no se manda otra

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setDone("");
    const check = checkLength(reason, LIMITS.reason, todos.foro.campos.motivo, todos.foro.largo);
    setProblem(check);
    if (check) return;
    // Borra el apodo que alguien eligió: pregunta antes.
    if (!(await confirmar({ accion: t.boton, texto: todos.confirmar.apodoDelEquipo }))) return;
    setBusy(true);
    try {
      const { nickname } = await forumApi<{ nickname: string }>("moderation/nickname", {
        method: "POST", body: { address: address.trim(), reason },
      });
      setDone(t.listo(nickname));
      setAddress("");
      onChange();
    } catch (err) {
      setProblem(decir(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="forum-form" onSubmit={submit}>
      <h3>{t.titulo}</h3>
      <label htmlFor="nick-wallet">{p.wallet}</label>
      <input id="nick-wallet" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="r…" />
      <label htmlFor="nick-reason">{p.motivo}</label>
      <input id="nick-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <button type="submit" disabled={busy}>{t.boton}</button>
      <p role="status" className="note">{done}</p>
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
  const [busy, setBusy] = useState(false); // mientras va la solicitud no se manda otra

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const check = checkLength(reason, LIMITS.reason, todos.foro.campos.motivo, todos.foro.largo);
    setProblem(check);
    if (check) return;
    const until = days > 0 ? new Date(Date.now() + days * 86_400_000).toISOString() : null;
    setBusy(true);
    try {
      await forumApi("timeouts", { method: "POST", body: { address: address.trim(), until, reason } });
      setDone(days > 0 ? t.pausada(days) : t.quitada);
      onChange();
    } catch (err) {
      setProblem(decir(err));
    } finally {
      setBusy(false);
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
      <button type="submit" disabled={busy}>{t.guardar}</button>
    </form>
  );
}
