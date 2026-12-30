"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { extracto } from "@/lib/comentarios";
import { ago, type ThreadKind } from "@/lib/forum";
import { forumApi } from "@/lib/forumApi";
import { buscarMios, leerTanda, quedan, type Busqueda, type MiComentario } from "@/lib/misComentarios";
import { direccionDeRespuesta } from "@/lib/respuestas";
import { SALA } from "@/lib/rutas";
import EsperaDeXaman from "./EsperaDeXaman";
import { useZonaLocal } from "./Fecha";
import { useForum } from "./ForumSession";
import Identidad from "./Identidad";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import Rico from "./Rico";
import { useTeContestaron } from "./useTeContestaron";
import { alPublicar } from "./Voces";
import { useAlAcercarse } from "./WalletProvider";

// La pestaña de comentarios de Trove (docs/ACCESO_RAPIDO.md): lo que le
// contestaron y lo que dijo en la Sala del jurado, cada cosa con el enlace a su
// lugar en la conversación. Decisión del 24 de diciembre de 2026: cada quien llega
// a sus comentarios y respuestas de la Sala del jurado. Todo sale de lo que el lector ya
// entrega; cómo se junta lo suyo está en lib/misComentarios.ts.

export default function MisComentarios() {
  const t = useTextos().trove.comentarios;
  const { member, ready } = useForum();
  const idioma = useIdioma();
  if (!ready) return <p className="note" aria-live="polite">{t.cargando}</p>;
  if (!member) return <Puerta />;
  return (
    <>
      <TeContestaron />
      <LoQueDije key={`${member.address}/${idioma}`} yo={member.address} />
    </>
  );
}

function Puerta() {
  const todos = useTextos();
  const { available, busy, error, signIn } = useForum();
  const acercarse = useAlAcercarse();
  if (!available) return <p className="note">{todos.foro.puerta.cerrado}</p>;
  return (
    <section className="card my-door">
      <p>{todos.trove.comentarios.sinWallet}</p>
      <p className="my-actions">
        <button type="button" disabled={busy} onClick={() => void signIn()} {...acercarse}>
          {busy ? todos.foro.puerta.entrando : todos.foro.puerta.entrar}
        </button>
        <EsperaDeXaman />
        <Enlace href={SALA}>{todos.trove.comentarios.ir}</Enlace>
      </p>
      {error && <p className="sheet-error" role="alert">{error}</p>}
    </section>
  );
}

/** Un mensaje con su lugar: de qué tema o hilo es, qué dice y cuándo se dijo. */
function Dicho({ de, titulo, tituloLang, texto, lang, cuando, arriba, abajo, alAbrir }: {
  de: { id: number; thread_id: number; kind: ThreadKind; topic: { slug: string } | null };
  titulo: string; tituloLang?: string; texto: string; lang?: string; cuando: string;
  /** Quién contestó, en una respuesta. */
  arriba?: ReactNode;
  abajo?: ReactNode;
  alAbrir?(): void;
}) {
  const todos = useTextos();
  const zona = useZonaLocal();
  const [ahora] = useState(() => Date.now());
  return (
    <li className="mi-dicho">
      {arriba}
      <h3><Enlace href={direccionDeRespuesta(de)} onClick={alAbrir}><span lang={tituloLang}>{titulo}</span></Enlace></h3>
      {texto && <p lang={lang}>{extracto(texto, 280)}</p>}
      <p className="mi-dicho-pie"><time dateTime={cuando}>{ago(cuando, ahora, todos, zona)}</time>{abajo}</p>
    </li>
  );
}

/** Lo que le contestaron en estos días. Lo nuevo va marcado, y darlo por visto aquí lo quita también de la barra. */
function TeContestaron() {
  const todos = useTextos();
  const t = todos.trove.comentarios;
  const r = todos.foro.respuestas;
  const { respuestas: sinVer, todas, entendido } = useTeContestaron();
  if (!todas) return null;
  return (
    <section className="card" aria-labelledby="te-contestaron-titulo">
      <h2 id="te-contestaron-titulo">{t.respuestas}</h2>
      {todas.length === 0 && <p>{t.sinRespuestas}</p>}
      {todas.length > 0 && (
        <ul className="mis-dichos">
          {todas.map((x) => (
            <Dicho
              key={x.id} de={x} texto={x.excerpt} lang={x.lang} cuando={x.created_at} alAbrir={() => entendido(x.id)}
              titulo={x.topic?.title ?? x.title} tituloLang={x.topic ? undefined : x.lang}
              arriba={(
                <p className="dicho-de">
                  <span><Rico frase={x.to === "post" ? r.mensaje : r.hilo} con={{ quien: <Identidad address={x.author} size={26} /> }} /></span>
                  {sinVer.some((s) => s.id === x.id) && <span className="dicho-que mi-dicho-nueva">{t.nueva}</span>}
                </p>
              )}
            />
          ))}
        </ul>
      )}
      {sinVer.length > 0 && <p className="my-actions"><button type="button" className="secondary" onClick={() => entendido(sinVer[0].id)}>{r.listo}</button></p>}
    </section>
  );
}

