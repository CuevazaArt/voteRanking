"use client";
import Chart from "./Chart";
import { colorEn } from "@/lib/palette";
import { displayName } from "@/lib/explorer";
import { enRenglones, esAngosta, LETRA, leyendaAngosta, radarAngosto, topeDePorcentaje } from "@/lib/graficas";
import type { Radar } from "@/lib/types";
import { GRAFICA } from "@/lib/verbena";

// Qué parte del lado corto ocupa el radar en una pantalla ancha. Va fijado porque lo que
// trae ECharts de fábrica cambió (75 % en la 5, 50 % en la 6).
const RADIO = "72%";

// Cada candidato visto en el Gran Ranking y en sus dimensiones: qué parte
// de los votos tiene en cada una. Con menos de tres ejes, barras agrupadas.
export default function RadarChart({ radar, colores }: { radar: Radar; colores?: Record<string, string> }) {
  const ancha = { type: "scroll", bottom: 0, textStyle: { color: GRAFICA.textoTenue } };
  const nombres = radar.candidates.map((c) => displayName(c));
  // En el celular la escala llega hasta donde hay votos, con sus porcentajes escritos: con
  // la de 100 %, las figuras quedaban amontonadas en el centro.
  const tope = topeDePorcentaje(radar.candidates.flatMap((c) => c.values));
  if (radar.axes.length >= 3) {
    const pinta = (ancho: number) => {
      const angosta = esAngosta(ancho) ? radarAngosto(radar.axes.map((a) => a.label), ancho) : null;
      const abajo = angosta && leyendaAngosta(nombres, ancho, GRAFICA.texto);
      const option = {
        backgroundColor: "transparent",
        tooltip: { trigger: "item" },
        legend: abajo?.leyenda ?? ancha,
        radar: {
          ...(angosta
            ? { radius: angosta.radio, center: ["50%", angosta.centro], startAngle: angosta.inicio, splitNumber: tope / 20, axisNameGap: 0 }
            : { radius: RADIO }),
          indicator: radar.axes.map((a, i) => {
            if (!angosta) return { name: a.label, max: 100 };
            const { texto, ...sitio } = angosta.letreros[i];
            return {
              name: texto, max: tope,
              nameTextStyle: { color: GRAFICA.texto, fontSize: LETRA.nombre, lineHeight: angosta.renglon, ...sitio },
              ...(i === 0 && { axisLabel: { show: true, showMinLabel: false, color: GRAFICA.textoTenue, fontSize: 12, formatter: "{value}%" } }),
            };
          }),
          axisName: { color: GRAFICA.texto, fontSize: 14 },
          splitLine: { lineStyle: { color: GRAFICA.guiaSuave } },
          splitArea: { areaStyle: { color: [GRAFICA.franja[0], GRAFICA.franja[1]] } },
          axisLine: { lineStyle: { color: GRAFICA.guiaSuave } },
        },
        series: [{
          type: "radar",
          emphasis: { focus: "self", lineStyle: { width: 5 } },
          data: radar.candidates.map((c) => ({
            name: displayName(c),
            value: c.values,
            lineStyle: { color: colorEn(colores, c.candidate), width: 3 },
            itemStyle: { color: colorEn(colores, c.candidate) },
            areaStyle: { color: colorEn(colores, c.candidate), opacity: 0.12 },
          })),
          animationDuration: 1200,
        }],
      };
      return { option, alto: angosta && abajo ? angosta.alto + abajo.alto + 8 : 420 };
    };
    return <Chart option={pinta} />;
  }
  const pinta = (ancho: number) => {
    const angosta = esAngosta(ancho);
    const abajo = angosta ? leyendaAngosta(nombres, ancho, GRAFICA.texto) : null;
    const ejes = radar.axes.map((a) => (angosta ? enRenglones(a.label, (ancho - 60) / radar.axes.length - 8, LETRA.nombre).join("\n") : a.label));
    const pie = Math.max(...ejes.map((e) => e.split("\n").length)) * 18;
    const option = {
      backgroundColor: "transparent",
      tooltip: { trigger: "axis", valueFormatter: (v: number) => `${v}%` },
      legend: abajo?.leyenda ?? ancha,
      grid: abajo ? { left: 44, right: 8, top: 16, bottom: abajo.alto + pie + 14 } : { left: 8, right: 16, top: 16, bottom: 48, containLabel: true },
      xAxis: { type: "category", data: ejes, axisLabel: { color: GRAFICA.texto, ...(angosta && { fontSize: LETRA.nombre, lineHeight: 18, interval: 0 }) } },
      yAxis: { type: "value", max: angosta ? tope : 100, axisLabel: { color: GRAFICA.textoTenue, formatter: "{value}%", ...(angosta && { fontSize: LETRA.chica }) },
               ...(angosta && { interval: 20 }), splitLine: { lineStyle: { color: GRAFICA.guiaSuave } } },
      series: radar.candidates.map((c) => ({
        name: displayName(c), type: "bar", data: c.values,
        itemStyle: { color: colorEn(colores, c.candidate), borderRadius: [8, 8, 0, 0] },
      })),
    };
    return { option, alto: abajo ? 270 + abajo.alto + pie : 340 };
  };
  return <Chart option={pinta} />;
}
