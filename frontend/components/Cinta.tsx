"use client";
import {
  useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode,
} from "react";
import { animate, motion, useMotionValue, useSpring, type MotionValue } from "motion/react";
import { hallar, lugarAbierto, lugarBajo, mismoOrden, mover, nuevas, PASO, PIEZA } from "@/lib/cinta";
import { displayName } from "@/lib/explorer";
import { useReducedMotion } from "@/lib/motion";
import { colorEn } from "@/lib/palette";
import { medal } from "@/lib/places";
import { foroDe } from "@/lib/siguiente";
import { cue, ribbonDrop, ribbonPass } from "@/lib/sound";
import { tocar } from "@/lib/tacto";
import type { RankingRow } from "@/lib/types";
import { useCinta } from "@/lib/usarCinta";
import { formatXrp, myVotes, voteChoices, waitText, type WalletStatus } from "@/lib/vote";
import Avatar from "./Avatar";
import { Enlace, useDecir, useIdioma, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import Rico from "./Rico";
import { useWallet } from "./WalletProvider";

// El Ranking Ribbon (docs/CINTA.md, boceto de Juan del 21 de diciembre de
// 2026): una cinta horizontal con las piezas de un ranking, lo mejor a la
// izquierda, que cada fan acomoda a su manera. PROVISIONAL: es solo suya y no
// cuenta como voto; votar sigue siendo la hoja de siempre.
//
// Tres maneras de mover, porque arrastrar no puede ser la única (WCAG 2.5.7):
// arrastrar, tocar la pieza y usar los botones, o las flechas del teclado.

type Props = {
  community: string;
  ranking: string;
  /** La tabla de la comunidad, con lugares. */
  rows: (RankingRow & { rank: number })[];
  status: WalletStatus;
  /** false: el lector no dijo qué votos tiene; no se promete un precio. */
  statusKnown: boolean;
  now: number;
  colores?: Record<string, string>;
  /** Abre la hoja del voto con ese candidato. */
  onVote(candidate: string): void;
};

/** Lo que mide el margen de la cinta antes de la primera pieza: ahí va la roseta de donde sale el listón. */
const MARGEN = 62;
/** Dejar presionado este rato levanta la pieza (con el dedo; el ratón la levanta al moverse). */
const PRESIONADA = 240;
/** Cerca de la orilla, la cinta se corre sola. */
const ORILLA = 64;

type Mandos = { x: MotionValue<number>; giro: MotionValue<number> };
type Gesto = {
  slug: string; tacto: boolean; x0: number; y0: number; corrido0: number; ahora: number; antes: number;
  levantada: boolean; reloj?: ReturnType<typeof setTimeout>;
};

export default function Cinta({ community, ranking, rows, status, statusKnown, now, colores, onVote }: Props) {
  const todos = useTextos();
  const t = todos.cinta;
  const idioma = useIdioma();
  const decir = useDecir();
  const wallet = useWallet();
  const quieto = useReducedMotion();

  const llave = rows.map((r) => r.candidate).join("|");
  const comunidad = useMemo(() => (llave ? llave.split("|") : []), [llave]);
  const c = useCinta(community, ranking, comunidad);
  const { orden } = c;
  const total = orden.length;
  const filas = useMemo(() => new Map(rows.map((r) => [r.candidate, r])), [rows]);
  const nombreDe = useCallback((slug: string) => displayName(filas.get(slug) ?? { candidate: slug }), [filas]);
  const lugar = todos.comun.lugar;
  const recien = useMemo(() => new Set(nuevas(c.suya, comunidad)), [c.suya, comunidad]);

  /** La pieza levantada con un toque o con Enter, y cómo estaba la cinta al levantarla. */
  const [elegida, setElegida] = useState<string | null>(null);
  const alLevantar = useRef<string[]>([]);
  /** La que viaja en la mano: de qué lugar salió y sobre cuál va. */
  const [viaje, setViaje] = useState<{ slug: string; desde: number; hacia: number } | null>(null);
  /** La última que cayó: en qué lugar, y si fue un tope contra la orilla. `vez` hace que el golpe se repita. */
  const [caida, setCaida] = useState<{ slug: string; vez: number; lugar: number } | null>(null);
  const [tope, setTope] = useState<{ slug: string; vez: number } | null>(null);
  const [texto, setTexto] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [paso, setPaso] = useState<string | null>(null); // la pieza a la que llega el tabulador

  const riel = useRef<HTMLDivElement>(null);
  const botones = useRef(new Map<string, HTMLButtonElement>());
  const mandos = useRef(new Map<string, Mandos>());
  const gesto = useRef<Gesto | null>(null);
  const viajeRef = useRef(viaje);
  const ordenRef = useRef(orden);
  ordenRef.current = orden;
  const sinClic = useRef(false);
  const enfocar = useRef<string | null>(null);

  const centrar = useCallback((i: number) => {
    const r = riel.current;
    r?.scrollTo({ left: MARGEN + i * PASO + PIEZA / 2 - r.clientWidth / 2, behavior: quieto ? "auto" : "smooth" });
  }, [quieto]);

  /** Deja una pieza en su lugar nuevo: guarda, suena y lo dice. */
  const dejar = useCallback((slug: string, hacia: number) => {
    const antes = ordenRef.current;
    const nuevo = mover(antes, slug, hacia);
    const i = nuevo.indexOf(slug);
    if (mismoOrden(antes, nuevo)) return false;
    ordenRef.current = nuevo;
    c.cambiar(nuevo);
    setCaida((x) => ({ slug, vez: (x?.vez ?? 0) + 1, lugar: i }));
    ribbonDrop(i, nuevo.length);
    tocar(i === 0 ? "cima" : "soltar");
    setAviso(t.avisos.movida(nombreDe(slug), lugar(i + 1), nuevo.length));
    return true;
  }, [c, t, nombreDe, lugar]);

  const levantar = useCallback((slug: string) => {
    alLevantar.current = ordenRef.current;
    setElegida(slug);
    setPaso(slug);
    cue("tap");
    tocar("levantar");
    setAviso(t.avisos.levantada(nombreDe(slug), lugar(ordenRef.current.indexOf(slug) + 1)));
  }, [t, nombreDe, lugar]);

  /** No hay más allá: la pieza topa con la orilla y se sacude. */
  const topar = useCallback((slug: string) => {
    setTope((x) => ({ slug, vez: (x?.vez ?? 0) + 1 }));
    tocar("tope");
  }, []);

  const soltar = useCallback((slug: string) => {
    setElegida(null);
    setAviso(t.avisos.soltada(nombreDe(slug), lugar(ordenRef.current.indexOf(slug) + 1)));
  }, [t, nombreDe, lugar]);

  // ---- Arrastrar ----

  const ponViaje = (v: typeof viaje) => { viajeRef.current = v; setViaje(v); };

  /** Lleva la pieza a donde va el dedo y abre hueco donde caería. */
  const seguir = useCallback(() => {
    const g = gesto.current;
    const v = viajeRef.current;
    const r = riel.current;
    if (!g?.levantada || !v || !r) return;
    const n = ordenRef.current.length;
    const x = Math.min(Math.max(v.desde * PASO + (g.ahora - g.x0) + (r.scrollLeft - g.corrido0), -18), (n - 1) * PASO + 18);
    mandos.current.get(g.slug)?.x.set(x);
    const hacia = lugarBajo(x, n);
    if (hacia === v.hacia) return;
    ponViaje({ ...v, hacia });
    ribbonPass(hacia, n);
    tocar("paso");
  }, []);

  const alzarEnMano = useCallback(() => {
    const g = gesto.current;
    if (!g || g.levantada) return;
    clearTimeout(g.reloj);
    g.levantada = true;
    const desde = ordenRef.current.indexOf(g.slug);
    alLevantar.current = ordenRef.current;
    setElegida(g.slug);
    setPaso(g.slug);
    ponViaje({ slug: g.slug, desde, hacia: desde });
    tocar("levantar");
  }, []);

  const terminar = useCallback((cancelado: boolean) => {
    const g = gesto.current;
    const v = viajeRef.current;
    gesto.current = null;
    if (!g) return;
    clearTimeout(g.reloj);
    if (!g.levantada || !v) return;
    mandos.current.get(g.slug)?.giro.set(0);
    // El clic que el navegador manda al soltar no debe contar como otro toque.
    sinClic.current = true;
    setTimeout(() => { sinClic.current = false; }, 60);
    ponViaje(null);
    if (cancelado || v.hacia === v.desde) {
      if (cancelado) tocar("regresar");
      setAviso(t.avisos.soltada(nombreDe(g.slug), lugar(v.desde + 1)));
      return;
    }
    dejar(g.slug, v.hacia);
  }, [dejar, t, nombreDe, lugar]);

  useEffect(() => {
    const alMover = (e: PointerEvent) => {
      const g = gesto.current;
      if (!g || !e.isPrimary) return;
      // Soltó el botón fuera de la ventana: el navegador no avisó.
      if (!g.tacto && e.buttons === 0) return terminar(true);
      g.antes = g.ahora;
      g.ahora = e.clientX;
      const lejos = Math.hypot(e.clientX - g.x0, e.clientY - g.y0);
      if (!g.levantada) {
        // Con el dedo, moverse antes de tiempo es recorrer la cinta o la página, no levantar.
        if (g.tacto && g.reloj !== undefined) {
          if (lejos > 10) { clearTimeout(g.reloj); gesto.current = null; }
          return;
        }
        if (lejos < 5) return;
        alzarEnMano();
      }
      if (!quieto) mandos.current.get(g.slug)?.giro.set(Math.min(Math.max((g.ahora - g.antes) * 0.9, -13), 13));
      seguir();
    };
    const alSoltar = (e: PointerEvent) => { if (e.isPrimary) terminar(false); };
    const alPerder = (e: PointerEvent) => { if (e.isPrimary) terminar(true); };
    const alTeclear = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && gesto.current?.levantada) { e.stopPropagation(); terminar(true); }
    };
    window.addEventListener("pointermove", alMover);
    window.addEventListener("pointerup", alSoltar);
    window.addEventListener("pointercancel", alPerder);
    window.addEventListener("keydown", alTeclear, true);
    return () => {
      window.removeEventListener("pointermove", alMover);
      window.removeEventListener("pointerup", alSoltar);
      window.removeEventListener("pointercancel", alPerder);
      window.removeEventListener("keydown", alTeclear, true);
    };
  }, [alzarEnMano, seguir, terminar, quieto]);

  // Con la pieza en la mano, el dedo ya no recorre la página. Tiene que ser un
  // oyente que pueda cancelar, y los de React para touchmove no pueden.
  useEffect(() => {
    const r = riel.current;
    if (!r) return;
    const alTocar = (e: TouchEvent) => { if (gesto.current?.levantada && e.cancelable) e.preventDefault(); };
    r.addEventListener("touchmove", alTocar, { passive: false });
    return () => r.removeEventListener("touchmove", alTocar);
  }, []);

  // Cerca de una orilla, la cinta se corre sola; y sin moverse, la pieza se endereza.
  const enMano = viaje !== null;
  useEffect(() => {
    if (!enMano) return;
    let cuadro = requestAnimationFrame(function corre() {
      const g = gesto.current;
      const r = riel.current;
      if (!g || !r) return;
      const caja = r.getBoundingClientRect();
      const izq = caja.left + ORILLA - g.ahora;
      const der = g.ahora - (caja.right - ORILLA);
      // Solo si el dedo fue hacia esa orilla: levantar una pieza que ya estaba junto a ella no corre la cinta.
      const empuje = izq > 0 && g.ahora < g.x0 - 8 ? -izq : der > 0 && g.ahora > g.x0 + 8 ? der : 0;
      if (empuje) { r.scrollLeft += Math.min(Math.max(empuje * 0.22, -16), 16); seguir(); }
      if (g.antes === g.ahora) mandos.current.get(g.slug)?.giro.set(0);
      g.antes = g.ahora;
      cuadro = requestAnimationFrame(corre);
    });
    return () => cancelAnimationFrame(cuadro);
  }, [enMano, seguir]);

  const alPresionar = (e: ReactPointerEvent, slug: string) => {
    if (e.button !== 0 || !e.isPrimary) return;
    if (gesto.current) terminar(true);
    const tacto = e.pointerType === "touch";
    gesto.current = {
      slug, tacto, x0: e.clientX, y0: e.clientY, corrido0: riel.current?.scrollLeft ?? 0, ahora: e.clientX, antes: e.clientX,
      levantada: false,
      // La que ya está levantada se arrastra de una vez; las demás, dejándolas presionadas.
      reloj: tacto && slug !== elegida ? setTimeout(alzarEnMano, PRESIONADA) : undefined,
    };
  };

  const alTocar = (slug: string) => {
    if (sinClic.current) return;
    if (elegida === slug) soltar(slug); else levantar(slug);
  };

  // ---- Teclado ----

  const alTeclear = (e: KeyboardEvent, slug: string) => {
    const i = orden.indexOf(slug);
    const a = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: total - 1 }[e.key];
    if (a !== undefined) {
      e.preventDefault();
      if (a < 0 || a >= total) { if (elegida === slug) topar(slug); return; }
      if (elegida === slug) {
        enfocar.current = slug;
        dejar(slug, a);
      } else {
        const otra = orden[a];
        setPaso(otra);
        botones.current.get(otra)?.focus({ preventScroll: true });
      }
      centrar(a);
    } else if (e.key === "Escape" && elegida === slug) {
      e.preventDefault();
      setElegida(null);
      tocar("regresar");
      const vuelve = alLevantar.current;
      if (!mismoOrden(vuelve, orden) && vuelve.includes(slug)) {
        enfocar.current = slug;
        c.cambiar(vuelve);
        centrar(vuelve.indexOf(slug));
      }
      setAviso(t.avisos.devuelta(nombreDe(slug), lugar((vuelve.indexOf(slug) < 0 ? i : vuelve.indexOf(slug)) + 1)));
    }
  };

  // Al cambiar de lugar, la pieza se mueve también en el documento y el
  // navegador le quita el foco: se lo devolvemos.
  useLayoutEffect(() => {
    if (!enfocar.current) return;
    botones.current.get(enfocar.current)?.focus({ preventScroll: true });
    enfocar.current = null;
  }, [orden]);

  // ---- Buscar ----

  const piezas = useMemo(() => comunidad.map((slug) => ({ slug, nombre: nombreDe(slug) })), [comunidad, nombreDe]);
  const encontrada = useMemo(() => hallar(piezas, texto, idioma), [piezas, texto, idioma]);
  const buscar = (escrito: string) => {
    setTexto(escrito);
    setBuscando(true);
    const slug = hallar(piezas, escrito, idioma);
    if (slug) {
      const i = orden.indexOf(slug);
      centrar(i);
      setAviso(t.avisos.hallada(nombreDe(slug), lugar(i + 1), total));
    } else setAviso(escrito.trim() ? t.noHay : "");
  };

  if (total < 2) return null;

  const activa = paso && orden.includes(paso) ? paso : orden[0];
  const i = elegida ? orden.indexOf(elegida) : -1;
  const llevar = (a: number) => { if (elegida && a >= 0 && a < total && dejar(elegida, a)) centrar(a); };
  /** Dónde cayó la última, para la onda del listón: solo si sigue ahí. */
  const golpe = caida && !viaje && orden[caida.lugar] === caida.slug ? caida : null;

  return (
    <section className="card cinta" id="my-ribbon" aria-labelledby="cinta-titulo" style={{ "--paso": `${PASO}px`, "--pieza": `${PIEZA}px` } as CSSProperties}>
      <h2 id="cinta-titulo">{t.titulo}</h2>
      <p className="summary">{t.entrada}</p>

      {c.dos && (
        <div className="cinta-dos" role="group" aria-labelledby="cinta-dos">
          <p id="cinta-dos">{t.dos.titulo}</p>
          <button type="button" onClick={() => c.quedarse("cuenta")}>{t.dos.cuenta}</button>
          <button type="button" className="secondary" onClick={() => c.quedarse("navegador")}>{t.dos.navegador}</button>
        </div>
      )}

      <form className="cinta-buscar" role="search" onSubmit={(e) => {
        e.preventDefault();
        if (!encontrada) return;
        levantar(encontrada);
        botones.current.get(encontrada)?.focus({ preventScroll: true });
      }}>
        <label htmlFor="cinta-buscar">{t.buscar}</label>
        <input id="cinta-buscar" type="search" value={texto} autoComplete="off" enterKeyHint="search"
               onChange={(e) => buscar(e.target.value)} onBlur={() => setBuscando(false)} />
        {texto.trim() && !encontrada && <span className="note">{t.noHay}</span>}
      </form>

      <p className="cinta-mejor" aria-hidden="true"><span>←</span> {t.mejor}</p>
      <div className="cinta-riel" ref={riel} data-en-mano={enMano ? "true" : undefined}
           data-buscando={buscando && encontrada ? "true" : undefined}>
        <div className="cinta-tira" style={{ width: total * PASO + MARGEN * 2, "--ancho": `${total * PASO + MARGEN * 2}px` } as CSSProperties}>
          <span className="cinta-banda" aria-hidden="true" />
          <Roseta fiesta={golpe?.lugar === 0 ? golpe.vez : 0} />
          {golpe && <span key={golpe.vez} className="cinta-onda" aria-hidden="true" style={{ left: MARGEN + golpe.lugar * PASO + PIEZA / 2 }} />}
          {viaje && <span className="cinta-hueco" aria-hidden="true" style={{ left: MARGEN + viaje.hacia * PASO + PIEZA / 2 }} />}
          <ol className="cinta-piezas" style={{ left: MARGEN }}>
            {orden.map((slug, n) => {
              const va = viaje ? lugarAbierto(n, viaje.desde, viaje.hacia) : n;
              const fila = filas.get(slug);
              const mia = myVotes(status, slug);
              return (
                <Pieza
                  key={slug} slug={slug} va={va} enMano={viaje?.slug === slug} elegida={elegida === slug} quieto={quieto}
                  hallada={buscando && encontrada === slug} caida={caida?.slug === slug ? caida.vez : 0} primero={va === 0}
                  empuje={golpe && golpe.slug !== slug && Math.abs(n - golpe.lugar) === 1 ? (n < golpe.lugar ? -golpe.vez : golpe.vez) : 0}
                  tope={tope?.slug === slug ? tope.vez : 0}
                  color={colorEn(colores, slug)} mandos={mandos.current}
                >
                  <button
                    type="button" ref={(b) => { if (b) botones.current.set(slug, b); else botones.current.delete(slug); }}
                    tabIndex={slug === activa ? 0 : -1} aria-pressed={elegida === slug}
                    onPointerDown={(e) => alPresionar(e, slug)} onClick={() => alTocar(slug)}
                    onKeyDown={(e) => alTeclear(e, slug)} onFocus={() => setPaso(slug)}
                    onContextMenu={(e) => { if (gesto.current?.tacto) e.preventDefault(); }}
                  >
                    <Lugar va={va} medalla={va < 3}>{medal(va + 1, 1) ?? lugar(va + 1)}</Lugar>
                    <PostuladoImagen slug={slug} size={64} />
                    <span className="cinta-nombre" aria-hidden="true">{nombreDe(slug)}</span>
                    <span className="sr-only">{t.pieza(nombreDe(slug), lugar(n + 1), total)}. </span>
                    {fila && <span className="cinta-todos">{t.todos(lugar(fila.rank))}</span>}
                    {mia && (
                      <span className="cinta-mia">
                        {wallet.address ? <Avatar address={wallet.address} size={26} /> : <span aria-hidden="true">♥</span>}
                        <span className="sr-only">. {t.tuVoto}</span>
                      </span>
                    )}
                    {recien.has(slug) && <span className="cinta-nueva">{t.nueva}</span>}
                  </button>
                </Pieza>
              );
            })}
          </ol>
        </div>
      </div>

      <div className="cinta-mandos">
        {elegida && i >= 0 ? (
          <div role="group" aria-label={t.mandos.grupo(nombreDe(elegida))} className="cinta-botones">
            <p><strong>{nombreDe(elegida)}</strong> <span className="note">{t.mandos.lugar(lugar(i + 1), total)}</span></p>
            <Mando dibujo="⇤" texto={t.mandos.primero} no={i === 0} hacer={() => llevar(0)} topa={() => topar(elegida)} />
            <Mando dibujo="←" texto={t.mandos.sube} no={i === 0} hacer={() => llevar(i - 1)} topa={() => topar(elegida)} />
            <Mando dibujo="→" texto={t.mandos.baja} no={i === total - 1} hacer={() => llevar(i + 1)} topa={() => topar(elegida)} />
            <Mando dibujo="⇥" texto={t.mandos.ultimo} no={i === total - 1} hacer={() => llevar(total - 1)} topa={() => topar(elegida)} />
            <button type="button" className="secondary" onClick={() => {
              const b = botones.current.get(elegida);
              soltar(elegida);
              b?.focus({ preventScroll: true });
            }}>{t.mandos.soltar}</button>
            <Enlace href={foroDe(community, ranking)} className="cinta-foro">{t.mandos.hablar}</Enlace>
          </div>
        ) : (
          <p className="note"><span className="cinta-dedo">{t.como}</span><span className="cinta-raton">{t.comoRaton} {t.teclado}</span></p>
        )}
      </div>
      <p role="status" className="sr-only">{aviso}</p>

      <div className="cinta-pie">
        <Guardado c={c} decir={decir} conectar={wallet.connector.practice ? null : () => void wallet.connect()} />
        <button type="button" className="secondary" disabled={!c.puedeDeshacer} onClick={() => { c.deshacer(); setElegida(null); setAviso(t.avisos.deshecho); }}>
          {t.deshacer}
        </button>
        <button type="button" className="secondary" disabled={!c.suya} onClick={() => { c.cambiar(null); setElegida(null); setAviso(t.avisos.vacia); }}>
          {t.empezar}
        </button>
      </div>

      <VotoDeLaCinta
        primero={c.suya ? orden[0] : null} status={status} statusKnown={statusKnown} now={now} nombreDe={nombreDe} onVote={onVote}
      />
    </section>
  );
}

