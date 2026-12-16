"use client";
import Chart from "./Chart";
import { displayName } from "@/lib/explorer";
import { colorDeRegion, type RegionEnGrafica } from "@/lib/familia";
import { medal, withPlaces } from "@/lib/places";
import type { RankingRow } from "@/lib/types";
import { GRAFICA } from "@/lib/verbena";

// Barras del ranking que agrupa a sus hermanos por región: el primero arriba
// y cada barra partida por región, para ver de dónde vienen los votos. El
// número al final de la barra es la suma, voto por voto. El color no es la
// única señal: la leyenda nombra cada región y la tabla trae los mismos datos.
export default function RegionBars({ rows, regiones }: { rows: RankingRow[]; regiones: RegionEnGrafica[] }) {
  const ordered = withPlaces(rows).map((r, i) => ({ r, i })).reverse();
  const option = {
    backgroundColor: "transparent",
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    legend: { top: 0, left: 8, itemGap: 16, textStyle: { color: GRAFICA.texto, fontSize: 13 } },
    grid: { left: 8, right: 56, top: 40, bottom: 8, containLabel: true },
    xAxis: {
      type: "value", minInterval: 1,
      axisLabel: { color: GRAFICA.textoTenue }, splitLine: { lineStyle: { color: GRAFICA.guiaSuave } },
    },
    yAxis: {
      type: "category",
      data: ordered.map(({ r }) => `${medal(r.rank, r.votes) ?? `#${r.rank}`} ${displayName(r)}`),
      axisLabel: { color: GRAFICA.texto, fontSize: 15 },
      axisTick: { show: false },
    },
    series: regiones.map((g, k) => ({
      name: g.nombre,
      type: "bar",
      stack: "regiones",
      barMaxWidth: 34,
      itemStyle: { color: colorDeRegion(g.region) },
      data: ordered.map(({ i }) => g.votos[i] ?? 0),
      // La suma va una sola vez, al final de la barra completa.
      ...(k === regiones.length - 1
        ? {
            label: {
              show: true, position: "right", color: GRAFICA.texto, fontWeight: "bold",
              formatter: (p: { dataIndex: number }) => String(ordered[p.dataIndex]?.r.votes ?? ""),
            },
          }
        : {}),
      animationDuration: 1100,
      animationDelay: (i: number) => (ordered.length - i) * 90 + k * 60,
    })),
  };
  return <Chart option={option} style={{ height: Math.max(260, rows.length * 58 + 40) }} />;
}
