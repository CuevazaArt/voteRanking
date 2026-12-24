// La falla del 24 de diciembre en un celular con Xaman real: el servidor abrió la
// sesión, pero la página que se estaba viendo quedó sin wallet y sin preguntar la
// edad. Xaman contesta dos veces, a la pestaña que esperaba y a la que él abre, y
// las dos usan el mismo reto. Con la librería de Xaman y el WalletProvider de
// verdad; Xaman, el servidor y la otra pestaña son de mentira.
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { ANA, jwt, ponerPagina, respiro } from "../pruebas/pagina.ts";

const nueva = { address: ANA, role: "fan", age: null }; // cuenta nueva: falta la edad
const servidor = {
  sesion: false, retos: 0, usados: new Set<string>(), entradas: 0,
  yo: [] as Promise<unknown>[], entrar: null as Promise<unknown> | null, // lo que tarda cada respuesta
};
const p = ponerPagina(async (url, init) => {
  switch (url.pathname) {
    case "/api/forum/me": {
      const member = servidor.sesion ? nueva : null; // lo que había al preguntar
      await servidor.yo.shift(); // y lo que tarda en llegar
      return { member, account: { single_signature: true } };
    }
    case "/api/forum/sign-in/receipt/challenge":
      servidor.retos += 1;
      return { nonce: `reto-${servidor.retos}`, expires_at: new Date(Date.now() + 600_000).toISOString() };
    case "/api/forum/sign-in/receipt": {
      servidor.entradas += 1;
      const { nonce } = JSON.parse(String(init.body)) as { nonce: string };
      const usado = servidor.usados.has(nonce);
      if (usado) await servidor.entrar;
      if (usado) return Response.json({ error: "bad_challenge", detail: "" }, { status: 401 });
      servidor.usados.add(nonce);
      servidor.sesion = true;
      return { member: nueva };
    }
    case "/api/forum/sign-out":
      servidor.sesion = false;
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
const { ProveedorDeTextos } = await import("../../components/Idioma.tsx");
const { faltaLaEdad } = await import("../cuenta.ts");
const { EN } = await import("../i18n/en.ts");
const { act, createElement: h } = React;

type Cartera = ReturnType<typeof useWallet>;
let w!: Cartera;
const Mira = () => { w = useWallet(); return null; };
let raiz: ReturnType<typeof createRoot> | null = null;
/** Carga la página, como al abrirla o al recargarla. */
async function cargar(ms = 80) {
  await act(async () => {
    raiz?.unmount();
    raiz = createRoot(p.window.document.getElementById("raiz")!);
    raiz.render(h(ProveedorDeTextos, { idioma: "en", t: EN, children: h(WalletProvider, { children: h(Mira) }) }));
    await respiro(ms);
  });
}
const guardado = () => p.window.localStorage.getItem("XummPkceJwt");
const comprobante = () => JSON.stringify({ jwt: jwt(ANA), me: { sub: ANA } });
const reto = () => p.ventanas.at(-1)!.searchParams.get("state")!;
const conectar = () => act(async () => { void w.connect(); await respiro(300); });
const contestaXaman = () => p.contestarXaman({
  source: "xumm_sign_request_resolved",
  options: { full_redirect_uri: `https://voteranking.example/en?access_token=${jwt(ANA)}&state=${reto()}&token_type=bearer` },
});
/** La pestaña que abrió Xaman usa el reto primero y abre la sesión. */
const laOtraEntra = () => { servidor.usados.add(reto()); servidor.sesion = true; };
const conectada = () => {
  assert.equal(w.account, ANA, "la página se quedó sin wallet");
  assert.equal(faltaLaEdad(w.member), true, "la página no pregunta la edad");
  assert.equal(w.error, "");
  assert.equal(w.busy, false);
};

beforeEach(async () => {
  Object.assign(servidor, { sesion: false, yo: [], entrar: null, entradas: 0 });
  if (w) await act(async () => { w.cancelConnect(); }); // una firma que quedó abierta en la prueba anterior
  if (w?.account || w?.member) await act(async () => { await w.disconnect(); await respiro(); });
  p.window.localStorage.clear();
  await cargar();
  assert.equal(w.address, null);
});

test("la otra pestaña entró mientras el servidor rechazaba la respuesta repetida: esta no se desconecta", async () => {
  await conectar();
  laOtraEntra();
  let llega!: () => void;
  servidor.entrar = new Promise<void>((r) => { llega = r; });
  await act(async () => {
    contestaXaman();
    await respiro(80);
    p.otraPestana("XummPkceJwt", comprobante());
    p.otraPestana("vr-cuenta-abierta", "1");
    await respiro(60);
  });
  conectada();
  await act(async () => { llega(); await respiro(80); });
  assert.equal(servidor.entradas, 1, "la respuesta repetida sí llegó al servidor");
  conectada();
  assert.ok(guardado(), "se borró el comprobante de las dos pestañas");
});

test("la otra pestaña ganó el reto y esta todavía no lo sabe: entra con la sesión que ya está abierta", async () => {
  await conectar();
  laOtraEntra();
  await act(async () => { contestaXaman(); await respiro(150); });
  conectada();
  assert.ok(guardado());
});

test("la cookie de la otra pestaña tarda en llegar: se vuelve a preguntar", async () => {
  await conectar();
  servidor.usados.add(reto());
  await act(async () => { contestaXaman(); await respiro(150); servidor.sesion = true; await respiro(900); });
  conectada();
});

test("un reto vencido de verdad no conecta nada", async () => {
  await conectar();
  servidor.usados.add(reto());
  await act(async () => { contestaXaman(); await respiro(4500); });
  assert.equal(w.account, null);
  assert.equal(w.member, null);
  assert.equal(guardado(), null);
  assert.match(w.error, /expired or was already used/);
  assert.equal(w.busy, false);
});

test("preguntar quién está dentro justo antes de entrar no borra la sesión recién abierta", async () => {
  await conectar();
  let llega!: () => void;
  servidor.yo = [new Promise<void>((r) => { llega = r; })];
  await act(async () => {
    p.window.localStorage.setItem("XummPkceJwt", comprobante());
    p.window.dispatchEvent(new p.window.Event("focus")); // pregunta: todavía no hay nadie
    await respiro(30);
    contestaXaman(); // entra
    await respiro(120);
    llega(); // y ahora llega el "no hay nadie"
    await respiro(60);
  });
  conectada();
});

test("el aviso de la otra pestaña no se pierde si llega a media pregunta", async () => {
  await conectar();
  let llega!: () => void;
  servidor.yo = [new Promise<void>((r) => { llega = r; })];
  await act(async () => {
    p.otraPestana("XummPkceJwt", comprobante());
    await respiro(30);
    servidor.sesion = true;
    p.otraPestana("vr-cuenta-abierta", "1");
    llega();
    await respiro(100);
  });
  conectada();
});

test("recargar esta pestaña mientras la otra abre la sesión no la deja fuera ni borra el comprobante", async () => {
  p.window.localStorage.setItem("XummPkceJwt", comprobante());
  await cargar(100);
  assert.ok(guardado(), "la recarga borró la firma que la otra pestaña estaba usando");
  servidor.sesion = true;
  await act(async () => { await respiro(1500); });
  conectada();
});

test("la que esperaba contestó primero: la pestaña que abre Xaman también entra, sin aviso de error", async () => {
  // La respuesta viene en la dirección, pero el apunte de la firma ya lo gastó la otra.
  p.window.history.replaceState(null, "", `/en?access_token=${jwt(ANA)}&state=reto-de-la-otra&token_type=bearer`);
  p.window.localStorage.setItem("XummPkceJwt", comprobante());
  await cargar(100);
  assert.equal(p.window.location.search, "");
  assert.equal(servidor.entradas, 0, "una respuesta que no pidió no se manda");
  assert.ok(guardado(), "borró la firma que la otra pestaña estaba usando");
  servidor.sesion = true;
  await act(async () => { await respiro(1500); });
  conectada();
});

test("un comprobante que quedó sin sesión se olvida", async () => {
  p.window.localStorage.setItem("XummPkceJwt", comprobante());
  await cargar();
  await act(async () => { await respiro(4500); });
  assert.equal(w.address, null);
  assert.equal(guardado(), null);
});

test("tras un rechazo se puede volver a intentar: Xaman se abre otra vez, con otro reto", async () => {
  await conectar();
  const antes = p.ventanas.length;
  servidor.usados.add(reto());
  await act(async () => { contestaXaman(); await respiro(4500); });
  assert.equal(w.account, null);
  await conectar();
  assert.equal(p.ventanas.length, antes + 1, "no se abrió Xaman");
  assert.equal(servidor.entradas, 1, "mandó la respuesta de antes");
  await act(async () => { contestaXaman(); await respiro(120); });
  conectada();
});