/** Los colores de las chispas que saltan cuando una pieza cae. */
const CHISPAS = ["var(--accent)", "var(--gold)", "var(--text)", "var(--rosa)", "var(--turquesa)", "var(--lima)", "var(--jacaranda)"];

/**
 * Las chispas de una caída: saltan de detrás de la pieza hacia todos lados. En
 * el primer lugar son más, doradas, y vuelan más lejos. El reparto sale de la
 * cuenta, no del azar: la misma caída se ve igual en el servidor y en la página.
 */
function Chispas({ primero }: { primero: boolean }) {
  const cuantas = primero ? 22 : 14;
  return (
    <span className="cinta-chispas" aria-hidden="true" data-primero={primero ? "true" : undefined}>
      {Array.from({ length: cuantas }, (_, i) => {
        // En rueda desde detrás de la pieza, con un desorden fijo: asoman por sus orillas.
        const angulo = (360 * (i + 0.5)) / cuantas + ((i * 37) % 11) - 5;
        const lejos = (primero ? 98 : 80) + ((i * 53) % 34);
        const color = primero && i % 3 !== 2 ? (i % 3 ? "var(--text)" : "var(--gold)") : CHISPAS[i % CHISPAS.length];
        return <i key={i} data-forma={i % 4 === 1 ? "estrella" : i % 4 === 3 ? "tira" : undefined}
                  style={{ "--a": `${angulo}deg`, "--d": `${lejos}px`, "--c": color, "--t": `${(i % 5) * 18}ms` } as CSSProperties} />;
      })}
    </span>
  );
}

