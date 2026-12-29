// Solo para las pruebas: qué textos pinta ECharts y dónde, sin navegador.
import { createRequire } from "node:module";
import { anchoDeTexto } from "../graficas.ts";

const { init } = createRequire(import.meta.url)("echarts") as typeof import("echarts");

/** Los textos que ECharts pinta y dónde: [texto, izquierda, derecha, y]. */
export function pintados(opcion: object, ancho: number, alto: number): [string, number, number, number][] {
  const g = init(null, null, { renderer: "svg", ssr: true, width: ancho, height: alto });
  g.setOption({ animation: false, ...opcion } as never);
  const svg = g.renderToSVGString();
  g.dispose();
  return [...svg.matchAll(/<text([^>]*)>([^<]*)<\/text>/g)].map(([, a, texto]) => {
    const [, tx, ty] = (/translate\(([-\d.]+) ([-\d.]+)\)/.exec(a) ?? [0, 0, 0]).map(Number);
    const x = tx + Number(/ x="([-\d.]+)"/.exec(a)?.[1] ?? 0);
    const mide = anchoDeTexto(texto, Number(/font-size:([\d.]+)/.exec(a)?.[1] ?? 12));
    const ancla = /text-anchor="(\w+)"/.exec(a)?.[1];
    const izquierda = ancla === "end" ? x - mide : ancla === "middle" ? x - mide / 2 : x;
    return [texto, izquierda, izquierda + mide, ty + Number(/ y="([-\d.]+)"/.exec(a)?.[1] ?? 0)];
  });
}
