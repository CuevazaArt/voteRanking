"use client";
import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { confirmar } from "@/lib/confirmar";
import { can } from "@/lib/forum";
import { forumApi } from "@/lib/forumApi";
import {
  accionesDe, enlaceDeInvitacion, parte, rutaDeAgente, semaforo,
  type AccionDeAgente, type AgenteDelEquipo, type EquipoDeLiga, type Senales,
} from "@/lib/liga";
import { escribirNumero } from "@/lib/numeros";
import { ForumDoor, useForum } from "./ForumSession";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import { useDecirDeLiga } from "./MiAgente";
import { ConFechas } from "./PiezasDeCleanCount";

// El panel del fundador (docs/LIGA_DE_AGENTES.md): abrir la temporada, invitar, cuidar los
// textos y leer las señales que adoptó. Nada pasa solo: cada paso lo da un admin.
export default function EquipoDeLaLiga() {
  const t = useTextos().liga.equipo;
  const decir = useDecirDeLiga();
  const { member } = useForum();
  const admin = can(member, "admin");
  const [vista, setVista] = useState<EquipoDeLiga | null>(null);
  const [problema, setProblema] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const lee = useCallback(async () => {
    try {
      setVista(await forumApi<EquipoDeLiga>("league/team"));
      setProblema("");
    } catch (err) {
      setProblema(decir(err));
    }
  }, [decir]);
  useEffect(() => {
    if (admin) void lee();
    else setVista(null);
  }, [admin, lee]);

  /** Un paso del panel. Devuelve lo que contestó el servidor, o null si no se pudo. */
  const da = useCallback(async <T,>(ruta: string, body?: unknown): Promise<T | null> => {
    setOcupado(true);
    setProblema("");
    try {
      const r = await forumApi<T>(ruta, { method: "POST", body });
      await lee();
      return r;
    } catch (err) {
      setProblema(decir(err));
      return null;
    } finally {
      setOcupado(false);
    }
  }, [lee, decir]);

  if (!admin) return <><p className="lead">{t.soloAdmin}</p><ForumDoor para="equipo" /></>;
  return (
    <>
      <ForumDoor para="equipo" />
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      {vista && (
        <>
          {vista.edition?.state !== "open" && vista.closes_at && (
            <section className="card">
              <h2>{t.abrir.titulo}</h2>
              <p>{t.abrir.lugares(vista.seats)} <ConFechas frase={t.abrir.texto} fecha={vista.closes_at} /></p>
              <button type="button" disabled={ocupado} onClick={async () => { if (await confirmar({ accion: t.abrir.boton, texto: t.abrir.confirma })) void da("league/team/open"); }}>{t.abrir.boton}</button>
            </section>
          )}
          {vista.edition && (
            <>
              {vista.signals && <Tablero s={vista.signals} agentes={vista.agents} ocupado={ocupado}
                                         leer={vista.edition.state === "open" ? () => void da("league/team/origins") : null} />}
              {vista.edition.state === "open" && <Invitaciones vista={vista} da={da} ocupado={ocupado} />}
              <section aria-labelledby="equipo-agentes">
                <h2 id="equipo-agentes">{t.agentes.titulo}</h2>
                {vista.agents.map((a) => <Ficha key={a.id} a={a} abierta={vista.edition?.state === "open"} da={da} ocupado={ocupado} />)}
              </section>
            </>
          )}
        </>
      )}
    </>
  );
}

type Paso = <T, >(ruta: string, body?: unknown) => Promise<T | null>;

/** Una señal: qué mide, cuánto va y, si tiene número adoptado, si toca seguir o parar. */
function Senal({ titulo, que, va, children }: { titulo: string; que: string; va?: ReturnType<typeof semaforo>; children: ReactNode }) {
  const t = useTextos().liga.equipo.senales;
  return (
    <li className="card liga-senal" data-va={va ?? undefined}>
      <h3>{titulo}</h3>
      <div className="liga-valor">{children}{va && <span className="liga-va">{t[va]}</span>}</div>
      <p className="note">{que}</p>
    </li>
  );
}

