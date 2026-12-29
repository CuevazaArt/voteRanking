import { test } from "node:test";
import assert from "node:assert/strict";
import { edadDe, traerAlDia, type Traer } from "./alDia.ts";

const AHORA = Date.parse("2026-12-24T22:36:00Z");
const respuesta = (votos: number, haceSegundos: number | null, status = 200) =>
  new Response(JSON.stringify({ votos }), {
    status, headers: haceSegundos === null ? {} : { date: new Date(AHORA - haceSegundos * 1000).toUTCString() },
  });
const votosDe = async (r: Response) => ((await r.json()) as { votos: number }).votos;

/** Un `fetch` de mentira: la primera vez da lo guardado; la segunda, lo que se le diga. */
function guion(...pasos: (() => Response)[]) {
  const pedidas: string[] = [];
  const traer: Traer = async (url) => {
    pedidas.push(url);
    const paso = pasos[pedidas.length - 1];
    if (!paso) throw new Error("una lectura de más");
    return paso();
  };
  return { traer, pedidas, reloj: () => AHORA };
}

test("la edad sale de la hora de la respuesta", () => {
  assert.equal(edadDe(respuesta(0, 90), AHORA), 90);
  assert.equal(edadDe(respuesta(0, null), AHORA), null);
});

test("lo guardado hace poco se usa tal cual, con una sola lectura", async () => {
  for (const edad of [0, 15, null]) {
    const g = guion(() => respuesta(1, edad));
    assert.equal(await votosDe(await traerAlDia("http://l/topics/x?v=2", {}, 15, g)), 1);
    assert.deepEqual(g.pedidas, ["http://l/topics/x?v=2"]);
  }
});

test("lo de hace 47 minutos no se enseña: se pide otra vez y se espera", async () => {
  const g = guion(() => respuesta(0, 47 * 60), () => respuesta(1, 0));
  assert.equal(await votosDe(await traerAlDia("http://l/topics/x?v=2", {}, 15, g)), 1);
  assert.match(g.pedidas[1]!, /^http:\/\/l\/topics\/x\?v=2&vuelta=\d+$/);
});

test("las visitas de los mismos segundos piden la misma dirección, y las de después otra", async () => {
  const pide = async (reloj: number) => {
    const g = guion(() => respuesta(0, 3600), () => respuesta(1, 0));
    await traerAlDia("http://l/a", {}, 15, { ...g, reloj: () => reloj });
    return g.pedidas[1];
  };
  assert.equal(await pide(AHORA), await pide(AHORA + 14_000));
  assert.notEqual(await pide(AHORA), await pide(AHORA + 15_000));
});

test("seis visitas a la vez esperan una sola lectura, y cada una recibe su copia", async () => {
  let nuevas = 0;
  const traer: Traer = async (url) => {
    if (!url.includes("vuelta=")) return respuesta(0, 3600);
    nuevas += 1;
    await new Promise((listo) => setTimeout(listo, 20));
    return respuesta(1, 0);
  };
  const visita = async () => votosDe(await traerAlDia("http://l/juntas", {}, 15, { traer, reloj: () => AHORA }));
  assert.deepEqual(await Promise.all(Array.from({ length: 6 }, visita)), Array(6).fill(1));
  assert.equal(nuevas, 1);
  await visita();
  assert.equal(nuevas, 2, "la que ya llegó no se queda en la memoria");
});

test("si el lector falla queda lo guardado; un 404 sí se respeta", async () => {
  const viejo = () => respuesta(3, 3600);
  const caido = guion(viejo, () => { throw new Error("sin red"); });
  assert.equal(await votosDe(await traerAlDia("http://l/a", {}, 15, caido)), 3);
  const roto = guion(viejo, () => respuesta(0, 0, 500));
  assert.equal(await votosDe(await traerAlDia("http://l/a", {}, 15, roto)), 3);
  const borrado = guion(viejo, () => respuesta(0, 0, 404));
  assert.equal((await traerAlDia("http://l/a", {}, 15, borrado)).status, 404);
});

test("un lector que no contesta no deja esperando para siempre", async () => {
  const mudo: Traer = () => new Promise(() => {});
  await assert.rejects(traerAlDia("http://lector/topics", {}, 15, { traer: mudo, reloj: () => AHORA, espera: 20 }), /tarda demasiado/);
});
