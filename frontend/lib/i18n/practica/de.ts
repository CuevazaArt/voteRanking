// Practice votes tied to the wallet (docs/PRACTICA.md). Same shape as es.ts.
import type { PRACTICA_ES } from "./es.ts";

export const PRACTICA_DE: typeof PRACTICA_ES = {
  boton: (n: string) => `Mit ${n} üben`,
  nota: "Probier das Abstimmen erst aus: ohne Signatur, ohne Kosten, und es zählt nicht.",
  guardando: "Wird gespeichert…",
  titulo: "Übungsstimme gespeichert",
  sello: "Übung",
  quedo: (n: string) => `Deine Übungsstimme in diesem Thema liegt bei ${n}. Sie zählt nicht und verschiebt keinen Platz.`,
  deVerdad: "Wenn du wirklich abstimmst, bittet dich Xaman hier um deine Signatur, und deine Stimme wird ins Ledger geschrieben.",
  votar: "Wirklich abstimmen",
  aqui: "Deine Übungsstimme liegt hier bei {nombre}. Sie zählt nicht.",
  marca: "Übungsstimme",
  quitar: "Meine Übungsstimme entfernen",
  trove: {
    titulo: "Übungsstimmen",
    que: "Sie zählen nicht. Nur du siehst sie, auf jedem Gerät, auf dem du diese Wallet verbindest, bis die Saison endet.",
    quitarEn: (tema: string) => `Meine Übungsstimme entfernen in: ${tema}`,
  },
};
