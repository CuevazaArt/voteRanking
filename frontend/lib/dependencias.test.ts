// Avisos de seguridad de las librerías que se atienden sin subir de versión
// mayor (docs/DEFECTOS.md, G1). Estas pruebas leen archivos, no ejecutan nada:
// - postcss: Next 15 pide la 8.4.31, que tiene cuatro avisos. "overrides" en
//   package.json le da una sin ellos; si alguien lo quita, aquí se nota.
// - ECharts: hasta la 6.1, las series "lines" escribían el nombre de cada dato en el
//   globo sin escaparlo (CVE-2026-45249). Va la 6.1 o mayor, y esas series, sin globo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const RAIZ = new URL("..", import.meta.url).pathname;

test("ningún postcss instalado es anterior a la 8.5.23", () => {
  const { packages } = JSON.parse(readFileSync(join(RAIZ, "package-lock.json"), "utf8")) as {
    packages: Record<string, { version?: string }>;
  };
  const copias = Object.entries(packages).filter(([ruta]) => /(^|\/)node_modules\/postcss$/.test(ruta));
  assert.ok(copias.length > 0, "no hay postcss en package-lock.json");
  for (const [ruta, { version }] of copias) {
    const [mayor, menor, parche] = version!.split(".").map(Number);
    assert.ok(mayor * 1e6 + menor * 1e3 + parche >= 8_005_023, `${ruta} es la ${version}`);
  }
});

test("ECharts es la 6.1 o mayor", () => {
  const { packages } = JSON.parse(readFileSync(join(RAIZ, "package-lock.json"), "utf8")) as {
    packages: Record<string, { version?: string }>;
  };
  const [mayor, menor] = packages["node_modules/echarts"].version!.split(".").map(Number);
  assert.ok(mayor * 1e3 + menor >= 6_001, `echarts es la ${packages["node_modules/echarts"].version}`);
});

test("las series de líneas que viajan no abren globo", () => {
  const carpeta = join(RAIZ, "components");
  let vistas = 0;
  for (const archivo of readdirSync(carpeta).filter((a) => a.endsWith(".tsx"))) {
    const fuente = readFileSync(join(carpeta, archivo), "utf8");
    for (const { index } of fuente.matchAll(/type: "lines"/g)) {
      vistas += 1;
      const serie = fuente.slice(index, fuente.indexOf("\n        }", index));
      assert.match(serie, /tooltip: \{ show: false \}/, `${archivo}: una serie "lines" sin tooltip: { show: false }`);
    }
  }
  assert.ok(vistas > 0, "ya no hay series \"lines\": esta prueba sobra");
});
