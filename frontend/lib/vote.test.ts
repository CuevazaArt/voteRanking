// Pruebas de las reglas del voto en la web. Los casos del modo práctica son
// los mismos del lector (indexer/tests/test_votes.py y test_voto.py): la copia
// chica debe dar los mismos veredictos.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  celebrationPower, emptyStatus, formatCost, formatXrp, myVotes, paymentDrops, practiceStatus,
  practiceVote, rejectionText, shortAddress, walletLabel, verdictFromStatus, voteChoices, voteCostDrops, waitText, withPracticeVotes,
  faltaParaMover,
  type PracticeRules, type PracticeVote,
} from "./vote.ts";
import { EN } from "./i18n/en.ts";
import { ES } from "./i18n/es.ts";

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
  assert.equal(formatCost(0, L, ES.voto.gratis), "gratis");
  assert.equal(formatCost(0, EN.localidad, EN.voto.gratis), "free");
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
  assert.match(rejectionText("paid_cap", R), /todos tus votos pagados/);
  assert.match(rejectionText("archived_ranking", R), /archivado/);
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

test("la tabla con votos de práctica encima: suma, reordena y conserva el orden en empate", () => {
  const rows = [
    { position: 1, candidate: "merlin", votes: 5, free_votes: 4, paid_votes: 1, fans: 4, first_vote: 10 },
    { position: 2, candidate: "gandalf", votes: 4, free_votes: 4, paid_votes: 0, fans: 4, first_vote: 20 },
    { position: 3, candidate: "dumbledore", votes: 0, fans: 0, first_vote: null },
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
    [1, "merlin", 6, 5], [2, "gandalf", 6, 5], [3, "dumbledore", 0, 0],
  ]);
  assert.deepEqual([merged[1].free_votes, merged[1].paid_votes], [5, 1]);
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