/** Dos nombres para la misma animación: al cambiar de uno a otro, el navegador la repite sin volver a montar nada. */
const turno = (vez: number) => (vez === 0 ? undefined : Math.abs(vez) % 2 ? "a" : "b");

/** La roseta de premio de donde sale el listón, del lado de lo mejor. Gira cuando una pieza cae en el primer lugar. */
function Roseta({ fiesta }: { fiesta: number }) {
  const ondas = Array.from({ length: 14 }, (_, i) => {
    const a = (i * 360) / 14;
    return <ellipse key={i} cx="32" cy="9" rx="7.5" ry="9" transform={`rotate(${a} 32 32)`} />;
  });
  return (
    <span className="cinta-roseta" aria-hidden="true" data-fiesta={turno(fiesta)}>
      <svg viewBox="0 0 64 64" width="64" height="64" focusable="false">
        <g className="cinta-roseta-vuelo">{ondas}</g>
        <circle className="cinta-roseta-aro" cx="32" cy="32" r="19" />
        <circle className="cinta-roseta-centro" cx="32" cy="32" r="14.5" />
        <path className="cinta-roseta-estrella" d="M32 21.5l3.2 6.7 7.3.9-5.4 5 1.4 7.2L32 37.8l-6.5 3.5 1.4-7.2-5.4-5 7.3-.9z" />
      </svg>
    </span>
  );
}

