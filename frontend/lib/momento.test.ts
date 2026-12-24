import assert from "node:assert/strict";
import { test } from "node:test";
import type { Comentario } from "./comentarios.ts";
import { guionDelVoto } from "./fiesta/voto.ts";
import { muestra, type Misiones, type Pieza, type SelloDeRanking } from "./misiones/index.ts";
import { hayPremio, pistaDelAvance, premioDelVoto } from "./misiones/premio.ts";
import { duraLaFiesta, otroVotoDeHoy, tiemposDelMomento, VOTOS_PARA_LA_BREVE } from "./momento.ts";
import { vocesPorCandidato } from "./voces.ts";

const AQUI = { community: "languages", ranking: "best" };
const SELLO: SelloDeRanking = {
  ...AQUI, community_name: "Languages", title: "What is the best language?", first_vote: "2026-12-22T00:00:00Z",
  last_vote: "2026-12-22T00:00:00Z", votes: 1, candidate: "python", name: "Python", season: 1,
};
const estanteria = (cambios: Partial<Record<string, Partial<Pieza>>>, stamps: SelloDeRanking[] = []): Misiones => ({
  pieces: muestra(0).map((p) => ({ ...p, state: "open" as const, stage: 0, steps: 0, next: { stage: 1, at: 1, missing: 1 }, ...cambios[p.piece] })),
  party: null, season_ends_at: null, stamps, seasons: [], banned: false,
});

test("el avatar y el premio entran a la hora que marca la fiesta", () => {
  for (let fuerza = 1; fuerza <= 6; fuerza += 1) {
    const guion = guionDelVoto(fuerza);
    assert.equal(duraLaFiesta(fuerza), guion.dura);
    assert.deepEqual(tiemposDelMomento(fuerza), { avatar: guion.momentos.avatar, premio: guion.momentos.premio });
    // El premio sale con la fiesta todavía en pantalla, y el Ribbon viene después.
    assert.ok(guion.momentos.premio < guion.dura && guion.momentos.ribbon >= guion.dura);
  }
  const breve = tiemposDelMomento(3, true);
  assert.ok(breve.avatar < 0.5 && breve.premio < 1.5);
});

test("los votos de hoy se cuentan por día, en este navegador", () => {
  const hoy = new Date(2026, 11, 22, 10);
  let guardado: string | null = null;
  for (let i = 1; i <= VOTOS_PARA_LA_BREVE; i += 1) {
    const { cuenta, guardar } = otroVotoDeHoy(guardado, hoy);
    assert.equal(cuenta, i);
    guardado = guardar;
  }
  // Al día siguiente la cuenta empieza otra vez, y lo ilegible no rompe nada.
  assert.equal(otroVotoDeHoy(guardado, new Date(2026, 11, 23, 0, 1)).cuenta, 1);
  assert.equal(otroVotoDeHoy("no es json", hoy).cuenta, 1);
  assert.equal(otroVotoDeHoy('{"dia":"2026-12-22","n":-4}', hoy).cuenta, 1);
});

test("lo que ganó: las piezas que subieron, las terminadas primero", () => {
  // La bóveda tiene cuatro etapas y el gatito nueve: la misma etapa 4 es el final de una y la mitad del otro.
  const antes = estanteria({ evolve: { stage: 3, steps: 7 }, arrive: { stage: 1, steps: 4 }, open: { stage: 3, steps: 9 } });
  const despues = estanteria({
    evolve: { stage: 4, steps: 8, next: { stage: 5, at: 11, missing: 3 } }, arrive: { stage: 2, steps: 5, next: { stage: 3, at: 12, missing: 7 } },
    open: { stage: 4, steps: 10, next: null },
  }, [SELLO]);
  const premio = premioDelVoto(antes, despues, AQUI);
  assert.deepEqual(premio.subieron.map((s) => [s.piece, s.de, s.a]), [["open", 3, 4], ["evolve", 3, 4], ["arrive", 1, 2]]);
  assert.equal(premio.cuantas, 3);
  assert.equal(premio.completo, true);
  assert.equal(premio.avance, null);
  // Sin la bóveda nada se terminó: el gatito en su etapa 4 va a medio camino.
  const sinBoveda = estanteria({ evolve: { stage: 4, steps: 8, next: { stage: 5, at: 11, missing: 3 } }, arrive: { stage: 1, steps: 4 }, open: { stage: 3, steps: 9 } });
  assert.equal(premioDelVoto(antes, sinBoveda, AQUI).completo, false);
  // Primer voto en este ranking: llega su sello.
  assert.equal(premio.sello?.candidate, "python");
  assert.ok(hayPremio(premio));
  // El segundo voto en el mismo ranking ya no trae sello.
  assert.equal(premioDelVoto(despues, despues, AQUI).sello, null);
});

