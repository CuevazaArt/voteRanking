// La cinta de todos los candidatos (docs/CINTA_DE_TODOS.md): todos los que
// compiten en la plataforma en una sola fila, el mejor a la izquierda.
// PROVISIONAL y solo para mirar: no es un voto y no cambia ningún ranking.
//
// Los votos de un ranking no se comparan con los de otro: uno puede tener diez
// veces más gente. Lo que se compara es la parte de los votos de SU ranking
// que tiene cada candidato. Lógica pura, se prueba en todos.test.ts.
import { displayName, pretty } from "./explorer.ts";
import { IMAGENES } from "./imagenes.ts";
import type { TodosLosCandidatos } from "./types.ts";

/** Una pieza de la cinta: un candidato en un ranking. Quien compite en dos sale dos veces, una por cada uno. */
export type PiezaDeTodos = {
  id: string;
  community: string;
  ranking: string;
  titulo: string;
  candidate: string;
  nombre: string;
  votos: number;
  /** Los votos de todo su ranking. */
  total: number;
  /** Su lugar en la cinta: los que tienen la misma parte comparten lugar. null: todavía sin votos, o en espera. */
  lugar: number | null;
  /** Tiene votos, pero su ranking no llega a MINIMO: va después de los que tienen lugar. */
  espera: boolean;
};

/**
 * Los votos que pide un ranking para que sus candidatos tomen lugar. Sin esto,
 * el único voto de un ranking pondría a su candidato en 100 %, arriba de todos.
 * Juan lo aprobó el 23 de diciembre de 2026.
 */
export const MINIMO = 10;

/** ¿Qué parte es mayor? Se compara cruzando, sin dividir: 1 de 3 y 2 de 6 son la misma. */
const porParte = (a: PiezaDeTodos, b: PiezaDeTodos) => b.votos * Math.max(1, a.total) - a.votos * Math.max(1, b.total);

/**
 * Todos en fila: de la parte más grande a la más chica. Con la misma parte va
 * antes quien juntó más votos (comparten lugar). Después, sin lugar, quienes
 * esperan a que su ranking junte MINIMO votos; al final, quienes no tienen.
 */
export function enFila(rankings: TodosLosCandidatos["rankings"]): PiezaDeTodos[] {
  const piezas = rankings.flatMap((r) => {
    const total = r.candidates.reduce((n, c) => n + c.votes, 0);
    return r.candidates.map((c): PiezaDeTodos => ({
      id: `${r.community}/${r.ranking}/${c.candidate}`, community: r.community, ranking: r.ranking,
      titulo: r.title ?? pretty(r.ranking), candidate: c.candidate, nombre: displayName(c), votos: c.votes, total, lugar: null,
      espera: c.votes > 0 && total < MINIMO,
    }));
  });
  const grupo = (p: PiezaDeTodos) => (!p.votos ? 2 : p.espera ? 1 : 0);
  piezas.sort((a, b) => grupo(a) - grupo(b) || porParte(a, b) || b.votos - a.votos || (a.id < b.id ? -1 : 1));
  piezas.forEach((p, i) => {
    if (grupo(p)) return;
    const antes = piezas[i - 1];
    p.lugar = antes && porParte(antes, p) === 0 ? antes.lugar : i + 1;
  });
  return piezas;
}

/** ¿Hay algo que ordenar? Sin ningún voto, la cinta enseña una muestra. */
export const hayVotos = (rankings: TodosLosCandidatos["rankings"]) => rankings.some((r) => r.candidates.some((c) => c.votes > 0));

/**
 * La muestra: rankings de los catálogos fundadores con votos INVENTADOS, para
 * ver cómo se comporta la cinta. La página lo dice siempre que la enseña.
 */
