// Practice votes tied to the wallet (docs/PRACTICA.md). Same shape as es.ts.
import type { PRACTICA_ES } from "./es.ts";

export const PRACTICA_PT: typeof PRACTICA_ES = {
  boton: (n: string) => `Treinar com ${n}`,
  nota: "Experimente o voto antes: sem assinar, sem custo e sem contar.",
  antes: "Quer experimentar antes? {conectar:Conecte sua carteira} e dê um voto de treino: não custa nada e não conta.",
  guardando: "Salvando…",
  titulo: "Voto de treino salvo",
  sello: "Treino",
  quedo: (n: string) => `Seu voto de treino neste tema está com ${n}. Ele não conta e não muda nenhuma posição.`,
  deVerdad: "Quando você vota de verdade, é aqui que sua carteira pede sua assinatura e o voto fica escrito no ledger.",
  votar: "Votar de verdade",
  aqui: "Seu voto de treino aqui está com {nombre}. Ele não conta.",
  quitar: "Tirar meu voto de treino",
  quitarPregunta: "Tirar seu voto de treino neste tema? Ele é apagado da sua conta.",
  trove: {
    titulo: "Votos de treino",
    que: "Eles não contam. Só você os vê, em qualquer aparelho onde conectar esta carteira, até a temporada terminar.",
    quitarEn: (tema: string) => `Tirar meu voto de treino em: ${tema}`,
  },
};
