"use client";
import dynamic from "next/dynamic";
import type { CSSProperties } from "react";
import { useReducedMotion } from "@/lib/motion";

// ECharts solo corre en el navegador.
const ReactECharts = dynamic(() => import("echarts-for-react"), {
  ssr: false,
  loading: () => <div className="chart-loading">Cargando gráfica…</div>,
});

type Props = {
  option: Record<string, unknown>;
  style?: CSSProperties;
  onEvents?: Record<string, (params: never) => void>;
};

// Todas las gráficas pasan por aquí: respetan "reducir movimiento" y quedan
// ocultas para lectores de pantalla, que leen la tabla de ChartFigure.
export default function Chart({ option, style, onEvents }: Props) {
  const reduced = useReducedMotion();
  const final = reduced ? { ...option, animation: false } : { animationEasing: "cubicOut", ...option };
  return (
    <div aria-hidden="true">
      <ReactECharts option={final} style={style} onEvents={onEvents} notMerge lazyUpdate />
    </div>
  );
}
