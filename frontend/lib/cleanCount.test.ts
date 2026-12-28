import assert from "node:assert/strict";
import { test } from "node:test";
import { caida, MANAS, MOTIVOS, motivosDe, pasosDe, rutaDelCaso } from "./cleanCount.ts";
import { FORUM_CODES, LOG_ACTIONS } from "./forum.ts";
import { DICCIONARIOS } from "./i18n/index.ts";
import { rutaDelLector } from "./rutasDelJurado.ts";
import { REJECTIONS, rejectionText } from "./vote.ts";

const TEMA = [{ topic: "best-dessert", title: "x", votes: 3, candidates: [] }];
const caso = (con: object = {}) => ({ one_vote_at: null, banned_at: null, published_at: null, topics: TEMA, ...con });

test("a un grupo invitado se le deja un voto por tema, se le expulsa o se le pide perdón; publicarlo todavía no", () => {
  assert.deepEqual(pasosDe(caso()), ["unVoto", "expulsar", "error"]);
  assert.deepEqual(pasosDe(caso({ one_vote_at: "2027-01-02T00:00:00Z" })), ["expulsar", "error"]);
});

test("publicar es otro paso, después de expulsar, y solo si hay votos que enseñar", () => {
  const fuera = { banned_at: "2027-01-02T00:00:00Z" };
  assert.deepEqual(pasosDe(caso(fuera)), ["publicar", "error"]);
  assert.deepEqual(pasosDe(caso({ ...fuera, topics: [] })), ["error"]);
  assert.deepEqual(pasosDe(caso({ ...fuera, published_at: "2027-01-02T01:00:00Z" })), ["error"]);
});

test("lo más visto por los fans va primero, y un empate conserva el orden de la lista", () => {
  assert.deepEqual(motivosDe({ other: 1, burst: 2, asked: 2 }), [["burst", 2], ["asked", 2], ["other", 1]]);
  assert.deepEqual(motivosDe({}), []);
});

test("las máscaras caen dentro del dibujo, sin encimarse del todo, y un grupo enorme no lo llena", () => {
  for (const n of [1, 2, 7, 16, 500]) {
    const suelo = caida(n);
    assert.equal(suelo.length, Math.min(n, 16));
    for (const m of suelo) assert.ok(Math.abs(m.x) <= 240 && m.y >= 0 && m.y <= 40, `${n}: ${m.x}, ${m.y}`);
    assert.equal(new Set(suelo.map((m) => `${m.x},${m.y}`)).size, suelo.length);
  }
});

test("el puente atiende las direcciones de Clean Count y ninguna parecida", () => {
  for (const r of ["account/standing", "clean-signals", "moderation/clean-signals", "sanctions/cases/7"]) assert.equal(rutaDelLector(r.split("/")), r);
  for (const r of ["sanctions/cases", "sanctions/cases/x", "clean-signals/1"]) assert.equal(rutaDelLector(r.split("/")), null);
  assert.equal(rutaDelCaso(12), "/clean-count/12");
});

for (const [codigo, t] of Object.entries(DICCIONARIOS)) {
  const l = t.limpio;

  test(`${codigo}: hay texto para cada maña, cada opción y cada código de Clean Count`, () => {
    for (const m of MANAS) for (const k of ["nombre", "que", "fin", "dibujo"] as const) assert.ok(l.manas[m][k], `${m}.${k}`);
    assert.equal(new Set(MOTIVOS.map((m) => l.senal.opciones[m])).size, MOTIVOS.length);
    for (const r of ["group_one_vote", "private"]) {
      assert.ok((REJECTIONS as readonly string[]).includes(r));
      assert.notEqual(rejectionText(r, t.voto.rechazos), t.voto.rechazos.otro);
    }
    // Lo que lee quien no ha entrado no nombra avisos, grupos, expulsiones ni edades.
    assert.doesNotMatch(t.voto.rechazos.private, /warn|aviso|invit|group|grupo|gruppe|ban|expuls|ausgeschl|edad|\bage\b|alter|idade|警告|グループ|追放|年齢|경고|그룹|퇴출|나이/i);
    for (const a of ["publish_case", "one_vote_group"]) assert.ok((LOG_ACTIONS as readonly string[]).includes(a));
    for (const c of ["signal_open", "signal_new", "signal_votes", "signal_limit", "not_warned", "season_over", "funder_listed"]) {
      assert.ok((FORUM_CODES as readonly string[]).includes(c), c);
    }
  });

  test(`${codigo}: las frases con fecha traen su lugar, y el motivo del equipo también`, () => {
    for (const f of [l.casos.hasta, l.correcciones.cuando, l.senal.edad(7), l.invitacion.privada, l.equipo.nota, l.equipo.invitado,
      l.equipo.unVotoDesde, l.equipo.fueraDesde, l.equipo.publicoDesde]) assert.match(f, /\{fecha\}/, f);
    assert.match(l.caso.historia, /\{invitado\}.*\{cerrado\}/);
    assert.match(l.invitacion.motivo, /\{motivo\}/);
    assert.match(l.equipo.grupo(3), /\{fondeo\}/);
    assert.match(l.senal.edad(9), /9/);
  });

  test(`${codigo}: la galería no dice cómo se detecta ni cuántas wallets hacen un grupo`, () => {
    const publico = JSON.stringify([l.entrada, l.descripcion, l.manas, l.casos, l.caso, l.error, l.promesa, l.casos.grupo(14)]);
    assert.doesNotMatch(publico, /fonde|\bfund|origen|origin|herkunft|finanz|資金|자금|desde \d/i);
  });
}

test("el inglés dice, palabra por palabra, que el candidato y sus fans no tuvieron que ver", () => {
  assert.equal(DICCIONARIOS.en.limpio.inocente, "The candidate and its fans had nothing to do with it.");
  assert.equal(DICCIONARIOS.en.limpio.caso.sinDirecciones, "We show the trick, not the wallets. There are no addresses here.");
});
