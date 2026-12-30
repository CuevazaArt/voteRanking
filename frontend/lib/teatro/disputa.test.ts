import assert from "node:assert/strict";
import { test } from "node:test";
import type { History, RankingRow } from "../types.ts";
import {
  armaDisputa, contiendaEn, CRITERIO_DE_DUELO, cierreDe, cortes, disputaDeMuestra, escenaDe, resumenDe, serieDiaria, vecesQueSeRebasaron, VISTAS_DE_PRUEBA,
  type CandidatoEnEscena, type Contienda,
} from "./disputa.ts";
import Teatro from "./escenario.ts";
import Desfile from "./desfile.ts";
import { EN } from "../i18n/en.ts";

const DIA = 86400;
// Martes 15 de diciembre de 2026, 18:00 UTC.
const AHORA = Date.UTC(2026, 11, 15, 18) / 1000;
const PALETA = ["#ff5fa8", "#ffb52e", "#bde84a", "#5fb4ff"] as const;

const TEMA = { galaxy: "flavors", galaxy_name: "Flavors", topic: "antojitos", title: "Which one?" };

const fila = (candidate: string, votes: number, name?: string): RankingRow =>
  ({ position: 0, candidate, name, votes, fans: 1, first_vote: votes ? AHORA : null });

const candidato = (id: string, serie: number[]): CandidatoEnEscena => ({ id, nombre: id, color: "#ffb52e", serie });
const contienda = (...candidatos: CandidatoEnEscena[]): Contienda =>
  ({ galaxia: "Sabores", topic: "Antojitos", cierre: "2026-12-15", candidatos });

test("cortes: inicio del periodo, cierre de cada día a medianoche UTC y ahora", () => {
  const c = cortes(AHORA, 7);
  assert.equal(c.length, 8);
  assert.equal(c[7], AHORA);
  assert.equal(c[6], Date.UTC(2026, 11, 15) / 1000);
  assert.equal(c[0], Date.UTC(2026, 11, 9) / 1000);
  assert.equal(cierreDe(AHORA), "2026-12-15");
});

test("serieDiaria: cuenta los últimos votos antes de cada corte y usa la tabla para ahora", () => {
  const hoy = Date.UTC(2026, 11, 15) / 1000;
  const history: History = {
    season: 1,
    changes: [
      { at: hoy - 10 * DIA, candidate: "a", position: 1, votes: 5 },
      { at: hoy - 3 * DIA + 60, candidate: "a", position: 1, votes: 9 },
      { at: hoy - 2 * DIA + 60, candidate: "b", position: 2, votes: 4 },
    ],
  };
  const s = serieDiaria(history, ["a", "b"], AHORA, 7, new Map([["a", 11]]));
  assert.deepEqual(s.get("a"), [5, 5, 5, 5, 9, 9, 9, 11]);
  assert.deepEqual(s.get("b"), [0, 0, 0, 0, 0, 4, 4, 4]);
});

test("resumenDe da lo mismo que el resumen del escenario", () => {
  const ejemplo = Teatro.CONTIENDA as Contienda;
  const mio = resumenDe(ejemplo);
  const suyo = Teatro.resumen(ejemplo);
  assert.equal(mio.lider.id, suyo.lider.id);
  assert.equal(mio.margen, suyo.margen);
  assert.equal(mio.cambios, suyo.cambios);
  assert.equal(mio.votosDelPeriodo, suyo.votosDelPeriodo);
});

/** Un lienzo de mentira: anota los textos que se le piden y no dibuja nada. */
function lienzo() {
  const llamadas: string[] = [];
  const textos: [string, number][] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(objeto, nombre: string) {
      if (nombre in objeto) return objeto[nombre];
      if (nombre === "measureText") return (s: string) => ({ width: 6 * s.length });
      if (nombre.startsWith("create")) return () => ({ addColorStop() {} });
      return (...args: unknown[]) => { llamadas.push(nombre); if (nombre === "fillText") textos.push([String(args[0]), Number(objeto.globalAlpha ?? 1)]); return args; };
    },
    set(objeto, nombre: string, valor) { objeto[nombre] = valor; return true; },
  });
  return { ctx, llamadas, textos };
}
const rotulosDe = (c: Contienda) => Teatro.rotulosDe(c, { localidad: "en-US", lienzo: { ...EN.teatro.lienzo, votos: EN.comun.votos } });

