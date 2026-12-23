import { test } from "node:test";
import assert from "node:assert/strict";
import { EN } from "../i18n/en.ts";
import { caidas, saleLaCinta } from "./compas.ts";

(globalThis as { Path2D?: unknown }).Path2D ??= class {};
const { default: Marimba } = await import("./marimba.ts");
const f = Marimba.saleLaMarimba({ numero: "4", rotulo: "votes" });
const suena = new Set(f.P.golpes.map((g: { t: number }) => g.t));

test("cada pieza cae con una nota de la melodía, y los dos rivales primero", () => {
  const t = caidas(8, f.P);
  assert.equal(t.length, 8);
  assert.ok(t.every((x) => suena.has(x)), "en una nota que de verdad suena");
  assert.ok(t.every((x, i) => i === 0 || x >= t[i - 1]), "en orden");
  const cinco = caidas(5, f.P);
  assert.equal(new Set(cinco).size, 5, "con pocas, cada una con su propia nota");;
  assert.ok(t[0] - saleLaCinta(f.P) >= 1.1, "los rivales tienen tiempo de mirarse antes de volar");
  assert.ok(saleLaCinta(f.P) >= 4, "el marcador se alcanza a leer");
});

test("con cientos de candidatos la entrada dura lo mismo: no espera más que la melodía", () => {
  for (const n of [2, 5, 18, 368, 5000]) {
    const t = caidas(n, f.P);
    assert.equal(t.length, n);
    assert.ok(t.at(-1)! <= f.P.t0 + 8 * f.P.compas + 0.31, `${n}: ${t.at(-1)}`);
    assert.ok(t.every((x, i) => i === 0 || x >= t[i - 1]));
  }
  assert.deepEqual(caidas(0, f.P), []);
});

function lienzo() {
  const llamadas: string[] = [];
  const textos: string[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(o, k: string) { return k in o ? o[k] : k === "measureText" ? () => ({ width: 10 }) : (...a: unknown[]) => { llamadas.push(k); if (k === "fillText") textos.push(String(a[0])); }; },
    set(o, k: string, v) { o[k] = v; return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, llamadas, textos };
}

test("el marcador enseña a todos con los votos de hoy, del último al primero", async () => {
  const { default: Teatro } = await import("./escenario.ts");
  const { EJEMPLO_DE_PORTADA } = await import("./disputa.ts");
  const c = EJEMPLO_DE_PORTADA;
  const rotulos = Teatro.rotulosDe(c, { localidad: EN.localidad, lienzo: EN.teatro.lienzo });
  const hoy = (x: { serie: number[] }) => rotulos.numero(x.serie.at(-1)!);
  const al = (t: number) => { const l = lienzo(); Teatro.marcador(l.ctx, t, 1100, 540, { arriba: 230, abajo: 520 }, c, rotulos); return l.textos; };
  const orden = c.candidatos.slice().sort((a, b) => b.serie.at(-1)! - a.serie.at(-1)!);
  assert.deepEqual(al(0), [], "sale vacío: no adelanta a nadie");
  assert.deepEqual(al(0.6), [orden.at(-1)!.nombre, al(0.6)[1]], "primero el último lugar");
  for (const x of orden) { assert.ok(al(4).includes(x.nombre)); assert.ok(al(4).includes(hoy(x)), x.nombre); }
});

test("el duelo abre sin decir quién va ganando", async () => {
  const { default: Teatro } = await import("./escenario.ts");
  const { EJEMPLO_DE_PORTADA: c } = await import("./disputa.ts");
  const plan = Teatro.plan("completa", c);
  // Los contadores, el día y la corona salen con transparencia cero hasta el primer choque.
  const vistos: [string, number][] = [];
  const l = lienzo();
  const ctx = new Proxy(l.ctx as unknown as Record<string, unknown>, {
    get(o, k: string) { return k === "fillText" ? (s: string) => vistos.push([s, Number(o.globalAlpha ?? 1)]) : o[k]; },
    set(o, k: string, v) { o[k] = v; return true; },
  });
  Teatro.dibuja(ctx as unknown as CanvasRenderingContext2D, 0, 1100, 540, { calidad: "completa", contienda: c, plan });
  assert.deepEqual(vistos.filter(([, alfa]) => alfa > 0).map(([s]) => s).filter((s) => s.length > 1).sort(), ["Coffee", "Tea"]);
});

test("la escena se dibuja en computadora y en celular, sin cartel", () => {
  const { ctx, llamadas } = lienzo();
  let capas = 0;
  for (const [w, h] of [[1100, 700], [390, 860], [320, 900]]) {
    for (const t of [0, 1, 3, 6, 9, 11, f.dur]) f.acompana(ctx, t, w, h, () => { capas++; });
  }
  assert.ok(llamadas.includes("fillRect"));
  assert.ok(!llamadas.includes("fillText"), "la diferencia ya la dice la cuenta de la cinta");
  assert.ok(capas > 0);
  for (const w of [320, 390, 760, 1100]) {
    const { ancho, x, u, suelo } = f.rincon(w);
    assert.ok(suelo > 100 && suelo < 230, "arriba, donde se ve junto con el marcador y con la cinta");
    assert.ok(x + ancho / 2 + 20 * u <= w, "cabe en la esquina derecha");
    assert.ok(ancho <= w * 0.48 && ancho <= 300, "es chica");
  }
});
