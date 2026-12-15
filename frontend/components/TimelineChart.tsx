"use client";
import Chart from "./Chart";
import { colorFor } from "@/lib/palette";
import { pretty, type TimelineVote } from "@/lib/api";
import { GRAFICA } from "@/lib/verbena";
import { useTextos } from "./Idioma";

// Línea de tiempo: cada punto es un voto; cada fila, un ranking; el color, el candidato.
export default function TimelineChart({ votes }: { votes: TimelineVote[] }) {
  const t = useTextos();
  // Sin votos no hay nada que pintar: en vez de un marco vacío, se dice.
  if (!votes.length) return <p className="chart-empty">{t.portada.pulso.vacio}</p>;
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
        `${p.seriesName}<br/>${p.value[1]}<br/>${new Date(p.value[0]).toLocaleString(t.localidad)}`,
    },
    legend: { type: "scroll", bottom: 0, textStyle: { color: GRAFICA.textoTenue } },
    grid: { left: 180, right: 30, top: 20, bottom: 60 },
    xAxis: { type: "time", axisLabel: { color: GRAFICA.textoTenue }, splitLine: { show: false } },
    yAxis: {
      type: "category",
      data: rows,
      axisLabel: { color: GRAFICA.texto },
      splitLine: { show: true, lineStyle: { color: GRAFICA.guia } },
    },
    dataZoom: [{ type: "inside" }, { type: "slider", bottom: 30, height: 16 }],
    series,
  };
  return <Chart option={option} style={{ height: 420 }} />;
}
