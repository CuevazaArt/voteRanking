"use client";
import { useCallback, useEffect, useState } from "react";
import {
  MANAS, motivosDe, pasosDe, rutaDelCaso, type CasoDelEquipo, type CasosDelEquipo as Vista, type Mana, type Paso, type SenalesDeFans,
} from "@/lib/cleanCount";
import { confirmar } from "@/lib/confirmar";
import { checkLength, LIMITS } from "@/lib/forum";
import { forumApi } from "@/lib/forumApi";
import { rutaDelTema } from "@/lib/rutas";
import { formatXrp } from "@/lib/vote";
import { Enlace, useDecir, useIdioma, useTextos } from "./Idioma";
import { ConFechas } from "./PiezasDeCleanCount";
import Rico from "./Rico";

const corta = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

/** La decisión del lector para cada paso del panel (POST sanctions/cases/:n). */
const ACCION: Record<Paso, string> = { unVoto: "one_vote", expulsar: "ban", publicar: "publish", error: "mistake" };

// Los casos de Clean Count en la moderación (docs/CLEAN_COUNT.md). Aquí nada
// pasa solo: cada paso lo da el admin, con su confirmación. El moderador los lee.
export default function CasosDelEquipo({ vista, admin, conNumero, onChange }: {
  vista: Vista | undefined; admin: boolean;
  /** ¿Ya está en el servidor desde cuántas wallets se arma un grupo? */
  conNumero: boolean;
  onChange(): Promise<void>;
}) {
  const t = useTextos().limpio.equipo;
  if (!vista?.enabled) return null;
  return (
    <div className="casos-equipo">
      <h3>{t.titulo}</h3>
      <p className="note"><ConFechas frase={t.nota} fecha={vista.season_ends_at} /></p>
      {!conNumero && <p className="note"><strong>{t.sinNumero}</strong></p>}
      {vista.cases.length === 0 ? <p className="note">{t.vacio}</p> : (
        <ol className="queue">{vista.cases.map((c) => <Caso key={c.id} c={c} admin={admin} onChange={onChange} />)}</ol>
      )}
    </div>
  );
}

