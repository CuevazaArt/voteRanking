"use client";
import Chart from "./Chart";
import { colorFor } from "@/lib/palette";
import { displayName } from "@/lib/explorer";
import type { Radar } from "@/lib/types";

// Cada candidato visto en el ranking general y en sus dimensiones: qué parte
// de los votos tiene en cada una. Con menos de tres ejes, barras agrupadas.
export default function RadarChart({ radar }: { radar: Radar }) {
  const legend = { type: "scroll", bottom: 0, textStyle: { color: "#e6e6f0" } };
  if (radar.axes.length >= 3) {
    const option = {
      backgroundColor: "transparent",
      tooltip: { trigger: "item" },
      legend,
      radar: {
        indicator: radar.axes.map((a) => ({ name: a.label, max: 100 })),
        axisName: { color: "#f3f3f3", fontSize: 14 },
        splitLine: { lineStyle: { color: "#ffffff26" } },
        splitArea: { areaStyle: { color: ["#ffffff05", "#ffffff0d"] } },
        axisLine: { lineStyle: { color: "#ffffff26" } },
      },
      series: [{
        type: "radar",
        emphasis: { focus: "self", lineStyle: { width: 5 } },
        data: radar.candidates.map((c) => ({
          name: displayName(c),
          value: c.values,
          lineStyle: { color: colorFor(c.candidate), width: 3 },
          itemStyle: { color: colorFor(c.candidate) },
          areaStyle: { color: colorFor(c.candidate), opacity: 0.12 },
        })),
        animationDuration: 1200,
      }],
    };
    return <Chart option={option} style={{ height: 420 }} />;
  }
  const option = {
    backgroundColor: "transparent",
    tooltip: { trigger: "axis", valueFormatter: (v: number) => `${v}%` },
    legend,
    grid: { left: 8, right: 16, top: 16, bottom: 48, containLabel: true },
    xAxis: { type: "category", data: radar.axes.map((a) => a.label), axisLabel: { color: "#f3f3f3" } },
    yAxis: { type: "value", max: 100, axisLabel: { color: "#c9c9dc", formatter: "{value}%" },
             splitLine: { lineStyle: { color: "#ffffff14" } } },
    series: radar.candidates.map((c) => ({
      name: displayName(c), type: "bar", data: c.values,
      itemStyle: { color: colorFor(c.candidate), borderRadius: [8, 8, 0, 0] },
    })),
  };
  return <Chart option={option} style={{ height: 340 }} />;
}
