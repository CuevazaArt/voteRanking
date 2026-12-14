"use client";
import Chart from "./Chart";
import { colorFor } from "@/lib/palette";
import { displayName } from "@/lib/explorer";
import type { RankingRow } from "@/lib/types";

const MEDALS = ["🥇", "🥈", "🥉"];

// Barras del ranking: el primero arriba, cada candidato con su color.
export default function RankingBars({ rows }: { rows: RankingRow[] }) {
  const ordered = [...rows].reverse();
  const option = {
    backgroundColor: "transparent",
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    grid: { left: 8, right: 56, top: 8, bottom: 8, containLabel: true },
    xAxis: {
      type: "value", minInterval: 1,
      axisLabel: { color: "#9da5b0" }, splitLine: { lineStyle: { color: "#ffffff1f" } },
    },
    yAxis: {
      type: "category",
      data: ordered.map((r) => `${MEDALS[r.position - 1] ?? `#${r.position}`} ${displayName(r)}`),
      axisLabel: { color: "#dfe1e5", fontSize: 15 },
      axisTick: { show: false },
    },
    series: [
      {
        type: "bar",
        barMaxWidth: 34,
        data: ordered.map((r) => ({
          value: r.votes,
          itemStyle: { color: colorFor(r.candidate), borderRadius: [0, 10, 10, 0] },
        })),
        label: { show: true, position: "right", color: "#dfe1e5", fontWeight: "bold" },
        animationDuration: 1100,
        animationDelay: (i: number) => (ordered.length - i) * 90,
      },
    ],
  };
  return <Chart option={option} style={{ height: Math.max(220, rows.length * 58) }} />;
}