test("escenaDe: la muestra (5 votos de diferencia y cambios cada día) es duelo", () => {
  assert.equal(escenaDe(resumenDe(Teatro.CONTIENDA as Contienda), 1), "duelo");
});

test("escenaDe: sin movimiento en el periodo no hay duelo que contar, aunque vayan casi empatados", () => {
  const quietos = contienda(candidato("a", [50, 50, 50, 50, 50, 50, 50, 51]), candidato("b", [50, 50, 50, 50, 50, 50, 50, 50]));
  assert.equal(escenaDe(resumenDe(quietos), 1), "desfile");
});

test("escenaDe: con movimiento, un margen chico es duelo y uno grande es desfile", () => {
  const cerca = contienda(candidato("a", [0, 2, 4, 6, 8, 10, 12, 14]), candidato("b", [0, 2, 4, 6, 8, 10, 11, 12]));
  assert.equal(escenaDe(resumenDe(cerca), 1), "duelo");
  assert.equal(escenaDe(resumenDe(cerca), 1, { ...CRITERIO_DE_DUELO, votosMinimos: 1000 }), "desfile");
  const lejos = contienda(candidato("a", [0, 10, 20, 30, 40, 50, 60, 70]), candidato("b", [0, 1, 2, 3, 4, 5, 6, 7]));
  assert.equal(escenaDe(resumenDe(lejos), 1), "desfile");
});

test("escenaDe: si cambió el líder, alcanza un margen algo mayor", () => {
  // 100 contra 91: 9 votos, más que el 5 % pero dentro del 12 %.
  const sinCambio = contienda(candidato("a", [80, 82, 84, 86, 88, 92, 96, 100]), candidato("b", [70, 72, 74, 78, 80, 84, 88, 91]));
  assert.equal(escenaDe(resumenDe(sinCambio), 1), "desfile");
  const conCambio = contienda(candidato("a", [80, 82, 84, 86, 88, 92, 96, 100]), candidato("b", [85, 86, 87, 88, 89, 90, 90, 91]));
  assert.equal(resumenDe(conCambio).cambios, 1);
  assert.equal(escenaDe(resumenDe(conCambio), 1), "duelo");
});

test("escenaDe: dos empatados son duelo; tres o más, o un rival sin votos, desfile", () => {
  const dos = contienda(candidato("a", [0, 0, 0, 0, 0, 1, 1, 1]), candidato("b", [0, 0, 0, 0, 0, 0, 1, 1]));
  assert.equal(escenaDe(resumenDe(dos), 2), "duelo");
  assert.equal(escenaDe(resumenDe(dos), 3), "desfile");
  const solo = contienda(candidato("a", [0, 0, 0, 0, 0, 0, 1, 2]), candidato("b", [0, 0, 0, 0, 0, 0, 0, 0]));
  assert.equal(escenaDe(resumenDe(solo), 1), "desfile");
});

test("armaDisputa: arma el duelo con nombres, colores distintos arriba y la serie de 8 puntos", () => {
  const filas = [fila("elote", 28, "Elote"), fila("tamal", 30, "Tamal"), fila("churro", 2), fila("nadie", 0)];
  const hoy = Date.UTC(2026, 11, 15) / 1000;
  const history: History = {
    season: 1,
    changes: [
      { at: hoy - 5 * DIA, candidate: "elote", position: 1, votes: 20 },
      { at: hoy - 4 * DIA, candidate: "tamal", position: 1, votes: 22 },
      { at: hoy - 1 * DIA, candidate: "churro", position: 3, votes: 2 },
    ],
  };
  const d = armaDisputa({ tema: TEMA, filas, history }, AHORA, () => PALETA[0], PALETA);
  assert.ok(d);
  assert.equal(d.escena, "duelo");
  assert.equal(d.galaxy, "flavors");
  assert.equal(d.topic, "antojitos");
  assert.equal(d.contienda.topic, "Which one?");
  assert.deepEqual(d.contienda.candidatos.map((c) => c.id), ["tamal", "elote", "churro"]);
  assert.equal(d.lider.nombre, "Tamal");
  assert.equal(d.retador.nombre, "Elote");
  assert.deepEqual(d.cima, [{ id: "tamal", nombre: "Tamal" }]);
  assert.equal(d.margen, 2);
  assert.equal(d.votos, 60);
  assert.equal(d.contienda.candidatos[0].serie.length, 8);
  assert.notEqual(d.contienda.candidatos[0].color, d.contienda.candidatos[1].color);
  assert.equal(d.contienda.cierre, "2026-12-15");
  assert.deepEqual(d.tabla.map((p) => [p.id, p.votos]), [["tamal", 30], ["elote", 28], ["churro", 2], ["nadie", 0]], "la cinta lleva a todos, también sin votos");
});

