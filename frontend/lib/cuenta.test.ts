import { test } from "node:test";
import assert from "node:assert/strict";
import {
  alcanza, alternarGusto, conRetoYRed, cuentaDelComprobante, deDondeLeer, esDeOtraWallet, gustosPrimero, idiomaDeLaCuenta, estadoDeCuenta, faltaLaEdad, leerEdad, vuelveDeXaman,
} from "./cuenta.ts";
import type { Member } from "./forum.ts";
import { CODIGOS, textos } from "./i18n/index.ts";

const ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";
const fan = (cambios: Partial<Member> = {}): Member => ({ address: ANA, role: "fan", muted_until: null, practice: false, ...cambios });
const AHORA = Date.parse("2026-12-22T12:00:00Z");
const comprobante = (datos: object) =>
  JSON.stringify({ jwt: `x.${Buffer.from(JSON.stringify(datos)).toString("base64url")}.y`, me: {} });

test("el estado de la cuenta sale de la wallet y la sesión", () => {
  assert.equal(estadoDeCuenta(null, null), "fuera");
  assert.equal(estadoDeCuenta(ANA, fan()), "dentro");
  assert.equal(estadoDeCuenta(ANA, null), "solo_wallet");
  assert.equal(estadoDeCuenta(null, fan()), "vencida");
});

test("la edad se pregunta una vez, y nunca con un lector anterior", () => {
  assert.equal(faltaLaEdad(null), false);
  assert.equal(faltaLaEdad(fan({ age: null })), true);
  assert.equal(faltaLaEdad(fan({ age: "teen" })), false);
  assert.equal(faltaLaEdad(fan({ age: "adult" })), false);
  assert.equal(faltaLaEdad(fan()), false); // no manda `age`
  assert.equal(faltaLaEdad(fan({ age: null, practice: true })), false);
});

test("la edad se escribe con números, también los japoneses", () => {
  assert.deepEqual(leerEdad(" 27 "), { ok: true, anos: 27 });
  assert.deepEqual(leerEdad("２７"), { ok: true, anos: 27 });
  assert.deepEqual(leerEdad("9"), { ok: true, anos: 9 });
  for (const mal of ["", "0", "121", "1990", "-5", "12.5", "doce", "1e1"]) assert.deepEqual(leerEdad(mal), { ok: false }, mal);
});

test("la pregunta de la edad no sugiere la respuesta, en ningún idioma", () => {
  for (const idioma of CODIGOS) {
    const { titulo, campo, nota, seguir, ahoraNo, numero, sinCuenta } = textos(idioma).cuenta.edad;
    const dicho = [titulo, campo, nota, seguir, ahoraNo, numero, sinCuenta.titulo, sinCuenta.texto].join(" ");
    assert.doesNotMatch(dicho, /1[38]|trece|dieciocho|thirteen|eighteen|menor|minor|adult/i, idioma);
  }
});

test("la sesión de otra wallet no se mezcla con la conectada", () => {
  assert.equal(esDeOtraWallet(ANA, fan()), false);
  assert.equal(esDeOtraWallet("rOtra", fan()), true);
  assert.equal(esDeOtraWallet("práctica-x", fan({ practice: true })), false);
  assert.equal(esDeOtraWallet(null, fan()), false);
});

test("del comprobante guardado solo cuenta uno vigente y bien formado", () => {
  const exp = AHORA / 1000 + 3600;
  assert.equal(cuentaDelComprobante(comprobante({ sub: ANA, exp }), AHORA), ANA);
  assert.equal(cuentaDelComprobante(comprobante({ sub: ANA, exp: AHORA / 1000 + 30 }), AHORA), null);
  assert.equal(cuentaDelComprobante(comprobante({ sub: "<img>", exp }), AHORA), null);
  assert.equal(cuentaDelComprobante(comprobante({ sub: ANA }), AHORA), null);
  for (const roto of [null, "", "{}", "no", '{"jwt":"a"}']) assert.equal(cuentaDelComprobante(roto, AHORA), null);
});

test("la solicitud a Xaman lleva nuestro reto, la red de prueba y adónde volver", () => {
  const url = new URL(conRetoYRed("https://oauth2.xumm.app/auth?client_id=app&state=suyo&redirect_uri=https%3A%2F%2Fvr.example%2Fen", "reto1", "TESTNET", "https://vr.example/es"));
  assert.equal(url.searchParams.get("state"), "reto1");
  assert.equal(url.searchParams.get("force_network"), "TESTNET");
  assert.equal(url.searchParams.get("client_id"), "app");
  assert.deepEqual(url.searchParams.getAll("redirect_uri"), ["https://vr.example/es"]);
});

