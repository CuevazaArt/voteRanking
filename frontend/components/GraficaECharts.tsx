"use client";
import EChartsReactCore from "echarts-for-react/lib/core";
import type { EChartsReactProps } from "echarts-for-react/lib/types";
import * as echarts from "echarts/core";
import { BarChart, EffectScatterChart, GraphChart, LineChart, LinesChart, RadarChart, ScatterChart } from "echarts/charts";
import {
  DataZoomComponent, GridComponent, LegendComponent, RadarComponent, TooltipComponent,
} from "echarts/components";
import { LabelLayout } from "echarts/features";
import { CanvasRenderer } from "echarts/renderers";

// ECharts por piezas: solo lo que pintan las gráficas del sitio, no la
// librería entera (~1 MB). Si una gráfica nueva usa otro tipo de serie o de
// componente (p. ej. "pie" o "visualMap"), hay que sumarlo aquí o no se pinta.
//
// - Series: barras (RankingBars, RadarChart con pocos ejes), líneas
//   (PositionsChart), radar (RadarChart), red (NetworkGraph, con las
//   luces que viajan, "lines", y los que laten, "effectScatter") y puntos
//   (TimelineChart, la gráfica de la portada).
// - Componentes: tooltip (trae el axisPointer), leyenda (también la que se
//   desplaza), rejilla con ejes, radar y dataZoom (deslizador y rueda).
// - LabelLayout: "labelLayout: { hideOverlap }" de la red.
echarts.use([
  BarChart, EffectScatterChart, GraphChart, LineChart, LinesChart, RadarChart, ScatterChart,
  DataZoomComponent, GridComponent, LegendComponent, RadarComponent, TooltipComponent,
  LabelLayout, CanvasRenderer,
]);

export default function GraficaECharts(props: Omit<EChartsReactProps, "echarts">) {
  return <EChartsReactCore echarts={echarts} {...props} />;
}
