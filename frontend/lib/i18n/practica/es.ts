// Los votos de práctica por wallet (docs/PRACTICA.md), en español: el diccionario de origen,
// como lib/i18n/es.ts. Cada idioma tiene aquí su archivo.
export const PRACTICA_ES = {
  /** En la hoja del voto, debajo de las opciones de verdad. */
  boton: (n: string) => `Practicar con ${n}`,
  nota: "Prueba el voto antes: no se firma, no cuesta y no cuenta.",
  /** Antes de conectar la wallet, en la hoja del voto y en la guía: que se puede practicar. En la hoja, {conectar} es el botón. */
  antes: "¿Quieres probar primero? {conectar:Conecta tu wallet} y haz un voto de práctica: no cuesta y no cuenta.",
  guardando: "Guardando…",
  /** Con la práctica guardada: el título, el sello (también junto al candidato, en la mesa), cómo quedó y qué cambia en un voto de verdad. */
  titulo: "Voto de práctica guardado",
  sello: "Práctica",
  quedo: (n: string) => `Tu voto de práctica en este tema está con ${n}. No cuenta y no mueve ningún lugar.`,
  deVerdad: "Cuando votas de verdad, aquí tu wallet te pide firmar y tu voto queda escrito en el ledger.",
  votar: "Votar de verdad",
  /** En la mesa del tema y en la hoja. `{nombre}` llega como pieza. */
  aqui: "Tu voto de práctica aquí está con {nombre}. No cuenta.",
  quitar: "Quitar mi voto de práctica",
  /** Como todo lo que borra, pregunta antes (lib/confirmar.ts). */
  quitarPregunta: "¿Quitar tu voto de práctica en este tema? Se borra de tu cuenta.",
  /** Su parte en Trove, aparte de los votos. */
  trove: {
    titulo: "Votos de práctica",
    que: "No cuentan. Solo tú los ves, en cualquier aparato donde conectes esta wallet, hasta que cierre la temporada.",
    /** El nombre del botón para quien usa un lector de pantalla: hay uno por tema. */
    quitarEn: (tema: string) => `Quitar mi voto de práctica en: ${tema}`,
  },
};
