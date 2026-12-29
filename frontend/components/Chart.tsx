"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { EChartsType } from "echarts";
import { esAngosta } from "@/lib/graficas";
import { useReducedMotion } from "@/lib/motion";
import { safeTooltips } from "@/lib/escape";
import { useTextos } from "./Idioma";

function Cargando() {
  return <div className="chart-loading">{useTextos().graficas.cargando}</div>;
}

// ECharts solo corre en el navegador, y llega en su propio pedazo, con solo
// las piezas que usamos (GraficaECharts.tsx).
const ReactECharts = dynamic(() => import("./GraficaECharts"), {
  ssr: false,
  loading: () => <Cargando />,
});

type Opcion = Record<string, unknown>;
type Props = {
  /** Qué se pinta. Si depende del ancho (lib/graficas.ts), una función que lo recibe y dice también el alto. */
  option: Opcion | ((ancho: number) => { option: Opcion; alto: number });
  style?: CSSProperties;
  onEvents?: Record<string, (params: never) => void>;
  /** La gráfica ya creada, para quien necesita moverla (el mapa de la red). */
  onReady?: (grafica: EChartsType) => void;
};

/** Mientras no se sabe cuánto mide el lugar, se aparta el alto que pediría en una computadora. */
const ANCHO_SUPUESTO = 1068;

// Todas las gráficas pasan por aquí: respetan "reducir movimiento" y quedan
// ocultas para lectores de pantalla, que leen la tabla de ChartFigure.
// Los nombres que escribe la gente llegan escapados a los tooltips (lib/escape.ts).
export default function Chart({ option, style, onEvents, onReady }: Props) {
  const reduced = useReducedMotion();
  const cargando = useTextos().graficas.cargando;
  // Las gráficas se pintan en un lienzo y no heredan la letra de la página:
  // se la pasamos, ya resuelta, para que escriban con la letra de la identidad.
  const [fontFamily, setFontFamily] = useState<string | null>(null);
  useEffect(() => { setFontFamily(getComputedStyle(document.body).fontFamily); }, []);
  // ECharts pesa: se pide cuando la gráfica está por verse. Detrás de una puerta cerrada no se pide nunca (docs/PUERTAS.md).
  const lugar = useRef<HTMLDivElement>(null);
  const [cerca, setCerca] = useState(false);
  useEffect(() => {
    if (cerca || !lugar.current) return;
    if (!("IntersectionObserver" in window)) return setCerca(true);
    const vigia = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) setCerca(true); }, { rootMargin: "300px" });
    vigia.observe(lugar.current);
    return () => vigia.disconnect();
  }, [cerca]);
  // Cuánto mide el lugar. Detrás de una puerta cerrada mide 0: se espera a que se abra.
  const [ancho, setAncho] = useState(0);
  useEffect(() => {
    const el = lugar.current;
    if (!el) return;
    const medir = () => { if (el.clientWidth) setAncho(el.clientWidth); };
    medir();
    if (!("ResizeObserver" in window)) return;
    const vigia = new ResizeObserver(medir);
    vigia.observe(el);
    return () => vigia.disconnect();
  }, []);
  const aMedida = typeof option === "function" ? option(ancho || ANCHO_SUPUESTO) : null;
  const pinta = aMedida?.option ?? (option as Opcion);
  const caja = aMedida ? { height: aMedida.alto, ...style } : style;
  const base = fontFamily ? { textStyle: { fontFamily } } : {};
  const final: Opcion = reduced ? { ...base, ...pinta, animation: false } : { animationEasing: "cubicOut", ...base, ...pinta };
  // En una pantalla angosta el globo no se sale de la gráfica.
  const globo = final.tooltip as Opcion | undefined;
  if (globo && ancho && esAngosta(ancho)) final.tooltip = { confine: true, ...globo };
  return (
    <div ref={lugar} aria-hidden="true">
      {cerca && (ancho || !aMedida) ? <ReactECharts option={safeTooltips(final)} style={caja} onEvents={onEvents} onChartReady={onReady} notMerge lazyUpdate />
        : <div className="chart-loading" style={caja}>{cargando}</div>}
    </div>
  );
}
