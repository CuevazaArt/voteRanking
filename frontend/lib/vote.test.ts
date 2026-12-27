// Pruebas de las reglas del voto en la web. Los casos del modo práctica son
// los mismos del lector (indexer/tests/test_votes.py y test_voto.py): la copia
// chica debe dar los mismos veredictos.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  celebrationPower, emptyStatus, formatCost, formatXrp, myVotes, paymentDrops, practiceStatus,
  practiceVote, rejectionText, shortAddress, walletLabel, verdictFromStatus, voteChoices, voteCostDrops, waitText, withPracticeVotes,
  estadoDelVoto, faltaParaMover, pagoDelVotoLibre, pagoNuevo, candidateBrakeDrops, paidVoteCostDrops,
  type PracticeRules, type PracticeVote,
} from "./vote.ts";
import { EN } from "./i18n/en.ts";
import { ES } from "./i18n/es.ts";
import { CODIGOS, textos } from "./i18n/index.ts";

const L = ES.localidad;
const T = ES.tiempo;
const R = ES.voto.rechazos;

const HOUR = 3600;
const rules: PracticeRules = {
  costUnit: 1000, cooldownSeconds: HOUR, maxPaid: 10, candidates: ["merlin", "gandalf", "dumbledore"],
};

/** Aplica varios votos seguidos; devuelve la bitácora y cada veredicto. */
function play(steps: [tx: string, wallet: string, candidate: string, at: number, extra?: { move?: boolean; amount?: number }][],
              r: PracticeRules = rules) {
  let ledger: PracticeVote[] = [];
  const verdicts: Record<string, [boolean, string | null, string | null]> = {};
  for (const [tx, wallet, candidate, at, extra] of steps) {
    const out = practiceVote(ledger, { tx, wallet, candidate, at, move: extra?.move ?? false, amount: extra?.amount ?? 1 }, r);
    ledger = out.ledger;
    verdicts[tx] = [out.verdict.accepted, out.verdict.reason, out.verdict.kind];
  }
  return { ledger, verdicts };
}

test("costo: el primero es gratis y luego sube al cuadrado", () => {
  assert.deepEqual([1, 2, 3, 4, 11].map((n) => voteCostDrops(n, 1000)), [0, 1000, 4000, 9000, 100000]);
  assert.equal(formatXrp(1500, L), "0.0015 XRP");
  assert.equal(formatXrp(2_500_000, L), "2.5 XRP");
  assert.equal(formatXrp(2_500_000, "de-DE"), "2,5 XRP");
  assert.equal(formatCost(0, L, ES.voto.gratis), "sin precio");
  assert.equal(formatCost(0, EN.localidad, EN.voto.gratis), "no price");
  assert.equal(formatCost(4000, L, ES.voto.gratis), "0.004 XRP");
});

test("textos cortos", () => {
  assert.equal(shortAddress("rPEPPER7kfTD9w2To4CQk6UCfuHM9c6GDY"), "rPEPP…6GDY");
  assert.equal(shortAddress("práctica-ab"), "práctica-ab");
  assert.equal(walletLabel("práctica-ab12cd"), "ab12cd");
  assert.equal(walletLabel("rPEPPER7kfTD9w2To4CQk6UCfuHM9c6GDY"), "rPEPP…6GDY");
  assert.equal(waitText(3 * 86400, T), "3 días");
  assert.equal(waitText(86400 + 1, T), "2 días");
  assert.equal(waitText(HOUR, T), "1 hora");
  assert.equal(waitText(90, T), "2 minutos");
  assert.equal(waitText(5, T), "menos de un minuto");
  assert.equal(waitText(HOUR, EN.tiempo), "1 hour");
  assert.match(rejectionText("cooldown", R), /tiempo de espera/);
  assert.match(rejectionText("paid_cap", R), /todos tus Empujones/);
  assert.match(rejectionText("archived_topic", R), /archivado/);
  // Un pago que la red registró como fallido (tec*) también recibe respuesta.
  assert.match(rejectionText("payment_failed", R), /falló en la red/);
  assert.match(rejectionText("payment_failed", EN.voto.rechazos), /failed on the network/);
  assert.match(rejectionText("algo-nuevo", R), /no contó/);
  assert.equal(rejectionText(undefined, R), R.otro);
});

test("opciones: sin votos, solo el gratis", () => {
  assert.deepEqual(voteChoices(emptyStatus(), "merlin", 0), [{ action: "free", costDrops: 0 }]);
});