test("solo se le hace caso a la vuelta de la firma que pidió este navegador", () => {
  const pendiente = { nonce: "reto1", vence: AHORA + 60_000 };
  assert.equal(vuelveDeXaman("?view=bars", pendiente, AHORA), "no");
  assert.equal(vuelveDeXaman("?access_token=x&state=reto1", pendiente, AHORA), "si");
  assert.equal(vuelveDeXaman("?error_description=cancelled", pendiente, AHORA), "si");
  // Un enlace ajeno con el comprobante de otra persona no mete a nadie en su cuenta.
  assert.equal(vuelveDeXaman("?access_token=x&state=reto1", null, AHORA), "ajena");
  assert.equal(vuelveDeXaman("?access_token=x&state=otro", pendiente, AHORA), "ajena");
  assert.equal(vuelveDeXaman("?access_token=x", { ...pendiente, vence: AHORA }, AHORA), "ajena");
});

test("un reto a punto de vencer no se usa", () => {
  assert.equal(alcanza(null, AHORA), false);
  assert.equal(alcanza({ nonce: "a", vence: AHORA + 10 * 60_000 }, AHORA), true);
  assert.equal(alcanza({ nonce: "a", vence: AHORA + 2 * 60_000 }, AHORA), false);
});

test("los votos propios se leen con la sesión, y nunca con la de otra wallet", () => {
  const nuevo = { single_signature: true, pay_permit: true, owner_votes: true };
  assert.equal(deDondeLeer(nuevo, fan(), ANA), "sesion");
  assert.equal(deDondeLeer(nuevo, null, ANA), "falta_entrar");
  assert.equal(deDondeLeer(nuevo, fan({ address: "rOtra" }), ANA), "falta_entrar");
  // La entrada de práctica no demuestra de quién es la wallet.
  assert.equal(deDondeLeer(nuevo, fan({ practice: true }), ANA), "falta_entrar");
  // Un lector anterior solo tiene la ruta pública.
  assert.equal(deDondeLeer(null, null, ANA), "publica");
  assert.equal(deDondeLeer({ single_signature: true, pay_permit: true }, fan(), ANA), "publica");
});

test("el voto oculto no se vende como secreto, en ningún idioma", () => {
  for (const codigo of CODIGOS) {
    const { titulo, que, enXrpl } = textos(codigo).cuenta.oculto;
    assert.match(titulo, /voteRanking/, codigo); // dice dónde se oculta
    assert.doesNotMatch(titulo + que, /secret|secreto|秘密|비밀|geheim/i, codigo);
    assert.match(enXrpl, /XRP Ledger/, codigo); // y dónde se sigue viendo
  }
});

test("los temas elegidos van primero, y lo demás conserva su orden", () => {
  const lista = ["a", "b", "c", "d"].map((tema) => ({ tema }));
  const orden = (gustos: string[]) => gustosPrimero(lista, (x) => x.tema, gustos).map((x) => x.tema).join("");
  assert.equal(orden([]), "abcd");
  assert.equal(orden(["d", "b"]), "bdac");
  assert.equal(orden(["ya-no-existe"]), "abcd");
  assert.equal(lista.map((x) => x.tema).join(""), "abcd", "no cambia la lista original");
});

test("al tocar un tema se pone o se quita, sin pasar del tope", () => {
  assert.deepEqual(alternarGusto([], "a", 3), ["a"]);
  assert.deepEqual(alternarGusto(["a", "b"], "a", 3), ["b"]);
  assert.deepEqual(alternarGusto(["a", "b", "c"], "d", 3), ["a", "b", "c"]);
  assert.deepEqual(alternarGusto(["a", "b", "c"], "c", 3), ["a", "b"]);
});

test("el idioma de la cuenta solo manda donde nadie eligió otro", () => {
  assert.equal(idiomaDeLaCuenta(fan({ language: "ja" }), "en", false), "ja");
  assert.equal(idiomaDeLaCuenta(fan({ language: "ja" }), "en", true), null);
  assert.equal(idiomaDeLaCuenta(fan({ language: "ja" }), "ja", false), null);
  for (const nada of [null, fan(), fan({ language: null }), fan({ language: "xx" })]) {
    assert.equal(idiomaDeLaCuenta(nada, "en", false), null);
  }
});

test("borrar la cuenta dice en cada idioma que los votos se quedan en la cadena", () => {
  for (const codigo of CODIGOS) {
    const t = textos(codigo).cuenta;
    assert.match(t.borrar.votos, /XRP Ledger/, codigo);
    assert.match(t.borrar.edad, /30/, codigo);
    assert.match(t.gustos.que(3), /3/, codigo);
  }
});
