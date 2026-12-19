"use client";
import Chart from "./Chart";
import { useTextos } from "./Idioma";
import Rico from "./Rico";
import { colorEn } from "@/lib/palette";
import { composicion, veredictoOrganico } from "@/lib/composicion";
import { escapeHtml } from "@/lib/escape";
import { displayName } from "@/lib/explorer";
import { medal, withPlaces } from "@/lib/places";
import type { RankingRow } from "@/lib/types";
import { GRAFICA } from "@/lib/verbena";

// Rayas sobre el color del candidato: así se ve el empujón comprado aun sin
// distinguir colores (y la gráfica dice lo mismo en su tabla).
const RAYADO = {
  symbol: "rect", symbolSize: 1, dashArrayX: [1, 0], dashArrayY: [3, 4], rotation: -Math.PI / 4,
  color: "rgba(26, 20, 48, 0.55)",
};

// Barras del ranking: el primero arriba, cada candidato con su color. Con el
// desglose de la temporada, cada barra se parte en votos de cariño (gratis,
// liso) y empujones comprados (pagados, rayado), y el globo cuenta los fans
// (decisión del fundador, 19 de diciembre de 2026: que una compra se vea).
export default function RankingBars({ rows, colores }: { rows: RankingRow[]; colores?: Record<string, string> }) {
  const t = useTextos().ranking.composicion;
  const ordered = withPlaces(rows).reverse();
  const partes = composicion(ordered);
  const conPagados = Boolean(partes?.some((p) => p.pagados > 0));
  const veredicto = veredictoOrganico(rows);
  const etiqueta = (r: RankingRow & { rank: number }) => `${medal(r.rank, r.votes) ?? `#${r.rank}`} ${displayName(r)}`;
  const base = {
    type: "bar" as const,
    stack: "votos",
    barMaxWidth: 34,
    animationDuration: 1100,
    animationDelay: (i: number) => (ordered.length - i) * 90,
  };
  const series = partes
    ? [
      {
        ...base,
        name: t.gratis,
        data: partes.map((p, i) => ({
          value: p.gratis,
          itemStyle: {
            color: colorEn(colores, ordered[i].candidate), borderRadius: p.pagados ? 0 : [0, 10, 10, 0], decal: "none",
          },
        })),
        // Sin pagados en la fila, el total va al final de la parte lisa.
        label: {
          show: true, position: "right", color: GRAFICA.texto, fontWeight: "bold",
          formatter: (p: { dataIndex: number }) => (partes[p.dataIndex].pagados ? "" : String(partes[p.dataIndex].total)),
        },
      },
      {
        ...base,
        name: t.pagados,
        data: partes.map((p, i) => ({
          value: p.pagados,
          itemStyle: {
            color: colorEn(colores, ordered[i].candidate), opacity: 0.8, decal: RAYADO, borderRadius: [0, 10, 10, 0],
          },
        })),
        label: {
          show: true, position: "right", color: GRAFICA.texto, fontWeight: "bold",
          formatter: (p: { dataIndex: number }) => (partes[p.dataIndex].pagados ? String(partes[p.dataIndex].total) : ""),
        },
      },
    ]
    : [
      {
        ...base,
        data: ordered.map((r) => ({
          value: r.votes,
          itemStyle: { color: colorEn(colores, r.candidate), borderRadius: [0, 10, 10, 0] },
        })),
        label: { show: true, position: "right", color: GRAFICA.texto, fontWeight: "bold" },
      },
    ];
  const option = {
    backgroundColor: "transparent",
    // ECharts solo pinta las rayas (decal) con aria encendido; la gráfica sigue
    // oculta para lectores de pantalla, que leen la tabla (ChartFigure).
    ...(conPagados && { aria: { enabled: true, decal: { show: true } } }),
    tooltip: {
      trigger: "axis", axisPointer: { type: "shadow" },
      ...(partes && {
        // Los nombres los escribe la gente: van escapados (lib/escape.ts).
        formatter: (items: { dataIndex: number }[]) => {
          const i = items[0]?.dataIndex ?? 0;
          const p = partes[i];
          return [etiqueta(ordered[i]), `${t.gratis}: ${p.gratis}`, `${t.pagados}: ${p.pagados}`, `${t.fans}: ${p.fans}`]
            .map(escapeHtml).join("<br/>");
        },
      }),
    },
    grid: { left: 8, right: 56, top: 8, bottom: 8, containLabel: true },
    xAxis: {
      type: "value", minInterval: 1,
      axisLabel: { color: GRAFICA.textoTenue }, splitLine: { lineStyle: { color: GRAFICA.guiaSuave } },
    },
    yAxis: {
      type: "category",
      data: ordered.map(etiqueta),
      axisLabel: { color: GRAFICA.texto, fontSize: 15 },
      axisTick: { show: false },
    },
    series,
  };
  const ganador = veredicto ? rows.find((r) => r.candidate === veredicto.candidate) : undefined;
  return (
    <>
      <Chart option={option} style={{ height: Math.max(220, rows.length * 58) }} />
      {conPagados && <p className="note">{t.leyenda}</p>}
      {veredicto && ganador && (
        <p className="note organic-verdict">
          <Rico frase={veredicto.tipo === "otro" ? t.otro : t.igual} con={{ nombre: <strong>{displayName(ganador)}</strong> }} />
        </p>
      )}
    </>
  );
}
