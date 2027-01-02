// Anunciar que se puede votar con más wallets (components/MasWallets.tsx, docs/OTHER_WALLETS.md, sección 4):
// sale de lo que contesta el servidor, dice dónde sirve cada una, y con todo cerrado no nombra ninguna.
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { ANA, ponerPagina, respiro } from "../pruebas/pagina.ts";

const ABIERTAS = { open: ["xyra", "joey", "crossmark", "metamask"], paused: ["ghostsig"], trial: false };
const s = { otras: null as unknown, sesion: null as string | null };
const p = ponerPagina(async (url) => (url.pathname.replace("/api/forum/", "") !== "me" ? null : {
  member: s.sesion && { address: s.sesion, role: "fan", age: "adult" },
  account: { single_signature: true, server_requests: true, vote_sign_in: true }, ...(s.otras ? { other_wallets: s.otras } : {}),
}));
Object.assign(globalThis, { WebSocket: class { close() {} } });
class Observador { observe() {} unobserve() {} disconnect() {} }
Object.assign(globalThis, { IntersectionObserver: Observador, ResizeObserver: Observador });
const aparato = { computadora: true };
p.window.matchMedia = ((que: string) => ({ matches: /min-width: 720px/.test(que) && aparato.computadora, addEventListener() {}, removeEventListener() {} })) as never;

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { WalletProvider, useWallet } = await import("../../components/WalletProvider.tsx");
const { default: MasWallets } = await import("../../components/MasWallets.tsx");
const { default: Indicativos } = await import("../../components/Indicativos.tsx");
const { ProveedorDeTextos } = await import("../../components/Idioma.tsx");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime.js");
const { DICCIONARIOS, IDIOMAS } = await import("../i18n/index.ts");
const { diferencias, textosFijos } = await import("../i18n/comparar.ts");
const { ANUNCIO } = await import("../i18n/wallets/anuncio.ts");
const { WALLETS_EN } = await import("../i18n/wallets/en.ts");
const { ensaya, lasQueSeAnuncian } = await import("./cualWallet.ts");
const { ENSAYO } = await import("./otras/ensayo.ts");
const { FICHAS } = await import("./otras/fichas.ts");
const { FIRMANTES } = await import("./otras/index.ts");
const { iconoDelEstandar, iconoSeguro, TOPE_DEL_ICONO } = await import("./otras/icono.ts");
const { act, createElement: h } = React;

let w!: ReturnType<typeof useWallet>;
const Mira = () => { w = useWallet(); return null; };
let raiz: ReturnType<typeof createRoot> | null = null;
const cerrar = async () => { if (raiz) await act(async () => { raiz!.unmount(); raiz = null; }); };
const abrir = async (idioma: keyof typeof DICCIONARIOS = "en") => {
  await cerrar();
  await act(async () => {
    raiz = createRoot(p.window.document.getElementById("raiz")!);
    raiz.render(h(AppRouterContext.Provider, { value: { refresh() {}, push() {}, replace() {}, prefetch() {} } as never },
      h(ProveedorDeTextos, { idioma, t: DICCIONARIOS[idioma], children: h(WalletProvider, { children: [
        h(Mira, { key: "m" }), h("main", { key: "p" }, h(MasWallets, { donde: "portada" })), h("article", { key: "g" }, h(MasWallets, { donde: "guia" })),
        h("footer", { key: "f" }, h(Indicativos, { t: DICCIONARIOS[idioma].indicativos })),
      ] }) })));
    await respiro(150);
  });
};
after(cerrar);
beforeEach(async () => { await cerrar(); Object.assign(s, { otras: null, sesion: null }); aparato.computadora = true; p.window.localStorage.clear(); });
const de = (que: string) => p.window.document.querySelector(que)!;
const NOMBRES = /Xyra|Joey|Crossmark|MetaMask|GHOSTSIG|Otsu/;

