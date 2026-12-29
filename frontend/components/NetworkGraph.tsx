"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { EChartsType } from "echarts";
import { esAngosta } from "@/lib/graficas";
import { imagenDe } from "@/lib/imagenes";
import { acomodar, direccion, largoDe, renglones, tipoDe, type NodoDeVista, type Punto, type Tipo, type Vista } from "@/lib/mapa";
import { MARCAS } from "@/lib/marcas";
import { useAnimacionesEnPausa } from "@/lib/motion";
import { enLaRed } from "@/lib/nombres";
import { escribirNumero } from "@/lib/numeros";
import { colorFor } from "@/lib/palette";
import { GRAFICA, VERBENA } from "@/lib/verbena";
import Chart from "./Chart";
import { Enlace, useRuta, useTextos } from "./Idioma";
import MarcaDeTipo from "./MarcaDeTipo";
import { rutaDelTema } from "@/lib/rutas";

// The Galaxy (docs/GALAXIA.md): el pedazo de la red que la página ya eligió
// (lib/mapa.ts). Cada galaxia es una galaxia con su color, con brazos de
// polvo y sus temas alrededor, que son sistemas; cada candidato es una
// estrella. Al tocar algo, viaja al centro y trae lo suyo. La forma dice qué es
// cada cosa; el color, de qué galaxia.
//
// Las luces que recorren las líneas acompañan. Las doradas, los anillos que
// laten y el brillo de una estrella sí dicen algo: votos en los últimos 7 días
// (lo mismo está escrito en la lista). Con las animaciones en pausa, o con el mapa fuera de la
// pantalla, no se mueve nada.

type Lugar = Map<string, Punto>;
/** Cuántas luces viajan a la vez: más no se distinguen y cansan al teléfono. */
const LUCES = 48;
/** El aire de las orillas, en pixeles, para que los nombres quepan. */
const ORILLA = { x: 116, y: 110 };
/** Desde qué tanto acercamiento se leen todos los nombres de la vista general. */
const PARA_LEER = 72;
/** Lo más cerca que se llega: el 12 % del dibujo a lo ancho. */
const MAS_CERCA = 12;

/** Un tono más claro u oscuro, para dar volumen a los soles. */
function tono(hex: string, hacia: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const meta = hacia > 0 ? 255 : 0;
  const canal = (v: number) => Math.round(v + (meta - v) * Math.abs(hacia));
  return `rgb(${canal((n >> 16) & 255)},${canal((n >> 8) & 255)},${canal(n & 255)})`;
}

const colorDe = (n: NodoDeVista) =>
  n.color ?? (n.kind === "candidate" ? colorFor(n.slug) : MARCAS[tipoDe(n.kind)].color);

/** El tamaño de cada cosa, en pixeles, antes de ajustarlo a la pantalla. */
function medida(n: NodoDeVista): number {
  const crece = Math.min(14, Math.sqrt(n.enlaces) * 2.4);
  if (n.anillo === 0) return n.kind === "galaxy" ? 46 + crece : 66;
  const base = n.kind === "candidate" ? 34 : n.kind === "galaxy" ? 36 : 24;
  return (n.anillo === 2 ? base * 0.72 : base) + (n.kind === "candidate" ? 0 : crece * 0.6);
}

/** Los brazos de una galaxia: motas en espiral alrededor de su galaxia. Siempre las mismas. */
function brazos(n: NodoDeVista, centro: Punto, radio: number, caja: { w: number; h: number }) {
  let semilla = [...n.slug].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const azar = () => { semilla = (semilla * 1664525 + 1013904223) >>> 0; return semilla / 4294967296; };
  const giro = azar() * Math.PI * 2;
  return Array.from({ length: 120 }, (_, i) => {
    const t = azar() ** 0.8;
    const a = giro + (i % 2) * Math.PI + t * 4.2 + (azar() - 0.5) * 0.45;
    const r = radio * (0.24 + 0.86 * t);
    return {
      value: [centro.x + (Math.cos(a) * r) / caja.w, centro.y + (Math.sin(a) * r * 0.62) / caja.h],
      symbolSize: 1.2 + azar() * 2.6 * (1.25 - t),
      itemStyle: { color: azar() > 0.7 ? VERBENA.papel : colorDe(n), opacity: 0.35 + 0.6 * (1 - t) },
    };
  });
}

