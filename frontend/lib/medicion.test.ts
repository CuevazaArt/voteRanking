import assert from "node:assert/strict";
import { test } from "node:test";
import {
  aceptar, CLAVE_GRUPO, CLAVE_PERMISO, cuerpo, evento, EVENTOS, leerEstado, lotes, marcarAlpha, nuevoId,
  pideNoRastrear, rechazar, rutaLimpia, type Almacen,
} from "./medicion.ts";
import { rutaDelLector } from "./rutasDelJurado.ts";

function almacen(inicial: Record<string, string> = {}): Almacen & { datos: Record<string, string> } {
  const datos = { ...inicial };
  return {
    datos,
    getItem: (k) => (k in datos ? datos[k] : null),
    setItem: (k, v) => { datos[k] = String(v); },
    removeItem: (k) => { delete datos[k]; },
  };
}

const fijo = (n: number) => (b: Uint8Array) => b.fill(n);

test("sin elección no hay permiso, y nada se cuenta", () => {
  assert.deepEqual(leerEstado(almacen()), { permiso: "nada", id: null, grupo: "" });
  assert.deepEqual(leerEstado(null), { permiso: "nada", id: null, grupo: "" });
  // Un valor raro guardado cuenta como no haber elegido.
  assert.equal(leerEstado(almacen({ [CLAVE_PERMISO]: "si:xyz" })).permiso, "nada");
});

test("un almacén que falla no rompe nada", () => {
  const roto: Almacen = { getItem: () => { throw new Error("bloqueado"); }, setItem: () => {}, removeItem: () => {} };
  assert.equal(leerEstado(roto).permiso, "nada");
});

test("si el navegador pide no ser rastreado, no se pregunta ni se cuenta", () => {
  assert.equal(pideNoRastrear({ globalPrivacyControl: true }), true);
  assert.equal(pideNoRastrear({ doNotTrack: "1" }), true);
  assert.equal(pideNoRastrear({ doNotTrack: "0", globalPrivacyControl: false }), false);
  assert.equal(pideNoRastrear(undefined), false);
  const a = almacen();
  aceptar(a, "", fijo(7));
  assert.deepEqual(leerEstado(a, { globalPrivacyControl: true }), { permiso: "bloqueado", id: null, grupo: "" });
});

test("decir que sí guarda un identificador al azar y lo conserva", () => {
  const a = almacen();
  const si = aceptar(a, "", fijo(171));
  assert.equal(si.id, "ab".repeat(16));
  assert.equal(a.datos[CLAVE_PERMISO], `si:${"ab".repeat(16)}`);
  assert.deepEqual(leerEstado(a), si);
  // Decir que sí otra vez no cambia el identificador.
  assert.equal(aceptar(a, "", fijo(1)).id, si.id);
  assert.match(nuevoId(), /^[0-9a-f]{32}$/);
  assert.notEqual(nuevoId(), nuevoId());
});

test("el grupo de la alpha solo se guarda con permiso", () => {
  const a = almacen();
  assert.equal(marcarAlpha(a).permiso, "nada");
  assert.equal(a.datos[CLAVE_GRUPO], undefined);
  assert.equal(aceptar(a, "alpha", fijo(2)).grupo, "alpha");
  const b = almacen();
  aceptar(b, "", fijo(3));
  assert.equal(marcarAlpha(b).grupo, "alpha");
  assert.equal(leerEstado(b).grupo, "alpha");
});

test("decir que no borra el identificador y el grupo, y devuelve el que había", () => {
  const a = almacen();
  const { id } = aceptar(a, "alpha", fijo(4));
  assert.equal(rechazar(a), id);
  assert.deepEqual(leerEstado(a), { permiso: "no", id: null, grupo: "" });
  assert.equal(a.datos[CLAVE_GRUPO], undefined);
  assert.equal(rechazar(a), null);
  // Volver a decir que sí da un identificador nuevo.
  assert.notEqual(aceptar(a, "", fijo(5)).id, id);
});

test("la ruta pierde lo que va tras ? o #, las wallets y las huellas", () => {
  assert.equal(rutaLimpia("/en/my-votes?wallet=raceZThMXYzKxwMRyNjAou6NhoUFZ7wbKe#arriba"), "/en/my-votes");
  assert.equal(rutaLimpia("/en/topic/b/wallet/raceZThMXYzKxwMRyNjAou6NhoUFZ7wbKe"), "/en/topic/b/wallet/:wallet");
  assert.equal(rutaLimpia(`/en/vote/${"f".repeat(64)}`), "/en/vote/:tx");
  assert.equal(rutaLimpia("https://otro.example/en"), "");
  assert.equal(rutaLimpia(`/${"a".repeat(300)}`).length, 200);
});

test("solo se aceptan los eventos de la lista y detalles cortos", () => {
  assert.deepEqual(evento("share", "/en/topic/b?x=1", "whatsapp"), { name: "share", path: "/en/topic/b", detail: "whatsapp" });
  assert.equal(evento("clicked_everything", "/en"), null);
  assert.equal(evento("share", "/en", "Mi Correo@x")?.detail, "");
  assert.equal(EVENTOS.length, 12);
});

test("la cola se parte en lotes de 25", () => {
  const cola = Array.from({ length: 53 }, (_, i) => i);
  assert.deepEqual(lotes(cola).map((l) => l.length), [25, 25, 3]);
  assert.deepEqual(lotes([]), []);
});

test("el cuerpo lleva el identificador, el idioma y el grupo", () => {
  const a = almacen();
  const estado = aceptar(a, "alpha", fijo(6));
  const e = evento("page_view", "/en")!;
  assert.deepEqual(cuerpo(estado, [e], "en"), { visitor: "06".repeat(16), events: [e], lang: "en", cohort: "alpha" });
});

test("el puente conoce las rutas de la medición", () => {
  assert.equal(rutaDelLector(["measure"]), "measure");
  assert.equal(rutaDelLector(["measure", "forget"]), "measure/forget");
  assert.equal(rutaDelLector(["measure", "summary"]), "measure/summary");
});
