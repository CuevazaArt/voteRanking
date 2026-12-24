import { test } from "node:test";
import assert from "node:assert/strict";
import { IDS_DE_DISFRAZ, type IdDeDisfraz } from "../disfraces.ts";
import { GUIRNALDAS } from "../guirnaldas.ts";
import { DICCIONARIOS } from "../i18n/index.ts";
import { colgantesDe, gestoEn, pintaColgante } from "./colgantes.ts";
import { drawGarland } from "./guirnalda.ts";

/** Path2D no existe en Node: aquí basta con saber qué camino se pintó. */
class Camino { d: string; constructor(d: string) { this.d = d; } }
(globalThis as { Path2D?: unknown }).Path2D ??= Camino;

/** Un lienzo que apunta qué caminos se pintan y cuántas banderitas sin camino (el papel picado de siempre). */
function lienzo() {
  const caminos: string[] = [];
  const alfas: number[] = [];
  let sueltos = 0;
  const pila: number[] = [];
  const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
    get(o, nombre: string) {
      if (nombre in o) return o[nombre];
      if (nombre === "save") return () => { pila.push(o.globalAlpha as number); };
      if (nombre === "restore") return () => { o.globalAlpha = pila.pop(); };
      if (nombre === "measureText") return () => ({ width: 10 });
      if (nombre.startsWith("create")) return () => ({ addColorStop() {} });
      return (...args: unknown[]) => {
        if (nombre !== "fill" && nombre !== "stroke") return;
        if (args[0] instanceof Camino) { caminos.push(args[0].d); alfas.push(o.globalAlpha as number); }
        else if (nombre === "fill" && args[0] === "evenodd") sueltos++;
      };
    },
    set(o, nombre: string, valor) { o[nombre] = valor; return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, caminos, alfas, sueltos: () => sueltos, pila };
}
const caminosDe = (id: IdDeDisfraz) => new Set(GUIRNALDAS[id].colgantes.flat().map((c) => c.d));

test("la guirnalda de la fiesta es la del disfraz, y el papel picado es solo de Verbena", () => {
  for (const id of IDS_DE_DISFRAZ) {
    const l = lienzo();
    drawGarland(l.ctx, 1500, 6000, 1280, id);
    assert.equal(l.pila.length, 0, `${id}: deja el lienzo como estaba`);
    if (id === "verbena") {
      assert.equal(colgantesDe(id), null);
      assert.equal(l.caminos.length, 0);
      assert.equal(l.sueltos(), 12, "las doce banderitas de siempre");
    } else {
      assert.equal(l.sueltos(), 0, `${id}: no cuelga papel picado`);
      const suyos = caminosDe(id);
      assert.ok(l.caminos.length >= 12 && l.caminos.every((d) => suyos.has(d)), `${id}: cuelga lo suyo`);
      assert.ok(l.alfas.every((a) => a > 0 && a <= 1), id);
    }
  }
});

test("la del teatro también: con Verbena, papel picado; sin decirle, la de la base", async () => {
  const { default: Marimba } = await import("../teatro/marimba.ts");
  const pinta = (disfraz?: IdDeDisfraz) => {
    const l = lienzo();
    Marimba.saleLaMarimba({ numero: "4", rotulo: "votes", disfraz }).dibuja(l.ctx, 3, 1100, 520);
    return l;
  };
  const base = caminosDe("base");
  for (const l of [pinta(), pinta("base")]) assert.ok(l.caminos.length >= 5 && l.caminos.every((d) => base.has(d)));
  const focos = caminosDe("winter-lights");
  assert.ok(pinta("winter-lights").caminos.every((d) => focos.has(d)));
  assert.equal(pinta("verbena").caminos.length, 0);
  assert.ok(pinta("verbena").sueltos() > pinta("base").sueltos());
});

test("en la escalera de fiestas, solo la 4 sigue al disfraz", async () => {
  const { FIESTAS } = await import("./hitos.ts");
  for (const f of FIESTAS) {
    const l = lienzo();
    const armada = f.arma({ rotulo: "votes", disfraz: "base" });
    (armada as unknown as { dibuja(c: unknown, t: number, w: number, h: number): void }).dibuja(l.ctx, 3, 1100, 520);
    assert.equal(l.caminos.length > 0, f.clave === "saleLaMarimba", f.clave);
  }
});

test("los focos titilan despacio y nunca se apagan", () => {
  let antes = gestoEn("titilar", 0, 0).luz;
  for (let t = 0.05; t < 12; t += 0.05) {
    const { luz } = gestoEn("titilar", t, 0);
    assert.ok(luz >= 0.7 && luz <= 1);
    assert.ok(Math.abs(luz - antes) < 0.02, "sin saltos de brillo");
    antes = luz;
  }
  for (const gesto of ["mecer", "flotar"] as const) assert.equal(gestoEn(gesto, 3, 2).luz, 1);
});

test("un colgante respeta la transparencia de quien lo pinta", () => {
  const l = lienzo();
  l.ctx.globalAlpha = 0.5;
  pintaColgante(l.ctx, GUIRNALDAS["winter-lights"].colgantes[0], 90);
  assert.ok(l.alfas.every((a) => a <= 0.5));
  assert.equal(l.ctx.globalAlpha, 0.5);
});

test("la ayuda de la fiesta ya no promete papel picado", () => {
  for (const [codigo, t] of Object.entries(DICCIONARIOS)) assert.doesNotMatch(t.portada.fiesta.texto, /picado|パペル|파펠/i, codigo);
});
