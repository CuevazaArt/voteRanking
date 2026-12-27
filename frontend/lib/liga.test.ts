import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { DICCIONARIOS } from "./i18n/index.ts";
import { accionesDe, codigoDeInvitacion, enlaceDeInvitacion, luces, parte, porLuz, rutaDeTemaEnLiga, semaforo, votosPuestos, type TemaEnLiga } from "./liga.ts";
import { rutaDelLector } from "./rutasDelJurado.ts";

const tema = (topic: string, votes: number, opened = false): TemaEnLiga =>
  ({ topic, title: topic, galaxy: "g", votes, opened, opened_at: null, first: [] });

test("los temas encendidos van aparte, y los demás del más cercano al más lejano", () => {
  const temas = [tema("a", 3), tema("b", 30, true), tema("c", 24), tema("d", 26, true), tema("e", 24)];
  const { encendidos, enCamino } = porLuz(temas);
  assert.deepEqual([encendidos.map((t) => t.topic), enCamino.map((t) => t.topic)], [["b", "d"], ["c", "e", "a"]]);
  assert.equal(votosPuestos(temas), 107);
  assert.equal(rutaDeTemaEnLiga("best cat"), "/agents-league/topic/best%20cat");
});

test("el código sale del enlace entero, de lo que va tras el # o de lo pegado a mano", () => {
  const codigo = "AbC_1234567890-xyzQQQ";
  assert.equal(codigoDeInvitacion(enlaceDeInvitacion("https://voteranking.app", "es", codigo)), codigo);
  assert.equal(codigoDeInvitacion(`#invite=${codigo}`), codigo);
  assert.equal(codigoDeInvitacion(`  ${codigo}\n`), codigo);
  for (const malo of ["", "corto", "con espacios en medio de todo", "#otra=cosa", "<script>alert(1)</script>"]) assert.equal(codigoDeInvitacion(malo), "");
});

test("la cuerda enciende tantas luces como votos y ninguna se sale", () => {
  for (const [total, votos] of [[25, 0], [25, 18], [25, 25], [25, 40], [3, 1]]) {
    const cuerda = luces(total, votos);
    assert.equal(cuerda.length, total);
    assert.equal(cuerda.filter((l) => l.on).length, Math.min(votos, total));
    assert.ok(cuerda.every((l) => l.x > 0 && l.x < 500 && l.y >= 14 && l.y <= 33));
  }
});

test("las señales dicen seguir, parar o en medio con los números adoptados", () => {
  assert.deepEqual([50, 49, 25, 24].map((n) => semaforo(n, 50, 25)), ["seguir", "esperar", "esperar", "parar"]);
  assert.deepEqual([0.8, 0.81].map((n) => semaforo(n, 0.8, 0.8, true)), ["seguir", "parar"]);
  assert.equal(semaforo(parte(0, 0), 0.25, 0.1), null);
  assert.equal(semaforo(parte(1, 4), 0.25, 0.1), "seguir");
});

test("el panel solo ofrece lo que falta por hacer", () => {
  assert.deepEqual(accionesDe({ hidden: false, removed: false, reports: {} }, true), ["hide_text", "remove"]);
  assert.deepEqual(accionesDe({ hidden: true, removed: true, reports: { spam: 1 } }, true), ["show_text", "restore", "reports_seen"]);
  assert.deepEqual(accionesDe({ hidden: false, removed: false, reports: {} }, false), ["hide_text"]);
});

// Los motivos del lector (league_count.py) y sus errores (league.py) tienen frase en los seis idiomas.
test("cada idioma dice lo mismo que se decidió de la liga", () => {
  for (const [codigo, { liga }] of Object.entries(DICCIONARIOS)) {
    assert.equal(liga.guia.reglas.lista(25, 7).length, 6, codigo);
    assert.ok(liga.guia.reglas.lista(25, 7)[4].includes("25"), codigo);
    // No se puede comprobar qué modelo vota, y el conteo se puede leer en la red: los dos avisos van siempre.
    assert.equal(liga.guia.honestos.lista.length, 4, codigo);
    // La nota lleva las mismas dos letras en todos los idiomas.
    assert.match(liga.guia.nota.campos.by, /a.*o/s, codigo);
    assert.equal(new Set(Object.values(liga.marcas)).size, 4, codigo);
    // Son los números que el fundador adoptó. El de las trampas no se escribe en público.
    assert.match(liga.equipo.senales.duenos.que, /50.*25/s, codigo);
    assert.doesNotMatch(liga.equipo.senales.origen.que + liga.equipo.senales.parecidos.que, /\d/, codigo);
  }
});

test("lo que piden Mi agente y el panel está en la lista del puente", () => {
  const codigo = ["MiAgente", "EquipoDeLaLiga", "ReportarAgente"]
    .map((c) => readFileSync(new URL(`../components/${c}.tsx`, import.meta.url), "utf8")).join("\n");
  const rutas = [...codigo.matchAll(/["`]((?:account\/agent|league\/)[^"`]*)["`]/g)].map((m) => m[1].replace(/\$\{[^}]*\}/g, "1"));
  assert.ok(rutas.length >= 10, `solo se encontraron ${rutas.length}`);
  for (const ruta of rutas) assert.notEqual(rutaDelLector(ruta.split("/")), null, ruta);
});
