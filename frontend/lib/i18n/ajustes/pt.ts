// Ajustes e o ícone na tela de início (docs/EN_EL_CELULAR.md), em português do Brasil. Rascunho: mesma forma que es.ts.
import type { AJUSTES_ES } from "./es.ts";

export const AJUSTES_PT: typeof AJUSTES_ES = {
  abrir: "Ajustes",
  titulo: "Ajustes",
  icono: {
    titulo: "voteRanking na sua tela de início",
    que: "Deixe o ícone junto dos seus apps e abra com um toque. É o mesmo site, na sua própria janela.",
    boton: "Pôr o ícone",
    puesta: "Pronto. Procure o ícone do voteRanking na sua tela de início.",
    cancelada: "Sem problema. Continua aqui quando você quiser.",
    yaPuesta: "Você já usa o voteRanking pelo ícone.",
    iphone: {
      titulo: "No iPhone e no iPad são dois passos",
      compartir: "Toque em Compartilhar. No Safari pode estar dentro do menu de três pontos.",
      agregar: "Escolha “Adicionar à Tela de Início”.",
      nota: "O ícone abre o voteRanking na sua própria janela. Na primeira vez, conecte sua wallet ali de novo.",
    },
    menu: "Abra o menu do seu navegador e escolha “Adicionar à tela inicial” ou “Instalar app”.",
    otroAparato: "Isto é para o seu celular: abra o voteRanking nele e toque na engrenagem.",
  },
  sonido: "A música e os efeitos da festa.",
  volumen: { titulo: "Volume baixo", que: "A música, a festa e os toques soam mais baixo." },
  toques: { titulo: "Som ao tocar", que: "Uma nota curta de marimba em botões e links.", primero: "Primeiro, ligue o som." },
  letrero: {
    nombre: "O som do teatro", espera: "Toque para ouvir", suena: "A música está tocando", bajar: "Baixar", apagar: "Desligar",
    bajo: "Agora está mais baixo. Mude em Ajustes.",
    apagado: "Som desligado. Ligue no alto-falante lá em cima.",
  },
  animaciones: "Tudo o que se move. Desligadas, o site fica parado.",
  cuenta: {
    titulo: "Sua conta",
    que: "Seu apelido, sua foto, sua privacidade e sua wallet.",
    abrir: "Abrir minha conta",
  },
  guardar: {
    boton: "Salvar e sair",
    nota: "O que você escolher fica guardado neste aparelho.",
    dicho: "Ajustes salvos.",
  },
  invitacion: {
    titulo: "Deixamos o voteRanking na sua tela de início?",
    que: "Volte a votar com um toque. Também fica em Ajustes, a engrenagem lá em cima.",
    no: "Agora não",
  },
};