type Estado = { fase: "cargando" } | { fase: "falla" } | { fase: "listo"; busqueda: Busqueda };

/** Lo que dijo, de lo más nuevo a lo más viejo. Si quedan conversaciones por leer, un botón sigue buscando. */
function LoQueDije({ yo }: { yo: string }) {
  const todos = useTextos();
  const t = todos.trove.comentarios;
  const idioma = useIdioma();
  const [estado, setEstado] = useState<Estado>({ fase: "cargando" });
  const [intento, setIntento] = useState(0); // "Intentar de nuevo" vuelve a pedir lo suyo
  const [buscando, setBuscando] = useState(false);
  const [problema, setProblema] = useState(false);
  const aviso = useRef<HTMLParagraphElement>(null);
  const vivo = useRef(true);
  const con = useCallback(() => ({ yo, idioma, pedir: forumApi }), [yo, idioma]);

  useEffect(() => {
    vivo.current = true;
    let turno = 0;
    const leer = () => {
      const este = ++turno;
      buscarMios(con())
        .then((busqueda) => { if (vivo.current && este === turno) setEstado({ fase: "listo", busqueda }); })
        // Lo que ya se veía se queda: solo falla lo que nunca llegó.
        .catch(() => { if (vivo.current && este === turno) setEstado((antes) => (antes.fase === "listo" ? antes : { fase: "falla" })); });
    };
    leer();
    const dejar = alPublicar(leer); // con la barra se puede comentar sin salir de aquí
    return () => { vivo.current = false; dejar(); };
  }, [con, intento]);

  if (estado.fase === "cargando") return <p className="note" aria-live="polite">{t.cargando}</p>;
  if (estado.fase === "falla") {
    return (
      <>
        <p className="sheet-error" role="alert" data-suena="error">{t.falla}</p>
        <p className="my-actions">
          <button type="button" onClick={() => { setEstado({ fase: "cargando" }); setIntento((n) => n + 1); }}>{todos.acceso.elegir.otraVez}</button>
        </p>
      </>
    );
  }
  const { busqueda } = estado;
  const hayMas = quedan(busqueda);

  async function seguir() {
    setBuscando(true);
    setProblema(false);
    try {
      const sigue = await leerTanda(busqueda, con());
      if (!vivo.current) return;
      setEstado({ fase: "listo", busqueda: sigue });
      // El botón se va cuando ya no queda qué leer: el foco pasa a lo que lo dice.
      if (!quedan(sigue)) requestAnimationFrame(() => aviso.current?.focus());
    } catch {
      if (vivo.current) setProblema(true);
    } finally {
      if (vivo.current) setBuscando(false);
    }
  }

  return (
    <section className="card" aria-labelledby="lo-que-dije-titulo">
      <h2 id="lo-que-dije-titulo">{t.tuyos}</h2>
      {busqueda.mios.length > 0 && (
        <ul className="mis-dichos">
          {busqueda.mios.map((m) => (
            <Dicho key={m.id} de={m} titulo={m.titulo} tituloLang={m.tituloLang} texto={m.body} lang={m.lang} cuando={m.created_at} abajo={<Como m={m} />} />
          ))}
        </ul>
      )}
      <p ref={aviso} tabIndex={-1} role="status" className="note">
        {buscando ? t.buscando : busqueda.mios.length === 0 ? (hayMas ? t.noAqui : t.vacio) : hayMas ? "" : t.todos}
      </p>
      {problema && <p className="sheet-error" role="alert" data-suena="error">{t.falla}</p>}
      <p className="my-actions">
        {hayMas && <button type="button" className="secondary" disabled={buscando} onClick={() => void seguir()}>{t.buscar}</button>}
        <Enlace href={SALA}>{t.ir}</Enlace>
      </p>
    </section>
  );
}

/** A quién defiende, cuánta gente lo apoya y, si el equipo hizo algo con él, qué. */
function Como({ m }: { m: MiComentario }) {
  const todos = useTextos();
  const e = todos.foro.estado;
  const equipo = m.removed ? e.retirado : m.hidden ? todos.foro.hilo.ocultoRevision : m.pending ? e.pendiente : m.folded ? e.plegado : "";
  return (
    <>
      {m.defiende && <span><Rico frase={todos.foro.favorito.defiende} con={{ quien: <strong>{m.defiende}</strong> }} /></span>}
      {(m.support ?? 0) > 0 && <span>{todos.foro.lista.apoyo(m.support!)}</span>}
      {equipo && <span className="mi-dicho-equipo">{equipo}</span>}
    </>
  );
}
