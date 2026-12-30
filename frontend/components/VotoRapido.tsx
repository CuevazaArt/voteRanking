"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { fetchTopics, type TopicSummary } from "@/lib/api";
import { displayName, pretty } from "@/lib/explorer";
import { frentePrimero } from "@/lib/frente";
import { abrirHoja, cerrarHoja, type HojaDeLaBarra } from "@/lib/hojaDeLaBarra";
import type { Mesa } from "@/lib/mesa";
import { coloresDeTema } from "@/lib/palette";
import { pedirMesa, type MesaPedida } from "@/lib/pedirMesa";
import { rutaDelTema } from "@/lib/rutas";
import { anotarToque, olvidarUltimo, ultimo } from "@/lib/ultimo";
import Hoja from "./Hoja";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import { useVotar } from "./useVotar";
import { useVotados } from "./useVotados";
import VoteSheet from "./VoteSheet";
import { useWallet } from "./WalletProvider";

// Votar desde la barra, en cualquier página (docs/ACCESO_RAPIDO.md). Es la misma
// hoja del voto que abre la página de un tema (VoteSheet), con el candidato ya
// puesto. Si todavía no hay candidato, primero se elige uno; si no hay tema,
// primero el tema.

type HojaDelVoto = Extract<HojaDeLaBarra, { cual: "voto" }>;
/** Lo que tarda en llegar casi nunca se ve: antes de esto no se enseña que está cargando. */
const PACIENCIA = 250;

export default function VotoRapido({ hoja }: { hoja: HojaDelVoto }) {
  const todos = useTextos();
  const t = todos.acceso.elegir;
  const idioma = useIdioma();
  const practica = Boolean(useWallet().connector.practice);
  const [intento, setIntento] = useState(0);
  const [mesa, setMesa] = useState<MesaPedida | null>(null);
  const [seEspera, setSeEspera] = useState(false);
  const { topic } = hoja;
  useEffect(() => {
    let vivo = true;
    setMesa(null);
    setSeEspera(false);
    const reloj = setTimeout(() => { if (vivo) setSeEspera(true); }, PACIENCIA);
    void pedirMesa(topic, idioma, { punto: todos.comun.punto, principal: todos.topic.main }, practica).then((m) => {
      if (!vivo) return;
      clearTimeout(reloj);
      // Lo cargado ya no se puede votar: la barra deja de ofrecerlo.
      if (m === "cerrado" && ultimo()?.topic === topic) olvidarUltimo();
      setMesa(m);
    });
    return () => { vivo = false; clearTimeout(reloj); };
  }, [topic, idioma, practica, intento, todos]);

  const cerrar = () => cerrarHoja(hoja);
  if (mesa && typeof mesa === "object") return <EnLaMesa key={topic} mesa={mesa} hoja={hoja} />;
  if (!mesa && !seEspera) return null;
  const titulo = ultimo()?.topic === topic ? ultimo()!.title : null;
  return (
    <Hoja titulo={mesa === "cerrado" ? t.cerrado : t.titulo} bajo={titulo} onClose={cerrar}>
      {mesa === null && <p className="waiting" role="status">{t.cargando}</p>}
      {mesa === "falla" && (
        <>
          <p className="sheet-error" role="alert" data-suena="error">{t.falla}</p>
          <div className="sheet-actions">
            <button type="button" onClick={() => setIntento((n) => n + 1)}>{t.otraVez}</button>
            <Enlace href={rutaDelTema(topic)} className="button-link secondary" onClick={cerrar}>{t.abrir}</Enlace>
          </div>
        </>
      )}
      {mesa === "cerrado" && (
        <div className="sheet-actions">
          <button type="button" onClick={() => abrirHoja({ cual: "temas" })}>{t.otro}</button>
        </div>
      )}
    </Hoja>
  );
}