test("si nada subió no dice que no ganó: enseña la pieza que quedó más cerca", () => {
  const antes = estanteria({ evolve: { stage: 2, steps: 5, next: { stage: 3, at: 8, missing: 3 } }, arrive: { stage: 1, steps: 1, next: { stage: 2, at: 5, missing: 4 } } }, [SELLO]);
  const despues = estanteria({ evolve: { stage: 2, steps: 6, next: { stage: 3, at: 8, missing: 2 } }, arrive: { stage: 1, steps: 1, next: { stage: 2, at: 5, missing: 4 } } }, [SELLO]);
  const premio = premioDelVoto(antes, despues, AQUI);
  assert.deepEqual(premio.subieron, []);
  assert.deepEqual(premio.avance, { piece: "evolve", stage: 2, next: { stage: 3, at: 8, missing: 2 }, antes: 5, ahora: 6 });
  // Lo que se le dice no lleva números: del paso 3 al 8, con 6 va a medias.
  assert.equal(pistaDelAvance(premio.avance!), "medio");
  assert.equal(premio.sello, null);
  assert.equal(premio.completo, false);
  // Con todo terminado no hay nada más cerca: no se inventa un premio.
  const llena: Misiones = { ...despues, pieces: despues.pieces.map((p) => ({ ...p, stage: 5, next: null })) };
  assert.equal(hayPremio(premioDelVoto(llena, llena, AQUI)), false);
  // Una wallet expulsada no gana nada.
  assert.equal(hayPremio(premioDelVoto(antes, { ...despues, banned: true }, AQUI)), false);
});

test("sin la estantería de antes, cuenta lo que se ganó hace un momento", () => {
  const ahora = Date.parse("2026-12-22T00:30:00Z");
  const despues = estanteria({
    evolve: { stage: 3, steps: 8, reached: [
      { stage: 1, at: "2026-12-01T00:00:00Z", ranking: null }, { stage: 2, at: "2026-12-10T00:00:00Z", ranking: null },
      { stage: 3, at: "2026-12-22T00:29:40Z", ranking: null },
    ] },
    arrive: { stage: 1, steps: 1, reached: [{ stage: 1, at: "2026-12-05T00:00:00Z", ranking: null }] },
  }, [{ ...SELLO, first_vote: "2026-12-05T00:00:00Z", votes: 2 }]);
  const premio = premioDelVoto(null, despues, AQUI, ahora);
  assert.deepEqual(premio.subieron.map((s) => [s.piece, s.de, s.a]), [["evolve", 2, 3]]);
  assert.equal(premio.sello, null);
});

test("las voces salen de los comentarios que defienden a alguien, nunca de los votos", () => {
  const c = (id: number, author: string, backs: string | null, mas: Partial<Comentario> = {}): Comentario => ({
    id, thread_id: 1, author, author_role: "fan", body: `comentario ${id}`, created_at: "2026-12-22T00:00:00Z", backs, ...mas,
  } as Comentario);
  const voces = vocesPorCandidato([
    c(1, "rAna", "python"), c(2, "rBeto", "python"), c(3, "rAna", "python"), c(4, "rCarla", "rust"),
    c(5, "rDani", "python", { hidden: true }), c(6, "rEli", null), c(7, "rFer", "python"), c(8, "rGus", "python"),
    c(9, "rHugo", "rust", { deleted: true }), c(10, "rIris", "python", { pending: true }), c(11, "rJo", "python", { folded: true }),
  ]);
  assert.deepEqual(Object.keys(voces).sort(), ["python", "rust"]);
  // Cuatro personas distintas; se ven las tres más recientes y la cita es la última.
  assert.equal(voces.python.personas, 4);
  assert.deepEqual(voces.python.caras, ["rGus", "rFer", "rAna"]);
  assert.equal(voces.python.ultimo.id, 8);
  assert.deepEqual(voces.rust, { caras: ["rCarla"], personas: 1, ultimo: { id: 4, body: "comentario 4", author: "rCarla", lang: undefined } });
  assert.deepEqual(vocesPorCandidato([]), {});
});
