// La accesibilidad de lo que de verdad llega al navegador (docs/ACCESIBILIDAD.md).
// Estas pruebas corren después de `npm run build`: levantan el sitio con
// `next start`, sin lector (usa los datos de ejemplo de lib/demo.ts), piden
// las páginas principales y les pasan axe-core, el revisor abierto de Deque,
// con las reglas de WCAG 2.2 A y AA y sus buenas prácticas.
//
// axe corre aquí sobre jsdom, sin navegador: revisa el HTML que manda el
// servidor (nombres, etiquetas, encabezados, regiones, idioma, tablas...).
// No puede medir colores pintados, así que el contraste lo revisa
// lib/verbena.test.ts con los colores de la identidad, y no ve lo que solo
// aparece después en el navegador (la hoja de voto abierta, las gráficas
// dibujadas). Eso queda para la revisión a mano con lector de pantalla.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";
import { CODIGOS } from "../lib/i18n/idiomas.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const PUERTO = 3188;
const SITIO = `http://127.0.0.1:${PUERTO}`;

/** Las páginas que se revisan: la portada en cada idioma y las demás en español. */
export const PAGINAS: readonly string[] = [
  ...CODIGOS.map((idioma) => `/${idioma}`),
  "/es/topic/most-powerful",
  "/es/topic/best-dessert",
  "/es/topic/best-dessert-es",
  "/en/topic/most-powerful",
  "/es/vote/most-powerful/merlin",
  "/es/search",
  "/es/search?q=mago",
  "/es/galaxy",
  "/ja/galaxy?at=topic:1",
  "/es/jury-room",
  "/es/archive",
  "/en/archive",
  "/es/trove",
  "/en/trove/missions",
  "/es/trove/missions",
  "/en/trove/trophies",
  "/es/trove/comments",
  "/en/fans",
  "/es/fans?by=juror&period=all",
  "/es/contact",
  "/es/guide/wallet",
  "/es/agents",
  "/es/contribute",
  "/es/identity",
  // Las páginas de muestra abren solo para el admin desde el 28 de diciembre de 2026
  // (components/SoloElAdmin.tsx): el servidor manda en ellas la página de "no existe", y eso es lo que
  // aquí se revisa. Las muestras se revisan ya pintadas, entrando como admin (navegador/accesibilidad.test.ts).
  "/es/animations",
  "/es/parties",
  "/en/help",
  "/en/terms",
  "/en/privacy",
  "/es/terms",
  "/ja/privacy",
  "/en/alpha",
  "/es/alpha",
];

/**
 * Las reglas que axe no puede juzgar sin navegador. `color-contrast` necesita
 * colores pintados (lo cubre lib/verbena.test.ts).
 */
const SIN_NAVEGADOR = { "color-contrast": { enabled: false } };

type Falla = { regla: string; impacto: string; ayuda: string; donde: string[] };

/** Pasa axe a un HTML y devuelve lo que no cumple, en palabras. */
export async function revisar(html: string, url: string): Promise<Falla[]> {
  // Una consola muda: jsdom avisa de lo que no imita (como dibujar en <canvas>)
  // y esos avisos no son problemas de la página.
  const dom = new JSDOM(html, { url, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
  try {
    dom.window.eval(AXE);
    const axe = (dom.window as unknown as { axe: { run: (d: unknown, o: unknown) => Promise<AxeResultado> } }).axe;
    const r = await axe.run(dom.window.document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
      rules: SIN_NAVEGADOR,
      resultTypes: ["violations"],
    });
    return r.violations.map((v) => ({
      regla: v.id, impacto: v.impact ?? "?", ayuda: v.help,
      donde: v.nodes.slice(0, 5).map((n) => n.target.join(" ")),
    }));
  } finally {
    dom.window.close();
  }
}
type AxeResultado = {
  violations: { id: string; impact?: string; help: string; nodes: { target: string[] }[] }[];
};

const enPalabras = (fallas: Falla[]) =>
  fallas.map((f) => `- [${f.impacto}] ${f.regla}: ${f.ayuda}\n    ${f.donde.join("\n    ")}`).join("\n");

let servidor: ChildProcess | null = null;
let salida = "";

before(async () => {
  assert.ok(existsSync(NEXT), "falta next: corre antes npm ci y npm run build");
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ,
    env: { ...process.env, NEXT_PUBLIC_INDEXER_URL: "http://127.0.0.1:9", NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  servidor.stdout?.on("data", (d) => { salida += String(d); });
  servidor.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`${SITIO}/es`, { redirect: "manual" })).status < 500) return;
    } catch { /* todavía no escucha */ }
    if (servidor.exitCode !== null || Date.now() > limite) {
      throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    }
    await new Promise((listo) => setTimeout(listo, 300));
  }
});

after(() => { servidor?.kill(); });

for (const ruta of PAGINAS) {
  test(`${ruta}: cumple WCAG 2.2 AA según axe`, async () => {
    const res = await fetch(`${SITIO}${ruta}`, { redirect: "manual" });
    const html = await res.text();
    assert.equal(res.status, 200, salida);
    // El idioma de la página es el de la dirección: así el lector de
    // pantalla pronuncia con la voz correcta.
    const idioma = ruta.split("/")[1];
    assert.match(html, new RegExp(`<html[^>]* lang="${idioma}"`), "falta lang en <html>");
    const fallas = await revisar(html, `${SITIO}${ruta}`);
    assert.equal(fallas.length, 0, `axe encontró problemas en ${ruta}:\n${enPalabras(fallas)}`);
  });
}

// La página de "no existe" de una dirección que no es de ninguna página no
// entra en la revisión: Next 15 la manda como un cascarón vacío
// (<html id="__next_error__">, sin idioma) y la pinta el navegador al cargar,
// así que axe no tiene nada que revisar aquí. Está anotada en docs/DEFECTOS.md.
// Lo que sí se comprueba es que responda 404. Su contenido sí se revisa arriba,
// en las páginas de muestra cerradas, que lo mandan ya armado y con su idioma.
test("una dirección que no existe responde 404", async () => {
  const res = await fetch(`${SITIO}/es/no-existe`, { redirect: "manual" });
  await res.text();
  assert.equal(res.status, 404);
});
