"use client";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { hallar } from "@/lib/cinta";
import {
  alCentro, aLaVista, CABEN, enElLugar, hallarEn, largoDe, MARGEN_DEL_MAPA, montones, PASO_DEL_MAPA, PIEZA_DEL_MAPA, tramos,
  type Monton, type Tramo,
} from "@/lib/mapaDeCinta";
import { useReducedMotion } from "@/lib/motion";
import { medal } from "@/lib/places";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";

// La cinta como mapa, para cuando son muchos (docs/CINTA_DE_TODOS.md). De
// lejos, el podio y los tramos; de cerca, un tramo abierto en piezas, donde
// solo se dibuja lo que está a la vista. Se busca una pieza por su nombre o se
// escribe un lugar; nada obliga a arrastrar. La usan la cinta de todos los
// candidatos (/ribbon) y la del teatro cuando su ranking no cabe en una fila.

export type PiezaDelMapa = {
  id: string;
  /** Para su dibujo. */
  slug: string;
  nombre: string;
  /** null: todavía sin lugar. */
  lugar: number | null;
  /** Sin lugar, pero no por falta de votos propios: su ranking todavía tiene muy pocos. */
  espera?: boolean;
  color: string;
  /** Lo que se lee en la pieza bajo el nombre, ya escrito: "41.7%", "1,583 votos". */
  dato: string;
  /** Un renglón más, en la ficha: "5 de 12 votos en…". */
  detalle?: string;
  /** La página de su ranking, sin idioma delante. */
  href?: string;
  /** El tema donde compite, si se vota ahí. */
  tema?: { galaxy: string; topic: string; title: string };
  /** Los votos de más que pediría ese lugar (la cinta del teatro). */
  falta?: number;
};

type Props = {
  piezas: readonly PiezaDelMapa[];
  /** Los que la persona votó. */
  mias?: ReadonlySet<string>;
  /** Se puede acomodar: lleva la pieza a ese lugar. Sin esto, es solo para mirar. */
  mover?(id: string, lugar: number): void;
  /** Se eligió una pieza. */
  alElegir?(pieza: PiezaDelMapa): void;
  /** Lo que se dice donde iría el podio cuando nadie tiene lugar todavía. */
  podioVacio?: string;
};

/** Cuántos de un montón se enseñan de una vez. */
const DEL_MONTON = 24;
type Sitio = { tramo: string; monton: number };

