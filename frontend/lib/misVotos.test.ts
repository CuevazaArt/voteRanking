import assert from "node:assert/strict";
import { test } from "node:test";
import {
  aDefender, cambios, conMiVoto, dondeVoto, foto, leerFoto, miTema, porUltimoVoto, temaDePractica, temporadaAbierta, votadosYPorVotar, votosVigentes,
  type WalletTopic,
} from "./misVotos.ts";
import { practiceVote, type PracticeVote } from "./vote.ts";

const AHORA = 1_800_000_000; // segundos Unix
const fila = (candidate: string, votes: number, position: number) =>
  ({ candidate, name: candidate.toUpperCase(), votes, position, fans: votes, first_vote: votes ? 1 : null });

const magos = (overrides: Partial<WalletTopic> = {}): WalletTopic => ({
  galaxy: "wizards", galaxy_name: "Magos", topic: "most-powerful", title: "¿Qué mago es el más poderoso?",
  season: 2, season_ends_at: new Date((AHORA + 3 * 86400 + 60) * 1000).toISOString(), last_vote: AHORA - 600,
  status: {
    votes: 3, paid_votes: 2, max_paid_votes: 10, next_cost_drops: 9000, season: 2,
    free_vote: { candidate: "circe", cast_at: AHORA - 600, can_move_at: AHORA + 3000 },
    by_candidate: [{ candidate: "faust", votes: 2, free: false }, { candidate: "circe", votes: 1, free: true }],
  },
  rows: [fila("merlin", 9, 1), fila("faust", 6, 2), fila("circe", 2, 3), fila("oberon", 0, 4)],
  ...overrides,
});

test("cada tema dice dónde están mis votos, en qué lugar van y a cuánto están de subir", () => {
  const r = miTema(magos(), AHORA);
  assert.equal(r.mios, 1, "los Empujones no son votos");
  assert.deepEqual(r.candidatos.map((c) => [c.candidate, c.name, c.empujones, c.gratis, c.lugar, c.total]), [
    ["faust", "FAUST", 2, false, 2, 6],
    ["circe", "CIRCE", 0, true, 3, 2],
  ]);
  assert.deepEqual(r.candidatos[0].rivalidad, { tipo: "persigue", faltan: 3, rival: "merlin", lugar: 1 });
  assert.deepEqual(r.candidatos[1].rivalidad, { tipo: "persigue", faltan: 4, rival: "faust", lugar: 2 });
  assert.deepEqual(r.gratis, { candidate: "circe", espera: 3000 });
  assert.deepEqual([r.pagadosQuedan, r.topePagados, r.siguienteCosto], [8, 10, 9000]);
  assert.equal(r.cierra, magos().season_ends_at, "la fecha del lector, tal cual");
  assert.equal(votosVigentes([r, r]), 2);
});

test("cada candidato lleva el pago de mi voto más reciente, si el lector lo manda", () => {
  const status = magos().status;
  const [faust, circe] = status.by_candidate;
  const r = miTema(magos({ status: { ...status, by_candidate: [{ ...faust, last_tx: "AB" }, circe] } }), AHORA);
  assert.deepEqual(r.candidatos.map((c) => c.tx), ["AB", undefined]);
});

test("el voto gratis que ya se puede mover no deja espera, y una temporada sin fin no inventa un cierre", () => {
  const r = miTema(magos({
    season_ends_at: null,
    status: { ...magos().status, free_vote: { candidate: "circe", cast_at: AHORA - 9000, can_move_at: AHORA - 10 } },
  }), AHORA);
  assert.equal(r.gratis?.espera, 0);
  assert.equal(r.cierra, null);
});

test("los empates se dicen, y un candidato que ya no está en la tabla se salta", () => {
  const r = miTema(magos({
    rows: [fila("merlin", 6, 1), fila("faust", 6, 2), fila("oberon", 0, 3)],
  }), AHORA);
  assert.deepEqual(r.candidatos.map((c) => [c.candidate, c.lugar, c.empatado]), [["faust", 1, true]]);
  assert.deepEqual(r.candidatos[0].rivalidad, { tipo: "empate", lugar: 1, con: ["merlin"] });
});

test("la temporada abierta es la que corre ahora", () => {
  const seasons = [
    { number: 1, starts_at: "2026-06-01T00:00:00Z", ends_at: "2026-07-01T00:00:00Z", snapshot_hash: null, total_votes: null },
    { number: 2, starts_at: "2026-07-01T00:00:00Z", ends_at: null, snapshot_hash: null, total_votes: null },
    { number: 3, starts_at: "2027-07-01T00:00:00Z", ends_at: null, snapshot_hash: null, total_votes: null },
  ];
  assert.equal(temporadaAbierta(seasons, Date.parse("2026-06-15T00:00:00Z"))?.number, 1);
  assert.equal(temporadaAbierta(seasons, Date.parse("2026-12-15T00:00:00Z"))?.number, 2);
  assert.equal(temporadaAbierta(seasons, Date.parse("2026-05-01T00:00:00Z")), null);
  assert.equal(temporadaAbierta([seasons[0]], Date.parse("2026-12-15T00:00:00Z")), null);
});

