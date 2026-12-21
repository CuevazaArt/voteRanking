// Las perillas de las fiestas (docs/VOTO_Y_FIESTA.md, sección 8). Todo lo que
// decide cuánto papel cae, cuánto dura y cuándo se afloja vive aquí: para
// subir o bajar la intensidad basta cambiar estos números.

export const AJUSTES_DE_FIESTA = {
  /** Multiplica todas las piezas: 1 es la fiesta de hoy, 0.5 la mitad, 2 el doble. */
  intensidad: 1,
  /** Lo que queda de cada fiesta en calidad "ligera": un décimo, como eran antes. */
  ligera: 0.1,
  /** Destellos grandes por segundo, a lo más (WCAG 2.3.1 permite tres). */
  destellosPorSegundo: 3,
} as const;

/**
 * Los niveles de carga. La fiesta empieza en el que promete el equipo y baja
 * sola si no alcanza a dibujarse a tiempo. Con menos piezas, cada una crece,
 * para que se siga viendo llena. `puntos` es el tope de píxeles por punto.
 */
export const NIVELES = [
  { nombre: "alta", parte: 1, tamano: 1, puntos: 2 },
  { nombre: "media", parte: 0.5, tamano: 1.25, puntos: 1.5 },
  { nombre: "baja", parte: 0.25, tamano: 1.55, puntos: 1 },
  { nombre: "mínima", parte: 0.14, tamano: 1.9, puntos: 0.6 },
] as const;

export type Nivel = 0 | 1 | 2 | 3;

/** Con qué nivel empezar, según lo que el navegador dice del equipo. */
export function nivelInicial(equipo: { nucleos?: number; memoria?: number }): Nivel {
  const nucleos = equipo.nucleos ?? 8;
  const memoria = equipo.memoria ?? 8;
  if (nucleos <= 2 || memoria <= 1) return 2;
  if (nucleos <= 4 && memoria <= 3) return 1;
  return 0;
}

/** Cuadros que se miran antes de decidir, sin contar los primeros (ahí se compila el dibujo). */
export const VENTANA_DE_CUADROS = 10;
const CUADROS_DE_ARRANQUE = 3;
/** Más lento que esto (unos 40 cuadros por segundo) y la fiesta baja un nivel; mucho más, dos. */
const LENTO_MS = 25;
const MUY_LENTO_MS = 45;

/**
 * El pulso de la fiesta: se le dice cuánto tardó cada cuadro y contesta con el
 * nivel que toca. Usa la mediana, para que un tropiezo suelto no la apague.
 * Solo baja: subir a media fiesta se vería como un salto. Al último nivel, el
 * de los equipos sin tarjeta gráfica, llega solo quien va muy lento.
 */
export function pulso(inicial: Nivel) {
  let nivel: Nivel = inicial;
  let vistos = 0;
  let ventana: number[] = [];
  return {
    get nivel() { return nivel; },
    cuadro(ms: number): Nivel {
      vistos++;
      if (vistos <= CUADROS_DE_ARRANQUE || nivel === 3) return nivel;
      ventana.push(ms);
      if (ventana.length < VENTANA_DE_CUADROS) return nivel;
      const mediana = ventana.sort((a, b) => a - b)[Math.floor(ventana.length / 2)];
      ventana = [];
      if (mediana > MUY_LENTO_MS) nivel = nivel === 2 ? 3 : 2;
      else if (mediana > LENTO_MS && nivel < 2) nivel = (nivel + 1) as Nivel;
      return nivel;
    },
  };
}

export type Pulso = ReturnType<typeof pulso>;
