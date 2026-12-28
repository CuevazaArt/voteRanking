// El panel de IA de un tema (lib/panel.ts, docs/PANEL_DE_IA.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { coincidencias, pedirPanel, sePuedeVer } from "./panel.ts";
import { DICCIONARIOS } from "./i18n/index.ts";

const pick = (candidate: string | null, state: "picked" | "declined" | "failed" = "picked") => ({ candidate, state });

test("se abre después de votar, o cuando ya no hay en qué influir", () => {
  assert.equal(sePuedeVer(true, null), false, "sin wallet no se sabe si votó");
  assert.equal(sePuedeVer(true, { free_vote: null, paid_votes: 0 }), false);
  assert.equal(sePuedeVer(true, { free_vote: { candidate: "merlin" }, paid_votes: 0 }), true);
  assert.equal(sePuedeVer(true, { free_vote: null, paid_votes: 2 }), true, "solo con Boosts también votó");
  assert.equal(sePuedeVer(false, null), true);
});

test("compara el voto gratis solo con los modelos que dieron un favorito", () => {
  const picks = [pick("merlin"), pick("circe"), pick("merlin")];
  assert.deepEqual(coincidencias(picks, "merlin"), { n: 2, de: 3 });
  assert.deepEqual(coincidencias(picks, "morgana"), { n: 0, de: 3 });
  assert.deepEqual(coincidencias([pick("merlin"), pick(null, "declined"), pick(null, "failed")], "merlin"), { n: 1, de: 1 });
  assert.equal(coincidencias(picks, null), null);
  assert.equal(coincidencias([pick(null, "failed")], "merlin"), null);
});

test("si el lector no contesta, contesta mal o ya no hay panel, no se inventa nada", async (t) => {
  const pedidos: string[] = [];
  let respuesta: () => Response = () => Response.json({ panel: { picks: [pick("merlin")] } });
  t.mock.method(globalThis, "fetch", async (url: string) => { pedidos.push(url); return respuesta(); });
  assert.equal((await pedirPanel("the-one", "es", "https://lector.test"))?.picks.length, 1);
  assert.match(pedidos[0], /^https:\/\/lector\.test\/topics\/the-one\/ai-panel\?lang=es$/);
  for (const mala of [
    () => Response.json({ panel: null }),
    () => Response.json({ panel: { picks: [] } }),
    () => new Response("<html>", { status: 200 }),
    () => new Response("", { status: 503 }),
    () => { throw new TypeError("sin red"); },
  ]) {
    respuesta = mala;
    assert.equal(await pedirPanel("the-one", "es", "https://lector.test"), null);
  }
  assert.equal(await pedirPanel("the-one", "es", ""), null, "sin lector no se pide nada");
});

test("en los seis idiomas el panel dice que no son votos, que se preguntó una vez y qué pasa al repetir", () => {
  for (const [codigo, d] of Object.entries(DICCIONARIOS)) {
    const p = d.panel;
    assert.match(p.simulacion, /3.*10|10.*3/, `${codigo}: la simulación`);
    assert.ok(p.noVotan && p.unaVez && p.porQue, codigo);
    for (const frase of [p.cerrado(3), p.listo(3)]) assert.match(frase, /3/, codigo);
    for (const [n, de] of [[0, 3], [1, 3], [2, 3], [3, 3]]) assert.match(p.coinciden(n, de, "Merlin"), /Merlin/, `${codigo}: ${n} de ${de}`);
    assert.match(p.fans, /\{nombre\}/, codigo);
    assert.match(p.fecha, /\{fecha\}/, codigo);
    assert.ok(p.servidoPor("Nebius Token Factory").includes("Nebius Token Factory"), `${codigo}: quién sirve los modelos`);
  }
});