test("en modo práctica el tema se arma con los votos de este navegador", () => {
  const reglas = { costUnit: 1000, cooldownSeconds: 3600, maxPaid: 10 };
  const con = { ...reglas, candidates: ["merlin", "faust", "circe"] };
  let votos: PracticeVote[] = [];
  const votar = (tx: string, wallet: string, candidate: string, at: number, amount = 0, move = false) => {
    const out = practiceVote(votos, { tx, wallet, candidate, move, amount, at }, con);
    assert.ok(out.verdict.accepted, out.verdict.reason ?? "");
    votos = out.ledger;
  };
  votar("A", "yo", "faust", AHORA - 9000);
  votar("B", "yo", "faust", AHORA - 8000, 1000);
  votar("C", "otra", "merlin", AHORA - 7000);
  votar("D", "yo", "circe", AHORA - 100, 0, true); // mueve su voto gratis

  const filas = [fila("merlin", 1, 1), fila("faust", 1, 2), fila("circe", 0, 3)];
  const ficha = { galaxy: "wizards", galaxy_name: "Magos", topic: "most-powerful", title: "Magos" };
  const temporada = { number: 2, ends_at: null };
  const r = temaDePractica(ficha, temporada, filas, votos, "yo", reglas);
  assert.ok(r);
  assert.equal(r.last_vote, AHORA - 100);
  assert.deepEqual(r.rows.map((f) => [f.candidate, f.votes, f.rank]), [["merlin", 2, 1], ["faust", 1, 2], ["circe", 1, 2]]);
  assert.deepEqual(r.status.by_candidate, [
    { candidate: "circe", votes: 1, free: true }, { candidate: "faust", votes: 1, free: false },
  ]);
  const mio = miTema(r, AHORA);
  assert.deepEqual(mio.candidatos.map((c) => [c.candidate, c.lugar, c.gratis, c.empujones]), [["circe", 2, true, 0], ["faust", 2, false, 1]]);
  assert.equal(mio.gratis?.espera, 3500);
  // Quien no ha votado aquí no tiene nada que ver.
  assert.equal(temaDePractica(ficha, temporada, filas, votos, "nadie", reglas), null);
});

test("los temas van del voto más reciente al más antiguo", () => {
  const out = porUltimoVoto([
    magos({ topic: "b", last_vote: 5 }), magos({ topic: "a", last_vote: 9 }),
    magos({ topic: "d", last_vote: null }), magos({ topic: "c", last_vote: 5 }),
  ]);
  assert.deepEqual(out.map((r) => r.topic), ["a", "b", "c", "d"]);
});

test("desde la última visita: quién subió, quién bajó y quién solo sumó votos", () => {
  const antes = foto([miTema(magos(), AHORA)], AHORA);
  assert.deepEqual(antes.lugares["wizards/most-powerful/2"], { faust: { lugar: 2, votos: 6 }, circe: { lugar: 3, votos: 2 } });

  // Faust alcanza el primer lugar; Circe suma votos sin moverse.
  const despues = miTema(magos({
    rows: [fila("faust", 11, 1), fila("merlin", 9, 2), fila("circe", 5, 3), fila("oberon", 0, 4)],
  }), AHORA + 3600);
  assert.deepEqual(cambios(antes, despues), [
    { tipo: "subio", candidate: "faust", name: "FAUST", de: 2, a: 1 },
    { tipo: "sumo", candidate: "circe", name: "CIRCE", votos: 3, lugar: 3 },
  ]);

  // Oberon rebasa a Circe: baja un lugar. Faust sigue igual: no se dice nada de él.
  const peor = miTema(magos({
    rows: [fila("merlin", 9, 1), fila("faust", 6, 2), fila("oberon", 4, 3), fila("circe", 2, 4)],
  }), AHORA + 3600);
  assert.deepEqual(cambios(antes, peor), [{ tipo: "bajo", candidate: "circe", name: "CIRCE", de: 3, a: 4 }]);
  assert.deepEqual(cambios(antes, miTema(magos(), AHORA + 60)), []);
});

