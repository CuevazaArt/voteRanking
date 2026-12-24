import assert from "node:assert/strict";
import { test } from "node:test";
import type { History, RankingRow, Trend } from "../types.ts";
import {
  armaDisputa, contiendaTranquila, CRITERIO_DE_FIESTA, cierreDe, cortes, disputaDeEjemplo, disputaDeMuestra, EJEMPLO_DE_PORTADA,
  estadoDe, preferida,
  resumenDe, serieDiaria,
  type CandidatoEnEscena, type Contienda,
} from "./disputa.ts";
import Teatro from "./escenario.ts";

const DIA = 86400;
// Martes 15 de diciembre de 2026, 18:00 UTC.
const AHORA = Date.UTC(2026, 11, 15, 18) / 1000;
const PALETA = ["#ff5fa8", "#ffb52e", "#bde84a", "#5fb4ff"] as const;

const tendencia = (ranking: string, podio: [string, number][], extra: Partial<Trend> = {}): Trend => ({
  community: "flavors", ranking, title: ranking, season: 1, recent_votes: 10, recent_fans: 5,
  last_vote: AHORA, votes: 100,
  podium: podio.map(([candidate, votes], i) => ({ candidate, votes, position: i + 1 })),
  mover: null, ...extra,
});

const fila = (candidate: string, votes: number, name?: string): RankingRow =>
  ({ position: 0, candidate, name, votes, fans: 1, first_vote: votes ? AHORA : null });

const candidato = (id: string, serie: number[]): CandidatoEnEscena => ({ id, nombre: id, color: "#ffb52e", serie });
const contienda = (...candidatos: CandidatoEnEscena[]): Contienda =>
  ({ comunidad: "Sabores", ranking: "Antojitos", cierre: "2026-12-15", candidatos });

test("preferida: gana la más cerrada con movimiento, y sin dos con votos no hay ninguna", () => {
  const lejos = tendencia("lejos", [["a", 100], ["b", 20]], { recent_votes: 40 });
  const cerca = tendencia("cerca", [["c", 100], ["d", 98]], { recent_votes: 40 });
  const solo = tendencia("solo", [["e", 50]]);
  assert.equal(preferida([lejos, cerca, solo])?.ranking, "cerca");
  assert.equal(preferida([solo, tendencia("zero", [["f", 3], ["g", 0]])]), null);
  assert.equal(preferida([]), null);
});

test("preferida: un cambio de líder en las últimas horas pesa", () => {
  const quieta = tendencia("quieta", [["a", 100], ["b", 95]], { recent_votes: 30 });
  const movida = tendencia("movida", [["c", 100], ["d", 95]], { recent_votes: 30, leader_changed: true });
  assert.equal(preferida([quieta, movida])?.ranking, "movida");
});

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

test("estadoDe: la muestra (5 votos de diferencia y cambios cada día) es fiesta", () => {
  assert.equal(estadoDe(resumenDe(Teatro.CONTIENDA as Contienda)), "fiesta");
});

test("estadoDe: sin movimiento en el periodo es calma aunque vayan empatados", () => {
  const quietos = contienda(candidato("a", [50, 50, 50, 50, 50, 50, 50, 51]), candidato("b", [50, 50, 50, 50, 50, 50, 50, 50]));
  assert.equal(estadoDe(resumenDe(quietos)), "calma");
});

test("estadoDe: con movimiento, un margen chico es fiesta y uno grande es calma", () => {
  const cerca = contienda(candidato("a", [0, 2, 4, 6, 8, 10, 12, 14]), candidato("b", [0, 2, 4, 6, 8, 10, 11, 12]));
  assert.equal(estadoDe(resumenDe(cerca)), "fiesta");
  const lejos = contienda(candidato("a", [0, 10, 20, 30, 40, 50, 60, 70]), candidato("b", [0, 1, 2, 3, 4, 5, 6, 7]));
  assert.equal(estadoDe(resumenDe(lejos)), "calma");
});

