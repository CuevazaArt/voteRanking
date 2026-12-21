"use client";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { deCerca, deLejos, faltanParaLaCima, PASO, PIEZA, recorrido, type Encuadre } from "@/lib/cinta";
import { displayName } from "@/lib/explorer";
import { useReducedMotion } from "@/lib/motion";
import { colorEn } from "@/lib/palette";
import { medal, withPlaces } from "@/lib/places";
import type { RankingRow } from "@/lib/types";
import Avatar from "./Avatar";
import { Enlace, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import { useWallet } from "./WalletProvider";

// Después de votar (punto 42 de la revisión de la alpha, palabras de Juan):
// "luego precentar el rankingribbon, de cerca donde estn los candidato(s) del
// usuario [...] y luego alejarlo para ver su ubucacion en el contexto general".
//
// Es la cinta de la comunidad, no la del fan: dice dónde quedó su voto. El
// dibujo es adorno (aria-hidden); lo que cuenta va escrito debajo.

/** Lo que tarda en ir de un favorito a otro, en alejarse, y lo que se detiene en cada uno (segundos).
 * Con tres favoritos dura menos de cinco segundos: no hace falta un botón de pausa (WCAG 2.2.2). */
const VIAJE = 0.6, LEJOS = 1.1, PARADA = 0.85;
const ALTO = 178;

type Props = {
  rows: RankingRow[];
  /** El candidato que acaba de recibir el voto. */
  votado: string;
  /** Todos los que tienen un voto suyo aquí. */
  mios: string[];
  /** La fiesta ya terminó: la cámara puede empezar. */
  empieza: boolean;
  /** A dónde va "Acomodar mi propia cinta". */
  destino: string;
  alSalir(): void;
  /** Los colores del ranking entero (lib/palette.ts). */
  colores?: Record<string, string>;
};

export default function CintaTrasVotar({ rows, votado, mios, empieza, destino, alSalir, colores }: Props) {
  const todos = useTextos();
  const t = todos.cinta.camara;
  const quieto = useReducedMotion();
  const { address } = useWallet();
  // Los votos del veredicto llegan antes que la tabla nueva: el orden se rehace aquí.
  const filas = useMemo(() => withPlaces(
    rows.map((r, i) => ({ r, i })).sort((a, b) => b.r.votes - a.r.votes || a.i - b.i).map(({ r }) => r), { recompute: true },
  ), [rows]);
  const total = filas.length;
  const suyos = useMemo(() => new Set([votado, ...mios]), [votado, mios]);
  const lugares = filas.flatMap((f, i) => (suyos.has(f.candidate) ? [i] : []));
  const suya = filas.find((f) => f.candidate === votado);
  const caja = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(0);
  useEffect(() => {
    const d = caja.current;
    if (!d) return;
    const mide = () => setAncho(d.clientWidth);
    mide();
    const vigia = new ResizeObserver(mide);
    vigia.observe(d);
    return () => vigia.disconnect();
  }, []);

  // En un celular puede quedar abajo de la hoja: al empezar se asoma, sin mover más de lo necesario.
  const seccion = useRef<HTMLElement>(null);
  useEffect(() => {
    if (empieza) seccion.current?.scrollIntoView({ block: "nearest", behavior: quieto ? "auto" : "smooth" });
  }, [empieza, quieto]);

  if (!suya || total < 2) return null;
  const faltan = faltanParaLaCima(filas, votado) ?? 0;
  const nombre = displayName(suya);
  return (
    <section ref={seccion} className="camara" aria-labelledby="camara-titulo">
      <h3 id="camara-titulo">{t.titulo}</h3>
      <div ref={caja} aria-hidden="true">
        {ancho > 0 && (quieto ? (
          <>
            <Vista filas={filas} suyos={suyos} encuadre={deCerca(filas.indexOf(suya), ancho)} address={address} colores={colores} />
            <Vista filas={filas} suyos={suyos} encuadre={deLejos(total, ancho)} address={address} colores={colores} />
          </>
        ) : (
          <Recorrido filas={filas} suyos={suyos} paradas={recorrido(lugares, total, ancho)} address={address} empieza={empieza} colores={colores} />
        ))}
      </div>
      <p className="camara-dice">
        {faltan === 0 ? t.cima(nombre, total) : t.faltan(nombre, todos.comun.lugar(suya.rank), total, faltan)}
      </p>
      <p><Enlace href={destino} onClick={alSalir}>{t.acomodar}</Enlace></p>
    </section>
  );
}

type Dibujo = { filas: (RankingRow & { rank: number })[]; suyos: Set<string>; address: string | null; colores?: Record<string, string> };

/** La película: se detiene en cada favorito y luego se aleja. Un toque la termina o la repite. */
function Recorrido({ filas, suyos, paradas, address, empieza, colores }: Dibujo & { paradas: Encuadre[]; empieza: boolean }) {
  const inicio = paradas[0];
  const x = useMotionValue(inicio.x);
  const escala = useMotionValue(inicio.escala);
  const [lejos, setLejos] = useState(false);
  const [vez, setVez] = useState(0);
  const corte = useRef<(() => void) | null>(null);
  const llave = paradas.map((p) => `${p.x}:${p.escala}`).join("|");
  const guion = useRef(paradas);
  guion.current = paradas;

  useEffect(() => {
    const p = guion.current;
    const fin = p[p.length - 1];
    let vivo = true;
    let actual: { stop(): void }[] = [];
    setLejos(false);
    x.set(p[0].x); escala.set(p[0].escala);
    if (!empieza) return;
    const ir = async (e: Encuadre, dura: number) => {
      const ajuste = { duration: dura, ease: [0.45, 0, 0.2, 1] as const };
      const a = animate(x, e.x, ajuste), b = animate(escala, e.escala, ajuste);
      actual = [a, b];
      await Promise.all([a, b]);
    };
    const espera = (s: number) => new Promise((listo) => setTimeout(listo, s * 1000));
    void (async () => {
      for (let i = 0; i < p.length; i++) {
        if (!vivo) return;
        if (p[i].en === null) setLejos(true);
        if (i > 0) await ir(p[i], p[i].en === null ? LEJOS : VIAJE);
        if (!vivo) return;
        if (p[i].en !== null) await espera(PARADA);
      }
    })();
    const corta = () => {
      if (!vivo) return;
      vivo = false;
      for (const a of actual) a.stop();
      x.set(fin.x); escala.set(fin.escala);
      setLejos(true);
    };
    corte.current = corta;
    return () => { vivo = false; for (const a of actual) a.stop(); };
  }, [empieza, vez, llave, x, escala]);

  return (
    <div className="camara-vista" data-lejos={lejos ? "true" : undefined} style={{ height: ALTO }}
         onClick={() => (lejos ? setVez((n) => n + 1) : corte.current?.())}>
      <motion.div className="camara-tira" style={{ x, scale: escala, width: filas.length * PASO }}>
        <Tira filas={filas} suyos={suyos} address={address} colores={colores} />
      </motion.div>
      <Marcas filas={filas} suyos={suyos} address={address} encuadre={paradas[paradas.length - 1]} />
    </div>
  );
}

/** Una imagen fija de la cinta: para quien pidió menos movimiento. */
function Vista({ encuadre, ...dibujo }: Dibujo & { encuadre: Encuadre }) {
  const lejos = encuadre.en === null;
  return (
    <div className="camara-vista" data-lejos={lejos ? "true" : undefined} style={{ height: ALTO }}>
      <div className="camara-tira" style={{
        width: dibujo.filas.length * PASO, transform: `translateX(${encuadre.x}px) scale(${encuadre.escala})`,
      }}>
        <Tira {...dibujo} />
      </div>
      {lejos && <Marcas filas={dibujo.filas} suyos={dibujo.suyos} address={dibujo.address} encuadre={encuadre} />}
    </div>
  );
}

function Tira({ filas, suyos, address, colores }: Dibujo) {
  const lugar = useTextos().comun.lugar;
  return (
    <>
      <span className="cinta-banda" />
      {filas.map((f, i) => (
        <span key={f.candidate} className="camara-pieza" data-mia={suyos.has(f.candidate) ? "true" : undefined}
              style={{ left: i * PASO + (PASO - PIEZA) / 2, width: PIEZA, "--accent": colorEn(colores, f.candidate) } as CSSProperties}>
          <span className="cinta-lugar">{medal(f.rank, f.votes) ?? lugar(f.rank)}</span>
          <PostuladoImagen slug={f.candidate} size={56} />
          <span className="cinta-nombre">{displayName(f)}</span>
          {suyos.has(f.candidate) && <span className="cinta-mia">{address ? <Avatar address={address} size={26} /> : "♥"}</span>}
        </span>
      ))}
    </>
  );
}

/** De lejos las piezas son chicas: una marca del tamaño de siempre dice dónde está cada favorito. */
function Marcas({ filas, suyos, address, encuadre }: Omit<Dibujo, "colores"> & { encuadre: Encuadre }) {
  const lugar = useTextos().comun.lugar;
  return (
    <>
      {filas.map((f, i) => suyos.has(f.candidate) && (
        <span key={f.candidate} className="camara-marca" style={{ left: encuadre.x + (i + 0.5) * PASO * encuadre.escala }}>
          {address ? <Avatar address={address} size={24} /> : "♥"}
          <b>{lugar(f.rank)}</b>
        </span>
      ))}
    </>
  );
}