test("con todo cerrado, o en prueba, no se anuncia ni se nombra ninguna", async () => {
  for (const otras of [null, { open: [], paused: ["ghostsig"], trial: false }, { open: [], paused: [], trial: true }]) {
    s.otras = otras;
    await abrir();
    assert.equal(w.anunciadas, null);
    assert.doesNotMatch(p.window.document.body.textContent!, NOMBRES, JSON.stringify(otras));
    assert.equal(de("main").textContent, "");
  }
  // Quien abrió la puerta de la prueba las usa, y el sitio tampoco las anuncia.
  p.window.localStorage.setItem("vr-prueba-wallets", "1");
  await abrir();
  assert.equal(w.ofrecidas, "todas");
  assert.doesNotMatch(p.window.document.body.textContent!, NOMBRES);
});

test("abiertas: la portada, la guía y el pie dicen cuáles, dónde sirven y cuál está en mantenimiento", async () => {
  s.otras = ABIERTAS;
  await abrir();
  const t = ANUNCIO.en;
  const renglones = (que: string) => [...de(que).querySelectorAll("li")].map((li) => li.textContent);
  const una = (nombre: string, nota: string) => `${nombre}. ${nota}`;
  const otras = ["Xyra", "Joey", "Crossmark", "MetaMask"].map((n) => una(n, "Computer"));
  assert.deepEqual(renglones("main"), [una("Xaman", "Phone and computer"), ...otras, una("GHOSTSIG", "Under maintenance")]);
  assert.deepEqual(renglones("article"), [...otras, una("GHOSTSIG", "Under maintenance")]);
  assert.ok(de("main").textContent!.includes(t.prueba)); // y que es la Testnet
  const pie = renglones("footer");
  assert.equal(pie.length, 3 + 5);
  assert.match(pie[1]!, /^Votes are signed with Xaman/);
  for (const [i, n] of ["Xyra", "Joey", "Crossmark", "MetaMask"].entries()) assert.ok(pie[2 + i]!.startsWith(`Also with ${n}. From a computer, on the Testnet`), pie[2 + i]!);
  assert.ok(pie[6]!.startsWith("GHOSTSIG. Under maintenance"), pie[6]!);
  assert.match(pie[7]!, /^XRPL EVM Sidechain/);
  // La que pide permiso para su logo va con su nombre: ninguna imagen nuestra es suya.
  assert.ok(![...p.window.document.querySelectorAll("img")].some((i) => /joey|metamask|ghostsig/i.test(i.src)));
  assert.match(de("main img").getAttribute("src")!, /\/brands\/wallets\/xaman\.png$/);
  // En la que no se puede elegir no hay nada que tocar.
  assert.equal([...de("main").querySelectorAll("li button, li a")].length, 0);
});

test("el botón del anuncio abre la ventana, donde la de mantenimiento se ve y no se puede elegir", async () => {
  s.otras = ABIERTAS;
  await abrir();
  const boton = [...de("main").querySelectorAll("button")].find((b) => b.textContent === DICCIONARIOS.en.wallet.conectar)!;
  await act(async () => { boton.click(); await respiro(120); });
  const ventana = de("dialog.wallets-sheet");
  const suya = [...ventana.querySelectorAll("li")].find((li) => /GHOSTSIG/.test(li.textContent!))!;
  assert.ok(suya.textContent!.includes(WALLETS_EN.ventana.mantenimiento) && suya.textContent!.includes(WALLETS_EN.ventana.enPausa));
  assert.equal(suya.querySelector("button, a"), null);
  assert.ok(![...ventana.querySelectorAll("button")].some((b) => /GHOSTSIG/.test(b.textContent!)));
  assert.ok([...ventana.querySelectorAll("button")].some((b) => /^Xyra/.test(b.textContent!)));
  await act(async () => { ventana.querySelector<HTMLButtonElement>(".sheet-close")!.click(); await respiro(40); });
  // Quien ya entró no necesita el botón.
  s.sesion = ANA;
  await abrir();
  assert.equal(de("main").querySelector("button"), null);
});

