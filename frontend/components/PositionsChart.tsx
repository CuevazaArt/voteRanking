"use client";
import Chart from "./Chart";
import { colorEn } from "@/lib/palette";
import { displayName, positionSeries } from "@/lib/explorer";
import { fechaOficial } from "@/lib/fechas";
import type { History, RankingRow } from "@/lib/types";
import { GRAFICA } from "@/lib/verbena";
import { useZonaLocal } from "./Fecha";
import { useTextos } from "./Idioma";

// Cómo sube y baja cada candidato a lo largo de la temporada (el 1º arriba).
export default function PositionsChart({ history, rows, until, colores }: {
  history: History; rows: RankingRow[]; until: number; colores?: Record<string, string>;
}) {
  const t = useTextos();
  const zona = useZonaLocal();
  const series = positionSeries(history, until);
  const names = new Map(rows.map((r) => [r.candidate, displayName(r)]));
  const count = Math.max(rows.length, 1);
  const option = {
    backgroundColor: "transparent",
    // El eje del tiempo, en la hora oficial del sitio (UTC), como las fechas.
    useUTC: true,
    tooltip: {
      trigger: "item",
      formatter: (p: { seriesName: string; value: [number, number] }) =>
        `${p.seriesName}: ${t.graficas.lugar(p.value[1])}<br/>${fechaOficial(new Date(p.value[0]).toISOString(), t, { zona, hora: true, estilo: "corto" })}`,
    },
    legend: { type: "scroll", bottom: 0, textStyle: { color: GRAFICA.textoTenue } },
    grid: { left: 40, right: 110, top: 16, bottom: 48 },
    xAxis: {
      type: "time",
      axisLabel: { color: GRAFICA.textoTenue },
      splitLine: { show: false },
    },
    yAxis: {
      type: "value", inverse: true, min: 1, max: count, interval: 1,
      axisLabel: { color: GRAFICA.textoTenue, formatter: (value: number) => t.comun.lugar(value) },
      splitLine: { lineStyle: { color: GRAFICA.guiaSuave } },
    },
    series: [...series.entries()].map(([candidate, points]) => ({
      name: names.get(candidate) ?? candidate,
      type: "line",
      step: "end",
      smooth: false,
      symbolSize: 7,
      lineStyle: { width: 4, color: colorEn(colores, candidate) },
      itemStyle: { color: colorEn(colores, candidate) },
      endLabel: { show: true, formatter: "{a}", color: colorEn(colores, candidate), fontWeight: "bold" },
      emphasis: { focus: "series" },
      data: points.map(([at, position]) => [at * 1000, position]),
      animationDuration: 1600,
    })),
  };
  return <Chart option={option} style={{ height: Math.max(280, count * 52 + 80) }} />;
}
