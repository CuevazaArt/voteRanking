// Soporte, términos y privacidad en portugués de Brasil (pt-BR). BORRADOR de
// traducción hecha desde es.ts (el texto de origen), con exactamente la misma
// forma. Los textos legales siguen siendo borradores pendientes de revisión de
// un abogado; la traducción tampoco la ha revisado una persona nativa.
import type { TextosLegales } from "./tipos.ts";

export const PT: TextosLegales = {
  enlaces: { soporte: "Ajuda", terminos: "Termos", privacidad: "Privacidade" },
  indice: "Nesta página",
  aviso: {
    titulo: "Versão provisória",
    texto:
      "Este texto é um rascunho preparado sem assessoria jurídica. Não é um documento em vigor nem constitui "
      + "aconselhamento jurídico. Ele precisa ser revisado por um advogado da jurisdição onde o projeto operar antes "
      + "de ser publicado como definitivo, então pode mudar.",
    traduccion: "Este texto foi traduzido do espanhol, e a tradução também é um rascunho.",
    fecha: "Rascunho de 2 de janeiro de 2027.",
  },

  soporte: {
    titulo: "Ajuda",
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
          + "que não vale dinheiro. Você pode ver os temas, os gráficos e a Sala do júri sem carteira; ela só é necessária para votar.",
        ],
        puntos: [],
      },
      {
        titulo: "Conectar sua carteira e votar",
        parrafos: [
          "O {guia:guia da carteira} explica passo a passo, do zero. Resumindo:",
        ],
        puntos: [
          "Instale o Xaman no seu celular e crie uma conta nova, só para brincar. Ative o {b:Developer mode} e mude para {b:XRPL Testnet}.",
          "Consiga XRP de teste pelo próprio Xaman ou na {grifo:torneira oficial}. É grátis e não vale dinheiro.",
          "Abra um tema no voteRanking, toque em {b:Votar} ao lado do seu favorito e depois em {b:É minha primeira vez}. Perguntamos sua idade uma vez por temporada. Depois, "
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
          "{b:Meu voto não aparece.} Espere alguns segundos e recarregue. Um voto só conta quando a carteira dele já tem conta aqui: se você pagou por outro app, conecte essa carteira no voteRanking antes do fim da temporada. Você pode conferir seus votos em {misVotos:Trove}.",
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
    ledger: {
      titulo: "Leia seu voto no ledger",
      entrada:
        "O ledger é o caderno público onde cada voto é escrito. Ele não é nosso: muitos computadores guardam a mesma cópia. Por isso você não precisa acreditar na gente: pode ir lá ver.",
      como: {
        titulo: "Como encontrar seu voto",
        pasos: [
          "No {misVotos:Trove}, toque em {botonLeer} ao lado de um dos seus votos. Se já leu esse voto, toque em {botonVer}.",
          "O explorador se abre: uma página pública que mostra seu pagamento exatamente como foi escrito.",
          "Quer ver para quem é o voto? Abra a segunda aba, {b:Detailed}, e olhe a primeira nota: ela diz o tema e o candidato.",
        ],
      },
      para: {
        titulo: "O que você ganha com isso",
        puntos: [
          "{b:Você mesmo confere.} Vê quando seu voto entrou e qual carteira o assinou, sem depender da gente.",
          "{b:Fica mais difícil enganar você.} A captura de tela de um pagamento pode ser falsificada. Procure o pagamento em um explorador que você mesmo abriu, não em um link que mandaram.",
          "{b:Serve fora do voteRanking.} Todos os pagamentos do XRP Ledger são lidos do mesmo jeito, venham do app que vierem.",
          "{b:É uma habilidade com futuro.} Acreditamos que essa tecnologia veio para ficar e que saber lê-la será cada vez mais útil.",
        ],
      },
      otros:
        "O XRP Ledger não é o único. Bitcoin e Ethereum têm seus próprios ledgers, com seus próprios exploradores. O XRP Ledger também tem vários: {exploradores:o xrpl.org publica uma lista}, em inglês. Para seus votos, use o que indicamos, porque hoje eles estão na Testnet, a rede de prática.",
      cuidado:
        "Ler é grátis e não é preciso conectar sua carteira nem digitar nenhuma chave. Se um explorador pedir sua chave secreta, é golpe. O ledger é público para todos: quem conhece seu endereço pode ver seus votos. E a Testnet é reiniciada de vez em quando. Depois disso, os votos antigos não aparecem mais lá.",
    },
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
          "{b:Sua idade}: antes do seu primeiro voto de cada temporada, perguntamos quantos anos você tem e guardamos só uma faixa: de 13 a 17, ou 18 ou mais. Ela fica ligada à sua carteira como parte privada do seu perfil de fã. O site não a mostra a mais ninguém.",
        ],
      },
      {
        titulo: "3-A. Carteiras de terceiros",
        parrafos: [],
        puntos: [
          "As carteiras com as quais você pode se conectar, inclusive o Xaman, são feitas por outras empresas e equipes. O voteRanking {b:não as controla, não as audita nem as garante}, e {b:não tem afiliação, patrocínio nem aval} de quem as faz.",
          "A janela de conexão mostra quais você pode usar hoje. Podemos adicionar uma carteira, colocá-la em manutenção ou retirá-la {b:a qualquer momento}. “Em manutenção” se refere à nossa conexão com essa carteira, não ao serviço dela.",
          "Sua senha, sua chave secreta, sua frase de recuperação, seus backups e o que você aprova na sua carteira são {b:responsabilidade sua}. O voteRanking {b:nunca} vai pedi-los, seja qual for a carteira que você use.",
          "Cada carteira tem os próprios termos e o próprio aviso de privacidade. Leia-os antes de usá-la.",
          "Use uma conta criada só para a Testnet. Antes de assinar, confira na sua carteira a rede e o valor.",
          "Os nomes e logos das carteiras pertencem aos seus donos. Aparecem só para você reconhecer cada uma, não como parte dos rankings.",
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
        parrafos: ["Estes termos podem mudar {b:a qualquer momento}. A versão em vigor e a data dela estarão sempre publicadas na plataforma."],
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
    // El sorteo de piezas únicas (docs/SORTEO.md): solo se muestra con el sorteo encendido.
    sorteo: {
      titulo: "Lucky Draw: sorteios de peças únicas",
      entrada: "Como funcionam os sorteios de peças únicas do site. O prêmio não tem valor econômico, e entrar não custa nada além do que a própria rede pede.",
      secciones: [
        {
          titulo: "S1. O que é o Lucky Draw",
          parrafos: [
            "O Lucky Draw é um sorteio de peças únicas do site, chamadas Treasures, entre os fãs que votam e pedem para entrar. "
            + "Ele celebra a participação: {b:ninguém paga para entrar e ninguém ganha nem perde dinheiro}.",
            "Diferente de um ranking, aqui quem decide é a sorte. Não se aposta nada, e o que se ganha não tem valor econômico.",
          ],
          puntos: [],
        },
        {
          titulo: "S2. O prêmio não tem valor econômico",
          parrafos: [],
          puntos: [
            "O prêmio é um {b:Treasure}: um desenho e uma melodia únicos, que nascem do hash que apontou quem ganhou e aparecem no Trove dessa pessoa.",
            "{b:Não tem valor econômico.} Não é dinheiro, XRP, um token nem um NFT, e não dá direito a participação, rendimento ou propriedade alguma.",
            "{b:Não pode ser transferido, vendido nem trocado}, dentro ou fora do site. É da carteira que o ganhou.",
            "O voteRanking pode retirar um Treasure se a carteira que o ganhou for banida por fingir ser muitas pessoas.",
          ],
        },
        {
          titulo: "S3. Entrar não custa nada além da rede",
          parrafos: [],
          puntos: [
            "{b:O voteRanking não cobra nada} para entrar, e não há nada a comprar para ter bilhetes.",
            "Para entrar, você assina na sua carteira um pagamento de {b:0.000001 XRP} (1 drop) para a conta do projeto. É o mínimo que a rede admite para "
            + "deixar sua entrada escrita no ledger, mais a taxa da própria rede. Não é um preço, e é igual para todos.",
            "Enquanto o projeto operar na {b:Testnet}, esse pagamento e essa taxa são XRP de teste, sem valor.",
            "Os bilhetes vêm de seguir temas, o que não custa nada: hoje, cada 3 semanas da temporada em que você seguiu algum tema rendem um bilhete. "
            + "{b:Os Empurrões não rendem bilhetes}: pagar não melhora a sua sorte.",
          ],
        },
        {
          titulo: "S4. Quem entra e quais entradas valem",
          parrafos: [],
          puntos: [
            "Só entra quem pede. Cada sorteio precisa da sua própria assinatura.",
            "{b:Só vale a entrada que nasce de um pedido do site.} Um pagamento enviado direto à rede com a nota do sorteio não participa. "
            + "Ele não é apagado nem punido: fica no ledger e aparece marcado na lista.",
            "Hoje, seu primeiro voto contado precisa ter 7 dias quando a lista fecha, e com menos de 5 pessoas não há sorteio; nesse caso nada se acumula para o próximo.",
            "Carteiras com a mesma origem contam como uma só pessoa, e carteiras banidas não entram.",
            "Pelo site só entram as contas que disseram ter 18 anos ou mais.",
          ],
        },
        {
          titulo: "S5. Como se escolhe quem ganha",
          parrafos: [],
          puntos: [
            "Há um sorteio por semana e, no fechamento de cada temporada, um para cada tema e um geral. Cada pessoa pode ganhar um sorteio semanal por temporada.",
            "Ao fechar a lista de entradas, o site a publica com o seu hash. Quem ganha sai do hash de um ledger do XRPL que ainda não existe "
            + "naquele momento, então {b:ninguém, nem o voteRanking, pode escolhê-lo}.",
            "Qualquer pessoa pode refazer a conta com o que está publicado.",
            "Se a rede já não guardar o ledger necessário, ou a rede de teste for reiniciada, esse sorteio é anulado.",
          ],
        },
        {
          titulo: "S6. O que fica público",
          parrafos: [],
          puntos: [
            "Ao entrar, {b:sua carteira, há quantas semanas você segue temas e seus bilhetes} ficam na lista pública do sorteio, e sua entrada fica escrita no ledger, "
            + "que é público e permanente. Se você ganhar, sua carteira aparece como ganhadora.",
            "{b:Em quem você votou e quais temas segue não é publicado.} Se você oculta seus votos, o site avisa antes de você assinar.",
            "No fechamento de cada temporada, o site escreve no ledger uma ata com o hash das listas e dos resultados.",
          ],
        },
      ],
    },
  },

  privacidad: {
    titulo: "Aviso de privacidade",
    fecha: "Rascunho de 2 de janeiro de 2027.",
    descripcion:
      "O que o voteRanking guarda hoje sobre você, o que todo mundo pode ver, quem mais lida com isso e como apagar. "
      + "Versão provisória.",
    entrada: "Isto é o que o site guarda hoje, quem pode ver e como apagar.",
    dibujo: "Um cadeado enfeitado com uma flor de cempasúchil que gira devagar, ao lado de três blocos da blockchain que brilham.",
    secciones: [
      {
        titulo: "1. O que todo mundo vê no XRP Ledger",
        parrafos: [
          "Votar aqui é enviar um {b:pagamento no XRP Ledger}, uma rede pública. Isso torna estes dados {b:públicos e permanentes}:",
        ],
        puntos: [
          "O endereço da sua carteira.",
          "O valor, a data e a nota de cada voto: a comunidade, o ranking e o candidato. Os pagamentos de apoio também são públicos lá.",
          "O voteRanking não pode apagar nem ocultar nada disso na rede.",
        ],
      },
      {
        titulo: "2. O que todo mundo vê neste site",
        parrafos: [],
        puntos: [
          "{b:Seu apelido, seu avatar desenhado e seu idioma}, se a sua conta guardar um. O avatar é desenhado a partir do endereço da sua carteira, e não o guardamos.",
          "{b:O que você escreve na Sala do júri}: suas mensagens, comentários e indicações, com a data e o favorito que você quiser mostrar. "
          + "Tudo fica ligado ao endereço da sua carteira, então alguém pode juntar seu apelido com seu endereço e seus votos.",
          "{b:Seus votos}. Os dados públicos deste site dizem qual endereço de carteira deu cada um, e quem conhece o seu pode consultar como ele vota. Você pode ativar "
          + "Oculto no voteRanking na sua conta, mas seus votos continuam visíveis no XRP Ledger.",
          "{b:O ranking de fãs}, só se você pedir para entrar: seu apelido, seu avatar, seu lugar e seus pontos, ligados ao seu endereço. "
          + "Dinheiro nunca conta. Você pode sair quando quiser, e ocultar seus votos também tira você dele.",
          "{b:O que a equipe decide}. O registro de moderação é público, e nada é apagado dele. Ele diz o que foi feito e por quê, "
          + "e pode mostrar o endereço da carteira. Nunca diz quem denunciou. Uma carteira expulsa por fingir ser muitas pessoas leva uma marca pública.",
        ],
      },
      {
        titulo: "3. O que a sua conta guarda",
        parrafos: [
          "Você precisa ter pelo menos 13 anos para ter uma conta e pelo menos 18 para pagar por este site. Perguntamos sua idade uma vez por temporada e confiamos na sua resposta.",
          "No site, só você vê seus temas, suas fitas e suas missões. As pessoas que administram o voteRanking podem ler o banco de dados.",
          "Aqui, uma impressão é um código calculado a partir de outro dado, não algo do seu corpo.",
        ],
        puntos: [
          "{b:Sua conta}: o endereço da sua carteira, seu apelido, seu idioma, o dia em que você a abriu e a última vez que entrou.",
          "{b:Sua faixa de idade}: de 13 a 17, ou 18 ou mais. Nunca sua idade exata nem sua data de nascimento. Ela fica ligada à sua carteira como parte privada do seu perfil de fã, e o site não a mostra a mais ninguém. "
          + "Se você disser que tem menos de 13, não abrimos a conta nem guardamos sua resposta.",
          "{b:Seus temas}, até três, se você escolher algum.",
          "{b:Suas fitas e suas missões}: a ordem que você dá a um ranking, e as etapas e os selos que ganhou. Uma fita não é um voto.",
          "{b:Quando você disse \"Continuo com…\"}: o tema e o dia, para contar suas missões e seus bilhetes. Só você vê, e isso é apagado com sua conta.",
          "{b:Suas reações e as indicações que você apoia}. As outras pessoas só veem quantas são.",
          "{b:As denúncias que você envia}: o que denunciou, o motivo e a sua nota. A equipe as lê, e o site nunca mostra que são suas.",
          "{b:Suas entradas}: uma impressão da chave de cada sessão e as datas dela. Uma sessão dura até 30 dias, mas o registro fica até você apagar a conta. "
          + "Também guardamos por cerca de um dia uma impressão do comprovante que a Xaman nos dá, para que não seja usado duas vezes.",
          "{b:Suas escolhas e suas punições, se houver}: se você oculta seus votos ou entra no ranking de fãs, e as pausas, faltas ou advertências da equipe.",
        ],
      },
      {
        titulo: "4. O que guardamos mesmo sem conta",
        parrafos: [],
        puntos: [
          "{b:Uma cópia dos votos}, lida do XRP Ledger, incluindo os pagamentos que falharam. Serve para contar, e ainda não tem data para ser apagada.",
          "{b:Totais sem nomes}. Quando uma temporada termina, guardamos quantos votos e quantas carteiras cada candidato teve. "
          + "Esses totais não dizem quais carteiras foram, e os guardamos sem data para apagar.",
          "{b:De onde vieram os primeiros fundos de uma carteira}. A equipe pode consultar no XRP Ledger qual conta pôs fundos em cada carteira que votou, e guardar a resposta. "
          + "Isso ajuda a encontrar quem finge ser muitas pessoas. Carteiras com fundos da mesma conta podem contar como uma só pessoa.",
          "{b:O que você escreve no formulário de contato}: seu nome, seu e-mail, o motivo, a mensagem, o conteúdo que você aponta, o idioma da página e a data. "
          + "Só a equipe lê. Ainda não definimos por quanto tempo guardamos isso, e você pode pedir que apaguemos.",
          "{b:Uma impressão que muda todo dia}. Ela sai do seu endereço de internet quando você usa o formulário de contato ou pede uma tradução, "
          + "e serve para limitar quantas cada pessoa envia. Guardamos a impressão, não o endereço. Em dois dias, no máximo, apagamos o que permitiria rastreá-la.",
        ],
      },
      {
        titulo: "5. Visitas, só se você disser que sim",
        parrafos: [
          "Se você aceitar a medição, contamos quais páginas abre e quando conecta uma carteira, começa, assina ou termina um voto (e em que etapa ele falha), "
          + "comenta, escreve, compartilha ou envia uma mensagem de contato. Também guardamos o idioma da página e se você chegou pelo convite da alpha.",
          "Seu navegador escolhe um código ao acaso, e guardamos só uma impressão assinada dele, nunca seu endereço de internet nem sua carteira. "
          + "Não usamos serviços de análise de fora. Apagamos em 90 dias, e você pode parar e apagar quando quiser no fim desta página. "
          + "Se o seu navegador pede aos sites que não rastreiem você, não contamos nada.",
        ],
        puntos: [],
      },
      {
        titulo: "6. O que fica no seu navegador",
        parrafos: [],
        puntos: [
          "{b:Até dois cookies}: um mantém sua sessão aberta, e o outro lembra por um ano o idioma que você escolheu. Nenhum segue você em outros sites.",
          "{b:Notas que ficam neste navegador}: seus ajustes de som e aparência, os favoritos que você escolhe sem carteira, o que já viu, se uma carteira foi conectada aqui "
          + "e sua resposta sobre a medição. Se você conectar a Xaman, o comprovante de entrada dela também fica aqui.",
          "{b:Se você conectar uma carteira que não é a Xaman}: qual é e o endereço da sua conta, até você sair. Também uma marca de que da última vez você não entrou com a Xaman, até entrar com ela de novo.",
          "{b:O que você escreve na Sala do júri antes de publicar}: o texto, o título e o favorito que você escolheu, por até 7 dias. Só recebemos quando você publica, e tudo é apagado ao publicar ou descartar.",
          "{b:Um pagamento que espera sua assinatura}: o endereço da sua carteira, o valor, a hora, o link da Xaman e, se for um voto, o ranking e o candidato. "
          + "Serve para retomá-lo e para você não pagar duas vezes. O pedido expira na Xaman depois de 10 minutos. A nota é apagada quando o pagamento é confirmado ou cancelado; "
          + "se você fechar a página antes, ela é apagada quando você abrir o site de novo com o pedido já expirado ou, se você chegou a assinar, quando seu voto já contar ou passar uma hora. "
          + "Ao sair da sessão, excluir sua conta ou entrar com outra carteira, seu endereço, o ranking e o candidato são apagados na hora; se o pedido ainda puder ser assinado, ficam só o número dele, o valor e a hora até expirar.",
          "{b:A hora em que você abriu sua sessão pela última vez}, para avisar suas outras abas.",
          "{b:As fitas que você organiza sem conta}. Quando você entra, elas podem passar para a sua conta.",
          "{b:Uma marca de um dia}, se não pudemos abrir uma conta para você. Ela não diz por quê.",
          "Você pode apagar tudo isso limpando os dados deste site no seu navegador.",
        ],
      },
      {
        titulo: "7. Quem mais lida com seus dados",
        parrafos: [],
        puntos: [
          "{b:Vercel, Render e Neon}. A Vercel entrega as páginas, a Render faz o servidor funcionar e a Neon guarda o banco de dados. O servidor e o banco ficam nos Estados Unidos. "
          + "A Vercel e a Render recebem seu endereço de internet. Os registros técnicos delas podem guardá-lo junto com a página, a busca ou o endereço de carteira de cada consulta. "
          + "Por quanto tempo depende de cada provedor, e não definimos um limite.",
          "{b:O GitHub} guarda uma cópia cifrada do banco de dados que fazemos todo dia. Cada cópia é apagada em 14 dias.",
          "{b:Cópias extras}. Antes de mudanças grandes e de testes, fazemos cópias completas do banco de dados na Neon. Elas ainda não têm data para ser apagadas. "
          + "O que você apaga continua nessas cópias, e nas diárias, até cada cópia ser apagada.",
          "{b:Xaman}. Quando você conecta ou assina, seu navegador fala direto com a Xaman. Ela recebe seu endereço de internet e o que você vai assinar, "
          + "com o ranking e o candidato, e nos diz qual carteira assinou.",
          "{b:As outras carteiras}. Se você conectar uma que não é a Xaman, seu navegador passa direto a ela o que você vai assinar, com o ranking e o candidato. Se essa carteira abrir uma janela do próprio site dela, ela também recebe seu endereço de internet. Nós recebemos o endereço da sua conta e o que você assinou, e somos nós que enviamos isso à XRP Ledger.",
          "{b:A Anthropic} traduz as mensagens da Sala do júri quando alguém toca em Traduzir, com o modelo Claude. Ela recebe só o texto da mensagem ou do título, "
          + "sem a carteira de quem escreveu nem de quem pediu. Guardamos a tradução para mostrá-la à próxima pessoa.",
          "{b:As redes sociais} não recebem nada deste site até você tocar no botão delas para compartilhar.",
          "Cada um desses serviços, e os servidores do XRP Ledger, tem sua própria política de privacidade.",
        ],
      },
      {
        titulo: "8. O que não fazemos",
        parrafos: [],
        puntos: [
          "Não pedimos sua chave secreta nem sua frase de recuperação.",
          "Não vendemos dados pessoais.",
          "Não ligamos sua carteira à sua identidade real, a menos que você mesmo torne isso público.",
          "Não pedimos seu e-mail, país, gênero nem localização para abrir uma conta, e não adivinhamos seus temas a partir dos seus votos.",
        ],
      },
      {
        titulo: "9. O que você pode apagar e o que fica",
        parrafos: [],
        puntos: [
          "{b:Quando quiser}, você pode apagar seus temas, seu idioma, suas fitas e suas reações. Também pode mudar ou apagar seu apelido, e outro ao acaso entra no lugar.",
          "{b:Se você retirar uma mensagem}, apagamos o texto, as reações, o favorito que ela mostrava e as traduções guardadas. "
          + "Fica a marca de que houve uma mensagem, e também o título de um tópico ou o nome de uma indicação.",
          "{b:Se você apagar sua conta}, apagamos na hora seu apelido, temas, idioma, fitas, reações, missões, sessões e seu lugar no ranking de fãs. "
          + "Sua faixa de idade é apagada 30 dias depois de você informá-la. Se seus votos estavam ocultos aqui, deixam de estar.",
          "{b:O que fica}: seus votos, suas mensagens e comentários sem seu apelido e ao lado do seu endereço abreviado, "
          + "as indicações que você fez ou apoiou, suas denúncias e as decisões da equipe. Se não quiser deixar suas mensagens, retire-as antes.",
          "{b:As mensagens que a equipe oculta} são guardadas para poderem ser revisadas. Se a equipe retira uma por ameaça, dados pessoais ou conteúdo ilegal, o texto é apagado.",
        ],
      },
      {
        titulo: "10. Seus direitos e o que ainda falta",
        parrafos: [
          "Você pode pedir acesso, correção ou exclusão dos dados que o voteRanking guarda fora da blockchain pelo "
          + "{contacto:formulário de contato} do site, com o motivo {motivoDatos}. Ao enviar, você recebe um número de protocolo na tela.",
          "Ainda a definir: quem é responsável pelo projeto, o endereço, um e-mail de contato e os direitos que valem em cada país.",
        ],
        puntos: [],
      },
    ],
  },
};