const HISTORIA = (...votos: [string, number][]): History =>
  ({ season: 1, changes: votos.map(([candidate, votes], i) => ({ at: AHORA - (i + 1) * 3600, candidate, position: 1, votes })) });
const arma = (votos: [string, number][], history: History | null) =>
  armaDisputa({ tema: TEMA, filas: votos.map(([id, v]) => fila(id, v)), history }, AHORA, () => PALETA[0], PALETA);

test("armaDisputa: con 0, 1 y 2 votos siempre hay función, y la cima dice la verdad", () => {
  const cero = arma([["a", 0], ["b", 0], ["c", 0]], null)!;
  assert.equal(cero.escena, "desfile");
  assert.deepEqual([cero.cima, cero.votosDeLaCima, cero.votos], [[], 0, 0]);
  assert.equal(cero.contienda.candidatos.length, 3, "salen todos");
  const uno = arma([["a", 0], ["b", 1], ["c", 0]], null)!;
  assert.equal(uno.escena, "desfile");
  assert.deepEqual([uno.cima.map((q) => q.id), uno.votosDeLaCima, uno.votos], [["b"], 1, 1]);
  const empate = arma([["a", 1], ["b", 1], ["c", 0]], HISTORIA(["a", 1], ["b", 1]))!;
  assert.equal(empate.escena, "duelo");
  assert.deepEqual([empate.cima.length, empate.margen], [2, 0]);
  const tres = arma([["a", 1], ["b", 1], ["c", 1]], HISTORIA(["a", 1], ["b", 1], ["c", 1]))!;
  assert.equal(tres.escena, "desfile");
  assert.equal(tres.cima.length, 3);
});

test("se cuentan los rebases del mismo día, que la serie por días no ve", () => {
  const t = AHORA - 3 * DIA;
  const cambios: [number, string, number][] = [[-3 * DIA, "a", 1], [0, "b", 1], [600, "b", 2], [1200, "a", 2], [1800, "a", 3]];
  const history: History = { season: 1, changes: cambios.map(([s, candidate, votes]) => ({ at: t + s, candidate, position: 1, votes })) };
  assert.equal(vecesQueSeRebasaron(history, "a", "b", AHORA - 6 * DIA), 2, "b lo rebasó y a volvió a pasar");
  assert.equal(vecesQueSeRebasaron(history, "a", "b", AHORA - DIA), 0, "fuera del periodo no cuentan");
  const d = arma([["a", 3], ["b", 2], ["c", 0]], history)!;
  assert.equal(d.escena, "duelo");
  assert.equal(d.cambios, 2, "la frase no puede decir que el primer lugar no cambió de manos");
});

test("armaDisputa: sin historia no se inventa cómo iban: sale el desfile con los votos de hoy", () => {
  const d = arma([["a", 7], ["b", 6]], null)!;
  assert.equal(d.escena, "desfile");
  assert.equal(d.cambios, 0);
  assert.deepEqual(d.contienda.candidatos.map((c) => c.serie.at(-1)), [7, 6]);
});

test("armaDisputa: con un solo candidato no hay nada que contar, y con muchos el desfile tiene tope", () => {
  assert.equal(arma([["a", 3]], null), null);
  const muchos = arma(Array.from({ length: 60 }, (_, i): [string, number] => [`c${i}`, i === 40 ? 2 : 0]), null)!;
  assert.equal(muchos.contienda.candidatos.length, CRITERIO_DE_DUELO.enDesfile);
  assert.equal(muchos.contienda.candidatos[0].id, "c40", "quien va arriba nunca se queda fuera");
  assert.equal(muchos.tabla.length, 60);
});