test("opciones: con el gratis puesto, mover o pagar", () => {
  const { ledger } = play([["A", "w1", "merlin", 1000]]);
  const status = practiceStatus(ledger, "w1", rules, 2);
  // Donde ya está su voto gratis solo puede sumar pagados.
  assert.deepEqual(voteChoices(status, "merlin", 1000), [
    { action: "paid", number: 2, costDrops: 1000, available: true, left: 10 },
  ]);
  // Antes de la espera, mover sale después y apagado; se dice cuándo se podrá.
  const early = voteChoices(status, "gandalf", 1000 + HOUR - 1);
  assert.deepEqual(early.map((c) => c.action), ["paid", "move"]);
  assert.deepEqual(early[1], { action: "move", from: "merlin", costDrops: 0, available: false, availableAt: 1000 + HOUR });
  // Pasada la espera, mover es lo primero.
  const later = voteChoices(status, "gandalf", 1000 + HOUR);
  assert.deepEqual(later.map((c) => [c.action, c.action === "move" && c.available]), [["move", true], ["paid", false]]);
  // El voto gratis se paga con el mínimo que la cadena acepta.
  assert.equal(paymentDrops(later[0], 1), 1);
  assert.equal(paymentDrops(later[1], 1), 1000);
});

test("el estado del voto: sin usar, con otro, aquí, y cuánto falta para moverlo", () => {
  assert.deepEqual(estadoDelVoto(emptyStatus(), "merlin", 0), { usado: false });
  const { ledger } = play([["A", "w1", "merlin", 1000], ["B", "w1", "gandalf", 1500, { amount: 1000 }]]);
  const status = practiceStatus(ledger, "w1", rules, 2);
  // El caso de Juan del 24 de diciembre: su voto con uno, un Empujón con otro, y abre la hoja de un tercero.
  assert.deepEqual(estadoDelVoto(status, "dumbledore", 1600),
    { usado: true, con: "merlin", aqui: false, espera: HOUR - 600, empujones: 1, tope: 10 });
  assert.equal((estadoDelVoto(status, "merlin", 1600) as { aqui: boolean }).aqui, true);
  assert.equal((estadoDelVoto(status, "merlin", 1000 + HOUR) as { espera: number }).espera, 0);
});

test("práctica: gratis, pagados con costo creciente y pago insuficiente", () => {
  const { ledger, verdicts } = play([
    ["A", "w1", "merlin", 0],
    ["B", "w1", "gandalf", 600, { amount: 1000 }],
    ["C", "w1", "gandalf", 1200, { amount: 3999 }], // el voto 3 cuesta 4000
    ["D", "w1", "gandalf", 1300, { amount: 4000 }],
    ["E", "w1", "saruman", 1400],
  ]);
  assert.deepEqual(verdicts, {
    A: [true, null, "free"], B: [true, null, "paid"], C: [false, "underpaid", "paid"],
    D: [true, null, "paid"], E: [false, "unknown_candidate", null],
  });
  const status = practiceStatus(ledger, "w1", rules, 2);
  assert.deepEqual([status.votes, status.paid_votes, status.next_cost_drops], [3, 2, 9000]);
  assert.deepEqual(status.by_candidate, [
    { candidate: "gandalf", votes: 2, free: false },
    { candidate: "merlin", votes: 1, free: true },
  ]);
  assert.deepEqual(myVotes(status, "merlin"), { candidate: "merlin", votes: 1, free: true });
  assert.equal(myVotes(status, "dumbledore"), undefined);
});

test("práctica: mover el voto gratis respeta la espera y no borra la historia", () => {
  const { ledger, verdicts } = play([
    ["A", "w1", "merlin", 0],
    ["B", "w1", "gandalf", HOUR - 1, { move: true }],  // muy pronto
    ["C", "w1", "merlin", HOUR, { move: true }],       // ya estaba ahí
    ["D", "w1", "dumbledore", HOUR, { move: true }],
    ["E", "w1", "gandalf", HOUR + 10, { move: true }], // la espera cuenta desde el último cambio
  ]);
  assert.deepEqual(verdicts, {
    A: [true, null, "free"], B: [false, "cooldown", null], C: [false, "same_candidate", null],
    D: [true, null, "free"], E: [false, "cooldown", null],
  });
  assert.deepEqual(ledger.map((v) => [v.tx, v.candidate, Boolean(v.replaced), v.movedFrom]), [
    ["A", "merlin", true, undefined], ["D", "dumbledore", false, "merlin"],
  ]);
  const status = practiceStatus(ledger, "w1", rules, 2);
  assert.deepEqual(status.free_vote, { candidate: "dumbledore", cast_at: HOUR, can_move_at: 2 * HOUR });
  assert.equal(status.votes, 1);
});

