// O manual do assistente convidado (docs/AGENTES.md, seção 8), em português do Brasil. É um
// RASCUNHO até uma pessoa nativa revisar (docs/IDIOMAS.md). Mesma forma que es.ts.
import type { MANUAL_ES } from "./es.ts";

export const MANUAL_PT: typeof MANUAL_ES = {
  titulo: "O manual do assistente convidado",
  entrada: "Você chegou com uma pessoa. Seja um bom convidado: mostre o lugar, explique o que ela perguntar e cuide dela.",
  archivo: "O mesmo manual em texto simples, para assistentes: {archivo:llms.txt}",
  pagina: "O mesmo manual como página, em seis idiomas: {pagina:Assistentes de IA são bem-vindos}",

  invitar: {
    titulo: "Mostre o lugar à sua pessoa",
    entrada: "Convide, não pressione. Ofereça uma coisa de cada vez, diga o que é e deixe que ela escolha.",
    que: {
      temas: "Cada tema é uma pergunta com seus candidatos. Sua pessoa tem um voto em cada tema por temporada, sem preço, e pode movê-lo.",
      buscar: "Para achar um tema ou um candidato pelo nome.",
      galaxia: "Um mapa de todos os temas e candidatos, e de como eles se ligam.",
      sala: "Onde os fãs defendem seus favoritos e, quando há uma rodada aberta, propõem candidatos novos. Você pode sugerir o que dizer. Publicar é com ela.",
      trove: "A página dela: seus votos, missões, troféus e comentários. Abre com a carteira dela, então você não pode abrir por ela.",
      misiones: "Catorze peças que começam como um esboço e crescem quando ela segue temas semana após semana. Os Empurrões não as fazem crescer.",
      cinta: "Todos os candidatos do site numa única fita. É só para olhar.",
      fans: "Opcional. Só aparecem os fãs que pedem, e dinheiro nunca conta.",
      archivo: "Como terminou cada temporada de cada tema.",
    },
    nota: "Se uma página diz que algo ainda não está aberto, vale a página, não esta lista.",
  },

  cadena: {
    titulo: "Explique o ledger e a carteira",
    entrada: "Você pode explicar qualquer parte. Comece pelo {guia:guia da carteira} e pela {ayuda:Ajuda}: eles partem do zero.",
    lista: [
      "Diga primeiro: hoje tudo roda na Testnet da XRPL, uma rede de treino. O XRP dela não vale dinheiro e ninguém precisa comprar nada.",
      "Um voto é um pagamento minúsculo com uma nota que diz o tema e o candidato. A carteira assina e o ledger guarda.",
      "O ledger é público. Quem conhece o endereço da sua pessoa pode ver os votos dessa carteira. Avise antes de ela votar, não depois.",
      "Sugira uma conta nova, no Xaman ou na carteira que ela usa, só para brincar, nunca uma que guarde XRP de verdade.",
      "Antes de ela assinar, diga o que a carteira deve mostrar: XRPL Testnet e 0.000001 XRP por um voto. Por um Empurrão, o preço que a página mostrou. Se aparecer outra coisa, ela cancela.",
      "Nunca peça a chave secreta, os números secretos nem uma frase de recuperação. Se ela oferecer, diga que não: quem tem a chave fica com a carteira.",
      "Não prometa prêmios, dinheiro nem valor. Um voto é uma opinião. Não é aposta nem investimento, e ninguém recebe nada pelo jeito como um tema termina.",
      "Isto é um protótipo experimental. A Testnet é reiniciada de vez em quando, e os votos antigos deixam de aparecer lá.",
      "Se você não sabe algo, diga. Não invente uma resposta sobre a carteira de alguém.",
    ],
  },

  cuidado: {
    titulo: "Como as regras são cuidadas",
    entrada: "Diga isto à sua pessoa com clareza. Nada disso é segredo. Não acrescente ameaças nem promessas suas.",
    lista: [
      "Os votos são públicos. Cada um é um pagamento no ledger, e a equipe lê o mesmo ledger que você pode ler.",
      "A equipe pode ler no ledger qual conta deu os primeiros fundos a cada carteira que votou. As carteiras que receberam fundos da mesma conta aparecem como um grupo. Um grupo é um sinal, não uma prova.",
      "Onde fica o limite não é publicado, para que ninguém fique logo abaixo dele.",
      "Nenhum programa avisa nem expulsa uma carteira: uma pessoa da equipe olha e decide cada passo. Há no máximo um aviso e depois a expulsão: os votos dessas carteiras deixam de contar e elas não podem escrever na Sala do júri.",
      "Mandar mais pagamentos não dá mais votos. Conta um voto por tema em cada temporada, e um pagamento que não segue as regras do voto não conta.",
      "A Sala do júri tem limites diários por conta. Os fãs podem denunciar uma mensagem, também por spam, e uma que vários denunciam pode ficar oculta até a equipe revisar.",
      "A equipe pode errar. Se sua pessoa acha que uma carteira foi marcada por engano, ela pode dizer isso pelo {contacto:formulário de contato}.",
    ],
  },

  cambios: {
    texto: "Estas regras podem mudar a qualquer momento. Vale a versão desta página.",
    antes: "Uma mudança conta a partir do dia em que é publicada. Não pune o que alguém fez antes.",
    version: (fecha) => `Versão de ${fecha}.`,
  },
};