function figura(n: NodoDeVista): string {
  if (n.kind === "galaxy") return "circle";
  const dibujo = n.kind === "candidate" ? imagenDe(n.slug) : null;
  return dibujo ? `image://${dibujo.archivo}` : `path://${MARCAS[tipoDe(n.kind)].trazo}`;
}

export default function NetworkGraph({ vista }: { vista: Vista }) {
  const router = useRouter();
  const ruta = useRuta();
  const textos = useTextos();
  const t = textos.red;
  const [llegando, ir] = useTransition();
  // null mientras no se sabe: se empieza quieto, para no mover nada a quien pidió calma.
  const enPausa = useAnimacionesEnPausa() !== false;
  const lienzo = useRef<HTMLDivElement>(null);
  const grafica = useRef<EChartsType | null>(null);
  const [caja, setCaja] = useState<{ w: number; h: number } | null>(null);
  // El globo con el nombre es para el cursor; con el dedo, tocar ya lleva al centro.
  const [conCursor, setConCursor] = useState(false);
  const [aLaVista, setALaVista] = useState(true);
  const [cerca, setCerca] = useState(false);
  const [seLee, setSeLee] = useState(false);
  // Hasta dónde se acercó la persona: sobrevive a los redibujos de una misma vista.
  const acercado = useRef<{ de: Vista; rangos: [number, number][] }>({ de: vista, rangos: [[0, 100], [0, 100]] });

  useEffect(() => {
    const el = lienzo.current;
    if (!el) return;
    const medir = () => setCaja((c) => {
      const [w, h] = [el.clientWidth, el.clientHeight];
      return c && c.w === w && c.h === h ? c : { w, h };
    });
    medir();
    const tamano = new ResizeObserver(medir);
    tamano.observe(el);
    const vigia = new IntersectionObserver(([e]) => setALaVista(e.isIntersecting));
    vigia.observe(el);
    // ECharts se queda con toda rueda que pasa por encima. Solo se le deja la que
    // viene con Ctrl (también el pellizco de un trackpad); la otra baja la página.
    const rueda = (e: WheelEvent) => { if (!e.ctrlKey) e.stopPropagation(); };
    el.addEventListener("wheel", rueda, { capture: true, passive: true });
    setConCursor(window.matchMedia?.("(hover: hover)").matches ?? false);
    return () => { tamano.disconnect(); vigia.disconnect(); el.removeEventListener("wheel", rueda, { capture: true }); };
  }, []);

  // Dónde va cada cosa, en partes de la caja (de -0.5 a 0.5): así un lugar de
  // la vista anterior sirve de salida para la siguiente aunque cambie la escala.
  const { lugares, escala } = useMemo(() => {
    if (!caja) return { lugares: new Map() as Lugar, escala: 1 };
    const { puntos, ancho, alto } = acomodar(vista, caja.w / caja.h);
    const porPixel = Math.max(ancho / Math.max(80, caja.w - Math.min(ORILLA.x, caja.w * 0.22)), alto / Math.max(80, caja.h - ORILLA.y));
    const enCaja: Lugar = new Map();
    for (const [id, p] of puntos) enCaja.set(id, { x: p.x / porPixel / caja.w, y: p.y / porPixel / caja.h });
    return { lugares: enCaja, escala: Math.min(1.15, Math.max(0.5, 1 / porPixel)) };
  }, [vista, caja]);

  // El viaje: primero todo se dibuja donde estaba (lo nuevo, encima de quien lo
  // trae) y enseguida sale hacia su lugar. La primera vez, todo sale del centro.
  const anteriores = useRef<Lugar>(new Map());
  const [llegada, setLlegada] = useState<Lugar | null>(null);
  useEffect(() => {
    if (!lugares.size) return;
    if (enPausa) { anteriores.current = lugares; setLlegada(lugares); return; }
    const espera = setTimeout(() => { anteriores.current = lugares; setLlegada(lugares); }, 40);
    return () => clearTimeout(espera);
  }, [lugares, enPausa]);
  const llego = llegada === lugares;
  useEffect(() => { setCerca(false); setSeLee(false); }, [vista]);
  // Las luces esperan a que todo esté en su sitio.
  const [quieto, setQuieto] = useState(false);
  useEffect(() => {
    if (!llego) { setQuieto(false); return; }
    const espera = setTimeout(() => setQuieto(true), enPausa ? 0 : 1000);
    return () => clearTimeout(espera);
  }, [llego, enPausa]);
  const conLuces = quieto && !enPausa && aLaVista;

  const option = useMemo(() => {
    const salida = (n: NodoDeVista): Punto =>
      anteriores.current.get(n.id) ?? anteriores.current.get(n.padre ?? "") ?? { x: 0, y: 0 };
    const donde = (n: NodoDeVista) => {
      const p = (llego ? lugares.get(n.id) : salida(n)) ?? { x: 0, y: 0 };
      return [p.x, p.y];
    };
    const porId = new Map(vista.nodos.map((n) => [n.id, n]));
    const curva = 0.14;
    const recorridos: number[] = [];
    const nodos = vista.nodos.map((n, i) => {
      const color = colorDe(n);
      // Lo que queda arriba de su galaxia lleva el nombre arriba: abajo taparía el sol.
      const [suyo, de] = [lugares.get(n.id), lugares.get(n.padre ?? "")];
      const arriba = !vista.centro && suyo && de && suyo.y < de.y - 0.02;
      // En el celular, un punto más grande: es donde se leía peor.
      const letra = (n.anillo === 0 ? 14 : n.anillo === 1 ? 12 : 11) + (esAngosta(caja?.w ?? 0) ? 1 : 0);
      const nombre = renglones(n.nombre, n.anillo === 0 && (caja?.w ?? 0) > 600 ? 22 : 18);
      // Junto a la orilla, el nombre se recorre hacia adentro en vez de salir cortado.
      const mitad = Math.max(...nombre.split("\n").map(largoDe)) * letra * 0.32 + 6;
      const enX = ((suyo?.x ?? 0) + 0.5) * (caja?.w ?? 0);
      recorridos[i] = cerca ? 0 : Math.max(0, mitad - enX) + Math.min(0, (caja?.w ?? 0) - mitad - enX);
      const lado = Math.max(n.anillo === 2 ? 14 : 20, medida(n) * escala);
      const sol = n.kind === "galaxy";
      return {
        id: n.id, name: n.nombre, value: donde(n), symbol: figura(n), symbolSize: lado, category: 0,
        votos: n.votos ?? 0, tipo: t.tipos[tipoDe(n.kind)],
        itemStyle: {
          color: sol
            ? { type: "radial", x: 0.36, y: 0.32, r: 0.8, colorStops: [
              { offset: 0, color: tono(color, 0.75) }, { offset: 0.45, color }, { offset: 1, color: tono(color, -0.5) }] }
            : color,
          shadowBlur: n.brillo ? 10 + 26 * n.brillo : sol ? 26 : n.anillo === 2 ? 0 : 10,
          shadowColor: n.brillo ? VERBENA.cempasuchil : color,
        },
        label: {
          // De lejos, solo las galaxias y lo que se mueve; al acercarse, todos los nombres.
          // Durante el viaje, ninguno: se encimarían.
          show: quieto && (Boolean(vista.centro) || n.anillo === 0 || (Boolean(n.votos) && (caja?.w ?? 0) > 600) || seLee),
          formatter: nombre.replaceAll("{", "("), position: arriba ? "top" : "bottom", distance: 5,
          color: n.anillo === 2 ? GRAFICA.textoTenue : GRAFICA.texto,
          fontSize: letra,
          fontWeight: n.anillo === 0 ? 800 : 500,
          align: "center", lineHeight: letra + (n.anillo === 1 || n.anillo === 0 ? 2 : 3),
          textBorderColor: VERBENA.noche, textBorderWidth: 3,
        },
      };
    });
    const lineas = vista.lineas.map((e) => {
      const [a, b] = [porId.get(e.source)!, porId.get(e.target)!];
      const deCerca = a.anillo + b.anillo <= 1;
      const deSuPadre = a.padre === b.id || b.padre === a.id;
      return {
        source: e.source, target: e.target,
        lineStyle: { color: colorDe(a.anillo <= b.anillo ? a : b), opacity: deCerca ? 0.5 : deSuPadre ? 0.26 : 0.1, width: deCerca ? 1.6 : 1, curveness: curva },
      };
    });
    // Las luces van de lo que cuelga hacia quien lo trae; primero, lo que tiene votos.
    const luces = !conLuces ? [] : vista.nodos.filter((n) => n.padre && porId.has(n.padre))
      .sort((a, b) => (b.votos ?? 0) - (a.votos ?? 0) || a.anillo - b.anillo).slice(0, LUCES)
      .map((n, i) => ({
        coords: [donde(n), donde(porId.get(n.padre!)!)],
        lineStyle: { curveness: curva },
        effect: {
          color: n.votos ? VERBENA.cempasuchil : tono(colorDe(n), 0.45),
          symbolSize: n.votos ? 5 : 2.6, period: n.votos ? 2.2 : 3.6 + ((i * 7) % 11) * 0.4,
        },
      }));
    const laten = !conLuces ? [] : vista.nodos.filter((n) => n.votos || (n.brillo ?? 0) > 0.6 || n.id === vista.centro).slice(0, 24).map((n) => ({
      value: donde(n), symbolSize: medida(n) * escala * 0.9,
      itemStyle: { color: n.votos || n.brillo ? VERBENA.cempasuchil : colorDe(n), opacity: 0.55 },
    }));
    const polvo = !quieto || !caja ? [] : vista.nodos.filter((n) => n.kind === "galaxy" && lugares.has(n.id)).flatMap((n) =>
      brazos(n, lugares.get(n.id)!, (n.anillo === 0 ? 118 : 60) * escala, caja));
    if (acercado.current.de !== vista) acercado.current = { de: vista, rangos: [[0, 100], [0, 100]] };
    const [rx, ry] = acercado.current.rangos;
    const eje = { type: "value", min: -0.5, max: 0.5, show: false };
    const zoom = { type: "inside", minSpan: MAS_CERCA, zoomOnMouseWheel: "ctrl", moveOnMouseWheel: false, throttle: 30,
      // Con todo a la vista no hay a dónde moverse: el dedo y la rueda siguen
      // bajando por la página. Ya de cerca, el dedo mueve el mapa.
      moveOnMouseMove: cerca, preventDefaultMouseMove: cerca };
    return {
      backgroundColor: "transparent",
      animation: llego,
      animationDuration: 500, animationDurationUpdate: 850, animationEasingUpdate: "cubicInOut",
      grid: { left: 0, right: 0, top: 0, bottom: 0 },
      xAxis: eje,
      yAxis: { ...eje, inverse: true },
      dataZoom: [
        { ...zoom, id: "x", xAxisIndex: 0, start: rx[0], end: rx[1] },
        { ...zoom, id: "y", yAxisIndex: 0, start: ry[0], end: ry[1] },
      ],
      tooltip: {
        show: conCursor, confine: true, backgroundColor: VERBENA.noche2, borderColor: VERBENA.linea, textStyle: { color: GRAFICA.texto },
        formatter: (p: { dataType?: string; name: string; data: { tipo?: string; votos?: number } }) => (p.dataType === "node"
          ? `<strong>${p.name}</strong><br>${p.data.tipo ?? ""}${p.data.votos ? `<br>${t.mapa.votosRecientes(p.data.votos)}` : ""}`
          : ""),
      },
      series: [
        {
          id: "red", type: "graph", coordinateSystem: "cartesian2d", layout: "none", zlevel: 1,
          data: nodos, links: lineas, categories: [{ name: "" }],
          labelLayout: (p: { dataIndex?: number; dataType?: string }) =>
            ({ hideOverlap: true, dx: p.dataType === "node" ? recorridos[p.dataIndex ?? -1] ?? 0 : 0 }),
          emphasis: { focus: "adjacency", scale: 1.18, label: { show: true }, lineStyle: { width: 3, opacity: 0.9 } },
          blur: { itemStyle: { opacity: 0.25 }, lineStyle: { opacity: 0.06 }, label: { opacity: 0.25 } },
        },
        {
          id: "polvo", type: "scatter", coordinateSystem: "cartesian2d", zlevel: 1, z: 1, silent: true, data: polvo,
          tooltip: { show: false }, animationDuration: 900,
        },
        {
          id: "laten", type: "effectScatter", coordinateSystem: "cartesian2d", zlevel: 0, silent: true, data: laten,
          symbol: "circle", rippleEffect: { brushType: "stroke", scale: 2.1, period: 4.5, number: 2 }, tooltip: { show: false },
        },
        {
          id: "luces", type: "lines", coordinateSystem: "cartesian2d", zlevel: 2, silent: true, data: luces,
          lineStyle: { width: 0, opacity: 0 }, tooltip: { show: false },
          effect: { show: conLuces, symbol: "circle", trailLength: 0.35 },
        },
      ],
    };
  }, [vista, lugares, llego, escala, conLuces, quieto, cerca, seLee, caja, conCursor, t]);

  const irA = useCallback((destino: string) => ir(() => router.push(ruta(destino), { scroll: false })), [router, ruta]);
  const onEvents = useMemo(() => ({
    click: (p: { dataType?: string; data?: { id?: string } }) => {
      const id = p.dataType === "node" ? p.data?.id : undefined;
      const n = id && vista.nodos.find((x) => x.id === id);
      if (!n) return;
      // Tocar un tema que ya está en el centro lo abre; lo demás viaja al centro.
      if (n.id !== vista.centro) irA(enLaRed(n.id));
      else if (n.kind === "topic") router.push(ruta(rutaDelTema(n.slug)));
    },
    datazoom: () => {
      const rangos = (grafica.current?.getOption().dataZoom ?? []) as { start: number; end: number }[];
      if (rangos.length < 2) return;
      acercado.current = { de: vista, rangos: rangos.map((z) => [z.start, z.end]) };
      const visto = rangos[0].end - rangos[0].start;
      setCerca(visto < 99.5);
      setSeLee(visto < PARA_LEER);
    },
  }), [vista, irA, router, ruta]);

  /** Acerca (factor < 1), aleja (> 1) o, con null, vuelve a verlo todo. */
  const acercar = (factor: number | null) => {
    const g = grafica.current;
    if (!g) return;
    const rangos = g.getOption().dataZoom as { start: number; end: number }[];
    const batch = rangos.map(({ start, end }, i) => {
      const ancho = factor === null ? 100 : Math.min(100, Math.max(MAS_CERCA, (end - start) * factor));
      const inicio = Math.min(100 - ancho, Math.max(0, (start + end) / 2 - ancho / 2));
      return { dataZoomIndex: i, start: inicio, end: inicio + ancho };
    });
    g.dispatchAction({ type: "dataZoom", batch, animation: { duration: enPausa ? 0 : 320, easing: "cubicOut" } } as never);
  };

  const filtrar = (tipo: Tipo) => {
    const ahora = vista.tipos.filter((x) => x.visible).map((x) => x.tipo);
    const tipos = ahora.includes(tipo) ? ahora.filter((x) => x !== tipo) : [...ahora, tipo];
    irA(direccion({ centro: vista.centro, tipos, soloActivos: vista.soloActivos }));
  };
  const elegidos = vista.tipos.filter((x) => x.visible).map((x) => x.tipo);

  return (
    <div className="mapa-marco" aria-busy={llegando}>
      <div className="mapa-filtros" role="group" aria-label={t.mapa.filtros}>
        {vista.tipos.map(({ tipo, cuantos, visible }) => (
          <button key={tipo} type="button" className="chip" aria-pressed={visible} onClick={() => filtrar(tipo)}>
            <MarcaDeTipo kind={tipo} size={14} /> {t.plurales[tipo]} <small>{escribirNumero(cuantos, textos.localidad)}</small>
          </button>
        ))}
        <button
          type="button" className="chip" aria-pressed={vista.soloActivos}
          onClick={() => irA(direccion({ centro: vista.centro, tipos: elegidos, soloActivos: !vista.soloActivos }))}
        >
          {t.mapa.activos}
        </button>
      </div>
      <div className="mapa-lienzo" ref={lienzo} data-cerca={cerca || undefined}>
        {caja && <Chart option={option} style={{ height: "100%" }} onEvents={onEvents as Record<string, (p: never) => void>} onReady={(g) => { grafica.current = g; }} />}
        <div className="mapa-controles" role="group" aria-label={t.mapa.controles}>
          <button type="button" className="secondary" onClick={() => acercar(0.6)} aria-label={t.mapa.acercar} title={t.mapa.acercar}><Trazo d="M12 5v14M5 12h14" /></button>
          <button type="button" className="secondary" onClick={() => acercar(1 / 0.6)} disabled={!cerca} aria-label={t.mapa.alejar} title={t.mapa.alejar}><Trazo d="M5 12h14" /></button>
          <button type="button" className="secondary" onClick={() => acercar(null)} disabled={!cerca} aria-label={t.mapa.centrar} title={t.mapa.centrar}><Trazo d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></button>
        </div>
      </div>
      <p className="mapa-atajos">
        {vista.centro && <Enlace href="/galaxy" scroll={false} className="chip">{t.mapa.todo}</Enlace>}
        <Enlace href="/galaxy?at=random" scroll={false} prefetch={false} className="chip">✦ {t.mapa.sorpresa}</Enlace>
      </p>
    </div>
  );
}

const Trazo = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
