import { test } from "node:test";
import assert from "node:assert/strict";
import { ultimoLedger } from "./limite.ts";

test("lee el último ledger de un pago firmado", () => {
  // Payment, Flags 0, Sequence 571985, LastLedgerSequence 742836, Amount 1 drop.
  assert.equal(ultimoLedger("1200002200000000240008BA51201B000B55B4614000000000000001"), 742836);
  assert.equal(ultimoLedger("120000240008ba51201b000b55b461"), 742836, "sin Flags y en minúsculas");
  // Con NetworkID (campo 1) y DestinationTag (campo 14) antes.
  assert.equal(ultimoLedger("1200002100000001240008BA512E00000007201B000B55B461"), 742836);
});

test("sin límite, cortado o que no es un pago: no se sabe, y no se inventa", () => {
  for (const hex of [null, undefined, "", "zz", "120", "12", "1200", "240008BA51201B000B", "120000240008BA51614000000000000001", "614000000000000001201B000B55B4"]) {
    assert.equal(ultimoLedger(hex), null, String(hex));
  }
});
