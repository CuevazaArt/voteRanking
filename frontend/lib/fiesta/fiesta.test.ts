// Las fiestas por dentro (docs/VOTO_Y_FIESTA.md, sección 8): que de verdad
// sean diez veces más grandes, que cada una supere a la anterior, que no
// parpadeen de más y que aflojen en un equipo modesto.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { AJUSTES_DE_FIESTA, NIVELES, nivelInicial, pulso, VENTANA_DE_CUADROS } from "./ajustes.ts";
import { leerCalidad } from "./calidad.ts";
import { FIESTAS } from "./hitos.ts";
import { VOCES_CONOCIDAS } from "./musica.ts";
import { arma, DESTELLO_GRANDE, destellosEnUnSegundo, espaciaDestellos, maximoEnVuelo, piezasEnTotal, piezasEnVuelo, POR_PIEZA, vuelo } from "./rafagas.ts";
import { aligera, ANTES, guionDeDespedida, guionDeFirma, guionDelApoyo, guionDelCierre, guionDelVoto, type Guion } from "./voto.ts";

const DEL_VOTO: [string, Guion, { piezas: number; dura: number }][] = [
  ...[0, 1, 2, 3, 4, 5, 6, 9].map((f) => [`voto ${f}`, guionDelVoto(f), ANTES.voto(f)] as [string, Guion, { piezas: number; dura: number }]),
  ...[1, 3, 6].map((f) => [`firma ${f}`, guionDeFirma(f), ANTES.firma(f)] as [string, Guion, { piezas: number; dura: number }]),
  ...[1, 3, 5].map((f) => [`apoyo ${f}`, guionDelApoyo(f), ANTES.apoyo(f)] as [string, Guion, { piezas: number; dura: number }]),
  ["despedida", guionDeDespedida(), ANTES.despedida],
];
const HITOS = FIESTAS.map((f) => ({ ...f, fiesta: f.arma({ rotulo: "votes" }) }));

test("las fiestas del voto traen al menos diez veces más piezas y duran más", () => {
  for (const [nombre, g, antes] of DEL_VOTO) {
    assert.ok(piezasEnTotal(g.rafagas) >= antes.piezas * 10, `${nombre}: ${piezasEnTotal(g.rafagas)} piezas, antes ${antes.piezas}`);
    assert.ok(g.dura > antes.dura, `${nombre}: ${g.dura} s, antes ${antes.dura}`);
    assert.ok(g.dura <= 10, `${nombre} no se hace eterna`);
  }
});

test("las siete fiestas por hitos traen al menos diez veces más piezas y duran más", () => {
  assert.deepEqual(HITOS.map((f) => f.n), [1, 2, 3, 4, 5, 6, 7]);
  for (const { clave, antes, fiesta } of HITOS) {
    assert.ok(piezasEnTotal(fiesta.rafagas) >= antes.piezas * 10, `${clave}: ${piezasEnTotal(fiesta.rafagas)}`);
    assert.ok(fiesta.dur > antes.dura, `${clave} dura ${fiesta.dur}`);
    assert.ok(fiesta.postal > 0 && fiesta.postal < fiesta.dur);
  }
});

test("cada fiesta supera a la anterior, y la gran piñata es la máxima", () => {
  const llenas = HITOS.map((f) => maximoEnVuelo(arma(f.fiesta.rafagas)));
  const totales = HITOS.map((f) => piezasEnTotal(f.fiesta.rafagas));
  for (let i = 1; i < HITOS.length; i++) {
    assert.ok(llenas[i] > llenas[i - 1], `${HITOS[i].clave}: ${llenas[i]} a la vez, la anterior ${llenas[i - 1]}`);
    assert.ok(totales[i] > totales[i - 1], `${HITOS[i].clave}: ${totales[i]} en total, la anterior ${totales[i - 1]}`);
  }
  assert.equal(HITOS.at(-1)?.maxima, true);
  const votos = [1, 2, 3, 4, 5, 6].map((f) => piezasEnTotal(guionDelVoto(f).rafagas));
  assert.deepEqual(votos, [...votos].sort((a, b) => a - b), "más peso, más fiesta");
  assert.ok(piezasEnTotal(guionDelCierre().rafagas) > votos[5], "el cierre de la temporada supera al voto más grande");
});

test("nunca más de tres destellos grandes en un segundo", () => {
  const tope = AJUSTES_DE_FIESTA.destellosPorSegundo;
  assert.ok(tope <= 3, "WCAG 2.3.1");
  for (const { clave, fiesta } of HITOS) {
    const n = destellosEnUnSegundo(fiesta.rafagas, DESTELLO_GRANDE);
    assert.ok(n <= tope, `${clave}: ${n}`);
  }
  for (const [nombre, g] of [...DEL_VOTO, ["cierre", guionDelCierre()] as const]) {
    const n = destellosEnUnSegundo(g.rafagas, DESTELLO_GRANDE);
    assert.ok(n <= tope, `${nombre}: ${n}`);
  }
});

test("dos destellos grandes pegados se separan: se queda el mayor", () => {
  const f = (t0: number, r: number) => ({ clase: "fulgor", n: 1, t0, x: 0.5, y: 0.5, v: 0, vida: 0.4, tam: [r, r], colores: ["#fff"] }) as const;
  const r = espaciaDestellos([f(1, 300), f(1.1, 400), f(1.2, 100), f(2, 300)]);
  assert.deepEqual(r.map((x) => x.tam[1] >= DESTELLO_GRANDE), [false, true, false, true]);
  assert.equal(r[2].tam[1], 100, "los chicos no se tocan");
});