export default function CintaMapa({ piezas, mias, mover, alElegir, podioVacio }: Props) {
  const todos = useTextos();
  const t = todos.cintaMapa;
  const idioma = useIdioma();
  const lugarDe = todos.comun.lugar;
  const ids = useId();
  /** Con pocas no hace falta mapa: un solo tramo con todas. */
  const pocas = piezas.length <= CABEN;
  const mapa = useMemo((): Tramo<PiezaDelMapa>[] => (pocas
    ? [{ id: "todas", tipo: "lugares", desde: 1, hasta: piezas.length, montones: montones(piezas), cuantas: piezas.length }]
    : tramos(piezas)), [piezas, pocas]);

  /** El tramo abierto; null, la cinta de lejos. */
  const [abierto, setAbierto] = useState<string | null>(null);
  /** El montón que se está viendo y, si se eligió, la pieza. */
  const [sitio, setSitio] = useState<(Sitio & { id: string | null }) | null>(null);
  const [aviso, setAviso] = useState("");
  const tira = useRef<MandoDeLaTira>(null);
  const ficha = useRef<HTMLDivElement>(null);

  const cual = pocas ? 0 : mapa.findIndex((x) => x.id === abierto);
  const tramo = cual >= 0 ? mapa[cual] : null;
  const monton = tramo && sitio?.tramo === tramo.id ? tramo.montones[sitio.monton] : undefined;
  const elegida = monton && (monton.piezas.length === 1 ? monton.piezas[0] : monton.piezas.find((p) => p.id === sitio?.id));

  const elige = useRef(alElegir);
  elige.current = alElegir;
  const cualPieza = elegida?.id;
  useEffect(() => {
    const p = piezas.find((x) => x.id === cualPieza);
    if (p) elige.current?.(p);
    // Solo al elegir: que cambien los votos no es tocarla otra vez.
  }, [cualPieza]);

  const nombreDelTramo = (x: Tramo<PiezaDelMapa>) =>
    (x.tipo === "sinVotos" ? t.sinVotos : x.tipo === "espera" ? t.espera : x.tipo === "podio" ? t.podio
      : x.desde === x.hasta ? lugarDe(x.desde!) : t.tramo(lugarDe(x.desde!), lugarDe(x.hasta!)));

  /** Abre el tramo donde está esa pieza (o ese lugar), la deja al centro y la elige. */
  const irA = useCallback((donde: { tramo: number; monton: number } | null, id: string | null) => {
    if (!donde) return;
    setAbierto(mapa[donde.tramo].id);
    setSitio({ tramo: mapa[donde.tramo].id, monton: donde.monton, id });
    tira.current?.centrar(donde.monton);
  }, [mapa]);

  // Al acomodar una pieza cambia todo el orden: se la sigue hasta su lugar nuevo.
  const seguida = useRef<string | null>(null);
  useEffect(() => {
    const id = seguida.current;
    if (!id) return;
    seguida.current = null;
    irA(hallarEn(mapa, id), id);
  }, [mapa, irA]);

  /** Nadie tiene lugar: en vez del podio van sus tres escalones libres y por qué. */
  const libre = podioVacio && !piezas.some((p) => p.lugar !== null) ? <PodioLibre texto={podioVacio} /> : null;
  const favoritas = mias?.size ? piezas.filter((p) => mias.has(p.id)) : [];

  return (
    <div className="mapa-cinta" data-vista={tramo ? "cerca" : "lejos"} style={{ "--pieza": `${PIEZA_DEL_MAPA}px` } as CSSProperties}>
      <Buscador piezas={piezas} idioma={idioma} hallada={(p) => {
        irA(hallarEn(mapa, p.id), p.id);
        setAviso(t.pieza(p.nombre, p.lugar ? lugarDe(p.lugar) : p.espera ? t.espera : t.sinVotos));
      }} lugar={(n) => irA(enElLugar(mapa, n), null)} tope={piezas.filter((p) => p.lugar !== null).length} />

      {favoritas.length > 0 && (
        <div className="mapa-mias">
          <span id={`${ids}mias`}>{t.favoritos}</span>
          <ul aria-labelledby={`${ids}mias`}>
            {favoritas.slice(0, 12).map((p) => (
              <li key={p.id}>
                <button type="button" className="chip" onClick={() => irA(hallarEn(mapa, p.id), p.id)}>
                  <span aria-hidden="true">♥</span> {p.nombre}{p.lugar ? `, ${lugarDe(p.lugar)}` : ""}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!tramo ? (
        <div className="mapa-lejos">
          <span className="cinta-banda" aria-hidden="true" />
          <ol>
            {libre && <li className="mapa-podio">{libre}</li>}
            {mapa.map((x) => (x.tipo === "podio" ? (
              <li key={x.id} className="mapa-podio">
                <ol aria-label={t.podio}>
                  {x.montones.map((m, i) => (
                    <li key={m.piezas[0].id} style={{ "--accent": m.piezas[0].color } as CSSProperties} data-primero={m.lugar === 1 ? "true" : undefined}>
                      <button type="button" className="mapa-pieza" onClick={() => irA({ tramo: 0, monton: i }, null)}><Cara monton={m} mias={mias} /></button>
                    </li>
                  ))}
                </ol>
              </li>
            ) : (
              <li key={x.id} className="mapa-tramo">
                <button type="button" onClick={() => { setAbierto(x.id); setSitio(null); }}>
                  <strong>{nombreDelTramo(x)}</strong>
                  <span className="mapa-muestra" aria-hidden="true">
                    {x.montones.slice(0, 4).flatMap((m) => m.piezas).slice(0, 4).map((p) => <PostuladoImagen key={p.id} slug={p.slug} size={34} />)}
                  </span>
                  <span>{t.cuantas(x.cuantas)}</span>
                </button>
              </li>
            )))}
          </ol>
        </div>
      ) : (
        <div className="mapa-cerca">
          {pocas && libre}
          {!pocas && (
            <div className="mapa-camino">
              <button type="button" className="secondary" onClick={() => { setAbierto(null); setSitio(null); }}><span aria-hidden="true">←</span> {t.verTodo}</button>
              <h3>{nombreDelTramo(tramo)} <small>{t.cuantas(tramo.cuantas)}</small></h3>
              <span className="mapa-pasos">
                <button type="button" className="chip" disabled={cual === 0} onClick={() => { setAbierto(mapa[cual - 1].id); setSitio(null); }}>{t.anterior}</button>
                <button type="button" className="chip" disabled={cual === mapa.length - 1} onClick={() => { setAbierto(mapa[cual + 1].id); setSitio(null); }}>{t.siguiente}</button>
              </span>
            </div>
          )}
          <Tira
            key={tramo.id} mando={tira} montones={tramo.montones} mias={mias} elegido={sitio?.tramo === tramo.id ? sitio.monton : null}
            nombre={nombreDelTramo(tramo)} elegir={(i) => { setSitio({ tramo: tramo.id, monton: i, id: null }); setAviso(""); }}
          />
          <p className="note mapa-como">{t.recorrer}</p>
          {monton && (
            <div className="mapa-ficha-cinta" ref={ficha}>
              {elegida ? (
                <Ficha
                  key={elegida.id} pieza={elegida} tope={piezas.length} mia={mias?.has(elegida.id) ?? false}
                  volver={monton.piezas.length > 1 ? () => setSitio({ ...sitio!, id: null }) : undefined}
                  mover={mover && ((lugar) => { seguida.current = elegida.id; mover(elegida.id, lugar); })}
                />
              ) : <DelMonton key={`${tramo.id}-${sitio!.monton}`} monton={monton} elegir={(id) => setSitio({ ...sitio!, id })} />}
            </div>
          )}
        </div>
      )}
      <p role="status" className="sr-only">{aviso}</p>
    </div>
  );
}

/** El podio cuando nadie ha llegado: los tres lugares, libres, y qué hace falta. */
function PodioLibre({ texto }: { texto: string }) {
  return (
    <div className="mapa-libre">
      <span className="mapa-escalones" aria-hidden="true">{[2, 1, 3].map((n) => <span key={n} data-escalon={n}>{medal(n, 1)}</span>)}</span>
      <p>{texto}</p>
    </div>
  );
}

/** Lo que se ve en una pieza o en un montón. */
function Cara({ monton, mias }: { monton: Monton<PiezaDelMapa>; mias?: ReadonlySet<string> }) {
  const todos = useTextos();
  const t = todos.cintaMapa;
  const [p] = monton.piezas;
  const varias = monton.piezas.length > 1;
  const lugar = monton.lugar === null ? null : todos.comun.lugar(monton.lugar);
  const medalla = monton.lugar === null ? null : medal(monton.lugar, 1);
  return (
    <>
      <span className="cinta-lugar" aria-hidden="true" data-medalla={medalla ? "true" : undefined}>{medalla ?? lugar ?? "–"}</span>
      <span className="sr-only">{lugar ? `${lugar}: ` : ""}</span>
      <span className="mapa-dibujo" data-monton={varias ? "true" : undefined}>
        <PostuladoImagen slug={p.slug} size={62} />
        {varias && <PostuladoImagen slug={monton.piezas[1].slug} size={62} />}
      </span>
      <span className="cinta-nombre">{varias ? t.monton(monton.piezas.length) : p.nombre}</span>
      <span className="cinta-todos">{monton.lugar === null && !p.espera ? t.sinVotos : p.dato}</span>
      {!varias && Boolean(p.falta) && <span className="cinta-falta" aria-hidden="true">+{todos.comun.numero(p.falta!)}</span>}
      {monton.piezas.some((x) => mias?.has(x.id)) && <span className="mapa-corazon"><span aria-hidden="true">♥</span><span className="sr-only">. {t.favoritos}</span></span>}
    </>
  );
}

type MandoDeLaTira = { centrar(i: number): void };

/**
 * Un tramo de cerca: la cinta se corre con el dedo, el ratón o las flechas y
 * solo existen las piezas a la vista. El lector de pantalla sabe cuántas son y
 * en cuál va por `aria-setsize` y `aria-posinset`.
 */
function Tira({ mando, montones: lista, mias, elegido, nombre, elegir }: {
  mando: React.RefObject<MandoDeLaTira | null>; montones: readonly Monton<PiezaDelMapa>[]; mias?: ReadonlySet<string>;
  elegido: number | null; nombre: string; elegir(i: number): void;
}) {
  const n = lista.length;
  const quieto = useReducedMotion();
  const riel = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);
  const [ancho, setAncho] = useState(0);
  /** A cuál llega el tabulador. Se dibuja siempre, para no perder el foco al correr la cinta. */
  const [paso, setPaso] = useState(elegido ?? 0);
  const enfocar = useRef<number | null>(null);
  const botones = useRef(new Map<number, HTMLButtonElement>());

  const centrar = useCallback((i: number, suave = true) => {
    const r = riel.current;
    if (!r) return;
    const left = alCentro(i, r.clientWidth, n);
    // Un salto largo no se anima: pasaría por cientos de piezas.
    const lejos = Math.abs(left - r.scrollLeft) > r.clientWidth * 2;
    r.scrollTo({ left, behavior: suave && !quieto && !lejos ? "smooth" : "auto" });
    setPaso(i);
  }, [n, quieto]);
  useLayoutEffect(() => {
    mando.current = { centrar };
    return () => { mando.current = null; };
  }, [mando, centrar]);

  useLayoutEffect(() => {
    const r = riel.current;
    if (!r) return;
    const mide = () => setAncho(r.clientWidth);
    mide();
    if (elegido !== null) centrar(elegido, false);
    setX(r.scrollLeft);
    const mira = new ResizeObserver(mide);
    mira.observe(r);
    return () => mira.disconnect();
    // Solo al abrir el tramo.
  }, []);

  useLayoutEffect(() => {
    if (enfocar.current === null) return;
    botones.current.get(enfocar.current)?.focus({ preventScroll: true });
    enfocar.current = null;
  }, [paso]);

  const activa = Math.min(paso, n - 1);
  const { de, a } = aLaVista(x, ancho || 1100, n);
  const visibles = Array.from({ length: a - de }, (_, k) => de + k);
  if (activa < de) visibles.unshift(activa); else if (activa >= a) visibles.push(activa);

  const alTeclear = (e: KeyboardEvent, i: number) => {
    const caben = Math.max(1, Math.floor(ancho / PASO_DEL_MAPA) - 1);
    const va = { ArrowLeft: i - 1, ArrowRight: i + 1, PageUp: i - caben, PageDown: i + caben, Home: 0, End: n - 1 }[e.key];
    if (va === undefined) return;
    e.preventDefault();
    const nueva = Math.min(Math.max(va, 0), n - 1);
    if (nueva === i) return;
    enfocar.current = nueva;
    centrar(nueva);
  };

  // Con el ratón también se arrastra la cinta para recorrerla. El dedo ya lo hace solo.
  const mano = useRef<{ x0: number; corrido: number; movio: boolean } | null>(null);
  const alBajar = (e: ReactPointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    mano.current = { x0: e.clientX, corrido: riel.current!.scrollLeft, movio: false };
  };
  useEffect(() => {
    const alMover = (e: PointerEvent) => {
      const m = mano.current;
      if (!m || !riel.current) return;
      if (e.buttons === 0) { mano.current = null; return; }
      if (Math.abs(e.clientX - m.x0) > 5) m.movio = true;
      if (m.movio) riel.current.scrollLeft = m.corrido - (e.clientX - m.x0);
    };
    // El clic llega después de soltar: se olvida un instante más tarde.
    const alSoltar = () => { setTimeout(() => { mano.current = null; }, 0); };
    window.addEventListener("pointermove", alMover);
    window.addEventListener("pointerup", alSoltar);
    return () => { window.removeEventListener("pointermove", alMover); window.removeEventListener("pointerup", alSoltar); };
  }, []);

  return (
    <div className="cinta-riel mapa-riel" ref={riel} onScroll={(e) => setX(e.currentTarget.scrollLeft)} onPointerDown={alBajar} onDragStart={(e) => e.preventDefault()}>
      <div className="cinta-tira" style={{ width: largoDe(n), "--ancho": `${largoDe(n)}px` } as CSSProperties}>
        <span className="cinta-banda" aria-hidden="true" />
        <ol className="cinta-piezas" aria-label={nombre}>
          {visibles.map((i) => {
            const m = lista[i];
            return (
              <li key={m.piezas[0].id} aria-setsize={n} aria-posinset={i + 1} data-primero={m.lugar === 1 ? "true" : undefined}
                  style={{ left: MARGEN_DEL_MAPA + i * PASO_DEL_MAPA, "--accent": m.piezas[0].color } as CSSProperties}>
                <button
                  type="button" className="mapa-pieza" tabIndex={i === activa ? 0 : -1} aria-pressed={elegido === i}
                  ref={(b) => { if (b) botones.current.set(i, b); else botones.current.delete(i); }}
                  onKeyDown={(e) => alTeclear(e, i)} onFocus={() => setPaso(i)}
                  onClick={() => { if (!mano.current?.movio) elegir(i); }}
                ><Cara monton={m} mias={mias} /></button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/** Buscar por nombre, o ir a un lugar escribiendo su número. */
function Buscador({ piezas, idioma, hallada, lugar, tope }: {
  piezas: readonly PiezaDelMapa[]; idioma: string; hallada(p: PiezaDelMapa): void; lugar(n: number): void; tope: number;
}) {
  const t = useTextos().cintaMapa;
  const ids = useId();
  const [texto, setTexto] = useState("");
  const [numero, setNumero] = useState("");
  const nombres = useMemo(() => piezas.map((p) => ({ slug: p.id, nombre: p.nombre })), [piezas]);
  const encontrada = useMemo(() => {
    const id = hallar(nombres, texto, idioma);
    return id ? piezas.find((p) => p.id === id) ?? null : null;
  }, [nombres, piezas, texto, idioma]);
  return (
    <div className="mapa-buscar">
      <form role="search" onSubmit={(e: FormEvent) => { e.preventDefault(); if (encontrada) hallada(encontrada); }}>
        <label htmlFor={`${ids}b`}>{t.buscar}</label>
        <input id={`${ids}b`} type="search" value={texto} autoComplete="off" enterKeyHint="search" onChange={(e) => setTexto(e.target.value)} />
        <button type="submit" className="secondary">{t.ir}</button>
        <p className="note" role="status">{!texto.trim() ? "" : encontrada ? encontrada.nombre : t.noHay}</p>
      </form>
      {tope > 0 && (
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); const n = Number(numero); if (n >= 1) lugar(Math.min(Math.round(n), tope)); }}>
          <label htmlFor={`${ids}l`}>{t.irALugar}</label>
          <input id={`${ids}l`} type="number" inputMode="numeric" min={1} max={tope} value={numero} onChange={(e) => setNumero(e.target.value)} />
          <button type="submit" className="secondary">{t.ir}</button>
        </form>
      )}
    </div>
  );
}

/** Quiénes están en un montón, de a poco. */
function DelMonton({ monton, elegir }: { monton: Monton<PiezaDelMapa>; elegir(id: string): void }) {
  const todos = useTextos();
  const t = todos.cintaMapa;
  const [cuantos, setCuantos] = useState(DEL_MONTON);
  return (
    <>
      <p><strong>{monton.lugar === null ? t.montonSinVotos(monton.piezas.length) : t.comparten(monton.piezas.length, todos.comun.lugarLargo(monton.lugar))}</strong></p>
      <ul className="mapa-del-monton">
        {monton.piezas.slice(0, cuantos).map((p) => (
          <li key={p.id}><button type="button" className="chip" onClick={() => elegir(p.id)}><PostuladoImagen slug={p.slug} size={26} /> {p.nombre}</button></li>
        ))}
      </ul>
      {monton.piezas.length > cuantos && (
        <button type="button" className="secondary" onClick={() => setCuantos((c) => c + DEL_MONTON * 2)}>{t.verMas(monton.piezas.length - cuantos)}</button>
      )}
    </>
  );
}

/** Una pieza elegida: qué tiene, dónde se vota y, si se puede, a qué lugar llevarla. */
function Ficha({ pieza: p, tope, mia, volver, mover }: { pieza: PiezaDelMapa; tope: number; mia: boolean; volver?(): void; mover?(lugar: number): void }) {
  const todos = useTextos();
  const t = todos.cintaMapa;
  const id = useId();
  const [numero, setNumero] = useState("");
  return (
    <>
      <div className="mapa-ficha-quien">
        <PostuladoImagen slug={p.slug} size={56} />
        <p>
          <strong>{p.nombre}</strong>
          <span>{p.lugar === null ? (p.espera ? t.espera : t.sinVotos) : todos.comun.lugarLargo(p.lugar)}{todos.comun.punto}{p.dato}{mia ? `${todos.comun.punto}♥ ${t.favoritos}` : ""}</span>
          {p.detalle && <span>{p.detalle}</span>}
        </p>
      </div>
      <div className="mapa-ficha-mandos">
        {mover && (
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); const n = Math.round(Number(numero)); if (n >= 1) { mover(Math.min(n, tope)); setNumero(""); } }}>
            <label htmlFor={id}>{t.mover}</label>
            <input id={id} type="number" inputMode="numeric" min={1} max={tope} required value={numero} onChange={(e) => setNumero(e.target.value)} />
            <button type="submit">{t.moverBoton}</button>
          </form>
        )}
        {p.href && <Enlace href={p.href} className="button-link">{t.verTema}</Enlace>}
        {volver && <button type="button" className="secondary" onClick={volver}><span aria-hidden="true">←</span> {t.volverAlMonton}</button>}
      </div>
    </>
  );
}
