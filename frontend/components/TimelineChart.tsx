"use client";
import Chart from "./Chart";
import { colorFor } from "@/lib/palette";
import { pretty, type TimelineVote } from "@/lib/api";
import { escapeHtml } from "@/lib/escape";
import { fechaOficial } from "@/lib/fechas";
import { enRenglones, esAngosta, LETRA, leyendaAngosta } from "@/lib/graficas";
import { temaCorto } from "@/lib/ultimo";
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
  const nombreDe = (cand: string) => nombres[cand] ?? pretty(cand);
  const pinta = (ancho: number) => {
    // En el celular la pregunta va entera sobre su fila, y los puntos usan todo el ancho.
    const angosta = esAngosta(ancho);
    const preguntas = new Map(rows.map((r) => [r, enRenglones(titulo(r), ancho - 24, LETRA.nombre)]));
    const letras = Math.max(...[...preguntas.values()].map((r) => r.length)) * 18;
    const fila = letras + 34;
    const abajo = angosta ? leyendaAngosta(candidates.map(nombreDe), ancho, GRAFICA.texto) : null;
    // De abajo hacia arriba: la leyenda, el deslizador y las fechas, cada uno en su sitio.
    const pie = (abajo?.alto ?? 30) + (abajo ? 64 : 48);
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
      legend: abajo?.leyenda ?? { type: "scroll", bottom: 0, textStyle: { color: GRAFICA.textoTenue } },
      grid: abajo ? { left: 16, right: 16, top: 4, bottom: pie } : { left: 180, right: 30, top: 20, bottom: pie },
      xAxis: {
        type: "time",
        axisLabel: { color: GRAFICA.textoTenue, ...(abajo && { fontSize: LETRA.chica, hideOverlap: true }) },
        splitLine: { show: false },
      },
      yAxis: {
        type: "category",
        data: rows,
        axisLabel: abajo
          ? {
              color: GRAFICA.texto, fontSize: LETRA.nombre, lineHeight: 18, interval: 0,
              inside: true, margin: -8, align: "left", verticalAlign: "bottom", padding: [0, 0, fila / 2 - letras - 4, 0],
              formatter: (topic: string) => preguntas.get(topic)!.join("\n"),
            }
          // Sin la entrada de la pregunta, que todas comparten: cortadas, se leían iguales. Entera sale en el globo.
          : { color: GRAFICA.texto, formatter: (topic: string) => temaCorto(titulo(topic)), width: 168, overflow: "truncate" },
        ...(abajo && { axisLine: { show: false }, axisTick: { show: false }, z: 3 }),
        splitLine: { show: true, lineStyle: { color: GRAFICA.guia } },
      },
      // Con el dedo, la página debe seguir bajando: ahí el tiempo solo se acerca con el deslizador.
      dataZoom: [
        ...(abajo ? [] : [{ type: "inside" }]),
        abajo ? { type: "slider", bottom: abajo.alto + 8, height: 24, left: 24, right: 24, handleSize: "130%", showDetail: false }
          : { type: "slider", bottom: 30, height: 16 },
      ],
      series: candidates.map((cand) => ({
        name: nombreDe(cand),
        type: "scatter",
        symbolSize: 14,
        itemStyle: { color: colorFor(cand), opacity: 0.85 },
        // En el celular el punto baja a la mitad libre de su fila, debajo de la pregunta.
        ...(abajo && { symbolOffset: [0, letras / 2 + 2] }),
        data: votes
          .filter((v) => v.candidate === cand)
          .map((v) => [v.close_time * 1000, v.topic]),
      })),
    };
    return { option, alto: abajo ? 4 + rows.length * fila + pie : 420 };
  };
  return <Chart option={pinta} />;
}
