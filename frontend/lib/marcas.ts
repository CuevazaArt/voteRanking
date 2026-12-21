// Las marcas de los tipos de la red: forma y color. La forma basta para
// distinguirlos sin ver el color (docs/ACCESIBILIDAD.md).
import type { Tipo } from "./mapa";

/** Trazos en una caja de 24 × 24. */
export const MARCAS: Record<Tipo, { color: string; trazo: string }> = {
  // Un sistema: un rombo con su órbita.
  ranking: { color: "#ff8a4c", trazo: "M12 .5a11.5 11.5 0 1 0 0 23 11.5 11.5 0 0 0 0-23ZM12 2.4a9.6 9.6 0 1 1 0 19.2 9.6 9.6 0 0 1 0-19.2ZM12 5 19 12 12 19 5 12Z" },
  // Una galaxia: un núcleo con dos brazos.
  comunidad: { color: "#ffb52e", trazo: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM10 1C17 .5 23 5.500 23 13c0 2-.6 4-1.600 5.500C21.500 11 17.500 5 10 4.200ZM14 23C7 23.500 1 18.500 1 11c0-2 .6-4 1.600-5.500C2.500 13 6.500 19 14 19.800Z" },
  categoria: { color: "#bde84a", trazo: "M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" }, // cuadro
  clase: { color: "#5edb8b", trazo: "M12 2 21.5 7.5v9L12 22l-9.5-5.5v-9Z" }, // hexágono
  tipo: { color: "#5fb4ff", trazo: "M12 2 22 9.6 18.2 21H5.8L2 9.6Z" }, // pentágono
  dimension: { color: "#2fd6c3", trazo: "M12 2.5 22.5 21h-21Z" }, // triángulo
  region: { color: "#b794ff", trazo: "M12 1.5a8 8 0 0 1 8 8c0 5.6-8 13-8 13s-8-7.4-8-13a8 8 0 0 1 8-8Z" }, // alfiler
  // Una estrella.
  candidato: { color: "#ff5fa8", trazo: "M12 .5 15 9 23.500 12 15 15 12 23.500 9 15 .500 12 9 9Z" },
  otro: { color: "#c4b9dd", trazo: "M9 2h6v7h7v6h-7v7H9v-7H2V9h7Z" }, // cruz
};
