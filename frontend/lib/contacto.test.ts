// Pruebas del formulario de contacto (docs/CONTACTO.md). Corren con
// `npm test` (node --test), sin dependencias.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BORRADOR_VACIO, boletoVencido, campoDelCodigo, CONTACT_CODES, correoValido, cuerpoDelEnvio, detalle,
  detalleQueFalta, enlaceDeRespuesta, esperaDelBoleto, ESTADOS, FOLIO, LIMITES, limpiar, MOTIVOS, revisar,
  fechaDelRecibo, visitante, type Borrador,
} from "./contacto.ts";
import { DICCIONARIOS, IDIOMAS } from "./i18n/index.ts";

const BUENO: Borrador = {
  motivo: "support",
  nombre: "Ana Pérez",
  correo: "ana@example.org",
  contenido: "",
  mensaje: "La página del ranking de memes no carga las gráficas en mi teléfono.",
  confirmo: true,
};

test("un mensaje completo pasa la revisión", () => {
  assert.equal(revisar(BUENO), null);
  assert.equal(revisar({ ...BUENO, motivo: "takedown", contenido: "Ranking de memes, candidato 3" }), null);
});

test("la revisión dice lo primero que falta, de arriba abajo, con el código del servidor", () => {
  assert.deepEqual(revisar(BORRADOR_VACIO), { campo: "motivo", code: "bad_reason" });
  assert.deepEqual(revisar({ ...BUENO, nombre: " A " }), { campo: "nombre", code: "bad_name" });
  assert.deepEqual(revisar({ ...BUENO, nombre: "x".repeat(81) }), { campo: "nombre", code: "bad_name" });
  assert.deepEqual(revisar({ ...BUENO, correo: "ana@example" }), { campo: "correo", code: "bad_email" });
  assert.deepEqual(revisar({ ...BUENO, motivo: "takedown" }), { campo: "contenido", code: "bad_content" });
  assert.deepEqual(revisar({ ...BUENO, mensaje: "No funciona." }), { campo: "mensaje", code: "too_short" });
  assert.deepEqual(revisar({ ...BUENO, mensaje: "x".repeat(4001) }), { campo: "mensaje", code: "too_long" });
  assert.deepEqual(revisar({ ...BUENO, confirmo: false }), { campo: "confirmo", code: "not_confirmed" });
  // Teclear lo mismo muchas veces no es detalle.
  assert.deepEqual(revisar({ ...BUENO, mensaje: "ja".repeat(40) }), { campo: "mensaje", code: "too_short" });
});

test("a quien administra no se le pide la casilla, y lo demás sí; el envío no dice que es una prueba", () => {
  const b = { ...BUENO, confirmo: false };
  assert.equal(revisar(b, true), null);
  assert.deepEqual(revisar({ ...b, mensaje: "No funciona." }, true), { campo: "mensaje", code: "too_short" });
  // Quién manda una prueba lo sabe el servidor por la sesión: en lo que se envía no va nada de eso.
  assert.deepEqual(Object.keys(cuerpoDelEnvio(b, "v1.boleto", "es")).sort(),
    ["body", "confirmed", "content_ref", "email", "lang", "name", "reason", "ticket", "website"]);
});

test("el contenido señalado solo se pide y solo se manda al pedir un retiro", () => {
  assert.equal(revisar({ ...BUENO, contenido: "" }), null);
  assert.equal(cuerpoDelEnvio({ ...BUENO, contenido: "algo que sobró" }, "b", "es").content_ref, "");
  assert.equal(
    cuerpoDelEnvio({ ...BUENO, motivo: "takedown", contenido: " /es/topic/memes " }, "b", "es").content_ref, "/es/topic/memes",
  );
});

test("el detalle cuenta caracteres sin espacios, y las escrituras densas valen más", () => {
  assert.equal(detalle("hola  mundo\n"), 9);
  assert.equal(detalle("こんにちは"), 12);
  assert.equal(detalle("안녕하세요"), 12);
  assert.equal(detalle("漢字"), 5);
  assert.equal(detalleQueFalta(""), LIMITES.detalle);
  assert.equal(detalleQueFalta(BUENO.mensaje), 0);
  // 16 caracteres japoneses distintos ya dicen lo que 40 letras.
  assert.equal(revisar({ ...BUENO, mensaje: "グラフが表示されません。助けてください" }), null);
});

test("el correo debe tener forma de correo", () => {
  for (const bien of ["a@b.co", " Ana@Example.ORG ", "uno.dos+tres@sub.dominio.mx"]) assert.ok(correoValido(bien), bien);
  for (const mal of ["", "ana", "ana@", "@b.co", "ana@b", "ana @b.co", "ana@b..co", "a@b.co@c.d", `${"x".repeat(65)}@b.co`]) {
    assert.ok(!correoValido(mal), mal);
  }
});

test("lo que se envía va limpio y lleva el boleto, el idioma y la trampa vacía", () => {
  const cuerpo = cuerpoDelEnvio({ ...BUENO, nombre: "  Ana\u0000 Pérez ", correo: " ANA@Example.org " }, "v1.1.a.b", "ja");
  assert.deepEqual(cuerpo, {
    ticket: "v1.1.a.b", reason: "support", name: "Ana Pérez", email: "ana@example.org", content_ref: "",
    body: BUENO.mensaje, confirmed: true, lang: "ja", website: "",
  });
  assert.equal(limpiar(" uno\ndos\u0007 "), "uno\ndos");
});

