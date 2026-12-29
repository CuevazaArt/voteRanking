import assert from "node:assert/strict";
import { test } from "node:test";
import { textosLegales } from "../legales/index.ts";
import { textosDeFunciones, textosFijos } from "./comparar.ts";
import { CODIGOS } from "./idiomas.ts";
import { textos } from "./index.ts";

// Entrar tiene un solo nombre (decisión del 28 de diciembre de 2026): "Connect
// wallet". Antes el mismo botón se llamaba de cuatro maneras según la pantalla:
// "Connect wallet", "Connect Xaman", "Sign in with your wallet" y "Sign in to
// post". Todos hacen lo mismo: una firma conecta la wallet y abre la cuenta
// (docs/CUENTA.md). Xaman se nombra donde se abre la app, no en el botón.

test("el botón para entrar se llama igual en todas las pantallas, en cada idioma", () => {
  for (const codigo of CODIGOS) {
    const t = textos(codigo);
    const nombre = t.wallet.conectar;
    for (const [donde, otro] of [
      ["la hoja de voto", t.voto.hoja.conectar.conectarXaman],
      ["la página de apoyo", t.apoyo.panel.conectar],
      ["la Sala del jurado y Trove", t.foro.puerta.entrar],
    ] as const) {
      assert.equal(otro, nombre, `${codigo}: ${donde}`);
    }
    assert.equal(t.foro.puerta.entrando, t.wallet.conectando, `${codigo}: mientras conecta`);
    assert.doesNotMatch(nombre, /Xaman/, `${codigo}: el botón no nombra la app`);
  }
});

test("en inglés, el botón de publicar sin haber entrado lleva el mismo nombre", () => {
  const t = textos("en");
  assert.equal(t.wallet.conectar, "Connect wallet");
  assert.equal(t.foro.firmar.boton, "Connect wallet to post");
  assert.equal(t.cuenta.estado.vencida, "Connect again");
});

// Lo único que conserva "sign in" habla de otras apps, no de entrar aquí (la guía de wallet).
const OTRAS_APPS = /sign in to other XRP Ledger apps|다른 XRP Ledger 앱에 로그인/;
// Cómo decía "entrar" cada idioma cuando el botón tenía otro nombre.
const ENTRAR_DE_ANTES: Record<string, RegExp> = {
  en: /\bsign(ed|ing|s)?[ -](you )?in\b(?! Xaman)|\blog ?in\b|Connect Xaman/i, // "is signed in Xaman" habla de firmar
  // "Melde dich ab" es salir, y "Agenten anmelden" es registrar a un agente: esos se quedan.
  de: /[Mm]elde(st)? (du )?dich (?!ab\b)|Anmeldung|angemeldet als|Xaman verbinden/,
  ja: /ログイン|Xamanを接続する/,
  ko: /로그인|Xaman 연결하기/,
  es: /Entra(r)? con (tu|la) wallet|Conectar Xaman|Firma otra vez/,
  pt: /Entr(e|ar) com (a )?(sua|a) carteira|Conectar o Xaman|Assine de novo/,
};

test("ningún texto del sitio vuelve a llamar de otra forma a entrar", () => {
  for (const codigo of CODIGOS) {
    const t = textos(codigo);
    for (const texto of [...textosFijos(t), ...textosDeFunciones(t)]) {
      if (OTRAS_APPS.test(texto)) continue;
      // Las descripciones de los dibujos hablan de figuras que firman, no del sitio.
      if (/sign in turns/.test(texto)) continue;
      assert.doesNotMatch(texto, ENTRAR_DE_ANTES[codigo], `${codigo}: ${texto}`);
    }
  }
});

// "Support" queda para apoyar con XRP; la ayuda se llama "Help" (misma fecha).
// En español, portugués, japonés y coreano la página de ayuda usaba la palabra
// prestada de "support", que en inglés es la del botón de apoyar.
test("la página de ayuda no usa la palabra de soporte en ningún idioma", () => {
  const esperado: Record<string, string> = { en: "Help", es: "Ayuda", pt: "Ajuda", de: "Hilfe", ja: "ヘルプ", ko: "도움말" };
  for (const codigo of CODIGOS) {
    const ayuda = textosLegales(codigo);
    assert.equal(ayuda.enlaces.soporte, esperado[codigo], codigo);
    assert.equal(ayuda.soporte.titulo, esperado[codigo], codigo);
    const t = textos(codigo);
    for (const texto of [...textosFijos(t), ...textosDeFunciones(t)]) {
      assert.doesNotMatch(texto, /support team|\bde soporte\b|do suporte|サポート担当|고객지원|ein Support\b/, `${codigo}: ${texto}`);
    }
  }
});