function Caso({ c, admin, onChange }: { c: CasoDelEquipo; admin: boolean; onChange(): Promise<void> }) {
  const todos = useTextos();
  const t = todos.limpio.equipo;
  const decir = useDecir();
  const [motivo, setMotivo] = useState("");
  const [mana, setMana] = useState<Mana>(MANAS[0]);
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState("");
  const [hecho, setHecho] = useState("");
  const pasos = pasosDe(c);
  const n = todos.comun.numero;
  const confirma: Record<Paso, string> = {
    unVoto: t.unVotoConfirma, expulsar: t.expulsarConfirma, publicar: t.publicarConfirma, error: t.errorConfirma,
  };
  /** En la hoja que pregunta, el botón que sí lo hace dice lo mismo que el que se tocó. */
  const letrero: Record<Paso, string> = { unVoto: t.unVoto, expulsar: t.expulsar, publicar: t.publicar, error: t.error };

  async function da(paso: Paso) {
    setHecho("");
    const mal = paso === "publicar" ? "" : checkLength(motivo.trim(), LIMITS.reason, todos.foro.campos.motivo, todos.foro.largo);
    setProblema(mal);
    if (mal || !(await confirmar({ accion: letrero[paso], texto: confirma[paso] }))) return;
    setOcupado(true);
    try {
      await forumApi(`sanctions/cases/${c.id}`, { method: "POST", body: {
        action: ACCION[paso], reason: paso === "publicar" ? "" : motivo.trim(), trick: paso === "publicar" ? mana : "",
      } });
      setMotivo("");
      setHecho(t.hecho);
      await onChange();
    } catch (err) {
      setProblema(decir(err));
    } finally {
      setOcupado(false);
    }
  }

  const fechas = [[t.invitado, c.opened_at], [t.unVotoDesde, c.one_vote_at], [t.fueraDesde, c.banned_at], [t.publicoDesde, c.published_at]] as const;
  return (
    <li className="queue-item">
      <p>
        <strong>{c.funder
          ? <Rico frase={t.grupo(c.wallets)} con={{ fondeo: <code>{corta(c.funder)}</code> }} />
          : t.grupoSinOrigen(c.wallets)}</strong>
      </p>
      <p className="note">{c.addresses.map(corta).join(", ")}</p>
      <ul className="casos-hechos">
        {fechas.map(([frase, iso]) => iso && <li key={frase}><ConFechas frase={frase} fecha={iso} /></li>)}
        {!c.banned_at && <li data-alerta={c.again > 0 || undefined}>{t.repite(c.again)}</li>}
        {c.newcomers.length > 0 && <li data-alerta="true">{t.nuevas(c.newcomers.length)} <span className="note">{c.newcomers.map(corta).join(", ")}</span></li>}
        <li>{t.cuentan(c.counted)}</li>
        {c.boosts > 0 && <li>{t.empujones(c.boosts, formatXrp(c.boost_drops, todos.localidad))}</li>}
      </ul>
      {c.topics.length > 0 && (
        <ul className="clean-temas">
          {c.topics.map((r) => (
            <li key={r.topic}><Enlace href={rutaDelTema(r.topic)}>{r.title}</Enlace> <span>{r.candidates.map((x) => `${x.name} (${n(x.votes)})`).join(", ")}</span></li>
          ))}
        </ul>
      )}
      {c.published_at && <p><Enlace href={rutaDelCaso(c.id)}>{todos.limpio.casos.ver}</Enlace></p>}
      {admin && (
        <div className="forum-form inline-form">
          {pasos.includes("publicar") && (
            <>
              <label htmlFor={`mana-${c.id}`}>{t.mana}</label>
              <select id={`mana-${c.id}`} value={mana} onChange={(e) => setMana(e.target.value as Mana)}>
                {MANAS.map((m) => <option key={m} value={m}>{todos.limpio.manas[m].nombre}</option>)}
              </select>
              <div className="sheet-actions"><button type="button" className="danger" disabled={ocupado} onClick={() => void da("publicar")}>{t.publicar}</button></div>
            </>
          )}
          <label htmlFor={`caso-${c.id}`}>{t.motivo}</label>
          <input id={`caso-${c.id}`} maxLength={500} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          <div className="sheet-actions">
            {pasos.includes("unVoto") && <button type="button" disabled={ocupado} onClick={() => void da("unVoto")}>{t.unVoto}</button>}
            {pasos.includes("expulsar") && <button type="button" className="danger" disabled={ocupado} onClick={() => void da("expulsar")}>{t.expulsar}</button>}
            <button type="button" className="secondary" disabled={ocupado} onClick={() => void da("error")}>{t.error}</button>
          </div>
        </div>
      )}
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      {hecho && <p role="status">{hecho}</p>}
    </li>
  );
}

/** Los temas que los fans señalaron: cuántas personas y qué vieron, nunca quiénes. */
export function SenalesDeLosFans() {
  const todos = useTextos();
  const t = todos.limpio.equipo;
  const idioma = useIdioma();
  const decir = useDecir();
  const [vista, setVista] = useState<SenalesDeFans | null>(null);
  const [problema, setProblema] = useState("");
  const cargar = useCallback(async () => {
    try {
      setVista(await forumApi<SenalesDeFans>(`moderation/clean-signals?lang=${idioma}`));
    } catch (err) {
      setProblema(decir(err));
    }
  }, [idioma, decir]);
  useEffect(() => { void cargar(); }, [cargar]);

  async function noProbada(topic: string) {
    setProblema("");
    try {
      await forumApi("moderation/clean-signals", { method: "POST", body: { topic } });
      await cargar();
    } catch (err) {
      setProblema(decir(err));
    }
  }

  return (
    <section className="card" aria-labelledby="senales-fans-titulo">
      <h2 id="senales-fans-titulo">{t.senales}</h2>
      <p className="note">{t.senalesNota}</p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      {vista === null ? !problema && <p className="note">{todos.comun.cargando}</p> : vista.topics.length === 0 ? (
        <p className="note">{t.senalesVacio}</p>
      ) : (
        <ol className="queue">
          {vista.topics.map((s) => (
            <li key={s.topic} className="queue-item">
              <p><Enlace href={rutaDelTema(s.topic)}>{s.title}</Enlace>{todos.comun.punto}<strong>{t.avisaron(s.people)}</strong></p>
              <ul className="casos-hechos">
                {motivosDe(s.kinds).map(([m, cuantas]) => <li key={m}>{todos.limpio.senal.opciones[m]} ({todos.comun.numero(cuantas)})</li>)}
              </ul>
              <button type="button" className="secondary" onClick={() => void noProbada(s.topic)}>
                {t.noProbada}<span className="sr-only"> ({s.title})</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
