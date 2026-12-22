// La guirnalda de cada disfraz (docs/DISFRACES.md): la hilera de adornos que
// cuelga sobre el título de las páginas principales. Dibujos propios, hechos
// aquí con caminos de SVG: no hay imágenes de terceros.
//
// Cada colgante cabe en una caja de 56 × 60, con el hilo en y = 0. Los colores
// son los de la base (lib/verbena.ts) y cuatro vecinos de la paleta de las
// gráficas: todos se distinguen sobre la noche (guirnaldas.test.ts lo revisa).
// Solo adornan: no dicen nada que no esté escrito en otra parte.
import type { IdDeDisfraz } from "./disfraces.ts";
import { VERBENA } from "./verbena.ts";

/** Una capa de un colgante: un camino relleno o, con `trazo`, solo su línea. */
export interface Capa {
  d: string;
  color: string;
  /** Ancho de la línea. Con trazo, el camino no se rellena. */
  trazo?: number;
  /** De 0 a 1; sin decirlo, opaco. */
  alfa?: number;
  /** "evenodd" deja ver la noche por los recortes. */
  recortes?: boolean;
}

export type Colgante = readonly Capa[];

export interface Guirnalda {
  /** Los colgantes, en el orden en que se repiten a lo largo del hilo. */
  colgantes: readonly Colgante[];
  /** Cómo se mueven: se mecen del hilo, titilan como focos, o flotan. */
  gesto: "mecer" | "titilar" | "flotar";
}

const { papel, rosa, turquesa, jacaranda: violeta, lima, cempasuchil: oro, noche } = VERBENA;
const mandarina = "#ff8a4c";
const cielo = "#5fb4ff";
const petalo = "#ffc2dd";
const hoja = "#5edb8b";

/** Los colores con que se pintan las guirnaldas: la prueba revisa que cada uno se vea sobre la noche. */
export const COLORES_DE_GUIRNALDA = [papel, rosa, turquesa, violeta, lima, oro, mandarina, cielo, petalo, hoja] as const;

const FIESTA = [rosa, oro, turquesa, violeta, lima] as const;

// ---- Base: banderines de fiesta, sin símbolos de ningún país ----

/** Una estrella de cinco puntas con centro en (28, 19). */
const ESTRELLA = "M28 11l2.4 5 5.5.7-4 3.8 1 5.4-4.9-2.6-4.9 2.6 1-5.4-4-3.8 5.5-.7z";
const PUNTO = "M33 19a5 5 0 1 0-10 0a5 5 0 1 0 10 0z";
const TRIANGULO = "M3 1H53Q55 1 54 3L30 49Q28 52 26 49L2 3Q1 1 3 1Z";
const banderin = (color: string, recorte: string): Colgante => [{ d: TRIANGULO + recorte, color, recortes: true }];

// ---- Luces de invierno: una serie de focos y copos ----

const foco = (color: string): Colgante => [
  { d: "M28 0V5", color: papel, trazo: 2, alfa: 0.7 },
  { d: "M23 4h10v7H23z", color: VERBENA.tenue },
  { d: "M28 10C36 10 41 17 41 25C41 35 34 42 28 47C22 42 15 35 15 25C15 17 20 10 28 10Z", color },
  { d: "M22 20C22 16 25 14 28 14", color: papel, trazo: 2.4, alfa: 0.75 },
];
const COPO: Colgante = [
  { d: "M28 0V12", color: papel, trazo: 1.6, alfa: 0.6 },
  {
    d: "M28 13V47M13.3 21.5L42.7 38.5M42.7 21.5L13.3 38.5"
      + "M28 19l-4-4M28 19l4-4M28 41l-4 4M28 41l4 4"
      + "M18.5 24.5l-5.4 1.4M18.5 24.5l-1.5-5.4M37.5 35.5l5.4-1.4M37.5 35.5l1.5 5.4"
      + "M37.5 24.5l5.4 1.4M37.5 24.5l1.5-5.4M18.5 35.5l-5.4-1.4M18.5 35.5l-1.5 5.4",
    color: papel, trazo: 2.4,
  },
];