test("estadoDe: si cambió el líder, alcanza un margen algo mayor", () => {
  // 100 contra 91: 9 votos, más que el 5 % pero dentro del 12 %.
  const sinCambio = contienda(candidato("a", [80, 82, 84, 86, 88, 92, 96, 100]), candidato("b", [70, 72, 74, 78, 80, 84, 88, 91]));
  assert.equal(estadoDe(resumenDe(sinCambio)), "calma");
  const conCambio = contienda(candidato("a", [80, 82, 84, 86, 88, 92, 96, 100]), candidato("b", [85, 86, 87, 88, 89, 90, 90, 91]));
  assert.equal(resumenDe(conCambio).cambios, 1);
  assert.equal(estadoDe(resumenDe(conCambio)), "fiesta");
});

test("estadoDe obedece al criterio que se le pase", () => {
  const cerca = contienda(candidato("a", [0, 2, 4, 6, 8, 10, 12, 14]), candidato("b", [0, 2, 4, 6, 8, 10, 11, 12]));
  assert.equal(estadoDe(resumenDe(cerca), { ...CRITERIO_DE_FIESTA, votosMinimos: 1000 }), "calma");
});

test("armaDisputa: arma la escena con nombres, colores distintos arriba y la serie de 8 puntos", () => {
  const trend = tendencia("antojitos", [["tamal", 30], ["elote", 28]]);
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
  const d = armaDisputa({ trend, filas, history }, AHORA, () => PALETA[0], PALETA);
  assert.ok(d);
  assert.equal(d.community, "flavors");
  assert.equal(d.ranking, "antojitos");
  assert.deepEqual(d.contienda.candidatos.map((c) => c.id), ["tamal", "elote", "churro"]);
  assert.equal(d.lider.nombre, "Tamal");
  assert.equal(d.retador.nombre, "Elote");
  assert.equal(d.margen, 2);
  assert.equal(d.contienda.candidatos[0].serie.length, 8);
  assert.notEqual(d.contienda.candidatos[0].color, d.contienda.candidatos[1].color);
  assert.equal(d.contienda.cierre, "2026-12-15");
  assert.equal(d.estado, "fiesta");
});

test("armaDisputa: con menos de dos candidatos con votos no hay disputa", () => {
  const trend = tendencia("solo", [["a", 3]]);
  assert.equal(armaDisputa({ trend, filas: [fila("a", 3), fila("b", 0)], history: { season: 1, changes: [] } }, AHORA, () => "#ffb52e", PALETA), null);
});

test("el escenario dibuja una disputa armada sin romperse, en las tres calidades", () => {
  const trend = tendencia("antojitos", [["tamal", 30], ["elote", 28]]);
  const d = armaDisputa({ trend, filas: [fila("tamal", 30), fila("elote", 28)], history: { season: 1, changes: [] } }, AHORA, () => "#ffb52e", PALETA);
  assert.ok(d);
  const llamadas: string[] = [];
  // Un lienzo de mentira: anota lo que se le pide y no dibuja nada.
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(objeto, nombre: string) {
      if (nombre in objeto) return objeto[nombre];
      if (nombre === "measureText") return () => ({ width: 10 });
      if (nombre.startsWith("create")) return () => ({ addColorStop() {} });
      return (...args: unknown[]) => { llamadas.push(nombre); return args; };
    },
    set(objeto, nombre: string, valor) { objeto[nombre] = valor; return true; },
  });
  const rotulos = Teatro.rotulosDe(d.contienda, { localidad: "en-US", lienzo: { hoy: "Today", hace: (n: number) => `${n} days ago` } });
  assert.equal(rotulos.dias.length, 8);
  for (const calidad of ["completa", "ligera", "quieta"]) {
    const plan = Teatro.plan(calidad, d.contienda);
    for (const t of [0, 2, 5, 7.3, plan.fin]) Teatro.dibuja(ctx, t, 800, 300, { calidad, contienda: d.contienda, rotulos });
  }
  assert.ok(llamadas.includes("fillRect"));
});

