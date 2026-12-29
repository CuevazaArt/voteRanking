import { test } from "node:test";
import assert from "node:assert/strict";
import { candidatoCargado, estadoDeLaMitad, siguientePorVotar, vozQueToca } from "./barra.ts";
import type { Comentario } from "./comentarios.ts";
import type { Respuesta } from "./forum.ts";
import type { Ultimo } from "./ultimo.ts";
import { emptyStatus, type WalletStatus } from "./vote.ts";
import type { Defensa } from "./voces.ts";

const planeta: Ultimo = { galaxy: "space", topic: "planet", title: "Planet", lang: "en", at: 1 };
const saturno: Ultimo = { ...planeta, candidate: "saturn", name: "Saturn" };
const con = (candidate: string): WalletStatus => ({
  ...emptyStatus(), free_vote: { candidate } as WalletStatus["free_vote"], by_candidate: [{ candidate, votes: 1 }] as WalletStatus["by_candidate"],
});
const mitad = (x: Partial<Parameters<typeof estadoDeLaMitad>[0]>) =>
  estadoDeLaMitad({ ultimo: saturno, candidato: "saturn", status: null, enCurso: null, ...x });

test("la mitad del voto: los seis estados de la muestra", () => {
  assert.equal(mitad({ ultimo: null, candidato: null }), "nuevo");
  assert.equal(mitad({}), "neutro"); // sin wallet no se dice si ya votó
  assert.equal(mitad({ status: emptyStatus() }), "libre");
  assert.equal(mitad({ status: con("saturn") }), "aqui");
  assert.equal(mitad({ status: con("mars") }), "otro");
  assert.equal(mitad({ enCurso: { final: null } as never }), "camino");
});

test("un Empujón no es el voto: con solo eso, sigue libre, y con el voto en otro sigue en otro", () => {
  const empujon = { candidate: "saturn", votes: 1, free: false };
  assert.equal(mitad({ status: { ...emptyStatus(), paid_votes: 1, by_candidate: [empujon] } as WalletStatus }), "libre");
  assert.equal(mitad({ status: { ...con("mars"), paid_votes: 1, by_candidate: [empujon, { candidate: "mars", votes: 1, free: true }] } as WalletStatus }), "otro");
});

test("un voto firmado manda sobre lo cargado, y dice en qué terminó", () => {
  assert.equal(mitad({ ultimo: null, enCurso: { final: "exito" } as never }), "contado");
  assert.equal(mitad({ status: con("saturn"), enCurso: { final: "sin_saber" } as never }), "problema");
});

test("con los votos ocultos, y sin saber, no se afirma nada", () => {
  assert.equal(mitad({ status: { ...con("saturn"), hidden: true } as WalletStatus }), "neutro");
});

test("si solo abrió el tema, su voto o su elección dicen a quién cargar", () => {
  assert.equal(candidatoCargado(null, con("mars")), null);
  assert.equal(candidatoCargado(saturno, con("mars")), "saturn");
  assert.equal(candidatoCargado(planeta, con("mars")), "mars");
  assert.equal(candidatoCargado(planeta, emptyStatus(), "venus"), "venus");
  assert.equal(candidatoCargado(planeta, null), null);
  assert.equal(mitad({ ultimo: planeta, candidato: null, status: con("mars") }), "aqui");
});

const dijo = (id: number, x: Partial<Comentario> = {}) => ({ id, author: "rA", body: `comentario ${id}`, ...x }) as Comentario;
const defensa = (id: number, candidate: string, support: number) => ({ id, candidate, support, author: "rB", excerpt: "x" }) as Defensa;
const respuesta = (id: number) => ({ id, author: "rC", excerpt: "y" }) as unknown as Respuesta;

test("el orden elegido: te contestaron, el tuyo, la mejor defensa, lo último", () => {
  const todo = { respuestas: [respuesta(9), respuesta(8)], comentarios: [dijo(1, { mine: true }), dijo(5)], defensas: [defensa(3, "mars", 7)], candidato: "saturn" };
  assert.deepEqual(vozQueToca(todo), { que: "respuesta", respuesta: todo.respuestas[0], cuantas: 2 });
  assert.deepEqual(vozQueToca({ ...todo, respuestas: [] }), { que: "tuyo", comentario: todo.comentarios[0] });
  assert.deepEqual(vozQueToca({ ...todo, respuestas: [], comentarios: [dijo(5)] }), { que: "defensa", defensa: todo.defensas[0] });
  assert.deepEqual(vozQueToca({ comentarios: [dijo(2), dijo(5)] }), { que: "ultimo", comentario: dijo(5) });
  assert.deepEqual(vozQueToca({}), { que: "nadie" });
});

test("la defensa del candidato cargado va antes que la más apoyada", () => {
  const defensas = [defensa(1, "mars", 90), defensa(2, "saturn", 4)];
  assert.deepEqual(vozQueToca({ defensas, candidato: "saturn" }), { que: "defensa", defensa: defensas[1] });
  assert.deepEqual(vozQueToca({ defensas, candidato: "venus" }), { que: "defensa", defensa: defensas[0] });
});

test("lo oculto, lo retirado y lo que espera revisión no sale en la barra", () => {
  const comentarios = [dijo(9, { hidden: true }), dijo(8, { deleted: true }), dijo(7, { pending: true, mine: true }), dijo(6, { body: " " }), dijo(1)];
  assert.deepEqual(vozQueToca({ comentarios }), { que: "ultimo", comentario: comentarios[4] });
});

const abierto = (topic: string, x = {}) => ({ galaxy: "g", topic, title: topic, season: 1, ...x });
const a = (topic: string) => ({ galaxy: "g", topic, title: topic });

test("el siguiente tema: el más cercano donde no votó y, si no hay, el que más se mueve", () => {
  const abiertos = [abierto("uno"), abierto("dos"), abierto("tres")];
  assert.deepEqual(siguientePorVotar({ aqui: "uno", cercanos: [a("tres"), a("dos")], abiertos, votados: [] }), a("tres"));
  assert.deepEqual(siguientePorVotar({ aqui: "uno", cercanos: [a("tres")], abiertos, votados: ["tres"] }), a("dos"));
  assert.equal(siguientePorVotar({ aqui: "uno", cercanos: [a("tres")], abiertos, votados: ["dos", "tres"] }), null);
});

test("no se invita a donde no se vota: archivados, entre temporadas y grupos", () => {
  const abiertos = [abierto("grupo", { is_group: true }), abierto("pausa", { season: null }), abierto("si")];
  assert.deepEqual(siguientePorVotar({ aqui: "uno", cercanos: [a("grupo"), a("pausa"), a("fuera")], abiertos, votados: [] }), a("si"));
  // Sin respuesta del lector solo se cuenta con los cercanos.
  assert.deepEqual(siguientePorVotar({ aqui: "uno", cercanos: [a("dos")], abiertos: null, votados: [] }), a("dos"));
  assert.equal(siguientePorVotar({ aqui: "uno", cercanos: [], abiertos: null, votados: [] }), null);
});