test("práctica: los votos pagados se detienen en el tope, por wallet", () => {
  const capped = { ...rules, maxPaid: 2 };
  const { ledger, verdicts } = play([
    ["A", "w1", "merlin", 0],
    ["B", "w1", "gandalf", 10, { amount: 1000 }],
    ["C", "w1", "gandalf", 20, { amount: 4000 }],
    ["D", "w1", "gandalf", 30, { amount: 9_000_000 }], // ni pagando de más
    ["E", "w1", "dumbledore", HOUR, { move: true }],   // el gratis se sigue moviendo
    ["F", "w2", "gandalf", HOUR + 1],
  ], capped);
  assert.deepEqual(verdicts.D, [false, "paid_cap", "paid"]);
  assert.deepEqual([verdicts.E[0], verdicts.F[0]], [true, true]);
  const status = practiceStatus(ledger, "w1", capped, 2);
  assert.deepEqual(voteChoices(status, "gandalf", HOUR + 5).find((c) => c.action === "paid"), {
    action: "paid", number: 4, costDrops: 9000, available: false, left: 0,
  });
});

test("la tabla con votos de práctica encima: el voto suma y reordena; el Empujón va aparte y no mueve a nadie", () => {
  const rows = [
    { position: 1, candidate: "merlin", votes: 4, free_votes: 4, paid_votes: 1, fans: 4, first_vote: 10 },
    { position: 2, candidate: "gandalf", votes: 4, free_votes: 4, paid_votes: 0, fans: 4, first_vote: 20 },
    { position: 3, candidate: "saruman", votes: 1, free_votes: 1, paid_votes: 0, fans: 1, first_vote: 30 },
    { position: 4, candidate: "dumbledore", votes: 0, fans: 0, first_vote: null },
  ];
  assert.equal(withPracticeVotes(rows, []), rows);
  const { ledger } = play([
    ["A", "w1", "gandalf", 100],
    ["B", "w1", "gandalf", 200, { amount: 1000 }],
    ["C", "w2", "dumbledore", 300],
    ["D", "w2", "merlin", 300 + HOUR, { move: true }],
  ]);
  const merged = withPracticeVotes(rows, ledger);
  assert.deepEqual(merged.map((r) => [r.position, r.candidate, r.votes, r.fans]), [
    [1, "merlin", 5, 5], [2, "gandalf", 5, 5], [3, "saruman", 1, 1], [4, "dumbledore", 0, 0],
  ]);
  assert.deepEqual([merged[1].free_votes, merged[1].paid_votes], [5, 1]);
  // Tres Empujones al último: siguen aparte, y el último sigue sin votos ni fans.
  const { ledger: pagados } = play([
    ["E", "w3", "merlin", 100],
    ["F", "w3", "dumbledore", 200, { amount: 1000 }],
    ["G", "w3", "dumbledore", 300, { amount: 4000 }],
    ["H", "w3", "dumbledore", 400, { amount: 9000 }],
  ]);
  const ultimo = withPracticeVotes(rows, pagados)[3];
  assert.deepEqual([ultimo.candidate, ultimo.votes, ultimo.paid_votes, ultimo.fans, ultimo.first_vote], ["dumbledore", 0, 3, 0, null]);
});

test("la fiesta crece con el peso del voto", () => {
  assert.equal(celebrationPower({ kind: "free", vote_number: 1 }), 1);
  assert.equal(celebrationPower({ kind: "paid", vote_number: 2 }), 2);
  assert.equal(celebrationPower({ kind: "paid", vote_number: 7 }), 7);
});

test("sin identificador del pago, el veredicto sale del cambio en la wallet", () => {
  const free = { candidate: "merlin", cast_at: 0, can_move_at: 3600 };
  const before = { ...emptyStatus(), votes: 1, free_vote: free };
  // Todavía no se ve el voto.
  assert.equal(verdictFromStatus(before, null, "gandalf", true), null);
  assert.equal(verdictFromStatus(before, before, "gandalf", true), null);
  // Mover el voto gratis: dice de dónde salió (antes salía vacío y la frase quedaba rota).
  const moved = verdictFromStatus(before, { ...before, free_vote: { ...free, candidate: "gandalf" } }, "gandalf", true);
  assert.equal(moved?.moved_from, "merlin");
  assert.equal(moved?.kind, "free");
  // Un voto pagado se numera contando el gratis: el primero pagado es el 2.
  const paid = verdictFromStatus(before, { ...before, votes: 2, paid_votes: 1 }, "gandalf", false);
  assert.deepEqual([paid?.kind, paid?.vote_number, paid?.moved_from], ["paid", 2, null]);
  // El primer voto de una wallet es el gratis.
  const first = verdictFromStatus(emptyStatus(), { ...emptyStatus(), votes: 1 }, "merlin", false);
  assert.deepEqual([first?.kind, first?.vote_number], ["free", 1]);
});

