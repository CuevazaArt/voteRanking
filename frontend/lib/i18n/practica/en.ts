// Practice votes tied to the wallet (docs/PRACTICA.md). Same shape as es.ts.
import type { PRACTICA_ES } from "./es.ts";

export const PRACTICA_EN: typeof PRACTICA_ES = {
  boton: (n: string) => `Practice with ${n}`,
  nota: "Try the vote first: nothing to sign, no cost, and it doesn't count.",
  antes: "Want to try it first? {conectar:Connect your wallet} and cast a practice vote: it costs nothing and doesn't count.",
  guardando: "Saving…",
  titulo: "Practice vote saved",
  sello: "Practice",
  quedo: (n: string) => `Your practice vote in this topic is with ${n}. It doesn't count and doesn't move any place.`,
  deVerdad: "When you vote for real, this is where your wallet asks you to sign and your vote is written on the ledger.",
  votar: "Vote for real",
  aqui: "Your practice vote here is with {nombre}. It doesn't count.",
  quitar: "Remove my practice vote",
  quitarPregunta: "Remove your practice vote in this topic? It's deleted from your account.",
  trove: {
    titulo: "Practice votes",
    que: "They don't count. Only you see them, on any device where you connect this wallet, until the season ends.",
    quitarEn: (tema: string) => `Remove my practice vote in: ${tema}`,
  },
};
