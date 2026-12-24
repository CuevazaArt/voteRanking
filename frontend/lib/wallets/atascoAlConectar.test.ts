// El atasco del 24 de diciembre al conectar: Xaman volvió en otra pestaña y la
// original se quedó en "Connecting…". Con la librería de Xaman de verdad y el
// WalletProvider de verdad; lo de fuera (Xaman, el servidor) es de mentira.
import { mock, test } from "node:test";
import assert from "node:assert/strict";
import { ANA, jwt, ponerPagina, respiro } from "../pruebas/pagina.ts";

const servidor = { sesion: null as string | null, retos: 0, recibidos: [] as string[] };
const p = ponerPagina((url, init) => {
  switch (url.pathname) {
    case "/api/forum/me":
      return { member: servidor.sesion && { address: servidor.sesion, role: "fan" }, account: { single_signature: true } };
    case "/api/forum/sign-in/receipt/challenge":
      servidor.retos += 1;
      return { nonce: `reto-${servidor.retos}`, expires_at: new Date(Date.now() + 600_000).toISOString() };
    case "/api/forum/sign-in/receipt": {
      servidor.recibidos.push(JSON.parse(String(init.body)).nonce);
      servidor.sesion = ANA;
      return { member: { address: ANA, role: "fan" } };
    }
    case "/api/forum/sign-out":
      servidor.sesion = null;
      return { ok: true };
    case "/userinfo":
      return { sub: ANA, account: ANA };
    default:
      return null;
  }
});

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { WalletProvider, useWallet } = await import("../../components/WalletProvider.tsx");
const { default: EsperaDeXaman } = await import("../../components/EsperaDeXaman.tsx");
const { ProveedorDeTextos } = await import("../../components/Idioma.tsx");
const { EN } = await import("../i18n/en.ts");
const { act, createElement: h } = React;

type Cartera = ReturnType<typeof useWallet>;
let w!: Cartera;
const Mira = () => { w = useWallet(); return h("p", null, h("button", { disabled: w.busy }, "Connect"), h(EsperaDeXaman)); };
const caja = p.window.document.getElementById("raiz")!;
await act(async () => {
  createRoot(caja).render(h(ProveedorDeTextos, { idioma: "en", t: EN, children: h(WalletProvider, { children: h(Mira) }) }));
  await respiro(80);
});
/** Toca "Connect" y deja la espera abierta. */
const conectar = async () => {
  const espera: { fin?: Promise<string | null> } = {};
  await act(async () => { espera.fin = w.connect(); await respiro(300); });
  return espera;
};
const comprobante = () => JSON.stringify({ jwt: jwt(ANA), me: { sub: ANA } });
const salir = () => act(async () => { await w.disconnect(); await respiro(); });

test("otra pestaña terminó la firma: la que esperaba entra sola", async () => {
  const { fin } = await conectar();
  assert.equal(w.busy, true);
  assert.equal(p.ventanas.length, 1);
  // La pestaña nueva guarda el comprobante, pero su sesión todavía no está abierta: no basta.
  await act(async () => { p.otraPestana("XummPkceJwt", comprobante()); await respiro(50); });
  assert.equal(w.account, null);
  assert.equal(w.busy, true);
  // Ahora sí: el servidor la abrió y la otra pestaña avisa.
  servidor.sesion = ANA;
  await act(async () => { p.otraPestana("vr-cuenta-abierta", "1"); await respiro(50); });
  assert.equal(w.account, ANA);
  assert.equal(w.busy, false);
  assert.equal(w.error, "");
  assert.equal(await fin, ANA);
  assert.deepEqual(servidor.recibidos, [], "esta pestaña no usó ningún reto");
  await salir();
  assert.equal(w.address, null);
});

test("sin aviso (la pestaña dormía), al recuperar el foco también se entera", async () => {
  await conectar();
  assert.equal(w.busy, true);
  p.window.localStorage.setItem("XummPkceJwt", comprobante());
  servidor.sesion = ANA;
  await act(async () => { p.window.dispatchEvent(new p.window.Event("focus")); await respiro(50); });
  assert.equal(w.account, ANA);
  assert.equal(w.busy, false);
  await salir();
});

test("un comprobante de otra cuenta que el servidor no reconoce no conecta nada", async () => {
  servidor.sesion = ANA;
  p.window.localStorage.setItem("XummPkceJwt", JSON.stringify({ jwt: jwt("rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe") }));
  await act(async () => { p.window.dispatchEvent(new p.window.Event("focus")); await respiro(50); });
  assert.equal(w.account, null);
  p.window.localStorage.removeItem("XummPkceJwt");
  servidor.sesion = null;
  await act(() => w.refresh());
});

test("cancelar suelta el botón enseguida, y la respuesta tardía no conecta", async () => {
  await conectar();
  const boton = [...caja.querySelectorAll("button")].find((b) => b.textContent === "Cancel")!;
  assert.ok(boton, "el botón de cancelar está desde el principio");
  const antes = servidor.recibidos.length;
  const reto = p.ventanas.at(-1)!.searchParams.get("state");
  await act(async () => { boton.click(); await respiro(80); });
  assert.equal(w.busy, false);
  assert.equal(p.window.localStorage.getItem("vr-firma"), null);
  assert.equal(p.window.document.activeElement?.textContent, "Connect", "el foco vuelve al botón de conectar");
  await act(async () => {
    p.contestarXaman({ source: "xumm_sign_request_resolved", options: { full_redirect_uri: `https://voteranking.example/en?access_token=${jwt(ANA)}&state=${reto}&token_type=bearer` } });
    await respiro(80);
  });
  assert.equal(w.account, null);
  assert.equal(servidor.recibidos.length, antes);
  // Y se puede volver a intentar, con otro reto.
  await conectar();
  const nuevo = p.ventanas.at(-1)!.searchParams.get("state");
  assert.notEqual(nuevo, reto);
  await act(async () => {
    p.contestarXaman({ source: "xumm_sign_request_resolved", options: { full_redirect_uri: `https://voteranking.example/en?access_token=${jwt(ANA)}&state=${nuevo}&token_type=bearer` } });
    await respiro(80);
  });
  assert.equal(w.account, ANA);
  assert.equal(servidor.recibidos.at(-1), nuevo);
  await salir();
});

test("a los tres minutos se suelta con un aviso claro, y firmar después todavía cuenta", async () => {
  const real = globalThis.setTimeout;
  const topes: (() => void)[] = [];
  mock.method(globalThis, "setTimeout", ((f: () => void, ms?: number, ...resto: unknown[]) => {
    if (ms === 180_000) { topes.push(f); return 0; }
    return real(f, ms, ...resto);
  }) as typeof setTimeout);
  await conectar();
  mock.restoreAll();
  assert.equal(topes.length, 1);
  await act(async () => { topes[0](); await respiro(30); });
  assert.equal(w.busy, false);
  assert.match(w.error, /Xaman hasn't answered yet/);
  const reto = p.ventanas.at(-1)!.searchParams.get("state");
  await act(async () => {
    p.contestarXaman({ source: "xumm_sign_request_resolved", options: { full_redirect_uri: `https://voteranking.example/en?access_token=${jwt(ANA)}&state=${reto}&token_type=bearer` } });
    await respiro(80);
  });
  assert.equal(w.account, ANA);
  assert.equal(w.error, "");
});

test("si otra pestaña sale, esta también", async () => {
  servidor.sesion = null;
  await act(async () => { p.otraPestana("XummPkceJwt", null); await respiro(50); });
  assert.equal(w.account, null);
  assert.equal(w.member, null);
});
