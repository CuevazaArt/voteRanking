// Con qué sonido contesta cada cosa que se toca (lib/toques.ts), sobre HTML de
// verdad, y que ningún componente invente algo que se toca y quede fuera.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { cueOf } from "./toques.ts";

const { JSDOM } = createRequire(import.meta.url)("jsdom") as { JSDOM: new (html: string) => { window: Window } };
/** El sonido de tocar lo que dice `data-aqui`. */
const suena = (html: string, aviso?: string) =>
  cueOf(new JSDOM(html).window.document.querySelector("[data-aqui]")!, aviso);

test("botones, enlaces y menús: una tecla, se toque el botón o el dibujo de adentro", () => {
  assert.equal(suena("<button data-aqui>Votar</button>"), "tap");
  assert.equal(suena("<button><svg><path data-aqui /></svg></button>"), "tap");
  assert.equal(suena('<a href="/en"><strong data-aqui>Inicio</strong></a>'), "tap");
  assert.equal(suena("<details><summary data-aqui>Más</summary></details>"), "tap");
  assert.equal(suena('<div role="button" data-aqui>Mapa</div>'), "tap");
  assert.equal(suena('<ul role="listbox"><li role="option" data-aqui>Mango</li></ul>'), "tap");
});

test("lo que cambia y se queda así: dos teclas", () => {
  assert.equal(suena('<input type="checkbox" data-aqui>'), "switch");
  assert.equal(suena('<input type="radio" data-aqui>'), "switch");
  assert.equal(suena('<button role="switch" aria-checked="true"><span data-aqui></span></button>'), "switch");
  assert.equal(suena('<button aria-pressed="false" data-aqui>Animales</button>'), "switch");
  assert.equal(suena('<a class="tab" href="/en/trove" data-aqui>Trove</a>'), "switch");
  assert.equal(suena('<a class="tab" href="/en/trove" aria-current="page" data-aqui>Trove</a>'), "tap", "ya estaba ahí: no cambia nada");
  // La lista contesta al abrirla y otra vez al elegir. La casilla, solo al tocarla.
  assert.equal(suena("<select data-aqui><option>1</option></select>"), "tap");
  assert.equal(suena("<select data-aqui><option>1</option></select>", "change"), "switch");
  assert.equal(suena('<input type="checkbox" data-aqui>', "change"), null);
});

test("callados: lo que no se toca, lo impedido, los campos para escribir y el botón de sonido", () => {
  assert.equal(suena("<p data-aqui>Un párrafo</p>"), null);
  assert.equal(suena("<a data-aqui>Sin destino</a>"), null);
  assert.equal(suena("<button disabled><span data-aqui></span></button>"), null);
  assert.equal(suena('<button aria-disabled="true" data-aqui>Todavía no</button>'), null);
  assert.equal(suena("<textarea data-aqui></textarea>"), null);
  assert.equal(suena('<input type="text" data-aqui>'), null);
  assert.equal(suena("<label data-aqui>Tu apodo <input></label>"), null);
  assert.equal(suena('<button class="ambiente-boton sound-toggle"><svg data-aqui></svg></button>'), null);
  assert.equal(suena('<button role="switch" data-sin-sonido="true" data-aqui>Sonido</button>'), null);
});

test("en el sitio, todo lo que oye un toque es un botón, un enlace o algo que contesta", () => {
  // Un <div onClick> no contesta (ni lo oye un lector de pantalla). Los componentes de esta lista pintan un botón o un enlace.
  const CONOCIDOS = new Set(["Enlace", "EnlaceAlTocar", "EnlaceAfuera", "Link", "ConMotivo", "motion.button", "button", "a", "summary"]);
  // Estos no se tocan por sí mismos: cierran al tocar fuera, dejan pasar el toque a lo de adentro o suenan por su cuenta.
  const SIN_TOQUE = new Set(["Menu.tsx: <div onClick>", "CintaTrasVotar.tsx: <div onClick>", "SearchBox.tsx: <input onClick>"]);
  const raros: string[] = [];
  for (const archivo of readdirSync(new URL("../components/", import.meta.url), { recursive: true }) as string[]) {
    if (!archivo.endsWith(".tsx")) continue;
    const fuente = readFileSync(new URL(`../components/${archivo}`, import.meta.url), "utf8");
    for (const m of fuente.matchAll(/onClick=\{/g)) {
      const antes = fuente.slice(0, m.index);
      const etiqueta = [...antes.matchAll(/<([A-Za-z][\w.]*)(?=[\s\n])/g)].at(-1)?.[1] ?? "?";
      const que = `${archivo}: <${etiqueta} onClick>`;
      if (!CONOCIDOS.has(etiqueta) && etiqueta !== "dialog" && !SIN_TOQUE.has(que) && !/role="(option|button)"/.test(antes.slice(antes.lastIndexOf(`<${etiqueta}`)))) raros.push(que);
    }
  }
  assert.deepEqual([...new Set(raros)].sort(), []);
});
