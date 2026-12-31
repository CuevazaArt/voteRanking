// Los textos de la ventana para elegir wallet (docs/OTHER_WALLETS.md): los seis idiomas dicen lo mismo.
import assert from "node:assert/strict";
import { test } from "node:test";
import { diferencias, textosDeFunciones, textosFijos } from "./comparar.ts";
import { IDIOMAS, MARCAS_AJENAS } from "./index.ts";
import { DE } from "./de.ts";
import { WALLETS_DE } from "./wallets/de.ts";
import { WALLETS_EN } from "./wallets/en.ts";
import { WALLETS_ES } from "./wallets/es.ts";
import { WALLETS_JA } from "./wallets/ja.ts";
import { WALLETS_KO } from "./wallets/ko.ts";
import { WALLETS_PT } from "./wallets/pt.ts";

const TODOS = { en: WALLETS_EN, es: WALLETS_ES, ja: WALLETS_JA, ko: WALLETS_KO, pt: WALLETS_PT, de: WALLETS_DE };

test("hay uno por idioma, y ninguno viaja con el diccionario del sitio", () => {
  assert.deepEqual(Object.keys(TODOS).sort(), IDIOMAS.map((i) => i.codigo).sort());
  assert.doesNotMatch(JSON.stringify(DE), /Andere Wallet nutzen/);
});

for (const { codigo } of IDIOMAS) {
  const t = TODOS[codigo];
  test(`${codigo}: misma forma que el español, y dice la wallet donde toca`, () => {
    assert.deepEqual(diferencias(WALLETS_ES, t), []);
    for (const texto of [...textosFijos(t), ...textosDeFunciones(t)]) {
      assert.doesNotMatch(texto, /undefined|NaN|\[object/, texto);
      for (const marca of MARCAS_AJENAS) assert.doesNotMatch(texto, new RegExp(`(^|[^\\p{L}])${marca}([^\\p{L}]|$)`, "iu"), texto);
      assert.doesNotMatch(texto, /joey/i); // el nombre lo pone cada wallet
    }
    // Lo que no se mandó lo dice: nadie debe creer que pagó. Y cuál red es.
    for (const clave of ["vote_changed", "bad_vote_signature", "vote_stale", "vote_expired"] as const) {
      const frase = t.errores[clave];
      assert.match(typeof frase === "function" ? frase("X") : frase, /pag|paid|pay|bezahlt|支払|결제/, clave);
    }
    assert.match(t.errores.otra_red("X"), /X.*Testnet/);
    assert.match(t.voto.que("X"), /X.*Testnet/);
  });
}
