"use client";
import Chart from "./Chart";
import { colorFor } from "@/lib/palette";
import { pretty, type TimelineVote } from "@/lib/api";

// Línea de tiempo: cada punto es un voto; cada fila, un ranking; el color, el candidato.
export default function TimelineChart({ votes }: { votes: TimelineVote[] }) {
  const rows = [...new Set(votes.map((v) => `${v.community} · ${v.ranking}`))];
  const candidates = [...new Set(votes.map((v) => v.candidate))];
  const series = candidates.map((cand) => ({
    name: pretty(cand),
    type: "scatter",
    symbolSize: 14,
    itemStyle: { color: colorFor(cand), opacity: 0.85 },
    data: votes
      .filter((v) => v.candidate === cand)
      .map((v) => [v.close_time * 1000, `${v.community} · ${v.ranking}`]),
  }));
  const option = {
    backgroundColor: "transparent",
    tooltip: {
      trigger: "item",
      formatter: (p: { seriesName: string; value: [number, string] }) =>
        `${p.seriesName}<br/>${p.value[1]}<br/>${new Date(p.value[0]).toLocaleString()}`,
    },
    legend: { type: "scroll", bottom: 0, textStyle: { color: "#c9ccd2" } },
    grid: { left: 180, right: 30, top: 20, bottom: 60 },
    xAxis: { type: "time", axisLabel: { color: "#9da5b0" }, splitLine: { show: false } },
    yAxis: {
      type: "category",
      data: rows,
      axisLabel: { color: "#dfe1e5" },
      splitLine: { show: true, lineStyle: { color: "#393b40" } },
    },
    dataZoom: [{ type: "inside" }, { type: "slider", bottom: 30, height: 16 }],
    series,
  };
  return <Chart option={option} style={{ height: 420 }} />;
}
