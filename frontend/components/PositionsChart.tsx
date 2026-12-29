"use client";
import Chart from "./Chart";
import { colorEn } from "@/lib/palette";
import { displayName, positionSeries } from "@/lib/explorer";
import { fechaOficial } from "@/lib/fechas";
import { anchoDeTexto, enRenglones, esAngosta, LETRA } from "@/lib/graficas";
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
  const nombreDe = (candidate: string) => names.get(candidate) ?? candidate;
  const pinta = (ancho: number) => {
    // En el celular cada línea lleva su nombre entero al final, en los renglones que
    // pida, y la leyenda, que diría lo mismo, no se repite abajo.
    const angosta = esAngosta(ancho);
    const partidos = new Map([...series.keys()].map((c) => [c, enRenglones(nombreDe(c), ancho * 0.32, LETRA.nombre)]));
    const renglones = [...partidos.values()];
    const margen = Math.ceil(Math.max(48, ...renglones.flat().map((r) => anchoDeTexto(r, LETRA.nombre) * 1.04))) + 14;
    const fila = Math.max(52, Math.max(1, ...renglones.map((r) => r.length)) * 17 + 10);
    const option = {
      backgroundColor: "transparent",
      // El eje del tiempo, en la hora oficial del sitio (UTC), como las fechas.
      useUTC: true,
      tooltip: {
        trigger: "item",
        formatter: (p: { seriesName: string; value: [number, number] }) =>
          `${p.seriesName}: ${t.graficas.lugar(p.value[1])}<br/>${fechaOficial(new Date(p.value[0]).toISOString(), t, { zona, hora: true, estilo: "corto" })}`,
      },
      ...(!angosta && { legend: { type: "scroll", bottom: 0, textStyle: { color: GRAFICA.textoTenue } } }),
      grid: angosta ? { left: 40, right: margen, top: fila / 2, bottom: fila / 2 + 20 } : { left: 40, right: 110, top: 16, bottom: 48 },
      xAxis: {
        type: "time",
        axisLabel: { color: GRAFICA.textoTenue, ...(angosta && { fontSize: LETRA.chica, hideOverlap: true, margin: fila / 2 - 6 }) },
        splitLine: { show: false },
      },
      yAxis: {
        type: "value", inverse: true, min: 1, max: count, interval: 1,
        axisLabel: {
          color: angosta ? GRAFICA.texto : GRAFICA.textoTenue, ...(angosta && { fontSize: LETRA.chica }),
          formatter: (value: number) => t.comun.lugar(value),
        },
        splitLine: { lineStyle: { color: GRAFICA.guiaSuave } },
      },
      series: [...series.entries()].map(([candidate, points]) => ({
        name: nombreDe(candidate),
        type: "line",
        step: "end",
        smooth: false,
        symbolSize: 7,
        lineStyle: { width: 4, color: colorEn(colores, candidate) },
        itemStyle: { color: colorEn(colores, candidate) },
        endLabel: {
          show: true, color: colorEn(colores, candidate), fontWeight: "bold",
          ...(angosta ? { formatter: () => partidos.get(candidate)!.join("\n"), fontSize: LETRA.nombre, lineHeight: 17 } : { formatter: "{a}" }),
        },
        emphasis: { focus: "series" },
        data: points.map(([at, position]) => [at * 1000, position]),
        animationDuration: 1600,
      })),
    };
    return { option, alto: angosta ? Math.max(1, count - 1) * fila + fila + 20 : Math.max(280, count * 52 + 80) };
  };
  return <Chart option={pinta} />;
}