test("la página espera lo que el boleto pide antes de enviar", () => {
  assert.equal(esperaDelBoleto(1000, 8, 1000), 9200);
  assert.equal(esperaDelBoleto(1000, 8, 6000), 4200);
  assert.equal(esperaDelBoleto(1000, 8, 60_000), 0);
  assert.equal(esperaDelBoleto(1000, 8, 9000, 0), 0);
});

test("el boleto se renueva un poco antes de vencer", () => {
  const vence = "2026-12-15T06:00:00Z";
  assert.equal(boletoVencido(vence, Date.parse("2026-12-15T05:00:00Z")), false);
  assert.equal(boletoVencido(vence, Date.parse("2026-12-15T05:59:30Z")), true);
  assert.equal(boletoVencido(vence, Date.parse("2026-12-15T07:00:00Z")), true);
  assert.equal(boletoVencido("no es una fecha", 0), true);
});

test("cada rechazo de un campo señala su campo; los del envío entero, ninguno", () => {
  assert.equal(campoDelCodigo("bad_reason"), "motivo");
  assert.equal(campoDelCodigo("bad_name"), "nombre");
  assert.equal(campoDelCodigo("bad_email"), "correo");
  assert.equal(campoDelCodigo("bad_content"), "contenido");
  assert.equal(campoDelCodigo("too_short"), "mensaje");
  assert.equal(campoDelCodigo("too_long"), "mensaje");
  assert.equal(campoDelCodigo("not_confirmed"), "confirmo");
  for (const code of ["rate_limited", "duplicate", "bad_ticket", "too_fast", "trap", "offline", "otro"]) {
    assert.equal(campoDelCodigo(code), null, code);
  }
});

test("el folio tiene la forma que da el servidor", () => {
  assert.match("VR-7K2M-9QXD", FOLIO);
  for (const mal of ["VR-7K2M-9QX", "vr-7K2M-9QXD", "VR-7I2M-9QXD", "VR-7K2M-9OXD", "VR-7K2M9QXD"]) {
    assert.doesNotMatch(mal, FOLIO);
  }
});

test("el visitante sale de las cabeceras del servidor de la web", () => {
  const cabeceras = (c: Record<string, string>) => ({ get: (n: string) => c[n] ?? null });
  assert.equal(visitante(cabeceras({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" })), "203.0.113.7");
  assert.equal(visitante(cabeceras({ "x-forwarded-for": " 198.51.100.1 , 10.0.0.1" })), "198.51.100.1");
  assert.equal(visitante(cabeceras({})), "");
  assert.equal(visitante(cabeceras({ "x-real-ip": "9".repeat(200) })).length, 64);
});

test("el enlace para responder lleva el correo y el folio, sin romper la dirección", () => {
  assert.equal(
    enlaceDeRespuesta({ email: "ana@example.org", folio: "VR-7K2M-9QXD" }),
    "mailto:ana@example.org?subject=voteRanking%20VR-7K2M-9QXD",
  );
  // Un correo no puede colar más campos en el enlace.
  assert.equal(
    enlaceDeRespuesta({ email: "a?cc=x@example.org", folio: "VR-7K2M-9QXD" }),
    "mailto:a%3Fcc%3Dx@example.org?subject=voteRanking%20VR-7K2M-9QXD",
  );
});

for (const { codigo } of IDIOMAS) {
  test(`${codigo}: el formulario de contacto tiene frase para cada motivo, estado y rechazo`, () => {
    const t = DICCIONARIOS[codigo].contacto;
    const errores: Record<string, string> = t.errores;
    for (const code of CONTACT_CODES) assert.ok(errores[code], code);
    for (const motivo of MOTIVOS) {
      assert.ok(t.formulario.motivos[motivo], motivo);
      assert.ok(t.formulario.ayudas[motivo], motivo);
    }
    for (const estado of ESTADOS) {
      assert.ok(t.bandeja.estados[estado], estado);
      assert.ok(t.bandeja.filtros[estado], estado);
      assert.ok(t.bandeja.acciones[estado], estado);
    }
    // Ningún texto promete un plazo de respuesta.
    for (const texto of [t.recibo.sigue, t.recibo.guarda, t.pagina.entrada, t.pagina.descripcion]) {
      assert.doesNotMatch(texto, /\d+\s*(h|hora|hour|día|day|Tag|Stunde|時間|日|시간|일)/iu, texto);
    }
  });
}

test("la fecha del recibo no acaba en punto, para no doblar el de la frase", () => {
  for (const { codigo } of IDIOMAS) {
    for (const zona of [null, "America/Chicago"]) {
      const fecha = fechaDelRecibo("2026-12-15T04:38:00Z", DICCIONARIOS[codigo], zona);
      assert.ok(fecha.length > 8, codigo);
      assert.match(fecha, /UTC/, `${codigo}: ${fecha}`);
      assert.doesNotMatch(fecha, /\.$/, `${codigo}: ${fecha}`);
      assert.doesNotMatch(DICCIONARIOS[codigo].contacto.recibo.recibidoEl(fecha), /\.\./, codigo);
    }
  }
});

test("el recibo lleva la hora oficial (UTC) y al lado la de quien escribió", () => {
  const es = DICCIONARIOS.es;
  assert.match(fechaDelRecibo("2026-12-15T04:38:00Z", es), /^15 de diciembre de 2026.*4:38.*\(UTC\)$/);
  assert.match(
    fechaDelRecibo("2026-12-15T04:38:00Z", es, "America/Chicago"),
    /^15 de diciembre de 2026.*4:38.*\(UTC; en tu hora: 14 de diciembre de 2026.*10:38.*\)$/,
  );
});
