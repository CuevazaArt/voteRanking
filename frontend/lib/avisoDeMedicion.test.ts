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
const { AvisoDeMedicion, MedicionProvider, MedicionTrasElVoto } = await import("../components/Medicion.tsx");
const { EN } = await import("./i18n/en.ts");
const { act, createElement: h } = React;
const T = EN.medicion.aviso;
const caja = p.window.document.getElementById("raiz")!;
let raiz: ReturnType<typeof createRoot> | null = null;

async function cargar(hijos: unknown = null, ruta = "/en") {
  await act(async () => {
    raiz?.unmount();
    raiz = createRoot(caja);
    raiz.render(h(PathnameContext.Provider, { value: ruta },
      h(ProveedorDeTextos, { idioma: "en", t: EN, children: h(MedicionProvider, null, hijos as never, h(AvisoDeMedicion)) })));
    await respiro();
  });
}
const boton = (nombre: string) => [...caja.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent) === nombre);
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

test("es una tira discreta: el sí y el no pesan igual, y dice qué se cuenta", async () => {
  await cargar();
  const [si, no] = [boton(T.si)!, boton(T.no)!];
  assert.equal(si.textContent, "Yes");
  const que = p.window.document.getElementById(si.getAttribute("aria-describedby")!)!;
  assert.equal(que.textContent, T.texto);
  assert.equal(no.getAttribute("aria-describedby"), que.id);
  assert.match(caja.querySelector(".aviso-medicion a")!.getAttribute("href")!, /\/privacy#privacy-5$/, "ahí está el resto");
});

test("en cada idioma, el botón corto empieza como su nombre entero y el plazo sigue en Qué contamos", async () => {
  const { textos, CODIGOS } = await import("./i18n/index.ts");
  const { textosLegales } = await import("./legales/index.ts");
  for (const lang of CODIGOS) {
    const { siCorto, si } = textos(lang).medicion.aviso;
    assert.ok(si.startsWith(siCorto), `${lang}: "${si}" no empieza con "${siCorto}"`);
    // El enlace lleva a la sección 5 del aviso de privacidad: el plazo de 90 días tiene que estar ahí.
    assert.match(JSON.stringify(textosLegales(lang).privacidad.secciones[4]), /90/, lang);
  }
});

test("va al final de la página, después de lo que la persona vino a ver", async () => {
  await cargar(h("p", { id: "tema" }, "El tema"));
  const tema = p.window.document.getElementById("tema")!;
  assert.ok(tema.compareDocumentPosition(caja.querySelector(".aviso-medicion")!) & p.window.Node.DOCUMENT_POSITION_FOLLOWING);
});

test("al contestar dice lo que quedó, y el foco pasa ahí", async () => {
  await cargar();
  await tocar(T.no);
  const queda = caja.querySelector(".medicion-contestada")!;
  assert.match(queda.textContent!, new RegExp(EN.medicion.eleccion.no));
  assert.equal(p.window.document.activeElement, queda);
  assert.match(queda.querySelector("a")!.getAttribute("href")!, /\/privacy#privacy-5$/, "por ahí se cambia");
});

test("en las páginas que traen la elección dentro no se repite", async () => {
  for (const ruta of ["/en/privacy", "/es/alpha"]) {
    await cargar(null, ruta);
    assert.equal(boton(T.si), undefined, ruta);
  }
});

test("sin permiso del navegador para guardar, el sí y el no contestan igual, solo por esta visita", async () => {
  const propio = Object.getOwnPropertyDescriptor(p.window, "localStorage")!;
  Object.defineProperty(p.window, "localStorage", { configurable: true, get() { throw new Error("bloqueado"); } });
  try {
    await cargar();
    await tocar(T.si);
    assert.match(caja.querySelector(".medicion-contestada")?.textContent ?? "", new RegExp(EN.medicion.eleccion.si));
    await cargar();
    await tocar(T.no);
    assert.match(caja.querySelector(".medicion-contestada")?.textContent ?? "", new RegExp(EN.medicion.eleccion.no));
  } finally {
    Object.defineProperty(p.window, "localStorage", propio);
  }
});

test("fuera del proveedor no se pregunta: nadie oiría la respuesta", async () => {
  await act(async () => {
    raiz = createRoot(caja);
    raiz.render(h(ProveedorDeTextos, { idioma: "en", t: EN, children: h(MedicionTrasElVoto) }));
    await respiro();
  });
  assert.equal(caja.textContent, "");
});

// Va al final: la pregunta tras el voto sale una vez por visita.
test("tras el voto se pregunta una vez, y contestar ahí vale para toda la página", async () => {
  await cargar(h("div", { id: "hoja" }, h(MedicionTrasElVoto)));
  const hoja = p.window.document.getElementById("hoja")!;
  assert.equal(hoja.querySelector("h3")!.textContent, T.titulo);
  assert.equal(caja.querySelectorAll(".aviso-medicion").length, 2);
  await act(async () => { hoja.querySelector("button")!.click(); await respiro(); });
  assert.equal(caja.querySelectorAll(".aviso-medicion").length, 0);
  assert.equal(caja.querySelectorAll(".medicion-contestada").length, 1, "solo contesta donde se preguntó");
  assert.match(hoja.textContent!, new RegExp(EN.medicion.eleccion.si));
  await irse();
  assert.equal(lotes.length, 1);

  p.window.localStorage.clear();
  await cargar(h("div", { id: "hoja" }, h(MedicionTrasElVoto)));
  assert.equal(p.window.document.getElementById("hoja")!.textContent, "", "insistió en el segundo voto");
  assert.ok(boton(T.si), "al final de la página sigue");
});