export const MUESTRA: TodosLosCandidatos["rankings"] = [
  de("dev-craft", "programmers-drink", "What is the programmer's official drink?",
    { coffee: ["Coffee", 41], tea: ["Tea", 37], "hot-chocolate": ["Hot chocolate", 12], mate: ["Mate", 9], water: ["Water", 6], horchata: ["Horchata", 0] }),
  de("science", "most-fascinating-planet", "What is the most fascinating planet?",
    { saturn: ["Saturn", 88], earth: ["Earth", 31], jupiter: ["Jupiter", 24], mars: ["Mars", 19], neptune: ["Neptune", 8], venus: ["Venus", 2] }),
  de("nature", "most-amazing-animal", "What is the most amazing animal?",
    { octopus: ["Octopus", 210], axolotl: ["Axolotl", 195], "blue-whale": ["Blue whale", 96], hummingbird: ["Hummingbird", 61], tardigrade: ["Tardigrade", 44], jaguar: ["Jaguar", 28], raven: ["Raven", 6] }),
  de("flavors", "best-fruit", "What is the best fruit?",
    { mango: ["Mango", 34], strawberry: ["Strawberry", 21], watermelon: ["Watermelon", 17], pineapple: ["Pineapple", 8], banana: ["Banana", 5], guava: ["Guava", 0] }),
  de("everyday-life", "loveliest-sound", "What is the loveliest sound in the world?",
    { "rain-on-the-roof": ["Rain on the roof", 19], "babys-laugh": ["A baby's laugh", 9], "ocean-waves": ["Ocean waves", 6], "crackling-fire": ["A crackling fire", 4], silence: ["Silence", 0] }),
  de("everyday-life", "best-season", "What is the best season of the year?",
    { autumn: ["Autumn", 52], spring: ["Spring", 26], summer: ["Summer", 15], winter: ["Winter", 11] }),
  de("shapes-and-colors", "most-beautiful-color", "What is the most beautiful color?",
    { blue: ["Blue", 70], green: ["Green", 42], purple: ["Purple", 40], red: ["Red", 33], black: ["Black", 14], yellow: ["Yellow", 1] }),
  de("classical-culture", "greatest-ancient-wonder", "What is the greatest of the ancient wonders?",
    { "great-pyramid-of-giza": ["The Great Pyramid of Giza", 3], "lighthouse-of-alexandria": ["The Lighthouse of Alexandria", 1], "hanging-gardens-of-babylon": ["The Hanging Gardens of Babylon", 1], "colossus-of-rhodes": ["The Colossus of Rhodes", 0] }),
];

function de(community: string, ranking: string, title: string, candidatos: Record<string, [string, number]>) {
  return { community, ranking, title, candidates: Object.entries(candidatos).map(([candidate, [name, votes]]) => ({ candidate, name, votes })) };
}

/** Lo que el lector sabe de un ranking de la muestra: su título y sus nombres en el idioma de la página. */
export type Conocido = { community: string; ranking: string; title?: string; nombres: Record<string, string> };

/** La muestra con los nombres de verdad, cuando se conocen. Los votos siguen siendo los inventados. */
export function vestir(muestra: TodosLosCandidatos["rankings"], conocidos: readonly Conocido[]): TodosLosCandidatos["rankings"] {
  return muestra.map((r) => {
    const suyo = conocidos.find((c) => c.community === r.community && c.ranking === r.ranking);
    if (!suyo) return r;
    return { ...r, title: suyo.title ?? r.title, candidates: r.candidates.map((c) => ({ ...c, name: suyo.nombres[c.candidate] ?? c.name })) };
  });
}

/**
 * Muchos candidatos inventados, para probar la cinta con cientos o miles
 * (/ribbon?sample=1000). Van en rankings de ocho, con votos que siguen siempre
 * la misma cuenta: hay empates y algunos sin votos, como en la vida real.
 */
export function muestraGrande(n: number, nombre: (i: number) => string, titulo: (i: number) => string): TodosLosCandidatos["rankings"] {
  const dibujos = Object.keys(IMAGENES);
  return Array.from({ length: Math.ceil(n / 8) }, (_, r) => ({
    community: "sample", ranking: `sample-${r + 1}`, title: titulo(r + 1),
    candidates: Array.from({ length: Math.min(8, n - r * 8) }, (_, c) => {
      const i = r * 8 + c;
      // Cada ranking reparte distinto: unos con un favorito claro, otros parejos.
      const votes = r % 11 === 10 ? 0 : Math.max(0, Math.round((180 + ((r * 37) % 260)) / (c + 1) ** (0.5 + ((r * 7) % 13) / 10) - (c === 7 ? 40 : 0)));
      return { candidate: dibujos[i % dibujos.length], name: nombre(i + 1), votes };
    }),
  }));
}

/** Lo más que se puede pedir de prueba. */
export const TOPE_DE_PRUEBA = 5000;
/** `?sample=368`: cuántos candidatos inventados. Null si no se pidió o no es un número que sirva. */
export function pruebaDe(valor: string | string[] | undefined): number | null {
  const n = Number(Array.isArray(valor) ? valor[0] : valor);
  return Number.isInteger(n) && n >= 1 && n <= TOPE_DE_PRUEBA ? n : null;
}