test("la página de prueba: cada vista enseña lo que dice", () => {
  const de = Object.fromEntries(VISTAS_DE_PRUEBA.map((v) => [v, disputaDeMuestra(contiendaEn(v, Teatro.CONTIENDA as Contienda))]));
  assert.deepEqual(VISTAS_DE_PRUEBA.map((v) => [v, de[v].escena, de[v].cima.length, de[v].votos > 3]), [
    ["close", "duelo", 1, true], ["calm", "desfile", 1, true], ["none", "desfile", 0, false], ["one", "desfile", 1, false], ["tie", "duelo", 2, false],
  ]);
  assert.equal(de.one.votos, 1);
  assert.equal(de.calm.lider.id, de.close.lider.id);
});

test("las dos escenas se dibujan sin romperse en las tres calidades y con cualquier número de candidatos", () => {
  const casos = [
    ...VISTAS_DE_PRUEBA.map((v) => disputaDeMuestra(contiendaEn(v, Teatro.CONTIENDA as Contienda))),
    arma(Array.from({ length: 24 }, (_, i): [string, number] => [`candidate ${i}`, 0]), null)!,
    arma([["a", 0], ["b", 0]], null)!,
  ];
  for (const d of casos) {
    const E = d.escena === "duelo" ? Teatro : Desfile;
    const rotulos = rotulosDe(d.contienda);
    assert.equal(rotulos.dias.length, 8);
    for (const calidad of ["completa", "ligera", "quieta"]) {
      const plan = E.plan(calidad === "quieta" ? "completa" : calidad, d.contienda);
      const l = lienzo();
      for (const t of [0, 2, 5, 7.3, plan.fin]) for (const [w, h] of [[800, 300], [340, 420]]) E.dibuja(l.ctx, t, w, h, { calidad, contienda: d.contienda, rotulos, plan });
      assert.ok(l.llamadas.includes("fillRect"));
    }
  }
});

test("el desfile nombra a todos por orden de nombre, y no dice quién gana hasta el final", () => {
  const d = arma([["zinc", 1], ["cobre", 0], ["oro", 0]], null)!;
  assert.deepEqual(Desfile.enOrden(d.contienda).map((c: CandidatoEnEscena) => c.id), ["cobre", "oro", "zinc"]);
  assert.deepEqual(Desfile.deLaCima(d.contienda).map((c: CandidatoEnEscena) => c.id), ["zinc"]);
  const rotulos = rotulosDe(d.contienda);
  const plan = Desfile.plan("completa", d.contienda);
  const vistos = (t: number) => { const l = lienzo(); Desfile.dibuja(l.ctx, t, 1100, 440, { calidad: "completa", contienda: d.contienda, rotulos, plan }); return l.textos.filter(([, a]) => a > 0).map(([s]) => s); };
  const votos = EN.comun.votos(1);
  for (let t = 0; t < plan.climax[0]; t += 0.25) assert.ok(!vistos(t).includes(votos), `a los ${t} s ya se veía`);
  assert.ok(vistos(plan.fin).includes(votos), "al final, sus votos de verdad");
});

test("con 0 votos el desfile acaba con la corona libre y sin votos de nadie", () => {
  const d = arma([["a", 0], ["b", 0], ["c", 0]], null)!;
  assert.deepEqual(Desfile.deLaCima(d.contienda), []);
  const l = lienzo();
  const plan = Desfile.plan("completa", d.contienda);
  Desfile.dibuja(l.ctx, plan.fin, 1100, 440, { calidad: "completa", contienda: d.contienda, rotulos: rotulosDe(d.contienda), plan });
  assert.ok(l.textos.some(([s]) => s === EN.teatro.lienzo.libre));
  assert.ok(!l.textos.some(([s]) => /\d/.test(s)), "ningún número");
});

test("la partitura del desfile sigue al dibujo: una nota por cada quien, y la corona cae antes del reventón", () => {
  for (const n of [2, 7, 18, 24]) for (const calidad of ["completa", "ligera"]) {
    const c = contienda(...Array.from({ length: n }, (_, i) => candidato(`c${i}`, [0, 0])));
    const plan = Desfile.plan(calidad, c);
    assert.equal(plan.golpes.length, n);
    assert.ok(plan.cae.at(-1)! < plan.climax[0]);
    assert.ok(plan.fin <= (calidad === "completa" ? 13.6 : 5.5), `${n} ${calidad}: ${plan.fin}`);
    const notas = Desfile.partitura(plan);
    for (const g of plan.golpes) assert.ok(notas.some((x: { at: number }) => x.at === g));
    assert.ok(notas.every((x: { at: number; gain: number }, i: number) => x.gain > 0 && (i === 0 || x.at >= notas[i - 1].at)));
  }
});

