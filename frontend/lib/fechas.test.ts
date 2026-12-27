// Pruebas de cómo se escriben las fechas: la hora oficial es UTC y al lado,
// cuando hace falta, la de quien visita.
import { test } from "node:test";
import assert from "node:assert/strict";
import { equivalenciaLocal, escribirDia, fechaOficial, tieneHora, zonaValida } from "./fechas.ts";
import { DICCIONARIOS, IDIOMAS } from "./i18n/index.ts";

const ES = DICCIONARIOS.es;
const INICIO_T2 = "2027-03-01T00:00:00Z";

test("el día se escribe en UTC aunque en otra zona sea la víspera", () => {
  assert.equal(escribirDia(INICIO_T2, "es-MX"), "1 de marzo de 2027");
  assert.equal(escribirDia(INICIO_T2, "es-MX", "America/Mexico_City"), "28 de febrero de 2027");
});

test("la fecha oficial lleva la etiqueta UTC en los seis idiomas", () => {
  for (const { codigo } of IDIOMAS) {
    const texto = fechaOficial(INICIO_T2, DICCIONARIOS[codigo]);
    assert.match(texto, /UTC/, codigo);
    assert.match(texto, /1/, codigo);
    assert.doesNotMatch(texto, /28/, `${codigo}: ${texto}`);
    // Con la zona de quien visita, la equivalencia va al lado y sí dice el 28.
    const conZona = fechaOficial(INICIO_T2, DICCIONARIOS[codigo], { zona: "America/Mexico_City" });
    assert.ok(conZona.startsWith(texto.replace(/[)）]$/, "")), `${codigo}: ${conZona}`);
    assert.match(conZona, /28/, `${codigo}: ${conZona}`);
  }
});

test("en el servidor (sin zona) se escribe solo la fecha UTC", () => {
  assert.equal(fechaOficial(INICIO_T2, ES), "1 de marzo de 2027 (UTC)");
  assert.equal(fechaOficial(INICIO_T2, ES, { zona: null }), "1 de marzo de 2027 (UTC)");
  // Una zona que el navegador no conoce cuenta como ninguna.
  assert.equal(fechaOficial(INICIO_T2, ES, { zona: "Marte/Olimpo" }), "1 de marzo de 2027 (UTC)");
});

test("la equivalencia local solo aparece cuando dice algo nuevo", () => {
  // Otro día en su zona: se dice.
  // (La hora sale con las reglas del idioma: en es-MX, "6:00 p.m.".)
  assert.match(
    fechaOficial(INICIO_T2, ES, { zona: "America/Mexico_City" }),
    /^1 de marzo de 2027 \(UTC; en tu hora: 28 de febrero de 2027\D+6:00\s?p\.\s?m\.\)$/,
  );
  // El mismo día y sin hora: no hace falta.
  assert.equal(fechaOficial(INICIO_T2, ES, { zona: "Europe/Madrid" }), "1 de marzo de 2027 (UTC)");
  // Una zona que va igual que UTC: nunca.
  assert.match(fechaOficial("2027-03-01T15:30:00Z", ES, { zona: "Europe/London" }), /^1 de marzo de 2027\D+3:30\s?p\.\s?m\. \(UTC\)$/);
  assert.equal(equivalenciaLocal(INICIO_T2, "es-MX", "UTC", true), null);
  // Con hora, se dice aunque sea el mismo día.
  assert.match(
    fechaOficial("2027-03-01T15:30:00Z", ES, { zona: "Europe/Madrid" }),
    /^1 de marzo de 2027\D+3:30\s?p\.\s?m\. \(UTC; en tu hora: 1 de marzo de 2027\D+4:30\s?p\.\s?m\.\)$/,
  );
});

test("la hora se escribe si no es medianoche UTC, o si se pide", () => {
  assert.equal(tieneHora(INICIO_T2), false);
  assert.equal(tieneHora("2027-01-04T12:00:00Z"), true);
  assert.match(fechaOficial(INICIO_T2, ES, { hora: true }), /^1 de marzo de 2027\D+12:00\s?a\.\s?m\. \(UTC\)$/);
  assert.equal(fechaOficial("2027-01-04T12:00:00Z", ES, { hora: false }), "4 de enero de 2027 (UTC)");
  assert.match(fechaOficial("2027-01-04T12:00:00Z", ES, { estilo: "corto" }), /^4 ene 2027\D+12:00\s?p\.\s?m\. \(UTC\)$/);
  assert.equal(fechaOficial(INICIO_T2, DICCIONARIOS.en), "March 1, 2027 (UTC)");
});

test("las zonas se reconocen antes de usarlas", () => {
  assert.equal(zonaValida("America/Mexico_City"), true);
  assert.equal(zonaValida("Marte/Olimpo"), false);
  assert.equal(zonaValida(""), false);
  assert.equal(zonaValida(null), false);
});

test("la hora se escribe con espacios comunes, igual en el servidor y en cualquier navegador", () => {
  for (const t of Object.values(DICCIONARIOS)) {
    assert.doesNotMatch(fechaOficial(INICIO_T2, t, { zona: "America/Mexico_City", hora: true, estilo: "corto" }), /[\u00a0\u202f]/);
  }
});
