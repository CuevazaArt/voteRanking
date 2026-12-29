// Las gráficas en el celular: los nombres van enteros y caben, en los seis idiomas.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  anchoDeTexto, barrasConNombreArriba, enRenglones, esAngosta, filasDeLeyenda, LETRA, leyendaAngosta, radarAngosto, topeDePorcentaje,
} from "./graficas.ts";
import { pintados } from "./pruebas/pintados.ts";

/** Una tarjeta en un teléfono de 320, de 390 y de 430 pixeles. */
const ANCHOS = [286, 356, 396];
// Los más largos del catálogo en cada idioma.
const NOMBRES = [
  "Deleting it all and starting over", "Guardar la llave en una captura de pantalla", "Den Schlüssel als Screenshot aufbewahren",
  "「自分の鍵でなければ、自分のコインではない」", "하나 차이 오류(off-by-one)", "Pagar mais de taxa do que o valor enviado",
];
const EJES = [
  ["Main", "Execution speed", "Readability", "Elegance", "Dread"], ["General", "Velocidad de ejecución", "Legibilidad", "Elegancia", "Temor"],
  ["Gesamt", "Ausführungsgeschwindigkeit", "Lesbarkeit", "Eleganz", "Schrecken"], ["総合", "実行速度", "読みやすさ", "エレガントさ", "恐ろしさ"],
];
const sinCortes = (s: string) => s.replace(/[\s-]/g, "");

test("un nombre se parte en renglones que caben y no pierde ni una letra", () => {
  for (const nombre of [...NOMBRES, ...EJES.flat()]) for (const ancho of [90, 120, 270, 340]) {
    const renglones = enRenglones(nombre, ancho, LETRA.nombre);
    assert.equal(sinCortes(renglones.join("")), sinCortes(nombre), nombre);
    // Un signo de cierre se queda con su palabra aunque asome un poco.
    for (const r of renglones) assert.ok(anchoDeTexto(r, LETRA.nombre) <= ancho + LETRA.nombre * 2, `"${r}" no cabe en ${ancho}`);
  }
});

test("un nombre se corta donde se lee bien", () => {
  assert.deepEqual(enRenglones("Who is the greatest driver of all time?", 200, 14), ["Who is the greatest driver of", "all time?"]);
  assert.deepEqual(enRenglones("오류(off-by-one)", 75, 14), ["오류(off-", "by-one)"]);
  assert.equal(enRenglones("Ausführungsgeschwindigkeit", 118, 14)[0].slice(-1), "-");
  assert.deepEqual(enRenglones("", 100, 14), []);
});

test("la leyenda aparta alto para todos sus renglones, y con demasiados se hojea", () => {
  for (const ancho of ANCHOS) {
    const { alto, leyenda } = leyendaAngosta(NOMBRES.slice(0, 3), ancho, "#fff");
    const filas = filasDeLeyenda(NOMBRES.slice(0, 3).map(leyenda.formatter), ancho - 16);
    assert.ok(filas.length >= 2 && !("type" in leyenda), "tres nombres se ven todos a la vez");
    assert.ok(alto >= filas.reduce((n, r) => n + r * 18, 0) + (filas.length - 1) * 14);
  }
  const muchos = Array.from({ length: 70 }, (_, i) => `Candidate number ${i}`);
  const { alto, leyenda } = leyendaAngosta(muchos, 356, "#fff");
  assert.equal((leyenda as { type?: string }).type, "scroll");
  assert.ok(alto < 200, "la leyenda no se come la gráfica");
});

test("la barra y su nombre no se pisan, ni con la fila de arriba", () => {
  for (const ancho of ANCHOS) {
    const { barra, fila, datos, letrero } = barrasConNombreArriba(NOMBRES, ancho);
    const altos = datos.map((d) => d.split("\n").length * letrero.lineHeight);
    assert.ok(letrero.padding[2] >= barra / 2, "el nombre empieza arriba de la barra");
    assert.ok(Math.max(...altos) + letrero.padding[2] <= fila / 2 + 1, "y termina dentro de su fila");
  }
});

test("el radar pinta enteros los nombres de sus puntas, dentro del dibujo y sin encimarse", () => {
  for (const ancho of ANCHOS) for (const nombres of EJES) for (const n of [3, 4, 5]) {
    const ejes = nombres.slice(0, n);
    const { inicio, radio, renglon, letreros, centro, alto } = radarAngosto(ejes, ancho);
    assert.ok(radio * 2 > ancho * 0.7, `el radar de ${n} ejes usa el ancho: ${radio} en ${ancho}`);
    const textos = pintados({
      radar: {
        radius: radio, center: ["50%", centro], startAngle: inicio, splitNumber: 3, axisNameGap: 0,
        indicator: letreros.map(({ texto, ...sitio }, i) => ({
          name: texto, max: 60, nameTextStyle: { fontSize: LETRA.nombre, lineHeight: renglon, ...sitio },
          ...(i === 0 && { axisLabel: { show: true, showMinLabel: false, fontSize: 12, formatter: "{value}%" } }),
        })),
      },
      series: [{ type: "radar", data: [{ value: ejes.map(() => 30) }] }],
    }, ancho, alto);
    const caso = `${ejes.join(", ")} en ${ancho}`;
    assert.equal(sinCortes(textos.filter(([s]) => !s.endsWith("%")).map(([s]) => s).join("")), sinCortes(ejes.join("")), caso);
    for (const [s, izquierda, derecha, y] of textos) {
      assert.ok(izquierda >= 0 && derecha <= ancho && y >= 8 && y <= alto - 6, `"${s}" se sale: ${caso}`);
    }
    for (const [i, a] of textos.entries()) for (const b of textos.slice(i + 1)) {
      assert.ok(a[2] <= b[1] || b[2] <= a[1] || Math.abs(a[3] - b[3]) >= 11, `"${a[0]}" y "${b[0]}" se enciman: ${caso}`);
    }
  }
});

test("la escala de porcentajes cubre lo más alto sin pasar de 100", () => {
  assert.deepEqual([[], [12], [41, 3], [60], [97], [100]].map(topeDePorcentaje), [40, 40, 60, 60, 100, 100]);
});

test("el acomodo del celular no toca a la computadora", () => {
  assert.deepEqual([356, 520, 521, 1068].map(esAngosta), [true, true, false, false]);
});
