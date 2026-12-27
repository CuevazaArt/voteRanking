"use client";
import { useEffect, useRef, useState } from "react";
import { rutaDelCaso, type MiEstado } from "@/lib/cleanCount";
import { forumApi } from "@/lib/forumApi";
import { rutaDelTema } from "@/lib/rutas";
import { rejectionText } from "@/lib/vote";
import { SelloKeenEye } from "./DibujosDeCleanCount";
import { Enlace, useDecir, useIdioma, useTextos } from "./Idioma";
import { Dia, Invitacion } from "./PiezasDeCleanCount";
import { useWallet } from "./WalletProvider";

/** Lo de la propia cuenta en Clean Count. null: apagado, sin sesión o todavía no llega. */
function useMiEstado(): { mio: MiEstado | null; problema: string; enciende: boolean } {
  const { cleanCount, member } = useWallet();
  const idioma = useIdioma();
  const decir = useDecir();
  const [mio, setMio] = useState<MiEstado | null>(null);
  const [problema, setProblema] = useState("");
  const quien = cleanCount ? member?.address : undefined;
  useEffect(() => {
    setMio(null);
    setProblema("");
    if (!quien) return;
    let vivo = true;
    forumApi<MiEstado | { enabled: false }>(`account/standing?lang=${idioma}`)
      .then((d) => vivo && d.enabled && setMio(d))
      .catch((err) => vivo && setProblema(decir(err)));
    return () => { vivo = false; };
  }, [quien, idioma, decir]);
  return { mio, problema, enciende: Boolean(quien) };
}

/**
 * "Your standing", en Trove (docs/CLEAN_COUNT.md): cómo va su cuenta, qué votos
 * no contaron y por qué, cómo se cuida el conteo y en qué acabaron sus señales.
 * Sin puntaje: todos los votos pesan igual. Va cerrada, salvo que tenga aviso.
 */
export default function EstadoDeCuenta() {
  const todos = useTextos();
  const t = todos.limpio.cuenta;
  const { member } = useWallet();
  const { mio, problema, enciende } = useMiEstado();
  const caja = useRef<HTMLDetailsElement>(null);
  const sancion = member?.sanction?.status;
  const avisada = Boolean(sancion);
  useEffect(() => {
    if (!enciende || !caja.current) return;
    if (avisada) caja.current.open = true;
    if (location.hash === "#standing") {
      caja.current.open = true;
      caja.current.scrollIntoView({ block: "start" });
    }
  }, [enciende, avisada]);
  if (!enciende) return null;
  const resumen = !mio ? "" : sancion ? "" : t.bien;
  return (
    <details id="standing" className="card standing" ref={caja}>
      <summary><h2>{t.titulo}</h2>{resumen && <span className="standing-bien">{resumen}</span>}</summary>
      <p className="my-meta">{t.solo}</p>
      {sancion === "banned" ? <p className="sanction-notice" role="status">{todos.foro.estado.expulsada}</p> : <Invitacion enTrove />}
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      {!mio ? !problema && <p className="note" aria-live="polite">{t.cargando}</p> : (
        <>
          <p>{mio.votes.counted ? t.cuentan(mio.votes.counted) : t.sinVotos} {t.igual}</p>
          {mio.votes.not_counted.length > 0 && (
            <>
              <h3>{t.noCuentan}</h3>
              <ul>
                {mio.votes.not_counted.map((v) => (
                  <li key={v.reason ?? ""}>{todos.comun.votos(v.votes)}: {rejectionText(v.reason, todos.voto.rechazos)}</li>
                ))}
              </ul>
            </>
          )}
          <h3>{t.guia.titulo}</h3>
          <ul>{t.guia.puntos.map((p) => <li key={p}>{p}</li>)}</ul>
          <h3>{t.senales}</h3>
          {mio.signals.length === 0 ? <p>{t.sinSenales}</p> : (
            <ul className="mis-senales">
              {mio.signals.map((s) => (
                <li key={`${s.topic}-${s.created_at}`} data-estado={s.status}>
                  <Enlace href={rutaDelTema(s.topic)}>{s.title}</Enlace>
                  <span className="my-meta">{todos.limpio.senal.opciones[s.kind]}{todos.comun.punto}<Dia iso={s.created_at} /></span>
                  <span>{t.estado[s.status]} {s.case_id !== null && <Enlace href={rutaDelCaso(s.case_id)}>{t.verCaso}</Enlace>}</span>
                </li>
              ))}
            </ul>
          )}
          {!mio.allowance.why && <p className="note">{todos.limpio.senal.quedan(mio.allowance.left, mio.allowance.per_week)}</p>}
        </>
      )}
    </details>
  );
}

/** El sello Keen Eye, en la pestaña de trofeos: uno por temporada, sin puntos ni votos. */
export function SellosKeenEye() {
  const t = useTextos().limpio.sello;
  const { mio } = useMiEstado();
  if (!mio?.seals.length) return null;
  return (
    <section className="card" aria-labelledby="keen-eye-titulo">
      <h2 id="keen-eye-titulo">{t.titulo}</h2>
      <p>{t.regla}</p>
      <ul className="sellos-temporada">
        {mio.seals.map((s) => (
          <li key={s.earned_at}>
            <SelloKeenEye size={92} nombre={t.dibujo} />
            <div><h3>{t.temporada(s.season)}</h3><p className="note"><Dia iso={s.earned_at} /></p><p>{t.que}</p></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
