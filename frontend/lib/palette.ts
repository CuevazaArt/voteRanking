// Colores de las gráficas, de la identidad "Verbena" (docs/IDENTIDAD.md): los
// cinco papeles de la fiesta y cinco vecinos suyos. Todos se distinguen sobre
// el fondo de noche con contraste de texto (lib/verbena.test.ts lo revisa).
// El color nunca es la única señal: siempre hay nombre, número o posición.
export const PALETTE = [
  "#ff5fa8", // rosa mexicano
  "#ffb52e", // cempasúchil
  "#bde84a", // lima
  "#5fb4ff", // cielo
  "#b794ff", // jacaranda
  "#ff8a4c", // mandarina
  "#2fd6c3", // turquesa
  "#ff7a7a", // sandía
  "#e87cf5", // buganvilia
  "#5edb8b", // nopal
];

/** Un color estable para cada cosa: el mismo nombre siempre da el mismo color. */
const indiceDe = (key: string) => {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % PALETTE.length;
};

export const colorFor = (key: string) => PALETTE[indiceDe(key)];

/**
 * Colores de un ranking entero, para que dos candidatos cercanos no se pinten
 * igual. Recibe los candidatos en el orden en que se muestran (el 1º primero).
 * Cada uno conserva su color de siempre (colorFor) mientras no choque con
 * alguno de los anteriores a él dentro de una ventana del tamaño de la paleta;
 * si choca, toma el siguiente color libre. Así, cualquier tramo de diez
 * lugares seguidos lleva diez colores distintos, y con más de diez candidatos
 * los colores solo se repiten entre candidatos lejanos.
 */
export const coloresDeRanking = (keys: readonly string[]): Record<string, string> => {
  const colores: Record<string, string> = {};
  const recientes: number[] = [];
  for (const key of keys) {
    if (key in colores) continue;
    let i = indiceDe(key);
    for (let paso = 0; paso < PALETTE.length && recientes.includes(i); paso += 1) {
      i = (i + 1) % PALETTE.length;
    }
    colores[key] = PALETTE[i];
    recientes.push(i);
    if (recientes.length > PALETTE.length - 1) recientes.shift();
  }
  return colores;
};

/** El color de un candidato con los de su ranking, o el de siempre si no está. */
export const colorEn = (colores: Record<string, string> | undefined, key: string) =>
  colores?.[key] ?? colorFor(key);
