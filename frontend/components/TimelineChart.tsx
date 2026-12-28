"use client";
import Chart from "./Chart";
import { colorFor } from "@/lib/palette";
import { pretty, type TimelineVote } from "@/lib/api";
import { escapeHtml } from "@/lib/escape";
import { fechaOficial } from "@/lib/fechas";
import { GRAFICA } from "@/lib/verbena";
import { useZonaLocal } from "./Fecha";
import { useTextos } from "./Idioma";

// Línea de tiempo: cada punto es un voto; cada fila, un tema; el color, el candidato.
// `titulos` y `nombres` dicen cómo se llaman en el idioma de la página, por nombre corto
// (lib/explorer.ts, nombresDeLosVotos); lo que falte se escribe con el nombre corto.
export default function TimelineChart({ votes, titulos = {}, nombres = {} }: {
  votes: TimelineVote[]; titulos?: Record<string, string>; nombres?: Record<string, string>;
}) {
  const t = useTextos();
  const zona = useZonaLocal();
  // Sin votos no hay nada que pintar: en vez de un marco vacío, se dice.
  if (!votes.length) return <p className="chart-empty">{t.portada.pulso.vacio}</p>;
  const titulo = (topic: string) => titulos[topic] ?? pretty(topic);
  // Cada fila es un tema, por su nombre corto (único en el sitio); lo que se lee es su título.
  const rows = [...new Set(votes.map((v) => v.topic))];
  const candidates = [...new Set(votes.map((v) => v.candidate))];
  const series = candidates.map((cand) => ({
    name: nombres[cand] ?? pretty(cand),
    type: "scatter",
    symbolSize: 14,
    itemStyle: { color: colorFor(cand), opacity: 0.85 },
    data: votes
      .filter((v) => v.candidate === cand)
      .map((v) => [v.close_time * 1000, v.topic]),
  }));
  const option = {
    backgroundColor: "transparent",
    // El eje del tiempo, en la hora oficial del sitio (UTC), como las fechas.
    useUTC: true,
    tooltip: {
      trigger: "item",
      // El nombre del candidato ya llega escapado (lib/escape.ts); el título sale de aquí y se escapa aquí.
      formatter: (p: { seriesName: string; value: [number, string] }) =>
        `${p.seriesName}<br/>${escapeHtml(titulo(p.value[1]))}<br/>${fechaOficial(new Date(p.value[0]).toISOString(), t, { zona, hora: true, estilo: "corto" })}`,
    },
    legend: { type: "scroll", bottom: 0, textStyle: { color: GRAFICA.textoTenue } },
    grid: { left: 180, right: 30, top: 20, bottom: 60 },
    xAxis: { type: "time", axisLabel: { color: GRAFICA.textoTenue }, splitLine: { show: false } },
    yAxis: {
      type: "category",
      data: rows,
      // Un título más largo que el margen se corta con puntos suspensivos; entero sale en el globo.
      axisLabel: { color: GRAFICA.texto, formatter: titulo, width: 168, overflow: "truncate" },
      splitLine: { show: true, lineStyle: { color: GRAFICA.guia } },
    },
    dataZoom: [{ type: "inside" }, { type: "slider", bottom: 30, height: 16 }],
    series,
  };
  return <Chart option={option} style={{ height: 420 }} />;
}