/** El lugar de una pieza: salta un poco cada vez que cambia. */
function Lugar({ va, medalla, children }: { va: number; medalla: boolean; children: ReactNode }) {
  const antes = useRef(va);
  const [cambios, setCambios] = useState(0);
  useEffect(() => {
    if (antes.current === va) return;
    antes.current = va;
    setCambios((n) => n + 1);
  }, [va]);
  return <span className="cinta-lugar" aria-hidden="true" data-tic={turno(cambios)} data-medalla={medalla ? "true" : undefined}>{children}</span>;
}

/** Una pieza en su lugar: vuela a él, se levanta en la mano y cae con peso. */
function Pieza({ slug, va, enMano, elegida, quieto, hallada, caida, empuje, tope, primero, color, mandos, children }: {
  slug: string; va: number; enMano: boolean; elegida: boolean; quieto: boolean; hallada: boolean;
  /** Cuántas veces ha caído esta pieza: 0, nunca. */
  caida: number;
  /** Una vecina acaba de caer a su lado: negativo, a su derecha (esta se hace a la izquierda); positivo, al revés. */
  empuje: number;
  /** Cuántas veces topó con la orilla. */
  tope: number;
  primero: boolean; color: string; mandos: Map<string, Mandos>; children: ReactNode;
}) {
  const x = useMotionValue(va * PASO);
  const giro = useSpring(0, { stiffness: 260, damping: 16 });
  useEffect(() => {
    mandos.set(slug, { x, giro });
    return () => { mandos.delete(slug); };
  }, [mandos, slug, x, giro]);
  useEffect(() => {
    if (enMano) return; // la lleva el dedo
    const vuelo = animate(x, va * PASO, quieto ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 30, mass: 0.9 });
    return () => vuelo.stop();
  }, [va, enMano, quieto, x]);
  const pose = enMano ? { y: -30, scale: 1.14 } : elegida ? { y: -16, scale: 1.05 } : { y: 0, scale: 1 };
  return (
    <motion.li
      className="cinta-pieza" style={{ x, ["--accent" as string]: color }}
      data-en-mano={enMano ? "true" : undefined} data-elegida={elegida ? "true" : undefined}
      data-hallada={hallada ? "true" : undefined} data-primero={primero ? "true" : undefined}
    >
      {caida > 0 && !enMano && <span key={caida} className="cinta-golpe" aria-hidden="true" />}
      {caida > 0 && !enMano && <Chispas key={`c${caida}`} primero={primero} />}
      <motion.div
        className="cinta-cuerpo" style={{ rotate: giro }} animate={pose} initial={false}
        // Sube ligera y baja con peso, con un rebote corto.
        transition={quieto ? { duration: 0 } : enMano || elegida
          ? { type: "spring", stiffness: 420, damping: 22 } : { type: "spring", stiffness: 620, damping: 17, mass: 1.15 }}
      >
        {/* El aplastón al caer, el empujón de la vecina y la sacudida del tope: adornos encima del vuelo de arriba. */}
        <div className="cinta-rebote" data-rebote={enMano ? undefined : turno(caida)}
             data-empuje={empuje ? `${empuje < 0 ? "izq" : "der"}-${turno(empuje)}` : undefined} data-tope={turno(tope)}>
          {children}
        </div>
      </motion.div>
    </motion.li>
  );
}