test("justo después de votar, la espera para mover es la de la regla aunque el reloj vaya atrasado", () => {
  const free = { cast_at: 1000, can_move_at: 1000 + 7 * 86400 };
  // El reloj de la página se quedó 20 segundos antes del voto.
  assert.equal(faltaParaMover(free, 980), 7 * 86400);
  assert.equal(waitText(faltaParaMover(free, 980), T), "7 días");
  // Con el reloj al día cuenta desde ahora, y pasada la espera no queda nada.
  assert.equal(faltaParaMover(free, 1000 + 86400), 6 * 86400);
  assert.equal(faltaParaMover(free, 1000 + 8 * 86400), 0);
});


// ---- Freno por candidato (cost.py, migración 0016): mismos números que indexer/tests/test_freno.py ----

test("freno por candidato: la tabla de la propuesta y el redondeo hacia arriba", () => {
  assert.deepEqual([0, 10, 20, 50, 100].map((p) => candidateBrakeDrops(p, 1, 10)), [1, 4, 9, 36, 121]);
  assert.equal(candidateBrakeDrops(1, 1000, 10), 1210);
  assert.equal(candidateBrakeDrops(3, 1, 10), 2);
  assert.equal(candidateBrakeDrops(50, 1000, null), 0);
  assert.equal(paidVoteCostDrops(2, 0, 1000, 10), 1000);
  assert.equal(paidVoteCostDrops(5, 10, 1000, 10), 16000);
  assert.equal(paidVoteCostDrops(2, 100, 1000, 10), 121000);
  // Cien votos pagados cuestan lo mismo con una wallet o con cien.
  let many = 0;
  for (let p = 0; p < 100; p++) many += paidVoteCostDrops(2, p, 1, 10);
  assert.ok(many > 4300 && many < 4500);
});

test("freno por candidato: con 50, el valor de hoy, los mismos números que el lector", () => {
  assert.deepEqual([0, 1, 10, 50, 100, 200].map((p) => candidateBrakeDrops(p, 1000, 50)), [1000, 1041, 1440, 4000, 9000, 25000]);
});

test("freno por candidato en práctica: cuenta los pagados de verdad y los de práctica", () => {
  const braked: PracticeRules = { ...rules, priceScale: 10, candidatePaid: { merlin: 10 } };
  const first = practiceVote([], { tx: "a", wallet: "w1", candidate: "gandalf", at: 0, move: false, amount: 0 }, braked);
  // Con 10 pagados de verdad, el siguiente a merlin cuesta 4 unidades aunque sea el voto 2 de la wallet.
  const status = practiceStatus(first.ledger, "w1", braked, 2);
  assert.equal(status.next_cost_drops, 1000);
  assert.equal(status.next_cost_by_candidate?.merlin, 4000);
  assert.equal(status.next_cost_by_candidate?.gandalf, 1000);
  const choice = voteChoices(status, "merlin", 0)[0];
  assert.equal(choice.action === "paid" && choice.costDrops, 4000);
  const cheap = practiceVote(first.ledger, { tx: "b", wallet: "w1", candidate: "merlin", at: 10, move: false, amount: 1000 }, braked);
  assert.equal(cheap.verdict.reason, "underpaid");
  const fair = practiceVote(first.ledger, { tx: "c", wallet: "w1", candidate: "merlin", at: 10, move: false, amount: 4000 }, braked);
  assert.equal(fair.verdict.accepted, true);
  // Un estado viejo del lector, sin precio por candidato: se usa el de la wallet.
  assert.equal(voteChoices({ ...status, next_cost_by_candidate: undefined }, "merlin", 0)[0].costDrops, 1000);
});

test("al volver de la wallet, el voto sin precio se reconoce por dónde está", () => {
  const visto = {
    ...emptyStatus(), votes: 2, free_vote: { candidate: "pulpo", cast_at: 0, can_move_at: 0 },
    by_candidate: [{ candidate: "pulpo", votes: 1, free: true, last_tx: "TX-1" }, { candidate: "jaguar", votes: 1, free: false, last_tx: "TX-2" }],
  };
  assert.equal(pagoNuevo(visto, visto, "pulpo"), null, "comparar no sirve si la página se abrió ya contado");
  assert.equal(pagoDelVotoLibre(visto, "pulpo"), "TX-1");
  assert.equal(pagoDelVotoLibre(visto, "jaguar"), null, "un Empujón anterior no pasa por este voto");
  assert.equal(pagoDelVotoLibre(emptyStatus(), "pulpo"), null);
  assert.equal(pagoDelVotoLibre(null, "pulpo"), null);
});

test("el motivo público de un Empujón que no cuenta por la cuenta no habla de la edad, en ningún idioma", () => {
  for (const idioma of CODIGOS) {
    const dicho = rejectionText("boost_unavailable", textos(idioma).voto.rechazos);
    assert.notEqual(dicho, textos(idioma).voto.rechazos.otro, idioma);
    assert.doesNotMatch(dicho, /1[38]|\bages?\b|edad|idade|\balter\b|jahre|年齢|歳|나이|menor|minor|adult/i, idioma);
  }
});
