import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { alcanza, CIFRAS, cifras } from "./lecturas.ts";
import { IDIOMAS, textos } from "./i18n/index.ts";

test("el número vale entero, pegado con comas o con sus últimas cifras", () => {
  assert.equal(cifras(" 14,203,517 "), "14203517");
  assert.equal(cifras("３５１７"), "3517");
  assert.equal(cifras("Ledger Index 3517"), "3517");
  assert.ok(alcanza("3517") && alcanza("14.203.517"));
  assert.ok(!alcanza("517") && !alcanza("") && !alcanza("ledger"));
});

test("la web y el lector piden las mismas cifras, y el texto lo dice", () => {
  const lector = readFileSync(new URL("../../indexer/voteranking_indexer/missions.py", import.meta.url), "utf8");
  assert.equal(Number(/^LEDGER_DIGITS = (\d+)$/m.exec(lector)?.[1]), CIFRAS);
  for (const { codigo } of IDIOMAS) {
    const t = textos(codigo).misiones.lectura;
    assert.match(t.campo, new RegExp(String(CIFRAS)), codigo);
    assert.match(t.faltan, new RegExp(String(CIFRAS)), codigo);
    // El explorador no está en todos nuestros idiomas: el nombre en inglés va siempre.
    assert.match(t.busca, /Ledger Index/, codigo);
    assert.match(t.no, /Ledger Index/, codigo);
  }
});
