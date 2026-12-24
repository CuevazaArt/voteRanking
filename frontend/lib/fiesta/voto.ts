// Las fiestas que salen encima de la página: el voto firmado, el voto
// confirmado, las gracias por un apoyo, la despedida de un tema y el cierre de
// la temporada. Cada una es un guion: qué estalla, a qué hora y cuánto dura
// (docs/VOTO_Y_FIESTA.md, sección 8). Lógica pura: se cuenta y se mide sin
// dibujar. Quien las pone en pantalla es lib/fiesta/funcion.ts.
import { espaciaDestellos, type Rafaga } from "./rafagas.ts";
import { canon, cohete, lluvia, PAPELES, reventon } from "./piezas.ts";

/**
 * Los momentos que vienen después del estallido, para lo que falta construir
 * (revisión de la alpha, puntos 41 y 42): cuándo puede entrar el avatar de
 * quien votó, cuándo su premio y cuándo el Ranking Ribbon. En segundos desde
 * que empezó la fiesta.
 */
export type Momentos = { avatar: number; premio: number; ribbon: number };

export type Guion = {
  rafagas: Rafaga[];
  /** Segundos que dura en pantalla. */
  dura: number;
  /** Si baja la guirnalda: la del disfraz puesto (docs/DISFRACES.md). */
  guirnalda: boolean;
  /** A qué hora truena cada cohete, para que el sonido lo acompañe. */
  truenos: number[];
  momentos: Momentos;
};

/** Lo que traía cada fiesta antes de crecer (21 de diciembre de 2026): piezas y segundos. Las pruebas comparan contra esto. */
export const ANTES = {
  voto: (fuerza: number) => ({ piezas: Math.min(600, 110 * (fuerza + 1)), dura: Math.min(5200, 2800 + fuerza * 400) / 1000 }),
  firma: (fuerza: number) => ({ piezas: Math.min(90, 30 + 10 * fuerza), dura: 1.3 }),
  apoyo: (fuerza: number) => ({ piezas: 120 + 60 * fuerza, dura: 3 + fuerza * 0.3 }),
  despedida: { piezas: 90, dura: 5.6 },
} as const;

/** De 0 (voto sin costo) a 1 (el voto de más peso): sobre qué tan grande sale la fiesta. */
const grandeza = (fuerza: number) => Math.max(0, Math.min(1, (fuerza - 1) / 5));

const momentosDe = (dura: number): Momentos => ({ avatar: 1.6, premio: dura * 0.62, ribbon: dura });

/** Primer tiempo: el voto quedó firmado y va en camino. Corto: es la promesa de lo que viene. */
export function guionDeFirma(fuerza = 1): Guion {
  const n = ANTES.firma(fuerza).piezas * 10;
  const dura = 2;
  return {
    rafagas: [
      ...canon({ t0: 0, x: 0.5, n: n - 12, v: 2300, abanico: 0.8, vida: 1.9, listones: 12, semilla: 2 }),
    ],
    dura, guirnalda: false, truenos: [], momentos: momentosDe(dura),
  };
}

/**
 * Segundo tiempo: la cadena confirmó el voto. Tres oleadas y una lluvia que se
 * queda. Los cañones salen de las orillas y dejan libre el centro, que es
 * donde está la hoja del voto (y donde entrará el avatar).
 */
