// Lo que viaja al navegador: que la página no cargue de más. Estas pruebas
// leen el código fuente (no lo ejecutan) y vigilan tres cosas:
// - ECharts se importa por piezas, y cada gráfica tiene registradas las suyas.
// - Los componentes del navegador no importan los seis diccionarios.
// - La librería de Xaman (xumm) solo se importa con import() dinámico.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { IDIOMAS } from "./i18n/idiomas.ts";

const RAIZ = new URL("..", import.meta.url).pathname;
const leer = (ruta: string) => readFileSync(join(RAIZ, ruta), "utf8");

/** Todos los .ts y .tsx de una carpeta, con subcarpetas, sin las pruebas. */
function archivos(carpeta: string): string[] {
  return readdirSync(join(RAIZ, carpeta), { withFileTypes: true }).flatMap((e) => {
    const ruta = `${carpeta}/${e.name}`;
    if (e.isDirectory()) return archivos(ruta);
    return /\.tsx?$/.test(e.name) && !/\.test\.ts$/.test(e.name) ? [ruta] : [];
  });
}

const CODIGO = [...archivos("app"), ...archivos("components"), ...archivos("lib")];
/** Las importaciones que traen código (no `import type`). */
const importaciones = (fuente: string) =>
  [...fuente.matchAll(/^import\s+(?!type\s)[^;]*?from\s+"([^"]+)"/gms)].map((m) => m[1]);

test("ECharts se importa por piezas, nunca entero", () => {
  for (const ruta of CODIGO) {
    for (const origen of importaciones(leer(ruta))) {
      assert.notEqual(origen, "echarts", `${ruta} importa ECharts entero`);
      assert.notEqual(origen, "echarts-for-react", `${ruta} importa echarts-for-react con ECharts entero`);
    }
  }
});

test("cada gráfica tiene registradas sus series y componentes", () => {
  const registro = leer("components/GraficaECharts.tsx");
  const graficas = CODIGO.filter((ruta) => /from "\.\/Chart"|from "@\/components\/Chart"/.test(leer(ruta)));
  assert.ok(graficas.length >= 4, "no se encontraron las gráficas");
  // Los "type" que no son series: ejes, leyenda, dataZoom (y su acción), axisPointer y degradados.
  const NO_SON_SERIES = new Set(["category", "value", "time", "log", "scroll", "plain", "inside", "slider", "shadow", "line", "cross", "radial", "dataZoom"]);
  const COMPONENTES: Record<string, string> = {
    tooltip: "TooltipComponent", legend: "LegendComponent", grid: "GridComponent", xAxis: "GridComponent",
    radar: "RadarComponent", dataZoom: "DataZoomComponent", labelLayout: "LabelLayout",
    title: "TitleComponent", visualMap: "VisualMapComponent", markLine: "MarkLineComponent",
    markPoint: "MarkPointComponent", markArea: "MarkAreaComponent", polar: "PolarComponent",
  };
  for (const ruta of graficas) {
    const fuente = leer(ruta);
    for (const [, tipo] of fuente.matchAll(/type:\s*"(\w+)"/g)) {
      // "line" también es un tipo de axisPointer, pero como serie se registra igual.
      if (NO_SON_SERIES.has(tipo) && tipo !== "line") continue;
      const pieza = `${tipo[0].toUpperCase()}${tipo.slice(1)}Chart`;
      assert.match(registro, new RegExp(`\\b${pieza}\\b`), `${ruta} usa series "${tipo}": falta ${pieza} en GraficaECharts.tsx`);
    }
    for (const [clave, pieza] of Object.entries(COMPONENTES)) {
      if (new RegExp(`\\b${clave}:`).test(fuente)) {
        assert.match(registro, new RegExp(`\\b${pieza}\\b`), `${ruta} usa ${clave}: falta ${pieza} en GraficaECharts.tsx`);
      }
    }
  }
  assert.match(registro, /CanvasRenderer/);
});

test("los componentes del navegador no cargan los seis diccionarios", () => {
  for (const ruta of CODIGO) {
    const fuente = leer(ruta);
    if (!/^"use client";/.test(fuente)) continue;
    for (const origen of importaciones(fuente)) {
      // La puerta lib/i18n (index.ts) trae los seis; en el navegador se usan
      // los proveedores de components/idiomas/, uno por idioma.
      assert.ok(!/^@\/lib\/i18n(\/index)?$/.test(origen), `${ruta} importa todos los diccionarios (${origen})`);
      const diccionario = origen.match(/^@\/lib\/i18n\/(\w+)$/)?.[1];
      if (diccionario && IDIOMAS.some((i) => i.codigo === diccionario)) {
        assert.ok(ruta === `components/idiomas/${diccionario}.tsx`, `${ruta} importa el diccionario "${diccionario}"`);
      }
    }
  }
});

test("hay un proveedor de textos por idioma, cada uno en su propio pedazo", () => {
  const indice = leer("components/idiomas/index.tsx");
  for (const { codigo } of IDIOMAS) {
    const proveedor = leer(`components/idiomas/${codigo}.tsx`);
    assert.match(proveedor, new RegExp(`from "@/lib/i18n/${codigo}"`), codigo);
    assert.match(proveedor, new RegExp(`idioma="${codigo}"`), codigo);
    assert.match(indice, new RegExp(`${codigo}: dynamic\\(\\(\\) => import\\("\\./${codigo}"\\)\\)`), codigo);
  }
});

test("la librería de Xaman solo llega con import() dinámico", () => {
  for (const ruta of CODIGO) {
    for (const origen of importaciones(leer(ruta))) {
      assert.ok(!/^xumm(\/|$)/.test(origen), `${ruta} importa xumm de forma estática`);
    }
  }
  assert.match(leer("lib/wallets/xaman.ts"), /import\("xumm"\)/);
});

test("el dibujo de las fiestas se descarga solo cuando hace falta", () => {
  const PESADOS = /\/fiesta\/(funcion|motor|hitos|voto|rafagas|piezas|catalogo|musica)$/;
  for (const ruta of CODIGO.filter((r) => !r.startsWith("lib/fiesta/") && !r.startsWith("lib/teatro/"))) {
    for (const origen of importaciones(leer(ruta))) {
      assert.doesNotMatch(origen, PESADOS, `${ruta} trae ${origen} desde el arranque`);
    }
  }
});
