"use client";
import Chart from "./Chart";
import { colorEn } from "@/lib/palette";
import { displayName } from "@/lib/explorer";
import { medal, withPlaces } from "@/lib/places";
import type { RankingRow } from "@/lib/types";
import { GRAFICA } from "@/lib/verbena";

// Barras del ranking: el primero arriba, cada candidato con su color.
export default function RankingBars({ rows, colores }: { rows: RankingRow[]; colores?: Record<string, string> }) {
  const ordered = withPlaces(rows).reverse();
  const option = {
    backgroundColor: "transparent",
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    grid: { left: 8, right: 56, top: 8, bottom: 8, containLabel: true },
    xAxis: {
      type: "value", minInterval: 1,
      axisLabel: { color: GRAFICA.textoTenue }, splitLine: { lineStyle: { color: GRAFICA.guiaSuave } },
    },
    yAxis: {
      type: "category",
      data: ordered.map((r) => `${medal(r.rank, r.votes) ?? `#${r.rank}`} ${displayName(r)}`),
      axisLabel: { color: GRAFICA.texto, fontSize: 15 },
      axisTick: { show: false },
    },
    series: [
      {
        type: "bar",
        barMaxWidth: 34,
        data: ordered.map((r) => ({
          value: r.votes,
          itemStyle: { color: colorEn(colores, r.candidate), borderRadius: [0, 10, 10, 0] },
        })),
        label: { show: true, position: "right", color: GRAFICA.texto, fontWeight: "bold" },
        animationDuration: 1100,
        animationDelay: (i: number) => (ordered.length - i) * 90,
      },
    ],
  };
  return <Chart option={option} style={{ height: Math.max(220, rows.length * 58) }} />;
}
