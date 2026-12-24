// Soporte, términos y privacidad en portugués de Brasil (pt-BR). BORRADOR de
// traducción hecha desde es.ts (el texto de origen), con exactamente la misma
// forma. Los textos legales siguen siendo borradores pendientes de revisión de
// un abogado; la traducción tampoco la ha revisado una persona nativa.
import type { TextosLegales } from "./tipos.ts";

export const PT: TextosLegales = {
  enlaces: { soporte: "Suporte", terminos: "Termos", privacidad: "Privacidade" },
  indice: "Nesta página",
  aviso: {
    titulo: "Versão provisória",
    texto:
      "Este texto é um rascunho preparado sem assessoria jurídica. Não é um documento em vigor nem constitui "
      + "aconselhamento jurídico. Ele precisa ser revisado por um advogado da jurisdição onde o projeto operar antes "
      + "de ser publicado como definitivo, então pode mudar.",
    traduccion: "Este texto foi traduzido do espanhol, e a tradução também é um rascunho.",
    fecha: "Rascunho de 22 de dezembro de 2026.",
  },

  soporte: {
    titulo: "Suporte",
    descripcion:
      "Ajuda para conectar sua carteira Xaman e votar no voteRanking, que hoje funciona só na Testnet da XRPL. "
      + "Dúvidas frequentes e como escrever para a equipe.",
    entrada: "Alguma coisa não deu certo? Aqui está o que mais perguntam. E, se não encontrar, escreva para nós: quem lê é uma pessoa.",
    dibujo: "Uma lanterninha de papel que balança e ilumina um celular com um tique verde na tela.",
    secciones: [
      {
        titulo: "Antes de começar",
        parrafos: [
          "O voteRanking é um protótipo experimental. Funciona {b:só na Testnet da XRPL}, com XRP de teste "
          + "que não vale dinheiro. Você pode ver os rankings, os gráficos e o fórum sem carteira; ela só é necessária para votar.",
        ],
        puntos: [],
      },
      {
        titulo: "Conectar o Xaman e votar",
        parrafos: [
          "O {guia:guia da carteira} explica passo a passo, do zero. Resumindo:",
        ],
        puntos: [
          "Instale o Xaman no seu celular e crie uma conta nova, só para brincar. Ative o {b:Developer mode} e mude para {b:XRPL Testnet}.",
          "Consiga XRP de teste pelo próprio Xaman ou na {grifo:torneira oficial}. É grátis e não vale dinheiro.",
          "Abra um ranking no voteRanking, toque no botão de votar ao lado do seu favorito e conecte o Xaman: "
          + "no computador, você escaneia um QR code; no celular, o Xaman abre a partir da página.",
          "Confira no Xaman se aparece {b:XRPL Testnet} e deslize para assinar. O voto é confirmado alguns segundos depois.",
        ],
      },
      {
        titulo: "Se algo der errado",
        parrafos: [],
        puntos: [
          "{b:O pedido de assinatura não serve mais.} Os pedidos do Xaman expiram depois de um tempo. Vote de novo pelo site e um novo será criado.",
          "{b:O Xaman diz que a conta não existe.} Na Testnet, uma conta só passa a existir quando recebe XRP de teste. Peça na torneira e tente outra vez.",
          "{b:O Xaman está na rede errada.} Para votar hoje, a conta precisa ser da Testnet. O {guia:guia} mostra como conferir.",
          "{b:Meu voto não aparece.} Espere alguns segundos e recarregue. Você pode conferir seus votos em {misVotos:Meus votos}.",
          "{b:O app do Xaman não abre ou trava.} Para problemas do app, a {ayudaXaman:ajuda oficial do Xaman} é o melhor lugar.",
        ],
      },
      {
        titulo: "Proteja sua carteira",
        parrafos: [
          "O voteRanking {b:nunca} vai pedir sua chave secreta nem sua frase de recuperação. Se alguém pedir isso "
          + "em nome do voteRanking, não somos nós. As transações na XRPL são públicas e irreversíveis: "
          + "revise cada assinatura antes de aprová-la.",
        ],
        puntos: [],
      },
      {
        titulo: "Fale com a gente",
        parrafos: [
          "Para o que precisar da equipe, use o {contacto:formulário de contato}. Não precisa de carteira nem de conta. Escolha o motivo mais parecido:",
        ],
        puntos: [
          "{motivoFalla}: se alguma coisa do site não funciona.",
          "{motivoDatos}: para pedir acesso, correção ou exclusão dos seus dados.",
          "{motivoRetiro}: para pedir a remoção de um conteúdo.",
        ],
      },
    ],
    relacionadas: "Você também pode ler os {terminos:termos de uso} e o {privacidad:aviso de privacidade}.",
  },

  terminos: {
    titulo: "Termos de uso",
    descripcion:
      "As regras de uso do voteRanking, um protótipo experimental na Testnet da XRPL: votar não é apostar, "
      + "sem custódia de fundos e sem garantias. Versão provisória.",
    entrada: "As regras para usar o voteRanking. Votar é opinar: não é apostar nem investir.",
    dibujo: "Um pergaminho de papel picado com um lápis que ainda escreve linhas, entre estrelinhas que piscam.",
    secciones: [
      {
        titulo: "0. Protótipo experimental",
        parrafos: [
          "O voteRanking é um {b:protótipo experimental} que funciona {b:só na Testnet da XRPL}, com XRP de teste "
          + "{b:sem valor econômico}. Não usa dinheiro real. Nada na plataforma é uma oferta, uma aposta, um jogo de azar, "
          + "um investimento nem um convite para comprar ativos.",
        ],
        puntos: [],
      },
      {
        titulo: "1. O que é o voteRanking",
        parrafos: [
          "O voteRanking é uma plataforma de classificação e ordenação coletiva. As comunidades de fãs criam rankings, "
          + "indicam candidatos e votam na ordem deles usando carteiras do XRP Ledger (\"XRPL\").",
        ],
        puntos: [],
      },
      {
        titulo: "2. Votar não é apostar",
        parrafos: [],
        puntos: [
          "Um voto é uma {b:expressão de preferência}, não uma aposta, um jogo de azar nem um investimento.",
          "{b:Ninguém recebe dinheiro, XRP, tokens nem prêmios em dinheiro} pelo resultado de um ranking.",
          "O único resultado de votar é a {b:posição} do candidato no ranking e, para o fã, a posição dele no ranking de fãs.",
          "Os drops pagos para votar de novo são uma {b:contribuição ao projeto} para sua manutenção e desenvolvimento. "
          + "{b:Não são reembolsáveis} e não dão direito a nenhuma participação, rendimento ou propriedade.",
        ],
      },
      {
        titulo: "3. Carteiras e transações",
        parrafos: [],
        puntos: [
          "Para votar, você usa sua própria carteira da XRPL. Você guarda suas chaves; o voteRanking {b:nunca} vai pedir sua chave secreta nem sua frase de recuperação.",
          "As transações na XRPL são {b:públicas e irreversíveis}. Revise cada pagamento antes de assiná-lo.",
          "A reserva de XRP que a XRPL bloqueia ao ativar uma conta é exigida pela rede, não pelo voteRanking.",
          "Enquanto o projeto operar na {b:Testnet}, os votos usam XRP de teste sem valor.",
        ],
      },
      {
        titulo: "4. Seu voto, Empurrões e regras",
        parrafos: [],
        puntos: [
          "Cada carteira tem um voto por ranking e por temporada, chamado “Seu voto”. Ele não tem preço além do valor e da taxa mínimos da própria rede. Os votos adicionais, chamados “Empurrões”, custam drops conforme a tabela publicada.",
          "As regras de custo podem mudar entre temporadas; as mudanças serão anunciadas antes de entrarem em vigor.",
          "Os Empurrões custam o maior de dois preços: um sobe a cada Empurrão da sua carteira e o outro com os Empurrões que o candidato já tem na temporada, de qualquer carteira. A escala fica fixa quando cada temporada abre.",
          "Jogo limpo: gastar muito da sua própria carteira é permitido, a um preço que continua subindo. Fingir ser muitas pessoas não é: são proibidas as fazendas de carteiras, os bots, as contas falsas e os votos divididos entre carteiras controladas pela mesma pessoa ou grupo, assim como os ataques à plataforma e a exploração de falhas.",
          "Pena por fingir ser muitos: um aviso a cada carteira envolvida e depois a expulsão, sem segunda chance. As carteiras expulsas perdem os votos e o acesso ao fórum, ficam marcadas publicamente como sancionadas, e a conta que as financiou pode entrar na lista negra. Se você acha que uma carteira foi marcada por engano, avise pelo {contacto:formulário de contato}.",
        ],
      },
      {
        titulo: "5. Conteúdo dos usuários",
        parrafos: [],
        puntos: [
          "O que você publicar (indicações, nomes, comentários no fórum, imagens) deve respeitar a {politica:política de conteúdo}.",
          "Você mantém seus direitos sobre seu conteúdo e concede ao voteRanking uma licença não exclusiva e gratuita para "
          + "exibi-lo dentro da plataforma e em sua divulgação sem fins lucrativos.",
          "Os nomes e marcas dos candidatos pertencem aos seus titulares. Citá-los em um ranking não implica afiliação nem endosso.",
        ],
      },
      {
        titulo: "5-A. Sem afiliação com os titulares",
        parrafos: [],
        puntos: [
          "O voteRanking {b:não tem relação, patrocínio nem aval} dos donos dos personagens, obras, marcas ou pessoas que aparecem nos rankings.",
          "Os rankings citam os candidatos {b:só em texto}, como expressão da opinião dos fãs.",
          "As {b:imagens oficiais e os logos} são exibidos somente com licença do titular.",
          "A {b:arte doada} é exibida só sob a licença de doações do projeto.",
          "A {b:fan art} é sempre exibida como fan art, com crédito ao autor, e {b:nunca como oficial}.",
        ],
      },
      {
        titulo: "6. Sem custódia de fundos",
        parrafos: [],
        puntos: [
          "O voteRanking e seus operadores {b:não custodiam, guardam, administram nem controlam} fundos, chaves privadas, frases de recuperação ou carteiras dos usuários.",
          "Cada usuário assina suas transações com sua própria carteira e é o único responsável por ela.",
          "O voteRanking não é um banco, exchange, casa de apostas, plataforma de investimento nem prestador de serviços de ativos virtuais.",
        ],
      },
      {
        titulo: "7. Sem garantias",
        parrafos: [
          "O voteRanking é oferecido {b:\"no estado em que se encontra\" e \"conforme a disponibilidade\"}, sem garantias de nenhum tipo, "
          + "expressas ou implícitas, incluindo as de funcionamento, comerciabilidade, adequação a um fim específico, exatidão dos "
          + "rankings, segurança ou ausência de erros.",
        ],
        puntos: [],
      },
      {
        titulo: "8. Limitação de responsabilidade",
        parrafos: ["Na máxima medida permitida pela lei aplicável:"],
        puntos: [
          "O voteRanking, seus operadores, colaboradores e contribuidores {b:não serão responsáveis} por danos diretos, indiretos, "
          + "incidentais, especiais, consequenciais ou punitivos, nem por perda de fundos, dados, lucros ou oportunidades, "
          + "decorrentes do uso ou da impossibilidade de usar a plataforma.",
          "Isso inclui perdas causadas por erros do usuário, falhas ou mudanças da rede XRPL, carteiras ou serviços de terceiros, "
          + "ataques cibernéticos ou erros do software.",
          "Se alguma responsabilidade não puder ser excluída, ela ficará limitada ao valor com que o usuário tiver contribuído para o "
          + "voteRanking nos doze meses anteriores, ou ao mínimo permitido pela lei.",
          "O usuário usa a plataforma por sua própria conta e risco e aceita isentar o voteRanking de reclamações "
          + "decorrentes do seu uso indevido.",
        ],
      },
      {
        titulo: "9. Mudanças",
        parrafos: ["Estes termos podem ser atualizados. A versão em vigor e a data dela estarão sempre publicadas na plataforma."],
        puntos: [],
      },
      {
        titulo: "10. Contato e lei aplicável",
        parrafos: [
          "Para escrever para a equipe, use o {contacto:formulário de contato} do site.",
          "A definir: entidade responsável, e-mail de contato, jurisdição e lei aplicável.",
        ],
        puntos: [],
      },
    ],
    contenido: {
      titulo: "Política de conteúdo e remoção",
      entrada: "Que conteúdo é permitido no voteRanking e como pedir a remoção de algo.",
      secciones: [
        {
          titulo: "1. O que é permitido",
          parrafos: [
            "O voteRanking é permissivo com os temas: qualquer comunidade pode ranquear qualquer coisa, por mais trivial que seja. "
            + "Espera-se um debate apaixonado entre fãs.",
          ],
          puntos: [],
        },
        {
          titulo: "1-A. Nomes, imagens e aviso de não afiliação",
          parrafos: ["O voteRanking não tem relação com os donos dos personagens, obras ou marcas citados nos rankings."],
          puntos: [
            "{b:Nomes em texto:} são permitidos para opinar e comparar.",
            "{b:Imagens oficiais e logos:} somente com licença do titular.",
            "{b:Arte doada:} somente sob a licença de doações do projeto.",
            "{b:Fan art:} é marcada como fan art, com crédito ao autor, e nunca é apresentada como oficial.",
            "Um candidato sem imagem licenciada aparece com o nome dele e um design genérico do voteRanking.",
          ],
        },
        {
          titulo: "2. O que não é permitido",
          parrafos: [],
          puntos: [
            "Conteúdo ilegal, ou que promova violência, ódio ou assédio contra pessoas ou grupos.",
            "Conteúdo sexual envolvendo menores, sem exceção.",
            "Dados pessoais de terceiros sem o consentimento deles (endereços, telefones, documentos).",
            "Rankings feitos para humilhar ou expor pessoas comuns.",
            "Fingir ser titular de direitos ou apresentar fan art como oficial.",
            "Spam, golpes ou links maliciosos.",
          ],
        },
        {
          titulo: "3. Como pedir a remoção de algo",
          parrafos: ["Qualquer pessoa pode pedir a remoção de um conteúdo, em especial titulares de direitos autorais ou de marca:"],
          puntos: [
            "Identifique o conteúdo (link ou nome do ranking e do candidato).",
            "Explique o motivo (direitos autorais, marca, privacidade, outro).",
            "Se você for titular de direitos, indique a obra protegida e declare de boa-fé que o uso não foi autorizado.",
            "Envie o pedido pelo {contacto:formulário de contato} do site, com o motivo {motivoRetiro}. "
            + "Ao enviar, você recebe um número de protocolo na tela: guarde-o.",
          ],
        },
        {
          titulo: "Depois do pedido",
          parrafos: [
            "O voteRanking vai analisar o pedido e, se for o caso, ocultar o conteúdo da plataforma. Quem publicou o conteúdo "
            + "poderá responder. Os votos e registros já gravados na XRPL são imutáveis; o que se remove é a exibição deles no voteRanking.",
          ],
          puntos: [],
        },
        {
          titulo: "4. Moderação",
          parrafos: [
            "Cada pessoa publica em seu próprio nome, não no do voteRanking. A moderação combina denúncias da comunidade e revisão da equipe, e reduz o alcance de quem espalha ódio:",
          ],
          puntos: [
            "Primeira falta confirmada: a mensagem é recolhida e perde seu cartão para compartilhar.",
            "Segunda: as novas mensagens só ficam visíveis para a pessoa e para a equipe até a equipe aprová-las.",
            "Terceira: a pessoa não pode mais escrever no fórum.",
            "Ameaças, dados pessoais de outras pessoas e material de abuso sexual infantil são removidos assim que somos avisados, e contam como falta.",
          ],
        },
      ],
    },
  },

  privacidad: {
    titulo: "Aviso de privacidade",
    descripcion:
      "Quais dados o voteRanking trata, o que é público por natureza no XRP Ledger e como pedir acesso, "
      + "correção ou exclusão dos seus dados. Versão provisória.",
    entrada: "Votar no voteRanking deixa um rastro público na blockchain. Aqui está o que é público, o que guardamos e o que não fazemos.",
    dibujo: "Um cadeado enfeitado com uma flor de cempasúchil que gira devagar, ao lado de três blocos da blockchain que brilham.",
    secciones: [
      {
        titulo: "1. O que é público por natureza",
        parrafos: [
          "Votar no voteRanking é enviar um {b:pagamento no XRP Ledger}. Isso torna {b:públicos e permanentes}, para qualquer pessoa que consulte a rede:",
        ],
        puntos: [
          "O endereço da sua carteira.",
          "O valor, a data e o memo do voto (comunidade, ranking e candidato).",
          "O voteRanking não pode apagar nem ocultar esses dados da rede.",
        ],
      },
      {
        titulo: "2. O que o voteRanking trata",
        parrafos: [],
        puntos: [
          "{b:Endereço da carteira e votos}, lidos da XRPL para calcular os rankings e o ranking de fãs.",
          "{b:Dados que você decidir fornecer}, como um apelido, sua participação no fórum ou o crédito de uma doação.",
          "{b:O que você escrever no formulário de contato}: seu nome, seu e-mail, o motivo e a mensagem, com a data, para podermos "
          + "atender você. Só a equipe lê. Seu endereço de internet não é guardado: só uma marca que muda todo dia e serve para limitar "
          + "os envios. O tempo de guarda dessas mensagens ainda será definido.",
          "{b:Traduções do fórum}: quando alguém toca em Traduzir em uma mensagem do fórum, o texto dessa mensagem é enviado a um "
          + "provedor de tradução automática e a tradução é guardada para ser mostrada a quem pedir depois. Para limitar quantas "
          + "traduções cada visitante pede, é guardada uma marca que muda todo dia, não o seu endereço de internet. Se você remover "
          + "sua mensagem, as traduções guardadas dela também são apagadas.",
          "{b:Dados técnicos mínimos} para operar o site (por exemplo, registros do servidor), guardados pelo tempo necessário.",
          "{b:Denúncias de um toque}: quando você toca em Denunciar, guardamos o que foi denunciado, a página, a hora e o idioma da página. Se a sua conta está aberta, "
          + "guardamos também a sua carteira; se não, uma impressão que muda todo dia, nunca o seu endereço de internet. Só a equipe vê. "
          + "Tudo é apagado depois de 30 dias, um prazo que um advogado ainda precisa revisar.",
          "{b:Visitas, só se você disser sim}: se você aceitar a medição no aviso do site, contamos quais páginas você abre e quando conecta uma carteira, começa, assina ou conclui um voto (e em que passo um voto falha), comenta, compartilha ou envia uma mensagem de contato, junto com o idioma da página e se você chegou pelo convite da alpha. Seu navegador escolhe um código aleatório e guardamos só uma impressão assinada dele, nunca seu endereço de internet. Não usamos serviços de análise de fora. É apagado depois de 90 dias, e você pode parar e apagar quando quiser nesta página. Se seu navegador pede aos sites que não rastreiem você, não contamos nada.",
        ],
      },
      {
        titulo: "3. O que não fazemos",
        parrafos: [],
        puntos: [
          "Não pedimos sua chave secreta nem sua frase de recuperação.",
          "Não vendemos dados pessoais.",
          "Não ligamos sua carteira à sua identidade real, a menos que você mesmo torne isso público.",
        ],
      },
      {
        titulo: "4. Serviços de terceiros",
        parrafos: [
          "As carteiras (por exemplo, o Xaman) e os nós da XRPL têm suas próprias políticas de privacidade.",
          "A tradução automática é feita pela Anthropic (modelo Claude), que recebe só o texto da mensagem ou do título que se pede "
          + "para traduzir, sem a carteira de quem escreveu nem de quem pediu. A Anthropic tem sua própria política de privacidade. "
          + "Pendente: revisar com um advogado as condições de uso de dados do provedor e se é preciso avisar sobre isso junto ao botão.",
        ],
        puntos: [],
      },
      {
        titulo: "5. Seus direitos",
        parrafos: [
          "Você pode pedir acesso, correção ou exclusão dos dados que o voteRanking guarda fora da blockchain pelo "
          + "{contacto:formulário de contato} do site, com o motivo {motivoDatos}. Ao enviar, você recebe um número de protocolo na tela.",
          "A definir: e-mail de contato, quando o projeto tiver um domínio, e os direitos aplicáveis conforme a jurisdição.",
        ],
        puntos: [],
      },
    ],
  },
};
