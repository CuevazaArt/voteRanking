"use client";
import Chart from "./Chart";
import { colorFor } from "@/lib/palette";
import { pretty, type RankingRow } from "@/lib/api";

export default function RankingBars({ rows }: { rows: RankingRow[] }) {
  const ordered = [...rows].reverse(); // el primero arriba
  const option = {
    backgroundColor: "transparent",
    tooltip: { trigger: "axis" },
    grid: { left: 140, right: 50, top: 10, bottom: 20 },
    xAxis: { type: "value", axisLabel: { color: "#bbb" }, splitLine: { lineStyle: { color: "#333" } } },
    yAxis: {
      type: "category",
      data: ordered.map((r) => `#${r.position} ${pretty(r.candidate)}`),
      axisLabel: { color: "#eee", fontSize: 14 },
    },
    series: [
      {
        type: "bar",
        data: ordered.map((r) => ({
          value: r.votes,
          itemStyle: { color: colorFor(r.candidate), borderRadius: [0, 8, 8, 0] },
        })),
        label: { show: true, position: "right", color: "#fff" },
        animationDuration: 900,
      },
    ],
  };
  return <Chart option={option} style={{ height: Math.max(220, rows.length * 56) }} />;
}