test("la versión ligera queda en un décimo, sin luces ni truenos, y no se alarga", () => {
  for (const g of [guionDelVoto(1), guionDelVoto(6), guionDelCierre()]) {
    const l = aligera(g, AJUSTES_DE_FIESTA.ligera);
    assert.ok(piezasEnTotal(l.rafagas) < piezasEnTotal(g.rafagas) / 8);
    assert.ok(l.rafagas.every((r) => !["chispa", "fulgor", "anillo", "humo"].includes(r.clase)));
    assert.deepEqual(l.truenos, []);
    assert.ok(l.dura <= 4);
  }
});

test("los momentos para el avatar, el premio y el Ribbon caen en orden y dentro de la fiesta", () => {
  for (const g of [guionDelVoto(1), guionDelVoto(6), guionDelCierre()]) {
    const { avatar, premio, ribbon } = g.momentos;
    assert.ok(0 < avatar && avatar < premio && premio < ribbon && ribbon <= g.dura);
  }
});

test("todas las piezas tienen números de verdad y nacen dentro de la fiesta", () => {
  for (const { clave, fiesta } of HITOS) {
    const e = arma(fiesta.rafagas, 3);
    assert.ok(e.datos.every(Number.isFinite), clave);
    assert.equal(e.datos.length % POR_PIEZA, 0);
    assert.ok(fiesta.rafagas.every((r) => r.t0 >= 0 && r.t0 < fiesta.dur), `${clave}: una ráfaga nace tarde`);
  }
});

test("la misma semilla da la misma fiesta, y sin prisa todo termina", () => {
  const g = guionDelVoto(2);
  assert.deepEqual(arma(g.rafagas, 5).datos, arma(g.rafagas, 5).datos);
  assert.notDeepEqual(arma(g.rafagas, 5).datos, arma(g.rafagas, 6).datos);
  const e = arma(g.rafagas, 5);
  assert.equal(piezasEnVuelo(e, e.dura + 0.01), 0);
});

test("el vuelo empieza en su sitio y la caída se estabiliza", () => {
  assert.deepEqual(vuelo(300, -900, 1400, 1.8, 0), [0, 0]);
  const [, a] = vuelo(0, 0, 1400, 2, 9);
  const [, b] = vuelo(0, 0, 1400, 2, 10);
  assert.ok(Math.abs(b - a - 700) < 1, "g / k unidades por segundo");
});

test("la fiesta afloja sola cuando el equipo no puede, y no se asusta por un tropiezo", () => {
  const corre = (ms: (i: number) => number, inicial: 0 | 1 | 2 = 0, cuadros = 60) => {
    const p = pulso(inicial);
    for (let i = 0; i < cuadros; i++) p.cuadro(ms(i));
    return p.nivel;
  };
  assert.equal(corre(() => 16.7), 0);
  assert.equal(corre((i) => (i % 9 === 5 ? 120 : 16.7)), 0, "un tropiezo suelto");
  assert.equal(corre(() => 33, 0, 3 + VENTANA_DE_CUADROS), 1);
  assert.equal(corre(() => 33), 2);
  assert.equal(corre(() => 70, 0, 3 + VENTANA_DE_CUADROS), 2, "muy lento baja dos de una vez");
  assert.equal(corre(() => 8, 2), 2, "a media fiesta no sube");
  assert.equal(corre(() => 33, 2), 2, "la mínima es solo para quien va muy lento");
  assert.equal(corre(() => 70), 3);
});

test("un equipo modesto empieza con menos, y con menos piezas cada una crece", () => {
  assert.equal(nivelInicial({}), 0);
  assert.equal(nivelInicial({ nucleos: 8, memoria: 8 }), 0);
  assert.equal(nivelInicial({ nucleos: 4, memoria: 2 }), 1);
  assert.equal(nivelInicial({ nucleos: 2, memoria: 4 }), 2);
  for (let i = 1; i < NIVELES.length; i++) {
    assert.ok(NIVELES[i].parte < NIVELES[i - 1].parte && NIVELES[i].tamano > NIVELES[i - 1].tamano);
    assert.ok(NIVELES[i].puntos <= NIVELES[i - 1].puntos);
  }
});

test("la música de los hitos usa voces que existen y cabe en su fiesta", () => {
  for (const { clave, fiesta } of HITOS) {
    assert.ok(fiesta.P.notas.length > 5, clave);
    for (const n of fiesta.P.notas) {
      assert.ok(VOCES_CONOCIDAS.includes(n.voz), `${clave}: voz ${n.voz}`);
      assert.ok(n.at >= 0 && n.at < fiesta.dur && n.gan > 0 && n.gan < 1, `${clave}: ${JSON.stringify(n)}`);
    }
  }
});

test("los números de la página de prueba son los de las fichas", () => {
  const pagina = readFileSync(new URL("../../components/Fiestas.tsx", import.meta.url), "utf8");
  const dichos = [...pagina.matchAll(/clave: "(\w+)", votos: ([\d_]+)/g)].map((m) => [m[1], Number(m[2].replaceAll("_", ""))]);
  assert.deepEqual(dichos, FIESTAS.map((f) => [f.clave, f.votos]));
});

test("una calidad guardada que no existe cuenta como sin elección", () => {
  assert.equal(leerCalidad("ligera"), "ligera");
  assert.equal(leerCalidad("enorme"), null);
  assert.equal(leerCalidad(null), null);
});