function EnLaMesa({ mesa, hoja }: { mesa: Mesa; hoja: HojaDelVoto }) {
  const todos = useTextos();
  const t = todos.acceso.elegir;
  const idioma = useIdioma();
  const { shown, status, paraLaHoja } = useVotar(mesa);
  const { galaxy, topic, title, rows } = mesa;
  const colores = useMemo(() => coloresDeTema(rows.map((r) => r.candidate)), [rows]);
  const [candidate, setCandidate] = useState<string | null>(hoja.candidate && rows.some((r) => r.candidate === hoja.candidate) ? hoja.candidate : null);
  // Al volver a la lista, la hoja del voto se cierra, pero la barra no.
  const cambiando = useRef(false);

  // Votar desde aquí también es tocarlo: queda cargado.
  useEffect(() => {
    const row = rows.find((r) => r.candidate === candidate);
    anotarToque({ galaxy, topic, title, lang: idioma, ...(row && { candidate: row.candidate, name: displayName(row) }) });
  }, [galaxy, topic, title, rows, candidate, idioma]);

  const cerrar = () => cerrarHoja(hoja);
  return (
    <>
      <VoteSheet
        season={mesa.season} seasonEndsAt={mesa.seasonEndsAt}
        row={shown.find((r) => r.candidate === candidate) ?? null} rows={shown} galaxy={galaxy} topic={topic} title={title}
        {...paraLaHoja} projectAccount={mesa.projectAccount} cooldownSeconds={mesa.cooldownSeconds}
        siguientes={mesa.invitaciones} colores={colores}
        alCambiar={() => { cambiando.current = true; setCandidate(null); }}
        onClose={() => {
          if (cambiando.current) cambiando.current = false;
          else cerrar();
        }}
      />
      {!candidate && (
        <Hoja titulo={t.titulo} bajo={title} onClose={() => { if (!cambiando.current) cerrar(); }}>
          <ul className="elegir-candidato">
            {shown.map((r) => {
              const mio = status.free_vote?.candidate === r.candidate; // un Empujón no es su voto
              return (
                <li key={r.candidate}>
                  <button type="button" className="secondary" onClick={() => setCandidate(r.candidate)}>
                    <PostuladoImagen slug={r.candidate} size={44} />
                    <span className="elegir-nombre">{displayName(r)}{mio && <span className="arena-mine">{t.tuVoto}</span>}</span>
                    {/* Con su unidad y sus miles, como en la mesa: un número suelto no dice de qué es. */}
                    <span className="elegir-votos">{todos.comun.votos(r.votes)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="sheet-actions">
            <Enlace href={rutaDelTema(topic)} className="link-button" onClick={cerrar}>{t.abrir}</Enlace>
            <button type="button" className="link-button" onClick={() => abrirHoja({ cual: "temas" })}>{t.otro}</button>
          </div>
        </Hoja>
      )}
    </>
  );
}

const A_LA_VISTA = 12;

/** Elegir en qué tema votar, de los abiertos donde todavía no vota: primero los del frente y luego los demás, del más movido al menos. */
export function ElegirTema({ hoja }: { hoja: HojaDeLaBarra }) {
  const todos = useTextos();
  const t = todos.acceso.temas;
  const idioma = useIdioma();
  const votados = useVotados();
  const [temas, setTemas] = useState<TopicSummary[] | "falla" | null>(null);
  const [intento, setIntento] = useState(0); // "Intentar de nuevo" vuelve a pedir los temas
  const practica = Boolean(useWallet().connector.practice);
  useEffect(() => {
    let vivo = true;
    void fetchTopics(idioma).then((l) => { if (vivo) setTemas(l.demo && !practica ? "falla" : l.data); });
    return () => { vivo = false; };
  }, [idioma, practica, intento]);
  const cerrar = () => cerrarHoja(hoja);
  const abiertos = Array.isArray(temas) ? temas.filter((r) => r.season != null && !r.is_group && r.status !== "archived") : [];
  const faltan = abiertos.filter((r) => !votados?.has(r.topic));
  // Si ya votó en todos, se ofrecen igual: puede mover su voto.
  const { frente, resto } = frentePrimero(faltan.length ? faltan : abiertos, (r) => r.topic);
  const lista = [...frente, ...resto].slice(0, A_LA_VISTA);
  return (
    <Hoja titulo={t.titulo} onClose={cerrar}>
      {temas === null && <p className="waiting" role="status">{t.cargando}</p>}
      {temas === "falla" && (
        <>
          <p className="sheet-error" role="alert" data-suena="error">{t.falla}</p>
          <div className="sheet-actions">
            <button type="button" onClick={() => { setTemas(null); setIntento((n) => n + 1); }}>{todos.acceso.elegir.otraVez}</button>
          </div>
        </>
      )}
      {Array.isArray(temas) && !faltan.length && <p>{todos.permanencia.misVotos.faltan.completo}</p>}
      {lista.length > 0 && (
        <ul className="next-list">
          {lista.map((r) => (
            <li key={r.topic}>
              <button type="button" className="next-card" onClick={() => abrirHoja({ cual: "voto", topic: r.topic })}>
                <span className="next-title" lang={r.lang_of?.title}>{r.title ?? pretty(r.topic)}</span>
                <span className="next-why">
                  {r.galaxy_name ?? pretty(r.galaxy)}{todos.comun.punto}{r.votes > 0 ? todos.comun.votos(r.votes) : todos.permanencia.misVotos.faltan.primero}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p><Enlace href="/#topics" onClick={cerrar}>{t.todos}</Enlace></p>
    </Hoja>
  );
}
