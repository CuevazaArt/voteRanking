// Pruebas de las cuentas de los comentarios en cada tema.
import { test } from "node:test";
import assert from "node:assert/strict";
import { abreviar, extracto, juntar, letraDeImagen, quedan, yaDefendio, type Comentario } from "./comentarios.ts";
import { LIMITS } from "./forum.ts";

const c = (id: number, body = `c${id}`): Comentario => ({
  id, author: "rFanAXXXXXXXXXXXXXXXXXXXXXXXX", author_role: "fan", created_at: "2027-01-04T12:00:00Z",
  edited_at: null, hidden: false, deleted: false, body, mine: false,
});

test("la wallet se abrevia como en el foro", () => {
  assert.equal(abreviar("rFundadorJuanAdminXXXXXXXXXXX"), "rFunda…XXXX");
  assert.equal(abreviar("rCorta"), "rCorta");
});

test("el extracto cabe, va en una línea y corta en un espacio", () => {
  assert.equal(extracto("  Hola\n\nmundo  ", 40), "Hola mundo");
  const largo = extracto("Merlín es el mago más poderoso de todos los tiempos, sin discusión", 30);
  assert.ok(Array.from(largo).length <= 30, largo);
  assert.ok(largo.endsWith("…"));
  assert.doesNotMatch(largo, /\s…$|,…$/);
  // Sin espacios cerca del corte, corta donde cabe.
  assert.equal(extracto("a".repeat(50), 10), `${"a".repeat(9)}…`);
  // Cuenta letras, no unidades de código: un emoji vale una.
  assert.equal(extracto("🎉".repeat(5), 5), "🎉".repeat(5));
});

test("el contador cuenta como el servidor", () => {
  assert.equal(quedan("  hola  ", LIMITS.comment[1]), 996);
  assert.equal(quedan("🎉🎉", 10), 8);
  assert.ok(quedan("x".repeat(1001), LIMITS.comment[1]) < 0);
});

test("juntar no repite y deja lo más nuevo arriba", () => {
  const juntos = juntar([c(5), c(4)], [c(4, "editado"), c(3), c(6)]);
  assert.deepEqual(juntos.map((x) => x.id), [6, 5, 4, 3]);
  assert.equal(juntos.find((x) => x.id === 4)?.body, "editado");
});

test("la letra de la imagen se achica con el texto", () => {
  assert.equal(letraDeImagen("corto"), 64);
  assert.ok(letraDeImagen("x".repeat(1000)) < letraDeImagen("x".repeat(100)));
});

test("a quien ya dijo por qué no se le vuelve a preguntar", () => {
  const mio = { ...c(3), mine: true, backs: "banana" };
  // El lector lo dice, aunque el suyo ya no venga entre los comentarios que llegaron.
  assert.equal(yaDefendio({ defended: ["banana"], comments: [] }, "banana"), true);
  assert.equal(yaDefendio({ defended: [], comments: [mio] }, "banana"), false);
  // Si movió su voto, por el nuevo todavía no dice nada.
  assert.equal(yaDefendio({ defended: ["banana"], comments: [] }, "mango"), false);
  // Con un lector anterior se mira en lo que llegó: suyo, a favor de ese y sin retirar.
  assert.equal(yaDefendio({ comments: [c(4), mio] }, "banana"), true);
  assert.equal(yaDefendio({ comments: [mio] }, "mango"), false);
  assert.equal(yaDefendio({ comments: [{ ...mio, mine: false }] }, "banana"), false);
  assert.equal(yaDefendio({ comments: [{ ...mio, deleted: true }] }, "banana"), false);
  assert.equal(yaDefendio({ comments: [{ ...mio, backs: null }] }, "banana"), false);
});