test("sin foto, con otra temporada o con un candidato nuevo no hay nada que comparar", () => {
  const hoy = miTema(magos(), AHORA);
  assert.deepEqual(cambios(null, hoy), []);
  const antes = foto([hoy], AHORA);
  assert.deepEqual(cambios(antes, miTema(magos({ season: 3 }), AHORA)), []);
  assert.deepEqual(cambios(antes, miTema(magos({ topic: "mas-sabio" }), AHORA)), []);
  // Un candidato al que apenas le di mi voto no estaba en la foto.
  const nuevo = miTema(magos({
    status: { ...magos().status, by_candidate: [{ candidate: "merlin", votes: 1, free: false }] },
  }), AHORA);
  assert.deepEqual(cambios(antes, nuevo), []);
});

test("una foto guardada rota cuenta como sin foto", () => {
  const buena = foto([miTema(magos(), AHORA)], AHORA);
  assert.deepEqual(leerFoto(JSON.stringify(buena)), buena);
  for (const rota of [null, "", "{", "null", "[]", '{"at":"ayer","lugares":{}}', '{"at":5}']) {
    assert.equal(leerFoto(rota), null, String(rota));
  }
  // Una foto con datos raros dentro no rompe la comparación.
  const rara = leerFoto('{"at":5,"lugares":{"wizards/most-powerful/2":{"faust":{"lugar":"x"},"__proto__":{"lugar":1,"votos":1}}}}');
  assert.deepEqual(cambios(rara, miTema(magos(), AHORA)), []);
});

test("los temas abiertos se separan en votados y por votar, sin contar donde no se vota", () => {
  const abiertos = [
    { galaxy: "a", topic: "1", season: 1 }, { galaxy: "a", topic: "2", season: 1 },
    { galaxy: "a", topic: "3", season: null }, { galaxy: "a", topic: "g", season: 1, is_group: true },
    { galaxy: "b", topic: "1", season: 1 },
  ];
  assert.deepEqual(votadosYPorVotar(abiertos, []).porVotar.length, 3);
  const { votados, porVotar } = votadosYPorVotar(abiertos, [{ galaxy: "a", topic: "1" }, { galaxy: "z", topic: "ya-cerro" }]);
  assert.equal(votados, 1, "un ranking que ya no está abierto no infla la cuenta");
  assert.deepEqual(porVotar.map((r) => `${r.galaxy}/${r.topic}`), ["a/2", "b/1"]);
});

test("con 43 temas votados la cuenta de los que faltan sigue saliendo", () => {
  const abiertos = Array.from({ length: 45 }, (_, n) => ({ galaxy: "c", topic: `r${n}`, season: 1 }));
  const voted = abiertos.slice(0, 43).map(({ galaxy, topic }) => ({ galaxy, topic }));
  const detalle = voted.slice(0, 30).map((v) => magos(v));
  // El lector nuevo dice todos los votados aunque el detalle venga cortado.
  assert.deepEqual(votadosYPorVotar(abiertos, dondeVoto({ topics: detalle, voted })!).porVotar.map((r) => r.topic), ["r43", "r44"]);
  // Uno anterior no lo dice: sirve su lista mientras no llegue a su tope.
  assert.equal(dondeVoto({ topics: voted.map((v) => magos(v)) })?.length, 43);
  assert.equal(dondeVoto({ topics: Array.from({ length: 50 }, () => magos()) }), null);
});

test("si mi candidato se retiró, el tema sigue en mis votos: ahí ya voté", () => {
  const retirado = miTema(magos({ rows: [fila("merlin", 9, 1)] }), AHORA);
  assert.deepEqual(retirado.candidatos, []);
  assert.equal(retirado.gratis?.candidate, "circe");
  assert.equal(conMiVoto(retirado), true);
  assert.equal(conMiVoto({ ...retirado, gratis: null }), false);
  assert.equal(aDefender([retirado]), null, "a quien ya no compite no se le defiende");
  // Se invita a defender al del voto propio, no al del Empujón.
  assert.equal(aDefender([retirado, miTema(magos(), AHORA)])?.candidate, "circe");
});

test("la rivalidad nombra al de junto con su nombre, aunque no sea mío", () => {
  const r = miTema(magos(), AHORA);
  assert.equal(r.nombres.merlin, "MERLIN");
  assert.equal(Object.keys(r.nombres).length, 4);
});

test("sin votos no hay lugares: quien no tenía ninguno suma, y quien no tiene no sube ni baja", () => {
  const con = (merlin: number, circe: number) => miTema(magos({ rows: [fila("merlin", merlin, 1), fila("circe", circe, 2)] }), AHORA);
  assert.deepEqual(cambios(foto([con(1, 0)], AHORA), con(1, 0)), []);
  assert.deepEqual(cambios(foto([con(1, 0)], AHORA), con(3, 0)), [], "un Empujón no le da lugar");
  assert.deepEqual(cambios(foto([con(1, 0)], AHORA), con(1, 2)).map((c) => c.tipo), ["sumo"], "antes no iba en ninguno");
});
