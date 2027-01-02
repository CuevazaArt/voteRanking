// Practice votes tied to the wallet (docs/PRACTICA.md). Same shape as es.ts.
import type { PRACTICA_ES } from "./es.ts";

export const PRACTICA_DE: typeof PRACTICA_ES = {
  boton: (n: string) => `Mit ${n} üben`,
  nota: "Probier das Abstimmen erst aus: ohne Signatur, ohne Kosten, und es zählt nicht.",
  antes: "Willst du es erst ausprobieren? {conectar:Verbinde deine Wallet} und gib eine Übungsstimme ab: Sie kostet nichts und zählt nicht.",
  guardando: "Wird gespeichert…",
  titulo: "Übungsstimme gespeichert",
  sello: "Übung",
  quedo: (n: string) => `Deine Übungsstimme in diesem Thema liegt bei ${n}. Sie zählt nicht und verschiebt keinen Platz.`,
  deVerdad: "Wenn du wirklich abstimmst, bittet dich deine Wallet hier um deine Signatur, und deine Stimme wird ins Ledger geschrieben.",
  votar: "Wirklich abstimmen",
  aqui: "Deine Übungsstimme liegt hier bei {nombre}. Sie zählt nicht.",
  quitar: "Meine Übungsstimme entfernen",
  quitarPregunta: "Deine Übungsstimme in diesem Thema entfernen? Sie wird aus deinem Konto gelöscht.",
  trove: {
    titulo: "Übungsstimmen",
    que: "Sie zählen nicht. Nur du siehst sie, auf jedem Gerät, auf dem du diese Wallet verbindest, bis die Saison endet.",
    quitarEn: (tema: string) => `Meine Übungsstimme entfernen in: ${tema}`,
  },
};
