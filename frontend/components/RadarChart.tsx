"use client";
import Chart from "./Chart";
import { colorEn } from "@/lib/palette";
import { displayName } from "@/lib/explorer";
import type { Radar } from "@/lib/types";
import { GRAFICA } from "@/lib/verbena";

// Qué parte del lado corto ocupa el radar. Va fijado porque lo que trae ECharts de
// fábrica cambió (75 % en la 5, 50 % en la 6).
const RADIO = { ancho: "72%", angosto: "50%" };

// Cada candidato visto en el Gran Ranking y en sus dimensiones: qué parte
// de los votos tiene en cada una. Con menos de tres ejes, barras agrupadas.
export default function RadarChart({ radar, colores }: { radar: Radar; colores?: Record<string, string> }) {
  const legend = { type: "scroll", bottom: 0, textStyle: { color: GRAFICA.textoTenue } };
  if (radar.axes.length >= 3) {
    const option = {
      backgroundColor: "transparent",
      tooltip: { trigger: "item" },
      legend,
      radar: {
        radius: RADIO.ancho,
        indicator: radar.axes.map((a) => ({ name: a.label, max: 100 })),
        axisName: { color: GRAFICA.texto, fontSize: 14 },
        splitLine: { lineStyle: { color: GRAFICA.guiaSuave } },
        splitArea: { areaStyle: { color: [GRAFICA.franja[0], GRAFICA.franja[1]] } },
        axisLine: { lineStyle: { color: GRAFICA.guiaSuave } },
      },
      series: [{
        type: "radar",
        emphasis: { focus: "self", lineStyle: { width: 5 } },
        data: radar.candidates.map((c) => ({
          name: displayName(c),
          value: c.values,
          lineStyle: { color: colorEn(colores, c.candidate), width: 3 },
          itemStyle: { color: colorEn(colores, c.candidate) },
          areaStyle: { color: colorEn(colores, c.candidate), opacity: 0.12 },
        })),
        animationDuration: 1200,
      }],
      // En una pantalla angosta, más chico: así los nombres de los lados caben enteros.
      media: [
        { query: { maxWidth: 520 }, option: { radar: { radius: RADIO.angosto } } },
        { query: { minWidth: 521 }, option: { radar: { radius: RADIO.ancho } } },
      ],
    };
    return <Chart option={option} style={{ height: 420 }} />;
  }
  const option = {
    backgroundColor: "transparent",
    tooltip: { trigger: "axis", valueFormatter: (v: number) => `${v}%` },
    legend,
    grid: { left: 8, right: 16, top: 16, bottom: 48, containLabel: true },
    xAxis: { type: "category", data: radar.axes.map((a) => a.label), axisLabel: { color: GRAFICA.texto } },
    yAxis: { type: "value", max: 100, axisLabel: { color: GRAFICA.textoTenue, formatter: "{value}%" },
             splitLine: { lineStyle: { color: GRAFICA.guiaSuave } } },
    series: radar.candidates.map((c) => ({
      name: displayName(c), type: "bar", data: c.values,
      itemStyle: { color: colorEn(colores, c.candidate), borderRadius: [8, 8, 0, 0] },
    })),
  };
  return <Chart option={option} style={{ height: 340 }} />;
}
