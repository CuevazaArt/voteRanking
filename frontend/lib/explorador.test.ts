import assert from "node:assert/strict";
import { test } from "node:test";
import { CHAINS } from "./chains.ts";
import { enlaceDeCuenta, enlaceDeTransaccion, explorador, FUERA, HABLA_DEL_EXPLORADOR, lenguaDelExplorador, servidorPublico } from "./explorador.ts";
import { DICCIONARIOS, IDIOMAS } from "./i18n/index.ts";
import { marcas, partes } from "./i18n/rico.ts";

const TX = "ab".repeat(32);
const CUENTA = "rHqXKmkZiU94NQNVsJ27ti4oSSwfVA9rBU";

test("cada cadena que se puede votar tiene su explorador, siempre https", () => {
  for (const id of Object.keys(CHAINS)) assert.match(explorador(id) ?? "", /^https:\/\/[a-z.]+$/, id);
  assert.equal(explorador("otra-cadena"), null);
  assert.equal(explorador("toString"), null);
});

test("el enlace a una transacción solo se arma con un identificador de verdad", () => {
  assert.equal(enlaceDeTransaccion("xrpl-testnet", TX), `https://testnet.xrpl.org/transactions/${TX.toUpperCase()}`);
  assert.equal(enlaceDeTransaccion("xrpl-devnet", TX), `https://devnet.xrpl.org/transactions/${TX.toUpperCase()}`);
  for (const malo of [undefined, null, "", "PRACTICA-ABC123", `${TX}/../../x`, `${TX}0`]) {
    assert.equal(enlaceDeTransaccion("xrpl-testnet", malo), null, String(malo));
  }
  assert.equal(enlaceDeTransaccion("otra-cadena", TX), null);
});

test("el enlace a una cuenta solo se arma con una dirección de XRPL", () => {
  assert.equal(enlaceDeCuenta("xrpl-testnet", CUENTA), `https://testnet.xrpl.org/accounts/${CUENTA}`);
  for (const malo of [undefined, null, "", "r", "PRACTICA", `${CUENTA}/..`, CUENTA.slice(1), `${CUENTA}?x=1`]) {
    assert.equal(enlaceDeCuenta("xrpl-testnet", malo), null, String(malo));
  }
  assert.equal(enlaceDeCuenta("otra-cadena", CUENTA), null);
});

test("las páginas de fuera son de Xaman y de XRPL, sin rastreo en la dirección", () => {
  const dominios = new Set(["xaman.app", "help.xaman.app", "learn.xrpl.org", "xrpl.org"]);
  for (const url of Object.values(FUERA)) {
    const u = new URL(url);
    assert.equal(u.protocol, "https:");
    assert.ok(dominios.has(u.hostname), url);
    assert.equal(u.search, "");
  }
});

test("adivina en qué idioma le sale el explorador a cada quien, como lo hace él", () => {
  const casos: [string[], string][] = [
    [["es-MX", "es"], "es-ES"], [["ja"], "ja-JP"], [["ko", "en"], "ko-KR"], [["fr-CA"], "fr-FR"], [["en-GB"], "en-US"], [["ES-es"], "es-ES"],
    // Uno idéntico gana aunque vaya después: así le sale en inglés a quien tiene es-MX y en-US.
    [["es-MX", "es", "en-US", "en"], "en-US"],
    // El explorador no está en portugués ni en alemán.
    [["pt-BR"], "en-US"], [["de"], "en-US"], [[], "en-US"], [[""], "en-US"],
  ];
  for (const [idiomas, lengua] of casos) assert.equal(lenguaDelExplorador(idiomas), lengua, idiomas.join());
});

test("en cada idioma, el número de ledger y el de secuencia se llaman distinto", () => {
  for (const [lengua, n] of Object.entries(HABLA_DEL_EXPLORADOR)) {
    assert.equal(new Set(Object.values(n)).size, 6, lengua);
    assert.doesNotMatch(Object.values(n).join(), /undefined|null|[{}]/, lengua);
  }
});

test("cada cadena que se puede votar tiene un servidor público, siempre https", () => {
  for (const id of Object.keys(CHAINS)) assert.match(servidorPublico(id) ?? "", /^https:\/\/[a-z.]+:51234\/$/, id);
  assert.equal(servidorPublico("otra-cadena"), null);
  assert.equal(servidorPublico("toString"), null);
});

for (const { codigo } of IDIOMAS) {
  const t = DICCIONARIOS[codigo];
  test(`${codigo}: la guía lleva al glosario, al curso y al explorador, y cuenta para qué más sirve una wallet`, () => {
    assert.deepEqual([...marcas(t.guia.aprender.texto)].sort(), ["curso", "explorador", "glosario", "leer"]);
    // Sin promesas de dinero ni invitación a mezclar la cuenta de juego con dinero real.
    assert.doesNotMatch(`${t.guia.mas.titulo} ${t.guia.mas.texto}`, /earn|profit|invest|gana|inver|lucr|verdien|稼|投資|수익|투자/i);
    // La página de los asistentes dice los mismos nombres del ledger en todos los idiomas.
    const { pasos } = t.agentes.leer;
    assert.deepEqual(pasos.flatMap(partes).flatMap((p) => ("clave" in p ? [p.texto] : [])).sort(), [
      "c", "close_time_iso", "ledger_index", "meta.TransactionResult", "t", "tesSUCCESS", "true", "tx_json.Account", "tx_json.Memos", "validated", "voteRanking/v2",
    ]);
    // El aviso de otras wallets espera la decisión de Juan: ningún texto las anuncia.
    assert.doesNotMatch(JSON.stringify(t.wallet.xaman) + t.guia.mas.texto, /Crossmark|GemWallet|Girin|Bifrost|WalletConnect|Ledger Nano/i);
  });
}
