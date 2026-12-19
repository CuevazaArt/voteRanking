import { test } from "node:test";
import assert from "node:assert/strict";
import { composicion, ordenOrganico, veredictoOrganico } from "./composicion.ts";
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
