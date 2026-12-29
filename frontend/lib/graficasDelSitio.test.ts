// Las gráficas del sitio, pintadas de verdad al ancho de un celular y de una computadora.
import "./pruebas/enlazar.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { pintados } from "./pruebas/pintados.ts";

const { ProveedorDeTextos } = await import("../components/Idioma.tsx");
const { textos } = await import("./i18n/index.ts");
const { demoHistory, demoRadar, demoRanking, demoTimeline } = await import("./demo.ts");
const componente = async (nombre: string) => (await import(`../components/${nombre}.tsx`)).default as (props: object) => ReactElement;

type Medida = { option: Record<string, unknown>; alto: number };
/** Lo que un componente le pide pintar a Chart, a ese ancho. */
async function pide(nombre: string, props: object, ancho: number): Promise<Medida> {
  const Grafica = await componente(nombre);
  let pedido: ReactElement<{ option: (ancho: number) => Medida }> | undefined;
  const Espia = () => { pedido = Grafica(props) as typeof pedido; return null; };
  renderToStaticMarkup(createElement(ProveedorDeTextos, { idioma: "en", t: textos("en"), children: createElement(Espia) }));
  return pedido!.props.option(ancho);
}

const TEMA = "most-powerful";
const LARGO = "Guardar la llave en una captura de pantalla";
const filas = demoRanking(TEMA).map((r, i) => (i ? r : { ...r, name: LARGO }));
const votos = demoTimeline();
const temas = [...new Set(votos.map((v) => v.topic))];
const titulos = Object.fromEntries(temas.map((slug) => [slug, `What is the most impressive archaeological site of ${slug}?`]));
const sinCortes = (s: string) => s.replace(/[\s-]/g, "");

test("en votos en el tiempo, el deslizador no tapa las fechas ni la leyenda", async () => {
  for (const ancho of [286, 356, 1068]) {
    const { option } = await pide("TimelineChart", { votes: votos }, ancho);
    const grid = option.grid as { bottom: number };
    const desliza = (option.dataZoom as { type: string; bottom: number; height: number }[]).find((z) => z.type === "slider")!;
    assert.ok(grid.bottom - desliza.bottom - desliza.height >= 24, `a ${ancho}, las fechas no caben sobre el deslizador`);
    assert.ok(desliza.bottom >= 28, `a ${ancho}, el deslizador pisa la leyenda`);
  }
});

test("en el celular ningún nombre sale cortado", async () => {
  const historia = demoHistory(TEMA);
  const hasta = historia.changes.at(-1)!.at + 86400;
  const deMuestra = demoRadar(TEMA)!;
  const radar = { ...deMuestra, candidates: deMuestra.candidates.map((c, i) => (i ? c : { ...c, name: LARGO })) };
  const casos: [string, object, string[]][] = [
    ["TimelineChart", { votes: votos, titulos }, Object.values(titulos)],
    ["RankingBars", { rows: filas }, [LARGO]],
    ["RegionBars", { rows: filas, regiones: [{ region: "mx", nombre: "One long region name", votos: filas.map((r) => r.votes), total: 1 }] }, [LARGO, "One long region name"]],
    ["PositionsChart", { history: historia, rows: filas, until: hasta }, [LARGO]],
    ["RadarChart", { radar }, [...radar.axes.map((a) => a.label), ...radar.candidates.map((c) => c.name ?? c.candidate)]],
  ];
  for (const [nombre, props, esperados] of casos) for (const ancho of [286, 356, 412]) {
    const { option, alto } = await pide(nombre, props, ancho);
    const textos = pintados(option, ancho, alto);
    const todo = sinCortes(textos.map(([s]) => s).join(""));
    for (const e of esperados) assert.ok(todo.includes(sinCortes(e)), `${nombre} a ${ancho} no pinta entero "${e}"`);
    for (const [s, izquierda, derecha, y] of textos) {
      // La medida de las letras va sobrada: se acepta que "salga" un poco.
      assert.ok(izquierda >= -4 && derecha <= ancho * 1.03 && y >= 4 && y <= alto, `${nombre} a ${ancho}: "${s}" se sale (${izquierda} a ${derecha}, ${y} de ${alto})`);
    }
  }
});
