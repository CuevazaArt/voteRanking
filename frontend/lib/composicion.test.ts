import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { composicion, ordenOrganico, RAYADO, SIN_RAYAS, veredictoOrganico } from "./composicion.ts";
import type { RankingRow } from "./types.ts";

const fila = (candidate: string, gratis: number, pagados: number, fans = gratis): RankingRow => ({
  position: 0, candidate, votes: gratis + pagados, free_votes: gratis, paid_votes: pagados, fans, first_vote: 1,
});

test("cada barra se parte en gratis, pagados y fans", () => {
  assert.deepEqual(composicion([fila("a", 3, 5, 2)]), [{ candidate: "a", gratis: 3, pagados: 5, fans: 2, total: 8 }]);
  // Sin desglose (histórico o lector viejo) no se parte.
  assert.equal(composicion([{ ...fila("a", 1, 0), free_votes: undefined }]), null);
  assert.equal(composicion([]), null);
});

test("el orden orgánico solo mira los votos de cariño", () => {
  const rows = [fila("comprado", 1, 9), fila("querido", 6, 0), fila("tibio", 2, 0)];
  assert.deepEqual(ordenOrganico(rows).map((r) => r.candidate), ["querido", "tibio", "comprado"]);
  assert.deepEqual(veredictoOrganico(rows), { tipo: "otro", candidate: "querido" });
});

test("si el líder también gana en cariño, se dice; sin pagos, nada", () => {
  assert.deepEqual(veredictoOrganico([fila("a", 5, 2), fila("b", 3, 0)]), { tipo: "igual", candidate: "a" });
  assert.equal(veredictoOrganico([fila("a", 5, 0), fila("b", 3, 0)]), null);
  assert.equal(veredictoOrganico([fila("a", 0, 4), fila("b", 0, 1)]), null);
});

test("ECharts acepta las rayas de los dos tipos de voto y dibuja las barras", () => {
  // ECharts puede dibujar sin navegador, en SVG.
  const echarts = createRequire(import.meta.url)("echarts") as typeof import("echarts");
  const dibujar = (gratis: object, pagados: object, aria: object) => {
    const g = echarts.init(null, null, { renderer: "svg", ssr: true, width: 400, height: 200 });
    try {
      g.setOption({
        ...aria, animation: false, xAxis: { type: "value" }, yAxis: { type: "category", data: ["a"] },
        series: [
          { type: "bar", stack: "v", data: [{ value: 3, itemStyle: { color: "#ff5fa8", ...gratis } }] },
          { type: "bar", stack: "v", data: [{ value: 2, itemStyle: { color: "#2fd6c3", ...pagados } }] },
        ],
      });
      return g.renderToSVGString();
    } finally {
      g.dispose();
    }
  };
  const con = dibujar({ decal: SIN_RAYAS }, { decal: RAYADO }, { aria: { enabled: true, decal: { show: true } } });
  const sin = dibujar({}, { decal: RAYADO }, {});
  for (const svg of [con, sin]) {
    assert.match(svg, /#ff5fa8/);
    assert.match(svg, /#2fd6c3/);
  }
  // Lo que había antes: la gráfica se quedaba vacía.
  assert.throws(() => dibujar({ decal: "none" }, {}, {}), /dirty/);
});
