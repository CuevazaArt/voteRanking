// Pruebas de las cuentas y textos del foro en la web.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ago, anchorTransaction, can, checkLength, daysUntil, describeLog, LIMITS, roundSentence, roundTimeline,
  practiceForumAddress, signInTransaction, sortProposals, suggestSlug, type Proposal, type Round,
} from "./forum.ts";
import { EN } from "./i18n/en.ts";
import { ES } from "./i18n/es.ts";

const LARGO = ES.foro.largo;
const CAMPOS = ES.foro.campos;
const REGISTRO = ES.moderacion.registro;

const at = (iso: string) => Date.parse(iso);

const round: Round = {
  number: 1, kind: "founding", phase: "proposal",
  opens_at: "2027-01-04T12:00:00Z", proposals_close_at: "2027-01-18T12:00:00Z", closes_at: "2027-01-25T12:00:00Z",
  list_closed_at: null, list_hash: null, list_text: null, list_tx_hash: null, list_verified: false, list_memo: null,
};

test("los roles se ordenan fan < moderación < admin", () => {
  assert.equal(can(null, "fan"), false);
  assert.equal(can({ address: "r1", role: "fan", muted_until: null }, "fan"), true);
  assert.equal(can({ address: "r1", role: "fan", muted_until: null }, "moderator"), false);
  assert.equal(can({ address: "r1", role: "admin", muted_until: null }, "moderator"), true);
});

test("los textos se revisan antes de mandarlos", () => {
  assert.equal(checkLength("  ", LIMITS.body, CAMPOS.mensaje, LARGO), LARGO.falta(CAMPOS.mensaje));
  assert.equal(checkLength("Hi", LIMITS.title, CAMPOS.titulo, LARGO), LARGO.corto(CAMPOS.titulo, 3));
  assert.match(checkLength("Hi", LIMITS.title, CAMPOS.titulo, LARGO), /Título.*al menos 3 caracteres/);
  assert.match(checkLength("x".repeat(141), LIMITS.title, CAMPOS.titulo, LARGO), /140 caracteres.*141/);
  assert.equal(checkLength("Hola foro", LIMITS.title, CAMPOS.titulo, LARGO), "");
  assert.match(checkLength("Hi", LIMITS.title, EN.foro.campos.titulo, EN.foro.largo), /at least 3 characters/);
});

test("el nombre corto sugerido quita acentos y espacios", () => {
  assert.equal(suggestSlug("Scylla el Dorado"), "scylla-el-dorado");
  assert.equal(suggestSlug("  Ñandú  Ártico! "), "nandu-artico");
  assert.equal(suggestSlug("x".repeat(80)).length, 64);
});

