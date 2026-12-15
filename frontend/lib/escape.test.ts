// Pruebas de la protección de los tooltips. Corren con `npm test` (node --test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeHtml, escapeTooltipParams, safeTooltips } from "./escape.ts";

const ATAQUE = `<img src=x onerror="alert('hola')">`;

test("escapeHtml deja el texto legible y sin etiquetas", () => {
  assert.equal(escapeHtml("Merlín & Morgana"), "Merlín &amp; Morgana");
  assert.equal(escapeHtml(ATAQUE), "&lt;img src=x onerror=&quot;alert(&#39;hola&#39;)&quot;&gt;");
  assert.equal(escapeHtml("Ajolote"), "Ajolote");
});

test("escapeTooltipParams escapa nombres y valores, y respeta lo demás", () => {
  const fecha = new Date(0);
  const params = {
    name: ATAQUE,
    seriesName: "<b>serie</b>",
    value: [1700000000000, "<i>magos</i> · más-poderoso", fecha],
    data: { type: "<script>x</script>", peso: 3 },
    marker: '<span style="color:red"></span>',
    dataType: "node",
  };
  const safe = escapeTooltipParams(params) as typeof params;
  assert.ok(!safe.name.includes("<"));
  assert.equal(safe.seriesName, "&lt;b&gt;serie&lt;/b&gt;");
  assert.equal(safe.value[0], 1700000000000);
  assert.equal(safe.value[1], "&lt;i&gt;magos&lt;/i&gt; · más-poderoso");
  assert.equal(safe.value[2], fecha);
  assert.equal(safe.data.type, "&lt;script&gt;x&lt;/script&gt;");
  assert.equal(safe.data.peso, 3);
  // El punto de color lo arma ECharts: se queda como HTML.
  assert.equal(safe.marker, params.marker);
  // No toca el original.
  assert.equal(params.name, ATAQUE);
});

test("escapeTooltipParams acepta la lista que llega con trigger: axis", () => {
  const safe = escapeTooltipParams([{ name: "<a>" }, { name: "b" }]) as { name: string }[];
  assert.deepEqual(safe.map((p) => p.name), ["&lt;a&gt;", "b"]);
  assert.equal(escapeTooltipParams(null), null);
  assert.equal(escapeTooltipParams("texto"), "texto");
});

test("safeTooltips protege el formato propio del tooltip general", () => {
  const option = {
    tooltip: {
      trigger: "item",
      formatter: (p: { seriesName: string; value: [number, number] }) => `${p.seriesName}: ${p.value[1]}º lugar<br/>fin`,
    },
    series: [{ type: "line" }],
  };
  const safe = safeTooltips(option);
  const html = (safe.tooltip.formatter as (p: unknown) => string)({ seriesName: ATAQUE, value: [0, 2] });
  assert.ok(!html.includes("<img"), html);
  assert.ok(html.includes("&lt;img"));
  // El HTML que escribe la propia gráfica (el salto de línea) sigue ahí.
  assert.ok(html.endsWith("º lugar<br/>fin"));
  // No cambia la gráfica original.
  assert.ok(option.tooltip.formatter({ seriesName: ATAQUE, value: [0, 2] }).includes("<img"));
});

test("safeTooltips protege también el tooltip de cada serie", () => {
  const option = {
    series: [
      { type: "graph", tooltip: { formatter: (p: { name: string }) => p.name } },
      { type: "bar" },
    ],
  };
  const safe = safeTooltips(option);
  const formatter = (safe.series[0] as { tooltip: { formatter: (p: unknown) => string } }).tooltip.formatter;
  assert.equal(formatter({ name: "<b>x</b>" }), "&lt;b&gt;x&lt;/b&gt;");
  assert.equal(safe.series[1], option.series[1]);
});

test("safeTooltips deja igual las gráficas sin formato propio", () => {
  const option = { tooltip: { trigger: "axis", formatter: "{b}: {c}" }, series: [] };
  const safe = safeTooltips(option);
  assert.equal(safe.tooltip, option.tooltip);
  const sinTooltip = { series: [{ type: "bar" }] };
  assert.deepEqual(safeTooltips(sinTooltip), sinTooltip);
});

test("safeTooltips pasa al formato los demás argumentos de ECharts", () => {
  const vistos: unknown[] = [];
  const option = { tooltip: { formatter: (_p: unknown, ticket: unknown) => { vistos.push(ticket); return ""; } } };
  (safeTooltips(option).tooltip.formatter as (p: unknown, t: unknown) => string)({}, "ticket-1");
  assert.deepEqual(vistos, ["ticket-1"]);
});