/** Un botón que no se apaga en las orillas: apagado perdería el foco de quien lo está usando. */
function Mando({ dibujo, texto, no, hacer, topa }: { dibujo: string; texto: string; no: boolean; hacer(): void; topa(): void }) {
  return (
    <button type="button" className="secondary" aria-disabled={no || undefined} onClick={() => { if (no) topa(); else hacer(); }}>
      <span aria-hidden="true">{dibujo}</span> {texto}
    </button>
  );
}

function Guardado({ c, decir, conectar }: {
  c: ReturnType<typeof useCinta>; decir: ReturnType<typeof useDecir>; conectar: (() => void) | null;
}) {
  const t = useTextos().cinta.guardado;
  const falla = c.estado === "falla" || c.estado === "sinLeer";
  const dice = {
    cargando: t.sola, vacia: t.sola, navegador: t.navegador, sinLugar: t.sinLugar, guardando: t.guardando, cuenta: t.cuenta,
    falla: decir(c.error, t.falla), sinLeer: t.leer,
  }[c.estado];
  return (
    <div className="cinta-guardado">
      <span role="status">
        {c.estado === "cuenta" && <span aria-hidden="true">✓ </span>}{dice}
      </span>
      {falla && <button type="button" className="link-button" onClick={c.reintentar}>{t.otraVez}</button>}
      {!falla && c.suya && c.puedeEntrar && conectar && (
        <button type="button" className="link-button" onClick={conectar}>{t.conectar}</button>
      )}
    </div>
  );
}

