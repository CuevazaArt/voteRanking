// El aviso que pide permiso para medir (docs/MEDICION.md), de punta a punta en la página:
// quien dice que sí manda su visita, y quien dice que no, no manda nada.
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { ponerPagina, respiro } from "./pruebas/pagina.ts";

type Lote = { visitor: string; events: { name: string; path: string }[]; lang: string; cohort: string };
const lotes: Lote[] = [];
const olvidados: string[] = [];
const p = ponerPagina(async (url, init) => {
  const body = JSON.parse(String(init.body));
  if (url.pathname === "/api/forum/measure") { lotes.push(body as Lote); return { saved: 1 }; }
  if (url.pathname === "/api/forum/measure/forget") { olvidados.push(body.visitor as string); return { ok: true }; }
  return null;
});
Object.defineProperty(globalThis, "self", { value: p.window, configurable: true }); // la pide el enlace de Next

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { PathnameContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime.js");
const { ProveedorDeTextos } = await import("../components/Idioma.tsx");
const { MedicionProvider } = await import("../components/Medicion.tsx");
const { EN } = await import("./i18n/en.ts");
const { act, createElement: h } = React;
const T = EN.medicion.aviso;
const caja = p.window.document.getElementById("raiz")!;
let raiz: ReturnType<typeof createRoot> | null = null;

async function cargar() {
  await act(async () => {
    raiz?.unmount();
    raiz = createRoot(caja);
    raiz.render(h(PathnameContext.Provider, { value: "/en" },
      h(ProveedorDeTextos, { idioma: "en", t: EN, children: h(MedicionProvider, { children: null }) })));
    await respiro();
  });
}
const boton = (nombre: string) => [...caja.querySelectorAll("button")].find((b) => b.textContent === nombre);
const tocar = (nombre: string) => act(async () => { boton(nombre)!.click(); await respiro(); });
/** Quien deja la página la manda en ese momento, sin esperar los 10 segundos. */
const irse = () => act(async () => { p.window.dispatchEvent(new p.window.Event("pagehide")); await respiro(); });

beforeEach(async () => {
  await act(async () => { raiz?.unmount(); raiz = null; });
  p.window.localStorage.clear(); lotes.length = 0; olvidados.length = 0;
});
after(() => act(async () => { raiz?.unmount(); }));

test("sin contestar el aviso no sale nada del navegador", async () => {
  await cargar();
  assert.ok(boton(T.si), "no se ve el aviso");
  await irse();
  assert.deepEqual(lotes, []);
});

test("al decir que sí, la visita llega al servidor y el aviso no vuelve", async () => {
  await cargar();
  await tocar(T.si);
  assert.equal(boton(T.si), undefined);
  await irse();
  assert.equal(lotes.length, 1);
  assert.match(lotes[0].visitor, /^[0-9a-f]{32}$/);
  assert.deepEqual(lotes[0].events.map((e) => [e.name, e.path]), [["page_view", "/en"]]);
  assert.equal(lotes[0].lang, "en");
  await cargar();
  assert.equal(boton(T.si), undefined, "vuelve a preguntar");
});

test("al decir que no, no se manda nada ni se vuelve a preguntar", async () => {
  await cargar();
  await tocar(T.no);
  await irse();
  await cargar();
  assert.equal(boton(T.si), undefined);
  assert.deepEqual([lotes, olvidados], [[], []]);
});