// ---- Carnaval: serpentinas y antifaces ----

const serpentina = (color: string, otro: string): Colgante => [
  { d: "M28 0C12 7 44 13 28 21C12 29 44 35 28 43C21 47 24 54 31 55", color, trazo: 5 },
  { d: "M14 2C6 9 22 13 14 20C8 25 12 30 16 31", color: otro, trazo: 3.4, alfa: 0.9 },
];
const antifaz = (color: string, pluma: string, otra: string): Colgante => [
  { d: "M28 0V16", color: papel, trazo: 1.6, alfa: 0.6 },
  { d: "M28 20C24 10 20 5 15 3C14 10 18 17 24 22Z", color: pluma },
  { d: "M28 20C32 10 36 5 41 3C42 10 38 17 32 22Z", color: otra },
  { d: "M28 20C27 11 27 6 28 2C29 6 29 11 28 20Z", color: papel },
  {
    d: "M4 26C10 17 21 18 28 23C35 18 46 17 52 26C54 37 45 45 36 40C32 38 30 34 28 34C26 34 24 38 20 40C11 45 2 37 4 26Z"
      + "M12 29C15 25 21 26 23 30C20 34 14 34 12 29ZM44 29C41 25 35 26 33 30C36 34 42 34 44 29Z",
    color, recortes: true,
  },
];

// ---- Hanami: flores de cerezo ----

/** Cinco pétalos con su muesca, alrededor de (28, 30). */
function cerezo(cx: number, cy: number, r: number): string {
  let d = "";
  for (let i = 0; i < 5; i += 1) {
    const a = ((i * 72 - 90) * Math.PI) / 180;
    const p = (dist: number, giro: number) => {
      const b = a + (giro * Math.PI) / 180;
      return `${(cx + dist * Math.cos(b)).toFixed(1)} ${(cy + dist * Math.sin(b)).toFixed(1)}`;
    };
    // Del centro a la punta partida del pétalo y de vuelta.
    d += `M${p(r * 0.16, 0)}C${p(r * 0.5, -46)} ${p(r * 0.98, -30)} ${p(r, -9)}L${p(r * 0.84, 0)}L${p(r, 9)}C${p(r * 0.98, 30)} ${p(r * 0.5, 46)} ${p(r * 0.16, 0)}Z`;
  }
  return d;
}
const flor = (color: string, cuelga: number, r: number): Colgante => [
  { d: `M28 0V${cuelga - r + 4}`, color: papel, trazo: 1.6, alfa: 0.55 },
  { d: cerezo(28, cuelga, r), color },
  { d: `M${28 + r * 0.2} ${cuelga}a${r * 0.2} ${r * 0.2} 0 1 0 ${-r * 0.4} 0a${r * 0.2} ${r * 0.2} 0 1 0 ${r * 0.4} 0z`, color: oro },
];
const PETALOS: Colgante = [
  { d: "M14 8C20 10 23 16 20 22C14 21 11 15 14 8Z", color: petalo },
  { d: "M40 26C45 30 45 37 41 41C36 38 35 31 40 26Z", color: rosa },
  { d: "M24 40C29 41 32 46 30 51C25 50 22 45 24 40Z", color: petalo, alfa: 0.85 },
];

// ---- Verbena: el papel picado de la identidad de la alpha (15 dic 2026) ----

const ROMBO =
  "M0 0H56V52a7 7 0 0 1-14 0a7 7 0 0 1-14 0a7 7 0 0 1-14 0a7 7 0 0 1-14 0zM28 12l11 13-11 13-11-13z"
  + "M12 9a3 3 0 1 0-6 0a3 3 0 1 0 6 0zM50 9a3 3 0 1 0-6 0a3 3 0 1 0 6 0zM12 42a3 3 0 1 0-6 0a3 3 0 1 0 6 0zM50 42a3 3 0 1 0-6 0a3 3 0 1 0 6 0z";