test("fechas relativas y días que faltan", () => {
  const now = at("2027-01-10T12:00:00Z");
  assert.equal(ago("2027-01-10T11:59:30Z", now, ES), "hace un momento");
  assert.equal(ago("2027-01-10T11:55:00Z", now, ES), "hace 5 minutos");
  assert.equal(ago("2027-01-10T11:00:00Z", now, ES), "hace 1 hora");
  assert.equal(ago("2027-01-09T10:00:00Z", now, ES), "ayer");
  assert.equal(ago("2027-01-03T18:00:00Z", now, ES), "el 3 de enero de 2027 (UTC)");
  // Ya en el navegador, si en la zona de quien visita es otro día, se dice al lado.
  assert.match(ago("2027-01-03T18:00:00Z", now, ES, "Asia/Tokyo"), /^el 3 de enero de 2027 \(UTC; en tu hora: 4 de enero de 2027\D+3:00/);
  assert.equal(ago("2027-01-03T18:00:00Z", now, ES, "America/Chicago"), "el 3 de enero de 2027 (UTC)");
  assert.equal(ago("2027-01-10T11:55:00Z", now, EN), "5 minutes ago");
  assert.equal(ago("2027-01-03T18:00:00Z", now, EN), "on January 3, 2027 (UTC)");
  assert.equal(daysUntil("2027-01-18T12:00:00Z", now), 8);
  assert.equal(daysUntil("2027-01-01T00:00:00Z", now), 0);
});

test("la cinta de la ronda: dos tramos y lo recorrido", () => {
  const t = roundTimeline(round, at("2027-01-11T12:00:00Z"))!;
  assert.deepEqual(t.segments.map((s) => [s.phase, Math.round(s.share * 3)]), [["proposal", 2], ["curation", 1]]);
  assert.equal(Math.round(t.progress * 3), 1);
  assert.equal(roundTimeline({ ...round, list_closed_at: "2027-01-26T00:00:00Z" }, at("2027-01-05"))!.progress, 1);
  assert.equal(roundTimeline({ ...round, closes_at: null }, 0), null);
});

test("una frase para cada momento de la ronda", () => {
  const now = at("2027-01-10T12:00:00Z");
  assert.equal(roundSentence(round, now, null, ES), "Ya puedes postular candidatos: el plazo cierra en 8 días.");
  assert.match(roundSentence({ ...round, phase: "curation" }, at("2027-01-20T12:00:00Z"), null, ES), /se cierra en 5 días/);
  assert.equal(roundSentence({ ...round, phase: "curation" }, at("2027-01-26T00:00:00Z"), null, ES),
    "El equipo está por cerrar la lista final.");
  // La temporada 2 empieza el 1 de marzo UTC: la próxima ronda abre ese día,
  // no el 28 de febrero (que es la víspera en la hora del centro de Estados Unidos).
  assert.equal(roundSentence(null, now, "2027-03-01T00:00:00Z", ES),
    "La próxima ronda para postular candidatos nuevos abre el 1 de marzo de 2027 (UTC).");
  assert.match(roundSentence(null, now, "2027-03-01T00:00:00Z", EN), /March 1, 2027 \(UTC\)/);
  // En el navegador se dice al lado la fecha en la hora de quien visita.
  assert.match(roundSentence(null, now, "2027-03-01T00:00:00Z", ES, "America/Chicago"),
    /abre el 1 de marzo de 2027 \(UTC; en tu hora: 28 de febrero de 2027\D+6:00\s?p\.\s?m\.\)\.$/);
  // Si en su zona es el mismo día, no hace falta repetirlo.
  assert.equal(roundSentence(null, now, "2027-03-01T00:00:00Z", ES, "Europe/Madrid"),
    "La próxima ronda para postular candidatos nuevos abre el 1 de marzo de 2027 (UTC).");
  // Una ronda que abre a mediodía UTC dice la hora.
  assert.match(roundSentence({ ...round, phase: "upcoming" }, now, null, ES), /abre el 4 de enero de 2027\D+12:00\s?p\.\s?m\. \(UTC\)/);
  assert.equal(roundSentence(null, now, null, ES), "Por ahora no hay ronda para postular candidatos.");
});

test("las postulaciones vigentes van primero", () => {
  const n = (id: number, status: Proposal["status"], supports: number): Proposal => ({
    id, name: `n${id}`, slug: null, status, thread_id: id, created_at: "", proposed_by: "r", supports,
    supported: false, reason: null, merged_into: null,
  });
  const sorted = sortProposals([n(1, "rejected", 9), n(2, "pending", 1), n(3, "approved", 0), n(4, "pending", 5)]);
  assert.deepEqual(sorted.map((x) => x.id), [3, 4, 2, 1]);
});

test("el registro de moderación se lee en una frase", () => {
  const base = { id: 1, at: "", target_id: 3, reason: "", actor: null, actor_role: null };
  assert.equal(describeLog({ ...base, action: "auto_hide", target_kind: "post", details: {} }, REGISTRO),
    "Se ocultó solo por reportes un mensaje");
  assert.equal(describeLog({ ...base, action: "proposal_approved", target_kind: "proposal", details: { name: "Scylla" } }, REGISTRO),
    "Aprobó el postulado “Scylla”");
  // Con el hilo del postulado oculto, el registro público llega sin nombre.
  assert.equal(describeLog({ ...base, action: "proposal_rejected", target_kind: "proposal", details: { hidden: true } }, REGISTRO),
    "Rechazó el postulado (oculto por moderación)");
  assert.equal(describeLog({ ...base, action: "round_closed", target_kind: "topic", details: { round: 1 } }, REGISTRO),
    "Cerró la lista de ronda 1");
  // Una advertencia llega con el número de wallets y sin sus direcciones.
  assert.equal(describeLog({ ...base, action: "warn_wallets", target_kind: "wallet", details: { wallets: 14 } }, REGISTRO),
    "Advirtió a 14 wallets");
  assert.equal(describeLog({ ...base, action: "lift_sanction", target_kind: "wallet", details: { wallets: 1 } }, REGISTRO),
    "Quitó una sanción a 1 wallet");
  // La expulsión se lee como antes.
  assert.equal(describeLog({ ...base, action: "ban_wallets", target_kind: "wallet", details: { addresses: ["r1", "r2"] } }, REGISTRO),
    "Expulsó a un grupo de wallets");
});

test("entrar y publicar la huella usan un AccountSet sin cambios", () => {
  const memo = { Memo: { MemoType: "AA", MemoData: "BB" } };
  assert.deepEqual(signInTransaction("rFan", memo), { TransactionType: "AccountSet", Account: "rFan", Memos: [memo] });
  assert.equal(anchorTransaction("rProyecto", memo).Account, "rProyecto");
  assert.equal(Object.keys(signInTransaction("rFan", memo)).length, 3);
});

test("la wallet de práctica entra al foro con una dirección estable de forma XRPL", () => {
  const a = practiceForumAddress("práctica-abc123");
  assert.equal(a, practiceForumAddress("práctica-abc123"));
  assert.notEqual(a, practiceForumAddress("práctica-zzz999"));
  assert.match(a, /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/);
});
