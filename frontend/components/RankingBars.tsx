"use client";
import Chart from "./Chart";
import { colorEn } from "@/lib/palette";
import { displayName } from "@/lib/explorer";
import { barrasConNombreArriba, esAngosta, LETRA } from "@/lib/graficas";
import { medal, withPlaces } from "@/lib/places";
import type { RankingRow } from "@/lib/types";
import { GRAFICA } from "@/lib/verbena";

// Barras del tema: el primero arriba, cada candidato con su color. Solo cuentan
// los votos que dan el orden oficial, uno por fan; los Empujones van en su
// propia tabla, al lado (TablaDeEmpujones).
export default function RankingBars({ rows, colores }: { rows: RankingRow[]; colores?: Record<string, string> }) {
  const ordered = withPlaces(rows).reverse();
  const nombres = ordered.map((r) => `${medal(r.rank, r.votes) ?? `#${r.rank}`} ${displayName(r)}`);
  const pinta = (ancho: number) => {
    // En el celular, el nombre va encima de su barra (lib/graficas.ts).
    const encima = esAngosta(ancho) ? barrasConNombreArriba(nombres, ancho) : null;
    const option = {
      backgroundColor: "transparent",
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      grid: encima ? { left: 8, right: 48, top: 0, bottom: 28 } : { left: 8, right: 56, top: 8, bottom: 8, containLabel: true },
      xAxis: {
        type: "value", minInterval: 1,
        axisLabel: { color: GRAFICA.textoTenue, ...(encima && { fontSize: LETRA.chica }) },
        splitLine: { lineStyle: { color: GRAFICA.guiaSuave } },
      },
      yAxis: {
        type: "category",
        data: encima?.datos ?? nombres,
        axisLabel: { color: GRAFICA.texto, fontSize: 15, ...encima?.letrero },
        axisTick: { show: false },
        ...(encima && { axisLine: { show: false }, z: 3 }),
      },
      series: [{
        type: "bar",
        data: ordered.map((r) => ({
          value: r.votes,
          itemStyle: { color: colorEn(colores, r.candidate), borderRadius: [0, 10, 10, 0] },
        })),
        ...(encima ? { barWidth: encima.barra } : { barMaxWidth: 34 }),
        label: { show: true, position: "right", color: GRAFICA.texto, fontWeight: "bold", ...(encima && { fontSize: LETRA.titulo }) },
        animationDuration: 1100,
        animationDelay: (i: number) => (ordered.length - i) * 90,
      }],
    };
    return { option, alto: encima ? rows.length * encima.fila + 28 : Math.max(220, rows.length * 58) };
  };
  return <Chart option={pinta} />;
}