const FLOR =
  "M0 0H56V52a7 7 0 0 1-14 0a7 7 0 0 1-14 0a7 7 0 0 1-14 0a7 7 0 0 1-14 0zM33 25a5 5 0 1 0-10 0a5 5 0 1 0 10 0z"
  + "M32 13a4 4 0 1 0-8 0a4 4 0 1 0 8 0zM32 37a4 4 0 1 0-8 0a4 4 0 1 0 8 0zM20 25a4 4 0 1 0-8 0a4 4 0 1 0 8 0zM44 25a4 4 0 1 0-8 0a4 4 0 1 0 8 0z"
  + "M11 8l3 3-3 3-3-3zM45 8l3 3-3 3-3-3zM11 39l3 3-3 3-3-3zM45 39l3 3-3 3-3-3z";
const picado = (color: string, i: number): Colgante => [{ d: i % 2 ? FLOR : ROMBO, color, recortes: true }];

// ---- Luna de cosecha: la luna llena, caquis colgados y espigas ----

const LUNA: Colgante = [
  { d: "M28 0V8", color: papel, trazo: 1.6, alfa: 0.6 },
  { d: "M49 29a21 21 0 1 0-42 0a21 21 0 1 0 42 0z", color: oro },
  { d: "M24 20a4 4 0 1 0-8 0a4 4 0 1 0 8 0zM40 33a5 5 0 1 0-10 0a5 5 0 1 0 10 0zM25 39a3 3 0 1 0-6 0a3 3 0 1 0 6 0z", color: VERBENA.cempasuchilSombra, alfa: 0.45 },
  { d: "M2 44C2 39 8 37 12 40C14 35 23 35 25 41C30 40 33 44 31 48H5C3 48 2 46 2 44Z", color: papel, alfa: 0.92 },
];
const caqui = (cuelga: number): Colgante => [
  { d: `M28 0V${cuelga - 12}`, color: papel, trazo: 1.6, alfa: 0.6 },
  { d: `M28 ${cuelga - 11}C38 ${cuelga - 13} 45 ${cuelga - 5} 44 ${cuelga + 3}C43 ${cuelga + 12} 36 ${cuelga + 16} 28 ${cuelga + 16}C20 ${cuelga + 16} 13 ${cuelga + 12} 12 ${cuelga + 3}C11 ${cuelga - 5} 18 ${cuelga - 13} 28 ${cuelga - 11}Z`, color: mandarina },
  { d: `M28 ${cuelga - 8}C24 ${cuelga - 14} 18 ${cuelga - 13} 16 ${cuelga - 10}C20 ${cuelga - 9} 24 ${cuelga - 7} 28 ${cuelga - 8}C32 ${cuelga - 7} 36 ${cuelga - 9} 40 ${cuelga - 10}C38 ${cuelga - 13} 32 ${cuelga - 14} 28 ${cuelga - 8}Z`, color: hoja },
  { d: `M19 ${cuelga - 2}C19 ${cuelga - 5} 21 ${cuelga - 6} 23 ${cuelga - 6}`, color: papel, trazo: 2, alfa: 0.6 },
];
const ESPIGA: Colgante = [
  { d: "M28 0V52", color: oro, trazo: 2 },
  {
    d: "M28 14C22 13 19 8 20 4C25 5 28 9 28 14ZM28 14C34 13 37 8 36 4C31 5 28 9 28 14Z"
      + "M28 26C22 25 19 20 20 16C25 17 28 21 28 26ZM28 26C34 25 37 20 36 16C31 17 28 21 28 26Z"
      + "M28 38C22 37 19 32 20 28C25 29 28 33 28 38ZM28 38C34 37 37 32 36 28C31 29 28 33 28 38Z"
      + "M28 50C22 49 19 44 20 40C25 41 28 45 28 50ZM28 50C34 49 37 44 36 40C31 41 28 45 28 50Z",
    color: oro,
  },
];