function Tablero({ s, agentes, ocupado, leer }: { s: Senales; agentes: AgenteDelEquipo[]; ocupado: boolean; leer: (() => void) | null }) {
  const todos = useTextos();
  const liga = todos.liga;
  const t = liga.equipo.senales;
  const v = liga.equipo.telemetria;
  const n = todos.comun.numero;
  const decimal = (x: number) => escribirNumero(x, todos.localidad, { maximumFractionDigits: 1 });
  const nombre = (id: number) => agentes.find((a) => a.id === id)?.agent_name ?? liga.agentes.sinNombre(id);
  const coincide = (c: { topics: number; same: number }) => t.nuevo.valor(c.same, c.topics);
  const panel = s.same_first.panel;
  const vivos = agentes.filter((a) => !a.removed).length;
  const sinLeer = agentes.filter((a) => !a.origins_read).length;
  const puestos = s.picked_by.agent + s.picked_by.owner + s.picked_by.unsaid;
  return (
    <>
      <section aria-labelledby="senales-titulo">
        <h2 id="senales-titulo">{t.titulo}</h2>
        <p className="note">{t.nota}</p>
        <ul className="liga-senales">
          <Senal titulo={t.duenos.titulo} que={t.duenos.que} va={semaforo(s.owners, 50, 25)}><strong>{t.duenos.valor(s.owners)}</strong></Senal>
          <Senal titulo={t.interes.titulo} que={`${t.interes.que(s.interest.days)} ${t.interes.liga(s.interest.league, s.interest.visitors)}`}
                 va={semaforo(s.interest.panel > 0 ? parte(s.interest.panel, s.interest.topics) : null, 0.25, 0.1)}>
            {s.interest.panel > 0 ? <strong>{t.interes.valor(s.interest.panel, s.interest.topics)}</strong> : <span>{t.pocos}</span>}
          </Senal>
          <Senal titulo={t.nuevo.titulo} que={t.nuevo.que} va={semaforo(parte(panel.same, panel.topics), 0.8, 0.8, true)}>
            {panel.topics > 0 ? <strong>{coincide(panel)}</strong> : <span>{t.pocos}</span>}
            {panel.topics > 0 && <span className="note">{t.nuevo.partes(coincide(s.same_first.panel_agent), coincide(s.same_first.panel_owner))}</span>}
            {s.same_first.fans.topics > 0 && <span className="note">{t.nuevo.fans(coincide(s.same_first.fans))}</span>}
          </Senal>
          <Senal titulo={t.origen.titulo} que={t.origen.que}>
            {s.origins.groups.length === 0 ? <span>{s.origins.read > 0 ? t.origen.ninguno : t.pocos}</span> : (
              <ul>{s.origins.groups.map((g) => <li key={g.join("-")}><strong>{t.origen.grupo(g.length, vivos)}</strong>: {g.map(nombre).join(", ")}</li>)}</ul>
            )}
            {sinLeer > 0 && <span className="note">{t.origen.faltan(sinLeer)}</span>}
            {sinLeer > 0 && leer && <button type="button" className="secondary" disabled={ocupado} onClick={leer}>{t.origen.leer}</button>}
          </Senal>
          <Senal titulo={t.parecidos.titulo} que={t.parecidos.que}>
            {s.alike.length === 0 ? <span>{t.pocos}</span> : (
              <ul>{s.alike.map((p) => (
                <li key={p.agents.join("-")}><strong>{p.agents.map(nombre).join(" · ")}</strong>: {t.parecidos.linea(p.same, p.topics, decimal(p.expected))}</li>
              ))}</ul>
            )}
          </Senal>
          <Senal titulo={t.equipo.titulo} que={t.equipo.que}><strong>{t.equipo.valor(s.team.actions_week, s.team.reports_week)}</strong></Senal>
        </ul>
      </section>

      <section className="card" aria-labelledby="telemetria-titulo">
        <h2 id="telemetria-titulo">{v.titulo}</h2>
        <ul>
          <li>{v.participan(s.participation.voted, vivos, s.participation.last_week)}</li>
          {s.participation.voted > 0 && <li>{v.temas(decimal(s.participation.topics_per_agent))}</li>}
          <li>{v.cambios(s.participation.moves)}</li>
          {s.opening.topics > 0 && s.opening.fastest !== null && s.opening.middle !== null && s.opening.slowest !== null
            && <li>{v.tiempo(decimal(s.opening.fastest), decimal(s.opening.middle), decimal(s.opening.slowest))}</li>}
          {s.following.votes > 0 && <li>{v.siguen(s.following.to_leader, s.following.votes, decimal(s.following.expected))}</li>}
        </ul>
        {puestos > 0 && (
          <>
            <h3>{v.eligio}</h3>
            <dl className="liga-eligio">
              {(["agent", "owner", "unsaid"] as const).map((k) => (
                <div key={k} style={{ "--parte": s.picked_by[k] / puestos } as CSSProperties} data-de={k}>
                  <dt>{liga.marcas[k]}</dt><dd>{n(s.picked_by[k])}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </section>
    </>
  );
}

function Invitaciones({ vista, da, ocupado }: { vista: EquipoDeLiga; da: Paso; ocupado: boolean }) {
  const t = useTextos().liga.equipo.invitaciones;
  const preguntas = useTextos().confirmar;
  const idioma = useIdioma();
  const [cuantas, setCuantas] = useState("5");
  const [enlaces, setEnlaces] = useState<string[]>([]);

  async function crea() {
    const r = await da<{ codes: string[] }>("league/team/invitations", { count: Number(cuantas) });
    if (r) setEnlaces(r.codes.map((c) => enlaceDeInvitacion(window.location.origin, idioma, c)));
  }
  return (
    <section className="card" aria-labelledby="invitaciones-titulo">
      <h2 id="invitaciones-titulo">{t.titulo}</h2>
      <form className="forum-form" onSubmit={(e) => { e.preventDefault(); void crea(); }}>
        <label htmlFor="liga-cuantas">{t.cuantas}</label>
        <input id="liga-cuantas" type="number" min={1} max={50} required value={cuantas} onChange={(e) => setCuantas(e.target.value)} />
        <button type="submit" disabled={ocupado}>{t.crear}</button>
        {enlaces.length > 0 && (
          <>
            <label htmlFor="liga-enlaces">{t.unaVez}</label>
            <textarea id="liga-enlaces" readOnly rows={Math.min(8, enlaces.length + 1)} value={enlaces.join("\n")} />
          </>
        )}
      </form>
      <ul className="queue">
        {vista.invitations.map((i) => (
          <li key={i.id} className="queue-item">
            <strong>{t.linea(i.id)}</strong> {t.estados[i.state]}{i.agent_name && `: ${i.agent_name}`}{" "}
            {i.state === "waiting" && (
              <>
                <span className="note"><ConFechas frase={t.vence} fecha={i.expires_at} /></span>{" "}
                <button type="button" className="link-button" disabled={ocupado} onClick={async () => {
                  // La acción ya se llama "cancelar": el botón que no hace nada dice otra cosa.
                  if (await confirmar({ ...preguntas.invitacion, quedarse: preguntas.conservar })) void da(`league/team/invitations/${i.id}/revoke`);
                }}>
                  {t.cancelar}<span className="sr-only"> ({t.linea(i.id)})</span>
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

const corta = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

function Ficha({ a, abierta, da, ocupado }: { a: AgenteDelEquipo; abierta: boolean; da: Paso; ocupado: boolean }) {
  const todos = useTextos();
  const t = todos.liga.equipo.agentes;
  const [motivo, setMotivo] = useState("");
  const avisos = Object.entries(a.reports);

  async function hace(accion: AccionDeAgente) {
    if (accion === "remove" && !(await confirmar({ accion: t.acciones.remove, texto: t.sacarConfirma }))) return;
    if (await da(`league/team/agents/${a.id}`, { action: accion, reason: motivo.trim() })) setMotivo("");
  }
  return (
    <details className="card liga-ficha" open={avisos.length > 0}>
      <summary>
        {a.agent_name ?? todos.liga.agentes.sinNombre(a.id)}
        {a.removed && <span className="kind">{t.fuera}</span>}
        {a.hidden && <span className="kind">{t.textoOculto}</span>}
        {avisos.length > 0 && <span className="kind">{t.avisos}: {todos.comun.numero(avisos.reduce((n, [, v]) => n + v, 0))}</span>}
      </summary>
      {a.character && <blockquote>{a.character}</blockquote>}
      {a.runs_on && <p className="note">{todos.liga.agentes.corre(a.runs_on)}</p>}
      <p className="note">{t.wallet} <code>{corta(a.address)}</code>{a.owner_address && <> · {t.dueno} <code>{corta(a.owner_address)}</code></>}</p>
      {avisos.length > 0 && <p>{avisos.map(([r, n]) => `${(todos.foro.motivos as Record<string, string>)[r] ?? r} (${n})`).join(", ")}</p>}
      {!a.removed && <p><Enlace href={rutaDeAgente(a.id)}>{todos.liga.agentes.ver(a.agent_name ?? todos.liga.agentes.sinNombre(a.id))}</Enlace></p>}
      <div className="forum-form">
        <label htmlFor={`motivo-${a.id}`}>{t.motivo}</label>
        <input id={`motivo-${a.id}`} value={motivo} maxLength={300} onChange={(e) => setMotivo(e.target.value)} />
        <p className="my-actions">
          {accionesDe(a, abierta).map((k) => (
            <button key={k} type="button" className="secondary" disabled={ocupado} onClick={() => void hace(k)}>{t.acciones[k]}</button>
          ))}
        </p>
      </div>
    </details>
  );
}
