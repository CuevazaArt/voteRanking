import "./pruebas/enlazar.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Config, RankingRow, TopicInfo } from "./types.ts";

const { armarMesa } = await import("./mesa.ts");

const AHORA = Date.parse("2026-12-24T22:00:00Z");
const info: TopicInfo = {
  galaxy: "space", topic: "planet", title: "Planet", status: "active", dimension: null, main: null,
  dimensions: [{ topic: "planet-to-visit", title: "Planet to visit" }] as TopicInfo["dimensions"],
  move_cooldown_seconds: 600, cost_unit: 1000, price_scale: 25, max_paid_votes: 7,
  seasons: [{ number: 1, starts_at: "2026-12-01T00:00:00Z", ends_at: "2027-03-01T00:00:00Z" }] as TopicInfo["seasons"],
};
const rows = [{ candidate: "saturn", votes: 3, position: 1 }] as RankingRow[];
const config = { project_account: "rProyecto", cost_unit_drops: 5, chains: [], paradigm: { max_paid_votes: 3, candidate_price_scale: 9 } } as unknown as Config;
const mesa = (x: Partial<TopicInfo> = {}, filas = rows, c = config) =>
  armarMesa({ info: { ...info, ...x }, rows: filas, config: c, lang: "en", textos: { punto: " · ", principal: "Main" }, ahora: AHORA });

test("la mesa lleva las reglas del tema, las mismas que su página", () => {
  const m = mesa()!;
  assert.deepEqual([m.season, m.seasonEndsAt, m.projectAccount], [1, "2027-03-01T00:00:00Z", "rProyecto"]);
  assert.deepEqual([m.costUnit, m.priceScale, m.cooldownSeconds, m.maxPaid], [1000, 25, 600, 7]);
  assert.deepEqual(m.invitaciones.map((i) => i.topic), ["planet-to-visit"]);
});

test("lo que el lector no dice del tema se toma de la configuración, y un freno apagado sigue apagado", () => {
  const vacio = { cost_unit: undefined, move_cooldown_seconds: undefined, max_paid_votes: undefined, price_scale: undefined } as never;
  const m = mesa(vacio)!;
  assert.deepEqual([m.costUnit, m.priceScale, m.cooldownSeconds, m.maxPaid], [5, 9, 7 * 86_400, 3]);
  assert.equal(mesa({ price_scale: null })!.priceScale, null);
});

test("no hay mesa donde no se vota: archivado, grupo, entre temporadas o sin candidatos", () => {
  assert.equal(mesa({ status: "archived" }), null);
  assert.equal(mesa({ is_group: true }), null);
  assert.equal(mesa({ seasons: [] }), null);
  assert.equal(mesa({ seasons: [{ number: 1, starts_at: "2026-09-01T00:00:00Z", ends_at: "2026-12-01T00:00:00Z" }] as TopicInfo["seasons"] }), null);
  assert.equal(mesa({}, []), null);
});