test("la fiesta mediana (Sale la marimba) se dibuja sin romperse y sus notas suenan con el teatro", async () => {
  // Path2D no existe en Node; los colgantes de la guirnalda lo usan (lib/fiesta/colgantes.ts).
  (globalThis as { Path2D?: unknown }).Path2D ??= class {};
  const { default: Marimba } = await import("./marimba.ts");
  const f = Marimba.saleLaMarimba({ numero: "4", rotulo: "votes apart" });
  assert.ok(f.dur >= 15 && f.dur <= 20, "dura más que la de antes (13.6 s) sin hacerse eterna");
  const llamadas: string[] = [];
  const textos: unknown[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(objeto, nombre: string) {
      if (nombre in objeto) return objeto[nombre];
      if (nombre === "measureText") return () => ({ width: 10 });
      if (nombre.startsWith("create")) return () => ({ addColorStop() {} });
      return (...args: unknown[]) => { llamadas.push(nombre); if (nombre === "fillText") textos.push(args[0]); return args; };
    },
    set(objeto, nombre: string, valor) { objeto[nombre] = valor; return true; },
  });
  for (const t of [0, 1, 3, 6, 9, 11, 12.5, f.dur]) {
    f.dibuja(ctx, t, 1100, 520);
    f.dibuja(ctx, t, 380, 420);
  }
  assert.ok(llamadas.includes("fillRect"));
  assert.ok(textos.includes("4") && textos.includes("votes apart"), "el cartel lleva lo que se le pide");
  assert.ok(!textos.includes("votos") && !textos.includes("100,000"));
  const notas = Marimba.notasDeTeatro(f.P, 10);
  assert.ok(notas.length > 40);
  assert.ok(notas.every((n) => n.at >= 10 && n.gain > 0 && n.length > 0 && ["marimba", "palma", "sonaja"].includes(n.voice)));
});

test("en un celular, los nombres del duelo no se enciman: uno largo va en dos renglones", () => {
  /** Un lienzo que solo apunta lo que se escribe; mide cada letra como la letra apretada de los títulos. */
  const escribe = (uno: string, otro: string) => {
    const dicho: { texto: string; desde: number; hasta: number; y: number }[] = [];
    const estado: Record<string, unknown> = { font: "10px x", textAlign: "left" };
    const mide = (texto: string) => texto.length * Number(/(\d+)px/.exec(String(estado.font))![1]) * 0.42;
    const ctx = new Proxy(estado, {
      get: (e, k: string) => k in e ? e[k]
        : k === "measureText" ? (texto: string) => ({ width: mide(texto) })
        : k === "fillText" ? (texto: string, x: number, y: number) => {
          const desde = e.textAlign === "right" ? x - mide(texto) : x;
          dicho.push({ texto, desde, hasta: desde + mide(texto), y });
        }
        : /^create.*Gradient$/.test(k) ? () => ({ addColorStop() {} }) : () => {},
    });
    const serie = [0, 1, 1, 2, 2, 3, 3, 3];
    Teatro.dibuja(ctx, 1, 358, 240, { calidad: "ligera", contienda: contienda(candidato(uno, serie), candidato(otro, serie.map((n) => Math.max(0, n - 1)))) });
    return dicho.filter((d) => `${uno} ${otro}`.includes(d.texto) && d.texto.length > 1);
  };
  const largos = escribe("Proof of work", "Validator-list consensus");
  assert.deepEqual(largos.map((d) => d.texto), ["Proof of work", "Validator-list", "consensus"]);
  for (const a of largos) for (const b of largos) {
    if (a !== b && Math.abs(a.y - b.y) < 16) assert.ok(a.hasta < b.desde || b.hasta < a.desde, `«${a.texto}» y «${b.texto}» se enciman`);
  }
  assert.deepEqual(escribe("Mango", "Watermelon").map((d) => d.texto), ["Mango", "Watermelon"]);
});
