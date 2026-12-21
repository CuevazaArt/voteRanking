"use client";
import dynamic from "next/dynamic";
import { useEffect, useState, type CSSProperties } from "react";
import type { EChartsType } from "echarts";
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

type Props = {
  option: Record<string, unknown>;
  style?: CSSProperties;
  onEvents?: Record<string, (params: never) => void>;
  /** La gráfica ya creada, para quien necesita moverla (el mapa de la red). */
  onReady?: (grafica: EChartsType) => void;
};

// Todas las gráficas pasan por aquí: respetan "reducir movimiento" y quedan
// ocultas para lectores de pantalla, que leen la tabla de ChartFigure.
// Los nombres que escribe la gente llegan escapados a los tooltips (lib/escape.ts).
export default function Chart({ option, style, onEvents, onReady }: Props) {
  const reduced = useReducedMotion();
  // Las gráficas se pintan en un lienzo y no heredan la letra de la página:
  // se la pasamos, ya resuelta, para que escriban con la letra de la identidad.
  const [fontFamily, setFontFamily] = useState<string | null>(null);
  useEffect(() => { setFontFamily(getComputedStyle(document.body).fontFamily); }, []);
  const base = fontFamily ? { textStyle: { fontFamily } } : {};
  const final = reduced ? { ...base, ...option, animation: false } : { animationEasing: "cubicOut", ...base, ...option };
  return (
    <div aria-hidden="true">
      <ReactECharts option={safeTooltips(final)} style={style} onEvents={onEvents} onChartReady={onReady} notMerge lazyUpdate />
    </div>
  );
}