// ---- Halloween: murciélagos, calabazas y fantasmas ----

const MURCIELAGO: Colgante = [
  { d: "M28 0V16", color: papel, trazo: 1.6, alfa: 0.6 },
  {
    d: "M28 16L31 12L33 18C38 13 46 13 54 18C49 20 47 24 47 29C43 26 39 27 37 31C35 28 32 28 31 33L28 38L25 33C24 28 21 28 19 31C17 27 13 26 9 29C9 24 7 20 2 18C10 13 18 13 23 18L25 12Z"
      + "M26.6 22.5a1.3 1.3 0 1 0-2.6 0a1.3 1.3 0 1 0 2.6 0zM32 22.5a1.3 1.3 0 1 0-2.6 0a1.3 1.3 0 1 0 2.6 0z",
    color: violeta, recortes: true,
  },
];
const CALABAZA: Colgante = [
  { d: "M28 0V8", color: papel, trazo: 1.6, alfa: 0.6 },
  { d: "M26 8C26 6 31 5 32 7L31 14H26Z", color: hoja },
  {
    d: "M28 13C34 10 46 12 50 22C54 33 48 46 38 47C34 48 31 47 28 47C25 47 22 48 18 47C8 46 2 33 6 22C10 12 22 10 28 13Z"
      + "M15 24L23 26L17 31ZM41 24L33 26L39 31ZM28 30L31 34H25Z"
      + "M14 36C18 38 21 38 23 36L25 39L28 36L31 39L33 36C35 38 38 38 42 36C39 42 33 43 28 43C23 43 17 42 14 36Z",
    color: mandarina, recortes: true,
  },
];
const FANTASMA: Colgante = [
  { d: "M28 0V7", color: papel, trazo: 1.6, alfa: 0.6 },
  {
    d: "M28 7C39 7 45 15 45 26V48L39.5 43L34 48L28 43L22 48L16.5 43L11 48V26C11 15 17 7 28 7Z"
      + "M24.5 23a3 3.8 0 1 0-6 0a3 3.8 0 1 0 6 0zM37.5 23a3 3.8 0 1 0-6 0a3 3.8 0 1 0 6 0zM31 33a3 2.4 0 1 0-6 0a3 2.4 0 1 0 6 0z",
    color: papel, recortes: true,
  },
];

export const GUIRNALDAS: Record<IdDeDisfraz, Guirnalda> = {
  base: {
    gesto: "mecer",
    colgantes: FIESTA.map((color, i) => banderin(color, i % 2 ? PUNTO : ESTRELLA)),
  },
  "winter-lights": {
    gesto: "titilar",
    colgantes: [foco(rosa), foco(oro), COPO, foco(turquesa), foco(lima), foco(violeta), COPO, foco(mandarina)],
  },
  carnival: {
    gesto: "mecer",
    colgantes: [
      serpentina(rosa, oro), antifaz(turquesa, rosa, oro), serpentina(lima, violeta),
      antifaz(oro, violeta, turquesa), serpentina(cielo, rosa), antifaz(rosa, lima, cielo),
    ],
  },
  hanami: {
    gesto: "flotar",
    colgantes: [flor(petalo, 30, 17), PETALOS, flor(rosa, 22, 13), flor(petalo, 38, 15), PETALOS, flor(rosa, 28, 18)],
  },
  verbena: {
    gesto: "mecer",
    colgantes: FIESTA.map((color, i) => picado(color, i)),
  },
  "harvest-moon": {
    gesto: "mecer",
    colgantes: [caqui(26), ESPIGA, LUNA, caqui(34), ESPIGA, caqui(22)],
  },
  halloween: {
    gesto: "flotar",
    colgantes: [MURCIELAGO, CALABAZA, FANTASMA, CALABAZA, MURCIELAGO, FANTASMA],
  },
};

/** El color con que se ve por los recortes y se remata un colgante. */
export const FONDO_DE_GUIRNALDA = noche;
