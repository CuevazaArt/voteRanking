import assert from "node:assert/strict";
import { test } from "node:test";
import { DICCIONARIOS, IDIOMAS } from "../i18n/index.ts";
import {
  CANDIDATOS_DE_MUESTRA, ESCENAS, IDS_DE_ESCENAS, TEXTOS_DE_FABRICA, escenaPorId, familias, segundoDe, terminada,
} from "./index.ts";
import { existsSync, readFileSync } from "node:fs";

// Un lienzo de mentira: anota lo que se le pide y no dibuja nada.
function lienzoDeMentira() {
  const llamadas: string[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(objeto, nombre: string) {
      if (nombre in objeto) return objeto[nombre];
      if (nombre === "measureText") return (s: string) => ({ width: String(s).length * 10 });
      if (nombre.startsWith("create")) return () => ({ addColorStop() {} });
      return (...args: unknown[]) => { llamadas.push(`${nombre}(${args.map((a) => (typeof a === "number" ? a.toFixed(3) : typeof a)).join(",")})`); };
    },
    set(objeto, nombre: string, valor) { objeto[nombre] = valor; llamadas.push(`${nombre}=${String(valor)}`); return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, llamadas };
}

const FORMATOS: [number, number][] = [[1600, 900], [1080, 1920], [1080, 1080], [360, 640]];

test("están las siete escenas, cada una una vez y en su orden", () => {
  assert.deepEqual(ESCENAS.map((e) => e.id), [...IDS_DE_ESCENAS]);
  for (const id of IDS_DE_ESCENAS) assert.equal(escenaPorId(id)?.id, id);
  assert.equal(escenaPorId("otra"), undefined);
});

test("cada escena dura algo razonable y su cuadro quieto cae dentro", () => {
  for (const e of ESCENAS) {
    assert.ok(e.dura > 1 && e.dura <= 15, `${e.id}: ${e.dura}`);
    assert.ok(e.quieto > 0 && e.quieto <= e.dura, `${e.id}: quieto ${e.quieto}`);
  }
});

test("cada escena dibuja de principio a fin en todos los formatos sin romperse", () => {
  for (const e of ESCENAS) {
    for (const [w, h] of FORMATOS) {
      const { ctx, llamadas } = lienzoDeMentira();
      for (let t = 0; t <= e.dura + 0.5; t += 0.37) e.dibuja(ctx, t, w, h, { idioma: "es" });
      e.dibuja(ctx, e.quieto, w, h, {});
      assert.ok(llamadas.some((l) => l.startsWith("fill")), `${e.id} ${w}x${h} no pintó nada`);
      assert.ok(!llamadas.some((l) => l.includes("NaN")), `${e.id} ${w}x${h} dibujó con NaN`);
    }
  }
});

test("el mismo segundo da el mismo cuadro", () => {
  for (const e of ESCENAS) {
    for (const t of [0.4, e.dura / 2, e.quieto]) {
      const a = lienzoDeMentira();
      const b = lienzoDeMentira();
      e.dibuja(a.ctx, t, 1600, 900, { idioma: "en" });
      e.dibuja(b.ctx, t, 1600, 900, { idioma: "en" });
      assert.deepEqual(a.llamadas, b.llamadas, `${e.id} en ${t}`);
    }
  }
});

test("los textos y nombres del diccionario llegan al lienzo", () => {
  const t = DICCIONARIOS.de.escenasPrueba;
  const llevaTexto = (id: string, buscado: string, opciones = {}) => {
    const e = escenaPorId(id)!;
    const { ctx, llamadas } = lienzoDeMentira();
    const textos: string[] = [];
    (ctx as unknown as { fillText: (s: string) => void }).fillText = (s: string) => { textos.push(s); };
    e.dibuja(ctx, e.quieto, 1600, 900, opciones);
    void llamadas;
    return textos.some((s) => s.includes(buscado));
  };
  assert.ok(llevaTexto("carrera", t.lienzo.vota, { textos: t.lienzo, nombres: t.nombres }));
  assert.ok(llevaTexto("nuevo", t.nombres["weeping-willow"], { textos: t.lienzo, nombres: t.nombres }));
  // Sin diccionario, los textos de fábrica en inglés.
  assert.ok(llevaTexto("carrera", TEXTOS_DE_FABRICA.en.vota));
});

test("cada idioma trae la escena, sus textos del lienzo y los nombres de los árboles", () => {
  const claves = Object.keys(TEXTOS_DE_FABRICA.en).sort();
  for (const { codigo } of IDIOMAS) {
    const t = DICCIONARIOS[codigo].escenasPrueba;
    assert.deepEqual(Object.keys(t.escenas).sort(), [...IDS_DE_ESCENAS].sort(), codigo);
    assert.deepEqual(Object.keys(t.lienzo).sort(), claves, codigo);
    for (const c of CANDIDATOS_DE_MUESTRA) assert.ok(t.nombres[c.id as keyof typeof t.nombres], `${codigo}: ${c.id}`);
    assert.equal(t.lienzo.lema, DICCIONARIOS[codigo].sitio.lema, codigo);
  }
});

test("cada árbol de muestra tiene su dibujo, con tamaño propio para el lienzo", () => {
  for (const c of CANDIDATOS_DE_MUESTRA) {
    const ruta = new URL(`../../public/scenes/${c.id}.svg`, import.meta.url);
    assert.ok(existsSync(ruta), c.id);
    const svg = readFileSync(ruta, "utf8");
    assert.match(svg, /^<svg[^>]*\swidth="\d+"[^>]*\sheight="\d+"/, c.id);
    assert.doesNotMatch(svg, /<script|\son\w+=|href="https?:/i, c.id);
  }
});

test("el reloj de la escena corre hasta el final y ahí se queda", () => {
  const e = { dura: 3.4 };
  assert.equal(segundoDe(e, -5), 0);
  assert.equal(segundoDe(e, Number.NaN), 0);
  assert.equal(segundoDe(e, 1500), 1.5);
  assert.equal(segundoDe(e, 99_000), 3.4);
  assert.equal(terminada(e, 3399), false);
  assert.equal(terminada(e, 3400), true);
});

test("las letras del sitio van primero y la reserva después", () => {
  assert.equal(familias(" '__Bricolage_abc' ", "Arial"), "'__Bricolage_abc', Arial");
  assert.equal(familias("", "Arial"), "Arial");
  assert.equal(familias(null, "Arial"), "Arial");
});