test("el ensayo enseña el sitio como el día que se abran, solo mientras dura la prueba", async () => {
  const prueba = { open: [], paused: [], trial: true };
  assert.equal(ensaya(prueba, "?wallets=fans"), true);
  assert.equal(ensaya(prueba, ""), true); // este navegador ya abrió esa puerta
  assert.equal(ensaya({ open: [], trial: false }, "?wallets=fans"), false);
  assert.equal(ensaya(prueba, "?wallets=try"), false);
  assert.equal(ensaya(prueba, "?wallets=fans"), true);
  assert.equal(ensaya(prueba, "?wallets=no"), false);
  assert.equal(ensaya(prueba, ""), false); // quedó cerrada
  p.window.localStorage.setItem("vr-prueba-wallets", "fans");
  s.otras = prueba;
  await abrir();
  assert.deepEqual([w.ofrecidas, w.anunciadas], [ENSAYO.open, { open: ENSAYO.open, paused: ENSAYO.paused }]);
  assert.match(de("main").textContent!, /MetaMask.*GHOSTSIG.*Under maintenance/s);
  s.otras = { open: [], paused: [], trial: false };
  await abrir();
  assert.equal(w.anunciadas, null);
});

test("lo que no se entiende del servidor no anuncia nada", () => {
  for (const dicho of [undefined, null, true, "joey", {}, { open: "joey" }, { open: [] }, { open: [3] }]) assert.equal(lasQueSeAnuncian(dicho), null);
  assert.deepEqual(lasQueSeAnuncian({ open: ["joey", 3], paused: "x" }), { open: ["joey"], paused: [] });
});

test("cada ficha es la misma wallet que se ofrece al conectar", () => {
  assert.deepEqual(FICHAS.map((f) => [f.id, f.nombre]), FIRMANTES.map((f) => [f.id, f.label]));
  for (const f of FICHAS) assert.equal(new URL(FIRMANTES.find((x) => x.id === f.id)!.conseguir).host, new URL(f.sitio).host, f.id);
  for (const id of [...ENSAYO.open, ...ENSAYO.paused]) assert.ok(FICHAS.some((f) => f.id === id), id);
});

for (const { codigo } of IDIOMAS) {
  test(`${codigo}: el anuncio dice lo mismo, sin nombrar otra wallet ni prometer de más`, () => {
    const t = ANUNCIO[codigo];
    assert.deepEqual(diferencias(ANUNCIO.es, t), []);
    for (const texto of textosFijos(t)) assert.doesNotMatch(texto, NOMBRES, texto);
    assert.ok(t.portada.texto.includes("Xaman")); // en el celular, con Xaman
    assert.match(t.guia.texto, /\{b:/);
    // El botón se llama igual que en la cabecera.
    assert.ok(t.guia.texto.includes(`{b:${DICCIONARIOS[codigo].wallet.conectar}}`), t.guia.texto);
    assert.ok(t.pie.frase.includes("{nombre}"));
    for (const texto of [t.prueba, t.guia.texto, t.pie.computadora]) assert.match(texto, /Testnet/, texto);
  });
}

test("el ícono de una extensión solo entra si es una imagen escrita ahí mismo, y de buen tamaño", () => {
  const png = "data:image/png;base64,iVBORw0KGgo=";
  assert.equal(iconoSeguro(png), png);
  assert.equal(iconoSeguro(" data:image/svg+xml,%3Csvg/%3E\n"), "data:image/svg+xml,%3Csvg/%3E");
  for (const malo of [
    undefined, null, 3, {}, "", "https://ejemplo.com/logo.png", "javascript:alert(1)", "data:text/html,<script>1</script>", "data:image/png", "//x/y.png",
    "data:application/xhtml+xml,x", `data:image/png;base64,${"A".repeat(TOPE_DEL_ICONO)}`,
  ]) assert.equal(iconoSeguro(malo), undefined, String(malo).slice(0, 60));
});

test("la que se presenta con el Wallet Standard entrega su ícono; otra con otro nombre no cuenta", () => {
  const png = "data:image/png;base64,iVBORw0KGgo=";
  const presentar = (e: Event) => {
    const { register } = (e as CustomEvent<{ register(...w: unknown[]): unknown }>).detail;
    register({ name: "Otra", icon: "data:image/png;base64,AAAA" }, null, "x");
    register({ name: "Joey", icon: "https://joey.example/logo.png" });
    register({ name: "Joey", icon: png });
  };
  assert.equal(iconoDelEstandar("Joey"), undefined); // nadie contesta
  p.window.addEventListener("wallet-standard:app-ready", presentar);
  try {
    assert.equal(iconoDelEstandar("Joey"), png);
    assert.equal(iconoDelEstandar("Nadie"), undefined);
  } finally {
    p.window.removeEventListener("wallet-standard:app-ready", presentar);
  }
});
