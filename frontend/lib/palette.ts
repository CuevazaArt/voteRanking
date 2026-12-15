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
export const colorFor = (key: string) => {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
};