/** El primer lugar de la cinta ofrece el voto de siempre, con su precio a la vista. */
function VotoDeLaCinta({ primero, status, statusKnown, now, nombreDe, onVote }: {
  primero: string | null; status: WalletStatus; statusKnown: boolean; now: number;
  nombreDe(slug: string): string; onVote(candidate: string): void;
}) {
  const todos = useTextos();
  const t = todos.cinta.voto;
  const { member, account } = useWallet();
  if (!primero) return <p className="cinta-voto note">{t.antes}</p>;
  const nombre = <strong>{nombreDe(primero)}</strong>;
  const yaEsta = status.free_vote?.candidate === primero;
  const [opcion, otra] = voteChoices(status, primero, now);
  const incierto = Boolean(account) && (!statusKnown || Boolean(status.hidden));
  const pagar = opcion.action === "paid";
  const precio = incierto ? t.luego
    : opcion.action === "free" ? t.sinCosto
    : opcion.action === "move" ? t.mueve(nombreDe(opcion.from))
    : [
      otra?.action === "move" ? t.espera(nombreDe(otra.from), waitText(otra.availableAt - now, todos.tiempo)) : "",
      member?.age === "teen" ? todos.cuenta.edad.sinPagos
        : opcion.available ? t.costo(formatXrp(opcion.costDrops, todos.localidad)) : t.tope,
    ].filter(Boolean).join(" ");
  const sePuede = incierto || !pagar || (opcion.available && member?.age !== "teen");
  return (
    <div className="cinta-voto">
      <span className="cinta-voto-img" aria-hidden="true"><PostuladoImagen slug={primero} size={52} /></span>
      <p>
        <Rico frase={yaEsta && !incierto ? t.yaEsta : t.primero} con={{ nombre }} />{" "}
        <span className="note">{precio}</span>
      </p>
      {sePuede && (
        <button type="button" aria-haspopup="dialog" onClick={() => onVote(primero)}>
          {pagar && !incierto ? t.empujar : t.hacer}
        </button>
      )}
    </div>
  );
}
