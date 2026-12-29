"use client";
import Chart from "./Chart";
import { displayName } from "@/lib/explorer";
import { colorDeRegion, type RegionEnGrafica } from "@/lib/familia";
import { barrasConNombreArriba, esAngosta, LETRA, leyendaAngosta } from "@/lib/graficas";
import { medal, withPlaces } from "@/lib/places";
import type { RankingRow } from "@/lib/types";
import { GRAFICA } from "@/lib/verbena";

// Barras del tema que agrupa a sus hermanos por región: el primero arriba
// y cada barra partida por región, para ver de dónde vienen los votos. El
// número al final de la barra es la suma, voto por voto. El color no es la
// única señal: la leyenda nombra cada región y la tabla trae los mismos datos.
export default function RegionBars({ rows, regiones }: { rows: RankingRow[]; regiones: RegionEnGrafica[] }) {
  const ordered = withPlaces(rows).map((r, i) => ({ r, i })).reverse();
  const nombres = ordered.map(({ r }) => `${medal(r.rank, r.votes) ?? `#${r.rank}`} ${displayName(r)}`);
  const pinta = (ancho: number) => {
    // En el celular, el nombre va encima de su barra y las regiones, abajo (lib/graficas.ts).
    const encima = esAngosta(ancho) ? barrasConNombreArriba(nombres, ancho) : null;
    const abajo = encima && leyendaAngosta(regiones.map((g) => g.nombre), ancho, GRAFICA.texto);
    const option = {
      backgroundColor: "transparent",
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      legend: abajo?.leyenda ?? { top: 0, left: 8, itemGap: 16, textStyle: { color: GRAFICA.texto, fontSize: 13 } },
      grid: abajo ? { left: 8, right: 48, top: 0, bottom: abajo.alto + 32 } : { left: 8, right: 56, top: 40, bottom: 8, containLabel: true },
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
      series: regiones.map((g, k) => ({
        name: g.nombre,
        type: "bar",
        stack: "regiones",
        ...(encima ? { barWidth: encima.barra } : { barMaxWidth: 34 }),
        itemStyle: { color: colorDeRegion(g.region) },
        data: ordered.map(({ i }) => g.votos[i] ?? 0),
        // La suma va una sola vez, al final de la barra completa.
        ...(k === regiones.length - 1
          ? {
              label: {
                show: true, position: "right", color: GRAFICA.texto, fontWeight: "bold", ...(encima && { fontSize: LETRA.titulo }),
                formatter: (p: { dataIndex: number }) => String(ordered[p.dataIndex]?.r.votes ?? ""),
              },
            }
          : {}),
        animationDuration: 1100,
        animationDelay: (i: number) => (ordered.length - i) * 90 + k * 60,
      })),
    };
    return { option, alto: encima && abajo ? rows.length * encima.fila + abajo.alto + 32 : Math.max(260, rows.length * 58 + 40) };
  };
  return <Chart option={pinta} />;
}