test("la página de prueba: la contienda de muestra hace fiesta y su versión tranquila no", () => {
  const fiesta = disputaDeMuestra(Teatro.CONTIENDA);
  assert.equal(fiesta.estado, "fiesta");
  assert.equal(fiesta.contienda.candidatos.length, 5);
  const calma = disputaDeMuestra(contiendaTranquila(Teatro.CONTIENDA));
  assert.equal(calma.estado, "calma");
  assert.equal(calma.cambios, 0);
  assert.equal(calma.lider.id, fiesta.lider.id);
});

test("la disputa de ejemplo de la portada: dos rivales a muy pocos votos y el tercero un poco más lejos", () => {
  const d = disputaDeEjemplo({ cierre: "2026-12-18" });
  assert.equal(d.ejemplo, true);
  assert.equal(d.estado, "fiesta");
  assert.equal(d.lider.id, "coffee");
  assert.equal(d.retador.id, "tea");
  assert.ok(d.margen > 0 && d.margen <= 5, `margen ${d.margen}`);
  assert.ok(d.cambios >= 3, `cambios ${d.cambios}`);
  const finales = d.contienda.candidatos.map((c) => c.serie[c.serie.length - 1]).sort((a, b) => b - a);
  const distanciaAlTercero = finales[1] - finales[2];
  assert.ok(distanciaAlTercero > 10 * d.margen && distanciaAlTercero < 0.15 * finales[0], `tercero a ${distanciaAlTercero}`);
  assert.equal(d.community, "dev-craft");
  assert.equal(d.ranking, "programmers-drink");
  for (const c of d.contienda.candidatos) assert.equal(c.serie.length, CRITERIO_DE_FIESTA.dias + 1);
});

test("la disputa de ejemplo toma el título y los nombres del idioma de la página", () => {
  const d = disputaDeEjemplo({ cierre: "2026-12-18", titulo: "¿Cuál es la bebida oficial?", nombres: new Map([["coffee", "Café"], ["tea", "Té"]]) });
  assert.equal(d.contienda.ranking, "¿Cuál es la bebida oficial?");
  assert.equal(d.lider.nombre, "Café");
  assert.equal(d.retador.nombre, "Té");
  assert.equal(d.contienda.candidatos[2].nombre, "Hot chocolate");
  assert.equal(EJEMPLO_DE_PORTADA.candidatos[0].nombre, "Coffee");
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

test("el escenario dibuja la disputa de ejemplo con los emblemas de café y té", () => {
  const d = disputaDeEjemplo({ cierre: "2026-12-18" });
  assert.notEqual(Teatro.emblemaDe(d.contienda.candidatos[0]), Teatro.emblemaDe(d.contienda.candidatos[1]));
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(objeto, nombre: string) {
      if (nombre in objeto) return objeto[nombre];
      if (nombre === "measureText") return () => ({ width: 10 });
      if (nombre.startsWith("create")) return () => ({ addColorStop() {} });
      return () => undefined;
    },
    set(objeto, nombre: string, valor) { objeto[nombre] = valor; return true; },
  });
  const plan = Teatro.plan("completa", d.contienda);
  for (const t of [0, 2, 5, 7.3, plan.fin]) Teatro.dibuja(ctx, t, 1000, 520, { calidad: "completa", contienda: d.contienda, plan });
});

test("la tabla para la cinta: todos los del ranking, del primero al último, también sin votos", () => {
  const e = disputaDeEjemplo({ cierre: "2026-12-23", nombres: new Map([["tea", "Té"]]) });
  assert.deepEqual(e.tabla.map((p) => [p.id, p.votos]), [["coffee", 1583], ["tea", 1579], ["hot-chocolate", 1448], ["mate", 850], ["water", 569]]);
  assert.equal(e.tabla[1].nombre, "Té");
  assert.equal(e.tabla[0].votos - e.tabla[1].votos, e.margen, "la cinta y el escenario cuentan lo mismo");
});
