// La barra de acceso rápido en una página (docs/ACCESO_RAPIDO.md): de la primera
// visita al voto, y del voto a comentar, compartir y el siguiente tema. La barra,
// sus hojas y la hoja del voto son las de verdad, con votos de práctica y los
// temas de ejemplo; el Jury Room lo contesta la prueba.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { ponerPagina, respiro } from "./pruebas/pagina.ts";

const publicados: { ruta: string; cuerpo: Record<string, unknown> }[] = [];
const defensas = [{ id: 31, thread_id: 4, kind: "comments", candidate: "gandalf", support: 5, author: "rDefensora", excerpt: "He stood his ground", lang: "en" }];
let comentarios: Record<string, unknown>[] = [];
let respuestas: Record<string, unknown>[] = [];
let miembro: Record<string, unknown> | null = null;
const p = ponerPagina(async (url, init) => {
  if (url.pathname === "/api/forum/me") return { member: miembro, account: {} };
  if (url.pathname === "/api/forum/account/replies") return { replies: respuestas };
  if (url.pathname.endsWith("/defenses")) return { defenses: url.pathname.includes("most-powerful") ? defensas : [] };
  if (url.pathname.endsWith("/comments")) {
    if (init.method === "POST") {
      publicados.push({ ruta: url.pathname, cuerpo: JSON.parse(String(init.body)) as Record<string, unknown> });
      return { post: { id: 99 }, id: 99 };
    }
    return {
      topic: { galaxy: "wizards", slug: "most-powerful", title: "x" }, thread_id: 4, hidden: false, locked: false, open: true,
      count: comentarios.length, comments: comentarios, more: false, max_length: 2000, replies: true, candidates: [{ candidate: "gandalf", name: "Gandalf" }],
    };
  }
  return null; // sin lector, los temas son los de ejemplo
});
delete process.env.NEXT_PUBLIC_XAMAN_API_KEY; // votos de práctica
class Observador { observe() {} unobserve() {} disconnect() {} }
Object.assign(globalThis, { IntersectionObserver: Observador, ResizeObserver: Observador, CustomEvent: p.window.CustomEvent });
p.window.Element.prototype.scrollIntoView = () => {};
p.window.matchMedia = ((q: string) => ({ matches: q.includes("coarse"), addEventListener() {}, removeEventListener() {} })) as never;
const compartido: ShareData[] = [];
Object.defineProperty(p.window.navigator, "canShare", { value: () => true });
Object.defineProperty(p.window.navigator, "share", { value: async (d: ShareData) => { compartido.push(d); } });

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { WalletProvider, useWallet } = await import("../components/WalletProvider.tsx");
const { ForumSessionProvider } = await import("../components/ForumSession.tsx");
const { default: BarraRapida } = await import("../components/BarraRapida.tsx");
const { ProveedorDeTextos } = await import("../components/Idioma.tsx");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime.js");
const { PathnameContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime.js");
const { EN } = await import("./i18n/en.ts");
const { anotarToque, ultimo } = await import("./ultimo.ts");
const { verGuia } = await import("./guiaDelVoto.ts");
const { act, createElement: h, useState } = React;

let w!: ReturnType<typeof useWallet>;
let irA!: (pagina: string) => void;
function Sitio() {
  const [pagina, setPagina] = useState("/en");
  irA = setPagina;
  return h(PathnameContext.Provider, { value: pagina }, h(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, h(WalletProvider, { children: h(ForumSessionProvider, { children: [h(Mira, { key: 1 }), h(BarraRapida, { key: 2 })] }) })));
}
function Mira() { w = useWallet(); return null; }
const caja = p.window.document.getElementById("raiz")!;
const raiz = createRoot(caja);
await act(async () => {
  raiz.render(h(AppRouterContext.Provider, { value: { refresh() {}, push() {}, replace() {}, prefetch() {} } as never },
    h(ProveedorDeTextos, { idioma: "en", t: EN, children: h(Sitio) })));
  await respiro(150);
});
after(() => act(async () => { raiz.unmount(); }));

const voto = () => caja.querySelector<HTMLElement>(".barra .barra-voto")!;
const jurado = () => caja.querySelector<HTMLElement>(".barra .barra-jurado")!;
const texto = (e: Element | null | undefined) => (e?.textContent ?? "").replace(/\s+/g, " ").trim();
const visible = (e: Element) => [".barra-ceja", ".barra-dice"].map((q) => {
  const copia = e.querySelector(q)!.cloneNode(true) as Element;
  copia.querySelectorAll(".sr-only").forEach((x) => x.remove());
  return texto(copia);
}).join(" | ");
const dicho = () => texto(caja.querySelector(".barra [role=status]"));
const abierta = () => [...caja.querySelectorAll<HTMLDialogElement>("dialog")].filter((d) => d.open);
const destellos = () => [...caja.querySelectorAll(".barra .destello")].map((e) => (e.matches(".barra-voto") ? "voto" : "jurado"));
const espera = (ms = 120) => act(() => respiro(ms));
const tocar = (e: HTMLElement | null | undefined, ms = 200) => act(async () => { assert.ok(e, `no está: ${texto(caja)}`); e.click(); await respiro(ms); });
const boton = (de: Element, nombre: RegExp) => [...de.querySelectorAll<HTMLElement>("button, a")].find((b) => nombre.test(texto(b)));

test("primera visita: invita a elegir un tema, y la mitad del Jury Room lleva allá", async () => {
  assert.equal(voto().dataset.ev, "nuevo");
  assert.match(texto(voto()), /Pick a topic/);
  assert.equal(jurado().getAttribute("href"), "/en/jury-room");
  const trove = caja.querySelector(".barra-tu")!;
  assert.equal(trove.getAttribute("href"), "/en/trove");
  assert.equal(texto(trove), "Trove");
  assert.ok(trove.querySelector(".cofre"), "lleva su signo");
  assert.ok(trove.getAttribute("aria-label")!.startsWith("Trove"), "se oye lo que se ve");
  assert.equal(trove.getAttribute("aria-current"), null);
  assert.equal(dicho(), "");
});

test("al tocar un candidato queda cargado, sin wallet no dice si ya votó, y sale la mejor defensa", async () => {
  await act(async () => {
    anotarToque({ galaxy: "wizards", topic: "most-powerful", title: "Which wizard is the most powerful?", candidate: "gandalf", name: "Gandalf", lang: "en" });
    await respiro(150);
  });
  assert.equal(voto().dataset.ev, "neutro");
  assert.match(visible(voto()), /Vote for Gandalf/);
  assert.match(texto(voto()), /Connect your wallet to see whether you already voted here/);
  assert.match(texto(jurado()), /Best defense.*He stood his ground/);
});

test("el botón de Trove dice si ya se está ahí", async () => {
  const aqui = () => caja.querySelector(".barra-tu")!.getAttribute("aria-current");
  for (const [pagina, dice] of [["/en/trove", "page"], ["/en/trove/comments", "true"], ["/en/fans", null]] as const) {
    await act(async () => { irA(pagina); await respiro(60); });
    assert.equal(aqui(), dice, pagina);
  }
});

test("sigue cargado al cambiar de página", async () => {
  await act(async () => { irA("/en/fans"); await respiro(120); });
  assert.match(visible(voto()), /Vote for Gandalf/);
  assert.equal(ultimo()?.candidate, "gandalf");
});

test("con la wallet y sin votar ahí, el voto es el llamado principal", async () => {
  await act(async () => { await w.connect(); await respiro(150); });
  assert.equal(voto().dataset.ev, "libre");
  assert.match(texto(voto()), /You haven't voted here yet/);
});

test("se vota desde la barra, y la guía señala un paso a la vez: comentar, compartir, siguiente tema", async () => {
  await tocar(voto(), 700);
  const [hoja] = abierta();
  assert.ok(hoja, "no se abrió la hoja");
  await tocar([...hoja.querySelectorAll<HTMLElement>("ul.choices button")][0], 2_600); // la práctica firma y confirma en dos segundos
  assert.equal(voto().dataset.ev, "aqui", "la barra ya sabe que votó");
  assert.equal(verGuia()?.paso, "comentar");
  // Mientras dura la fiesta no se señala nada; al cerrarla, sí.
  await act(async () => { abierta().at(-1)!.close(); await respiro(200); });
  assert.deepEqual(destellos(), ["jurado"]);
  assert.equal(visible(jurado()), "Next step | Why Gandalf?");
  assert.match(dicho(), /Next step: Say why you voted for Gandalf/);

  await tocar(jurado(), 700);
  await tocar(boton(abierta()[0], /^Not now$/), 250);
  assert.equal(abierta().length, 0);
  assert.deepEqual(destellos(), ["voto"]);
  assert.match(visible(voto()), /Share your vote/);

  await tocar(voto(), 2_900); // sin tarjeta que mandar, el menú abre con el enlace
  assert.equal(compartido.length, 1);
  assert.match(`${compartido[0].text} ${compartido[0].url ?? ""}`, /\/en\/vote\/most-powerful\/gandalf/);
  assert.deepEqual(destellos(), ["voto"]);
  assert.match(visible(voto()), /^Next topic \| \S/);
  assert.doesNotMatch(visible(voto()), /powerful/i);

  await tocar(voto(), 700);
  assert.equal(verGuia(), null, "ir al siguiente termina la guía");
  assert.notEqual(ultimo()?.topic, "most-powerful");
  assert.match(texto(abierta()[0]), /Who gets your vote\?/);
  await act(async () => { abierta()[0].close(); await respiro(150); });
  assert.deepEqual(destellos(), []);
});

test("si su voto está con otro candidato, lo dice", async () => {
  await act(async () => {
    anotarToque({ galaxy: "wizards", topic: "most-powerful", title: "Which wizard is the most powerful?", candidate: "merlin", name: "Merlin", lang: "en" });
    await respiro(200);
  });
  assert.equal(voto().dataset.ev, "otro");
  assert.match(visible(voto()), /Your vote is with Gandalf/);
});

test("irse a otro tema corta la guía", async () => {
  const { empezarGuia } = await import("./guiaDelVoto.ts");
  await act(async () => {
    empezarGuia({ galaxy: "wizards", topic: "most-powerful", title: "x", candidate: "merlin", name: "Merlin" });
    await respiro(120);
  });
  assert.deepEqual(destellos(), ["jurado"]);
  await act(async () => {
    anotarToque({ galaxy: "kaiju", topic: "most-fearsome", title: "Which kaiju is the most fearsome?", lang: "en" });
    await respiro(150);
  });
  assert.equal(verGuia(), null);
  assert.deepEqual(destellos(), []);
});

test("sin nada dicho en el tema, invita a hablar primero", async () => {
  assert.match(texto(jurado()), /Start the conversation|Speak up first/);
});

test("al salir de la cuenta, lo tocado se borra del teléfono", async () => {
  assert.ok(p.window.localStorage.getItem("vr-ultimo"));
  await act(async () => { await w.disconnect(); await respiro(200); });
  assert.equal(p.window.localStorage.getItem("vr-ultimo"), null);
  assert.equal(voto().dataset.ev, "nuevo");
});

test("abrir la página de un tema lo carga una vez: que cambien sus votos no suelta lo que se tocó después", async () => {
  const { default: VoteArena } = await import("../components/VoteArena.tsx");
  const tabla = (votes: number) => ["merlin", "gandalf"].map((candidate, i) => ({ candidate, name: candidate, votes, position: i + 1, fans: 1, first_vote: 1 })) as never;
  const otra = p.window.document.createElement("div");
  p.window.document.body.append(otra);
  const pagina = createRoot(otra);
  const pintar = (votes: number) => act(async () => {
    pagina.render(h(AppRouterContext.Provider, { value: { refresh() {}, push() {}, replace() {}, prefetch() {} } as never },
      h(ProveedorDeTextos, { idioma: "en", t: EN, children: h(WalletProvider, { children: h(VoteArena, {
        galaxy: "wizards", topic: "most-powerful", title: "Which wizard is the most powerful?", rows: tabla(votes), season: 5, seasonEndsAt: null,
        projectAccount: "rProyecto", costUnit: 1000, cooldownSeconds: 600, maxPaid: 10, conCinta: true,
      } as never) }) })));
    await respiro(150);
  });
  await pintar(3);
  assert.equal(ultimo()?.topic, "most-powerful");
  assert.equal(voto().dataset.ev, "neutro", "y la barra lo carga");
  await act(async () => {
    anotarToque({ galaxy: "kaiju", topic: "most-fearsome", title: "Which kaiju is the most fearsome?", lang: "en" });
    await respiro(100);
  });
  await pintar(4);
  assert.equal(ultimo()?.topic, "most-fearsome");
  // Tocar a un candidato de la tabla sí cuenta.
  await tocar(boton(otra, /^Vote$/));
  assert.deepEqual([ultimo()?.topic, ultimo()?.candidate], ["most-powerful", "merlin"]);
  await act(async () => { pagina.unmount(); });
});