export function guionDelVoto(fuerza = 1): Guion {
  const f = grandeza(fuerza);
  const meta = ANTES.voto(fuerza).piezas * 10;
  const dura = 5.2 + 3 * f;
  const listones = Math.round(34 + 90 * f);
  const papel = meta - listones * 3;
  const segunda = 0.85;
  const tercera = 1.75 + 0.5 * f;
  const rafagas: Rafaga[] = [
    ...canon({ t0: 0, x: 0.03, n: papel * 0.24, ang: -1.22, listones, semilla: 11 }),
    ...canon({ t0: 0.04, x: 0.97, n: papel * 0.24, ang: -1.92, listones, semilla: 12 }),
    ...reventon({ t0: 0.02, x: 0.5, y: 0.34, n: papel * 0.1, chispas: 160 + 200 * f, r: 430 + 170 * f, semilla: 13, capa: "fondo" }),
    ...canon({ t0: segunda, x: 0.22, n: papel * 0.11, ang: -1.45, v: 3400, semilla: 14 }),
    ...canon({ t0: segunda + 0.08, x: 0.78, n: papel * 0.11, ang: -1.7, v: 3400, semilla: 15 }),
    ...lluvia({ t0: tercera - 0.3, dura: 1.2 + 1.6 * f, n: papel * 0.2, listones, vida: Math.min(4.6, dura - tercera), semilla: 16 }),
  ];
  // Los cohetes: chicos y a destiempo, repartidos por el cielo.
  const cuantos = Math.round(6 + 14 * f);
  const desde = 0.75;
  const hasta = dura - 1.9;
  const truenos: number[] = [];
  for (let i = 0; i < cuantos; i++) {
    const t = desde + ((hasta - desde) * i) / Math.max(1, cuantos - 1);
    // Salta de un lado a otro para que dos seguidos nunca abran en el mismo sitio.
    const x = [0.2, 0.8, 0.5, 0.1, 0.68, 0.34, 0.9][i % 7];
    const y = [0.24, 0.3, 0.14, 0.42, 0.18, 0.36, 0.2][i % 7];
    truenos.push(t);
    rafagas.push(...cohete({ t, x, y, r: 230 + 50 * (i % 3) + 50 * f, n: 190 + 90 * f, semilla: 30 + i, fulgor: 0.36 }));
  }
  if (f >= 0.4) {
    // Los votos de más peso traen otra oleada de cañones antes de la lluvia.
    rafagas.push(...canon({ t0: tercera, x: 0.03, n: papel * 0.05, ang: -1.2, semilla: 17 }), ...canon({ t0: tercera, x: 0.97, n: papel * 0.05, ang: -1.94, semilla: 18 }));
  } else {
    rafagas.push(...canon({ t0: tercera, x: 0.5, n: papel * 0.1, v: 2900, abanico: 1.1, semilla: 17 }));
  }
  return { rafagas: espaciaDestellos(rafagas), dura, guirnalda: true, truenos, momentos: momentosDe(dura) };
}

/** Las gracias por un apoyo: el papel salta desde las dos orillas, como un aplauso, sin cohetes ni destellos. */
export function guionDelApoyo(fuerza = 1): Guion {
  const n = ANTES.apoyo(fuerza).piezas * 10;
  const dura = 4.8 + fuerza * 0.4;
  const listones = 12 + fuerza * 6;
  const rafagas: Rafaga[] = [];
  for (let i = 0; i < 3; i++) {
    rafagas.push(
      ...canon({ t0: i * 0.8, x: 0.04, n: (n * [0.22, 0.14, 0.09][i]), ang: -1.2, listones, semilla: 21 + i * 2 }),
      ...canon({ t0: i * 0.8 + 0.2, x: 0.96, n: (n * [0.22, 0.14, 0.09][i]), ang: -1.94, listones, semilla: 22 + i * 2 }),
    );
  }
  rafagas.push(...lluvia({ t0: 1.6, dura: 1.6, n: n * 0.1, vida: 3, semilla: 27 }));
  return { rafagas, dura, guirnalda: true, truenos: [], momentos: momentosDe(dura) };
}

/** La despedida de un tema: mucho papel, pero despacio y sin estallar. */
export function guionDeDespedida(): Guion {
  const dura = 7;
  return {
    rafagas: lluvia({ t0: 0, dura: 3.2, n: ANTES.despedida.piezas * 10 - 24, listones: 24, vida: 5.4, semilla: 71 }),
    dura, guirnalda: true, truenos: [], momentos: momentosDe(dura),
  };
}

/** El cierre de la temporada: la fiesta del voto de más peso, con una salva final a todo lo ancho. */
export function guionDelCierre(): Guion {
  const voto = guionDelVoto(6);
  const t = voto.dura - 1.2;
  const salva = [0.14, 0.5, 0.86].flatMap((x, i) => cohete({ t: t + i * 0.36, x, y: 0.26, r: 280, n: 220, semilla: 60 + i, tipo: "palmera", fulgor: 0.3, papel: 120 }));
  const dura = voto.dura + 1.6;
  return { ...voto, rafagas: espaciaDestellos([...voto.rafagas, ...salva, ...lluvia({ t0: t, dura: 1, n: 500, vida: 2.6, semilla: 63 })]), dura, truenos: [...voto.truenos, t, t + 0.36, t + 0.72], momentos: momentosDe(dura) };
}

/** Las piezas de una fiesta en calidad ligera: una parte del papel, sin cohetes ni luces. */
export function aligeraRafagas(rafagas: readonly Rafaga[], parte: number): Rafaga[] {
  return rafagas
    .filter((r) => r.clase !== "chispa" && r.clase !== "fulgor" && r.clase !== "anillo" && r.clase !== "humo")
    .map((r) => ({ ...r, n: Math.max(1, Math.round(r.n * parte)) }));
}

/** La versión ligera de un guion: la fiesta como era antes. */
export function aligera(g: Guion, parte: number): Guion {
  return { ...g, rafagas: aligeraRafagas(g.rafagas, parte), truenos: [], dura: Math.min(g.dura, 4) };
}

export { PAPELES };
