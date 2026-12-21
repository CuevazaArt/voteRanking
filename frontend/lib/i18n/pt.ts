// Todos los textos de la web en portugués de Brasil (pt-BR).
// BORRADOR: traducción hecha desde es.ts. Tuvo una pasada de pulido el 15 de
// diciembre de 2026, pero sigue sin revisión de una persona nativa. Misma forma
// que el diccionario de origen; ver es.ts para la voz.
//
// Términos fijos: carteira (wallet), indicação / indicar (postulación /
// postular), indicado (postulado), curadoria (curación), rodada (ronda),
// tópico (hilo), treino (práctica), teste (prueba), hash (huella),
// blockchain (cadena), denúncia (reporte). El lector de la cadena ya no se
// nombra al público: se dice "o site" o "a blockchain".
import type { Textos } from "./es.ts";

const LOCALIDAD = "pt-BR";
const numero = (n: number) => n.toLocaleString(LOCALIDAD);
// En el uso de Brasil el cero va en plural ("0 votos"), igual que en español.
const cuenta = (n: number, uno: string, varios: string) => `${numero(n)} ${n === 1 ? uno : varios}`;
const votos = (n: number) => cuenta(n, "voto", "votos");
const lugar = (n: number) => `${n}º`;
const dias = (n: number) => cuenta(n, "dia", "dias");
const horas = (n: number) => cuenta(n, "hora", "horas");
const minutos = (n: number) => cuenta(n, "minuto", "minutos");
const segundos = (n: number) => cuenta(n, "segundo", "segundos");
const pasos = (n: number) => `${numero(n)} ${n === 1 ? "passo" : "passos"}`;
const minuscula = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const SITIO = {
  nombre: "voteRanking",
  lema: "Ordene o que você ama. Juntos, ao vivo.",
  /** El título de la pestaña del navegador en la portada. */
  titulo: "voteRanking: Ordene o que você ama. Juntos, ao vivo.",
  descripcion:
    "Rankings votados pelos fãs: públicos, abertos e para sempre. "
    + "Escolha a ordem do que você ama; cada voto fica gravado na XRPL.",
};

export const PT: Textos = {
  localidad: LOCALIDAD,

  sitio: SITIO,

  comun: {
    numero,
    votos,
    /** Lo que sigue a un número que se anima aparte: "12" + " votos". */
    unidadDeVotos: (n: number): string => (n === 1 ? " voto" : " votos"),
    /** "3º". */
    lugar,
    /** "3º lugar". */
    lugarLargo: (n: number) => `${lugar(n)} lugar`,
    rankings: (n: number) => cuenta(n, "ranking", "rankings"),
    cargando: "Carregando…",
    punto: " · ",
  },

  tiempo: {
    dias,
    horas,
    minutos,
    segundos,
    menosDeUnMinuto: "menos de um minuto",
    menosDeUnDia: "menos de um dia",
    haceUnMomento: "agora há pouco",
    haceMinutos: (n: number) => `há ${minutos(n)}`,
    haceHoras: (n: number) => `há ${horas(n)}`,
    ayer: "ontem",
    /** Con una fecha ya escrita: "em 3 de janeiro de 2027". */
    elDia: (fecha: string) => `em ${fecha}`,
    /** "de 1 de dez. de 2026 a 28 de fev. de 2027". */
    rango: (inicio: string, fin: string) => `de ${inicio} a ${fin}`,
    sinFin: (inicio: string) => `desde ${inicio}, sem data para acabar`,
    utc: (fecha: string, local: string | null) => (local ? `${fecha} (UTC; no seu horário: ${local})` : `${fecha} (UTC)`),
  },

  /** La cuenta regresiva al cierre de la temporada (components/CierreDeTemporada.tsx). */
  cierre: {
    /** Mientras el navegador dice la hora. */
    temporada: (n: number) => `Temporada ${n} rolando`,
    /** `tiempo` llega ya escrito: "69 días", "6 días y 23 horas". */
    faltan: (n: number, tiempo: string) => `A temporada ${n} fecha em ${tiempo}`,
    /** Junta las dos medidas de `tiempo`. */
    y: (a: string, b: string) => `${a} e ${b}`,
    /** Con la fecha exacta ya escrita, en UTC y en la hora de quien visita. */
    fecha: (fecha: string) => `Fecha em ${fecha}`,
    cerrada: (n: number) => `A temporada ${n} já fechou. Obrigado por cada voto.`,
    teEspera: "Seu voto grátis ainda está esperando você.",
    /** En la última hora. */
    margen: "Seu voto conta na hora em que a rede confirma: deixe alguns minutos de folga.",
    /** En "Mis votos": en cuántos rankings no ha usado su voto gratis. */
    porVotar: (n: number) => (n === 1 ? "1 ranking ainda espera seu voto grátis." : `${numero(n)} rankings ainda esperam seu voto grátis.`),
    elegir: "Escolha um",
  },

  cabecera: {
    saltar: "Pular para o conteúdo",
    inicio: "voteRanking, início",
    principal: "Principal",
    navegacion: {
      tendencias: "Tendências",
      rankings: "Rankings",
      red: "A Galáxia",
      buscar: "Buscar",
      foro: "Sala do júri",
      guia: "Guia da carteira",
    },
    sonido: "Som",
    ambiente: "Som e animações",
    encenderSonido: "Ligar o som",
    apagarSonido: "Desligar o som",
    sonidoEncendido: "Som ligado",
    sonidoApagado: "Som desligado",
    animaciones: "Animações",
    pausarAnimaciones: "Pausar as animações",
    reanudarAnimaciones: "Retomar as animações",
    animacionesEnPausa: "Animações em pausa",
    animacionesEnMarcha: "Animações em andamento",
  },

  idioma: {
    boton: "Idioma",
    elegir: "Escolha um idioma",
    actual: "idioma atual",
  },

  pie: {
    prototipoFuerte: "Protótipo experimental, só na Testnet da XRPL.",
    prototipo:
      "Não usa dinheiro de verdade. É oferecido como está, sem garantias. "
      + "Não é uma oferta, uma aposta nem um investimento.",
    marcas:
      "O voteRanking não tem relação com os donos dos personagens, obras ou marcas que aparecem "
      + "nos rankings. Os nomes são usados só como opinião dos fãs; as imagens oficiais, só com licença, "
      + "e a fan art, sempre como fan art.",
    identidad: "A cara e o som do voteRanking",
    contacto: "Contato",
  },

  indicativos: {
    titulo: "Onde o voteRanking vive",
    estados: { prueba: "Na rede de testes (Testnet)", proximamente: "Em breve" },
    xrpl: "Funciona na {nombre}",
    xamanActivo: "Os votos são assinados com {nombre}",
    xamanPendiente: "Assinatura com {nombre}",
    aviso:
      "Os nomes e logotipos são dos respectivos projetos e aparecem só para dizer "
      + "onde o voteRanking funciona. Não há patrocínio, parceria nem afiliação com eles.",
    emblemaXrp: {
      alt: "Emblema do voteRanking com as letras XRP",
      nota: "O emblema com as letras XRP é um desenho próprio do voteRanking, não o símbolo do XRP.",
    },
  },

  noEncontrado: {
    titulo: "Não encontramos essa página",
    texto: "Pode ser que o ranking ainda não exista ou que o endereço esteja com erro. Tente buscar:",
    volver: "Voltar para a página inicial",
  },

  portada: {
    inicio: {
      titulo: SITIO.lema,
      entrada:
        "Aqui o júri é você. Vote na ordem do que você ama: cada voto fica gravado na blockchain, "
        + "à vista de todo mundo. Para explorar, não precisa de carteira; só para votar.",
    },

    granRanking: {
      tituloDeRespaldo: "O grande ranking",
      resumen:
        "Cada tema desta lista é um ranking completo. Vote no que mais importa para você: "
        + "o que terminar no topo ganha a temporada.",
      total: (n: number, temporada: number | null | undefined) =>
        temporada ? `${votos(n)} na temporada ${temporada}` : votos(n),
      /** En la fila de un tema: quién va primero en su ranking, con enlace al ranking. */
      lider: "{lider} está na frente em {ranking}",
      sinVotos: "Ainda sem votos em {ranking}",
      fiesta: {
        finDeTemporada: "A temporada terminou",
        nuevoLider: (nombre: string) => `${nombre} passou para o primeiro lugar`,
        hito: (n: number) => `O grande ranking chegou a ${numero(n)} votos`,
        subio: (nombre: string, puesto: number) => `${nombre} subiu para o ${lugar(puesto)} lugar`,
        racha: "Onda de votos no grande ranking",
      },
    },

    despedida: {
      titulo: "Despedidas",
      resumen: "Estes temas saíram do grande ranking. Valeu por cada voto.",
      /** Lo que falta, con las dos medidas más grandes. */
      cuentaAtras: (d: number, h: number, m: number, s: number) => {
        const partes = [[d, dias], [h, horas], [m, minutos], [s, segundos]] as const;
        const desde = partes.findIndex(([n]) => n > 0);
        if (desde < 0) return "Se despede agora";
        const dichas = partes.slice(desde, desde + 2).filter(([n]) => n > 0).map(([n, decir]) => decir(n));
        return `Se despede em ${dichas.join(" e ")}`;
      },
      porQue: "Todos os rankings deste tema foram arquivados. Ainda dá para votar nele.",
      adios: (nombre: string) => `Até logo, ${nombre}`,
      cierre: (puesto: number | null, n: number) =>
        puesto ? `Saiu em ${lugar(puesto)} lugar, com ${votos(n)}.` : `Saiu com ${votos(n)}.`,
      aviso: (nombres: string[]) =>
        nombres.length === 1
          ? `${nombres[0]} se despediu do grande ranking.`
          : `${nombres.slice(0, -1).join(", ")} e ${nombres.at(-1)} se despediram do grande ranking.`,
    },

    tendencias: {
      titulo: "Tendências da semana",
      resumen:
        "Os rankings mais movimentados. Pesam mais os votos recentes e quantos fãs diferentes votaram.",
      vacio: "Ainda não há tendências: ninguém votou nesta semana. Escolha um ranking e dê o primeiro voto.",
      podio: "Pódio atual",
      carrusel: {
        rol: "carrossel",
        lamina: "slide",
        /** "2 de 6: Melhor planeta". */
        posicion: (i: number, total: number, titulo: string) => `${i} de ${total}: ${titulo}`,
        ver: (i: number, titulo: string) => `Ver ${i}: ${titulo}`,
        anterior: "Tendência anterior",
        siguiente: "Próxima tendência",
        pausar: "Pausar",
        reanudar: "Retomar",
        pausarCarrusel: "Pausar o carrossel",
        reanudarCarrusel: "Retomar o carrossel",
        elegir: "Escolher tendência",
        notaQuieta:
          "As animações estão em pausa, então o carrossel não avança sozinho. Use as setas ou os pontos.",
        notaEnMarcha: (s: number) =>
          `As tendências mais fortes ficam mais tempo na tela: esta, uns ${s} segundos. `
          + "O carrossel para enquanto o cursor ou o teclado estiverem em cima dele.",
      },
      conVotos: (recientes: number, fans: number) =>
        `${votos(recientes)} nesta semana, de ${cuenta(fans, "fã", "fãs")}`,
      sinVotos: (enTemporada: number) => `Sem votos nesta semana; ${votos(enTemporada)} na temporada`,
      subio: (nombre: string, desde: number, hasta: number) =>
        `${nombre} subiu do ${lugar(desde)} para o ${lugar(hasta)}`,
    },

    rankings: {
      titulo: "Todos os rankings",
      votos: (enTemporada: number, enTotal?: number) =>
        enTotal === undefined
          ? `${votos(enTemporada)} nesta temporada`
          : `${votos(enTemporada)} nesta temporada, ${numero(enTotal)} no total`,
      dimensiones: (ranking: string) => `Dimensões de ${ranking}`,
      red: "Explorar A Galáxia",
    },

    pulso: {
      titulo: "O pulso dos votos",
      resumen: "Cada ponto é um voto que continua valendo. Há uma linha por ranking e uma cor por candidato.",
      vacio: "Ainda não há votos. O primeiro vai aparecer aqui como um ponto.",
    },

    fiesta: {
      titulo: "Experimente a festa",
      texto:
        "É assim que um voto confirmado aparece e soa. O som começa desligado: ligue no botão do cabeçalho. "
        + "Com as animações em pausa, não cai papel picado.",
      celebrar: "Comemorar um voto",
      celebrarFuerte: "Comemorar um voto forte",
      sonidosDeInterfaz: "Sons da interface",
    },

    ejemplo:
      "Estes são dados de exemplo. O site ainda não está lendo a blockchain, "
      + "então os votos que você vê são inventados.",
  },

  /** Los valores de temporada y espera son provisionales: se dice en la página. */
  paradigma: {
    fuerte: "Valores provisórios:",
    /** `espera` llega ya escrita ("7 dias"). */
    nota: (meses: number, espera: string, diasParaPostular: number) =>
      `temporadas de ${meses} meses, ${espera} de espera para mover seu voto grátis e uma rodada de `
      + `novos candidatos no início de cada temporada, com ${diasParaPostular} dias para indicar.`,
    tope: (n: number) => `Até ${n} votos pagos por carteira em cada temporada.`,
    freno: "Os votos pagos também ficam mais caros conforme um candidato junta votos pagos na temporada.",
    cierre: "Vão ser ajustados com a experiência.",
  },

  graficas: {
    cargando: "Carregando gráfico…",
    verTabla: "Ver os dados em tabela",
    lugar: (n: number) => `${lugar(n)} lugar`,
  },

  ranking: {
    /** De qué está hecho cada voto (lib/composicion.ts): gratis contra pagados, y fans. */
    composicion: {
      gratis: "Votos de carinho (grátis)",
      pagados: "Empurrões comprados (pagos)",
      fans: "Fãs",
      leyenda: "Liso: votos de carinho, grátis e móveis. Listrado: empurrões comprados, pagos e fixos. Pagar é permitido; só fica à vista.",
      /** `{nombre}` llega como pieza. */
      otro: "Só no carinho, {nombre} ganharia: o dinheiro empurra uma barra, mas não compra carinho.",
      igual: "{nombre} também lidera só no carinho.",
    },
    podio: "Pódio",
    subio: (n: number) => `subiu ${n} ${n === 1 ? "posição" : "posições"}`,
    vistas: {
      etiqueta: "Visualização do ranking",
      hoy: "Hoje",
      hoyNota: "votos que valem na temporada em andamento",
      historico: "Histórico",
      historicoNota: "o que ficou em cada temporada, somado",
    },
    /** En qué etapa está el ranking. */
    estado: {
      nomination: "Em indicação",
      curation: "Em curadoria",
      voting: "Em votação",
      consolidated: "Consolidado",
      archived: "Arquivado",
    },
    estadoDeTemporada: { current: "em andamento", upcoming: "vai começar", closed: "encerrada" },
    general: "Geral",
    familia: { etiqueta: "Dimensões deste ranking", titulo: "Veja por dimensão:" },
    regiones: {
      etiqueta: "Este ranking por região",
      titulo: "Veja por região:",
      todas: "Todas as regiões",
      tuya: "sua região",
      suma: (n: number) => `Soma os votos de ${cuenta(n, "região", "regiões")}, voto a voto.`,
      hermano: (region: string) => `Região ${region}. Os votos daqui também contam em {todas:todas as regiões}.`,
      votar: {
        titulo: "Vote na sua região",
        entrada: "Aqui não se vota: este ranking soma os votos das suas regiões. Sua carteira tem um voto grátis em cada uma.",
        ir: (region: string) => `Votar em ${region}`,
        votos: (n: number) => votos(n),
      },
      grafica: {
        parte: (region: string, n: number) => `${region}, ${votos(n)}`,
        resumen: (partes: string[]) => `Por região: ${partes.join("; ")}.`,
        total: "Total",
        tabla: "Votos de cada candidato por região",
      },
    },
    migas: { etiqueta: "Você está em", inicio: "Início" },
    datos: {
      /** `rango` llega ya escrito ("de 1 de dez. de 2026 a 28 de fev. de 2027"). */
      temporada: (n: number, rango: string) => `Temporada ${n}: ${rango}`,
      votosEnTotal: (n: number) => `${votos(n)} no total`,
      votosEnTemporada: (n: number) => `${votos(n)} nesta temporada`,
    },
    temporadasNav: { etiqueta: "Temporadas", titulo: "Temporada:" },
    irAVotar: (temporada: number) =>
      `A votação acontece na temporada em andamento: {ir:ir votar na temporada ${temporada}}.`,
    grafica: {
      tituloHistorico: "Ranking histórico",
      tituloHoy: "Ranking de hoje",
      posicionesHistorico: "Posições do histórico, de todas as temporadas",
      posicionesDeTemporada: (temporada: number) => `Posições da temporada ${temporada}`,
      columnas: {
        candidato: "Candidato",
        lugar: "Posição",
        votos: "Votos",
        fans: "Fãs",
        temporadasConVotos: "Temporadas com votos",
        gratis: "Grátis",
        pagados: "Pagos",
        fecha: "Data",
      },
    },
    /** Una frase que resume el ranking, para lectores de pantalla. */
    resumen: {
      vacio: "Este ranking ainda não tem candidatos.",
      sinVotos: (historico: boolean, miembros: number) =>
        `Ninguém votou ${historico ? "no histórico" : "nesta temporada"}. `
        + `${cuenta(miembros, "candidato empatado", "candidatos empatados")} em zero.`,
      puesto: (puesto: number, nombre: string, n: number) => `${lugar(puesto)} ${nombre} com ${votos(n)}`,
      conVotos: (historico: boolean, total: number, puestos: string[]) =>
        `${votos(total)} ${historico ? "no histórico" : "nesta temporada"}. ${puestos.join("; ")}.`,
    },
    historia: {
      titulo: "Como o ranking se moveu",
      resumen: (temporada: number) =>
        `Posição de cada candidato ao longo da temporada ${temporada}. O primeiro lugar fica em cima.`,
      tabla: (temporada: number) => `Mudanças de posição na temporada ${temporada}`,
      enHoy: "A história das posições é guardada por temporada: veja na visualização {hoy:Hoje}.",
    },
    dimensiones: {
      titulo: "Por dimensão",
      resumen: (ejes: string[]) =>
        "Que parte dos votos cada candidato tem no ranking geral e nas dimensões dele "
        + `(${ejes.join(", ")}). Cada dimensão é uma votação própria.`,
      tabla: "Porcentagem de votos por dimensão",
    },
    temporadas: {
      titulo: "Temporadas",
      resumen:
        "Ao fechar, cada temporada guarda uma foto com seu hash: qualquer pessoa pode refazer a conta lendo a blockchain.",
      tabla: "Temporadas deste ranking",
      columnas: { temporada: "Temporada", fechas: "Datas", estado: "Status", huella: "Hash da foto" },
    },
  },

  /** La página que se comparte después de votar: "Votei em X". */
  compartido: {
    tituloDeRespaldo: "Voto",
    votePor: "Votei em",
    titulo: (nombre: string) => `Votei em ${nombre}`,
    /** `titulo` es el del ranking, que ya termina con su signo. */
    descripcion: (titulo: string) => `${titulo} Veja como está e vote você também no voteRanking.`,
    /** `{lugar}` llega como número solo: aquí se le pone el "º". */
    vaEn: (n: number) => `Hoje está em {lugar}º lugar com {votos} ${n === 1 ? "voto" : "votos"} nesta temporada.`,
    ver: "Ver o ranking e votar",
    imagen: "A imagem para compartilhar: {descargar:baixar agora}.",
    alt: (nombre: string, titulo: string) => `Cartão: votei em ${nombre} em ${titulo}`,
    /** Al pie de la imagen para compartir. */
    pieDeImagen: (puesto: number, n: number) => `${lugar(puesto)} lugar · ${votos(n)}`,
    noExiste: "Não existe",
  },

  /** Los botones para compartir en redes y mensajeros (docs/COMPARTIR.md). Los nombres de las redes no se traducen. */
  compartir: {
    boton: "Compartilhar",
    titulo: "Compartilhar",
    candidato: (nombre: string) => `Compartilhar ${nombre}`,
    cerrar: "Fechar",
    menu: "Mais opções",
    menuImagen: "Compartilhar com imagem",
    masFormas: "Mais formas de compartilhar",
    guardar: "Salvar imagem",
    preparando: "Preparando a imagem…",
    otraVez: "Pronta. Toque de novo para compartilhar.",
    copiar: "Copiar link",
    copiado: "Link copiado.",
    sinCopiar: "Não deu para copiar o link. Copie da barra de endereços.",
    lista: "Redes e mensageiros",
    en: "Compartilhar no {red}",
    nuevaPestana: "abre em outra aba",
    proximamente: "Em breve",
    proximasNota: "As que estão em cinza ainda não recebem links pela web. Salve a imagem e publique pelo aplicativo delas.",
    aviso:
      "Os nomes e logotipos das redes são de seus donos e aparecem só para dizer aonde cada botão leva. "
      + "O voteRanking não carrega nada delas até você tocar em um botão. Não há patrocínio, parceria nem afiliação.",
    /** `titulo` es el del ranking, que ya termina con su signo. */
    textoRanking: (titulo: string) => `${titulo} Vote no voteRanking.`,
    textoCandidato: (nombre: string, titulo: string) => `Vote em ${nombre} em “${titulo}”.`,
    textoSubio: (nombre: string, puesto: number) => `${nombre} acabou de subir para o ${lugar(puesto)} lugar. Mais um voto?`,
    textoMapa: "Olha só o que se vota aqui.",
    imagen: {
      alt: (titulo: string) => `Cartão do ranking: ${titulo}`,
      podio: "O pódio de hoje",
      invitacion: "Vote você também",
      sinVotos: "Ainda sem votos: o primeiro pode ser o seu",
      descripcion: (titulo: string) => `${titulo} Veja o pódio de hoje e vote no voteRanking.`,
    },
  },
  cadena: {
    verVoto: "Veja seu voto na blockchain",
    aviso: "O explorador é público: mostra seu endereço e todos os votos que você assinou com ele.",
    contar: "Confira a contagem",
    contarNota: "Cada voto é um pagamento para esta conta, com uma nota que diz para quem é.",
  },
  red: {
    titulo: "A Galáxia",
    entrada:
      "Cada comunidade é uma galáxia, cada ranking é um sistema e cada candidato, uma estrela que brilha mais quando recebe votos. "
      + "Um candidato pode brilhar em vários sistemas ao mesmo tempo.",
    mapa: {
      titulo: "O mapa estelar",
      resumen: (nodos: number, rankings: number, relaciones: number) =>
        `Por enquanto, tem ${cuenta(rankings, "ranking", "rankings")} e ${cuenta(nodos, "coisa", "coisas")} para descobrir, `
        + `com ${cuenta(relaciones, "relação", "relações")} entre tudo. Toque no que quiser e viaje até lá.`,
      gestos: "Arraste para mover. Para aproximar, use o gesto de pinça, os botões ou a rodinha do mouse com Ctrl.",
      controles: "Andar pelo mapa",
      acercar: "Aproximar",
      alejar: "Afastar",
      centrar: "Ver o desenho inteiro",
      todo: "A Galáxia inteira",
      sorpresa: "Me surpreenda",
      buscar: "Busque algo na Galáxia",
      filtros: "O que aparece no mapa",
      activos: "Com votos nesta semana",
      camino: "Onde você está na Galáxia",
      viendoTodo: (desde: number, hasta: number, total: number) =>
        `Comunidades ${numero(desde)} a ${numero(hasta)} de ${numero(total)}, com o que há em volta.`,
      viendo: (desde: number, hasta: number, total: number) =>
        `Mostrando ${numero(desde)} a ${numero(hasta)} de ${cuenta(total, "relação", "relações")}.`,
      nada: "Com esses filtros, não há nada para mostrar.",
      anteriores: "Anteriores",
      siguientes: "Próximos",
      abrirRanking: "Abrir este ranking",
      verDondeCompite: "Ver onde compete e em que lugar está",
      votosRecientes: (n: number) => `${votos(n)} nos últimos 7 dias`,
      enlaces: (n: number) => cuenta(n, "relação", "relações"),
    },
    lista: {
      titulo: "O mesmo, em lista",
      resumen: "Tudo o que aparece no mapa, para ler com calma, com o teclado ou com leitor de tela.",
      porComunidad: "Comunidades e seus rankings",
      alrededor: (nombre: string) => `Em volta de ${nombre}`,
    },
    /** Cada relación, como frase: {a} y {b} son los dos extremos y {r:…} lo que los une. */
    relaciones: {
      "pertenece-a": "{a} {r:pertence a} {b}",
      "subcategoria-de": "{a} {r:é subcategoria de} {b}",
      "subdimension-de": "{a} {r:é subdimensão de} {b}",
      "relacionado-con": "{a} {r:tem relação com} {b}",
      "compite-en": "{a} {r:compete em} {b}",
      "se-ancla-en": "{a} {r:se ancora em} {b}",
      mide: "{a} {r:mede} {b}",
      "dimension-de": "{a} {r:é dimensão de} {b}",
      "de-region": "{a} {r:é da região} {b}",
      "de-comunidad": "{a} {r:é da comunidade} {b}",
    },
    tipos: {
      ranking: "Ranking",
      comunidad: "Comunidade",
      categoria: "Categoria",
      dimension: "Dimensão",
      candidato: "Candidato",
      region: "Região",
      clase: "Classe",
      tipo: "Tipo",
      otro: "Outro",
    },
    /** Los tipos en plural, en los botones que filtran el mapa. */
    plurales: {
      ranking: "Rankings",
      comunidad: "Comunidades",
      categoria: "Categorias",
      dimension: "Dimensões",
      candidato: "Candidatos",
      region: "Regiões",
      clase: "Classes",
      tipo: "Tipos",
      otro: "Outros",
    },
  },

  buscar: {
    caja: {
      etiqueta: "Busque um ranking, um candidato ou uma comunidade",
      ejemplo: "Busque um ranking, um candidato, uma comunidade…",
      ejemploCorto: "Ranking ou candidato…",
      boton: "Buscar",
      sugerencias: "Sugestões",
      cuantas: (n: number) => `${cuenta(n, "sugestão", "sugestões")}. Escolha com as setas para cima e para baixo.`,
      sinSugerencias: "Sem sugestões. Aperte Enter para buscar.",
      tambien: (nombre: string) => `também “${nombre}”`,
      parecido: "O mais parecido",
    },
    titulo: "Buscar",
    entrada:
      "Encontre um ranking, um candidato, uma comunidade ou uma dimensão, em qualquer um dos seis idiomas do site. "
      + "Acentos e pequenos erros de digitação não importam.",
    resultados: (n: number, q: string) => `${cuenta(n, "resultado", "resultados")} para “${q}”.`,
    nada: (q: string) => `Nenhum resultado para “${q}”.`,
    parecidos: (q: string) => `Nada se chama exatamente “${q}”. Isto é o mais parecido.`,
    verTodos: (n: number) => `Ver todos os ${numero(n)}`,
    volverATodo: "Voltar a todos os resultados",
    verEnElMapa: "Ver no mapa",
    prueba: "Tente outra palavra ou explore {rankings:todos os rankings} e {red:A Galáxia}.",
    rankings: "Rankings",
    dimension: (nombre: string) => `dimensão ${nombre}`,
    region: (nombre: string) => `região ${nombre}`,
    todasLasRegiones: "todas as regiões",
    candidatos: "Candidatos",
    /** En qué lugar va un candidato en un ranking; {ranking} es el enlace al ranking. */
    conLugar: (puesto: number) => `${lugar(puesto)} em {ranking}`,
    sinLugar: "Em {ranking}",
    votosHoy: (n: number) => `${votos(n)} nesta temporada`,
    sinRanking: "ainda não compete em nenhum ranking",
    enLaRed: "Na Galáxia",
    verEnLaRed: "Explorar A Galáxia",
  },

  /** Votar: la mesa de candidatos y la hoja (painel) que sube al tocar "Votar". */
  voto: {
    mesa: {
      titulo: "Vote",
      sinTemporada: "Não há nenhuma temporada aberta agora, então por enquanto não dá para votar.",
      sinWallet:
        "Seu primeiro voto da temporada é grátis e você pode movê-lo. Para explorar, não precisa de carteira: "
        + "só pedimos quando você tocar em Votar. {guia:Como criar uma carteira de teste}.",
      sinVotar: "Você ainda não votou nesta temporada: seu primeiro voto é grátis.",
      /** `{nombre}` es el candidato que tiene el voto gratis. */
      gratisCon: (yaSePuedeMover: boolean, espera: string) => (yaSePuedeMover
        ? "Seu voto grátis está com {nombre} e você já pode movê-lo."
        : `Seu voto grátis está com {nombre}; você vai poder movê-lo em ${espera}.`),
      pagados: (quedan: number, tope: number, costo: string) => (quedan > 0
        ? `Você ainda tem ${quedan} de ${tope} votos pagos; o próximo custa a partir de ${costo}.`
        : `Você já usou seus ${tope} votos pagos desta temporada.`),
      practicaFuerte: "Modo de treino.",
      practica:
        "Ainda não há conexão com o Xaman: estes votos ficam guardados só neste navegador e não vão para a "
        + "blockchain. Servem para sentir como é votar.",
      borrar: "Apagar meus votos de treino",
      tuVotoGratis: "Seu voto grátis",
      votosTuyos: (n: number) => (n === 1 ? "1 voto seu" : `${n} votos seus`),
      votarPor: (nombre: string) => `Votar em ${nombre}`,
      votar: "Votar",
      reglas: (espera: string, tope: number, precios: string[]) =>
        `Voto grátis: um por carteira em cada temporada, e dá para movê-lo a cada ${espera}. `
        + `Votos pagos: até ${tope} por temporada, cada um mais caro que o anterior (${precios.join(", ")}…), `
        + "e ficam fixos. São valores provisórios.",
      /** El freno por candidato (cost.py), cuando la temporada lo tiene. */
      freno:
        "Quanto mais votos pagos um candidato já juntou na temporada, de quem for, mais caro fica o próximo: "
        + "dividir votos entre muitas carteiras não os deixa mais baratos.",
    },
    hoja: {
      pasos: {
        etiqueta: "Etapas do voto", elegir: "Escolher", firmar: "Assinar", confirmar: "Confirmar", listo: "Concluído: ",
      },
      cerrar: "Fechar",
      titulo: {
        confirmado: "Voto confirmado!",
        rechazado: "Este pagamento não contou como voto",
        votarPor: (nombre: string) => `Votar em ${nombre}`,
      },
      firma: {
        practica: "Assinando com a carteira de treino…",
        preparando: "Preparando o pedido de assinatura…",
        enviada: "Enviamos o pedido para o Xaman no seu celular. Você também pode abri-lo por aqui.",
        abre: "Abra o Xaman para revisar e assinar o voto.",
        abrir: "Abrir o Xaman para assinar",
        qrAlt: "QR code do pedido de assinatura",
        qrPie: "No computador: escaneie com o Xaman.",
        esperando: "Esperando sua assinatura",
      },
      firmado: {
        linea: "Assinado! Seu voto está a caminho.",
        practica: "Confirmando no modo de treino",
        cadena: "Esperando a blockchain confirmar",
      },
      hecho: {
        sello: "Voto confirmado",
        movido: (de: string, a: string) => `Você moveu seu voto grátis de ${de} para ${a}.`,
        pagado: (nombre: string) => `Seu voto pago já conta para ${nombre} e fica fixo a temporada toda.`,
        gratis: (nombre: string, espera: string) =>
          `Seu voto grátis está com ${nombre}. Você vai poder movê-lo em ${espera}.`,
        /** `{nombre}`, `{lugar}` (el número solo; aquí se le pone el "º") y `{votos}` llegan como piezas. */
        posicion: (votos: number) => `{nombre} está em {lugar}º lugar com {votos} ${votos === 1 ? "voto" : "votos"}.`,
        practica: "Foi um voto de treino: ficou guardado só neste navegador.",
      },
      tarde: "Seu voto foi assinado, mas ainda não entrou na contagem. Ele vai aparecer no ranking daqui a pouco.",
      errores: {
        sinCuenta:
          "A conta do projeto ainda não está configurada: por enquanto, não dá para votar na blockchain.",
        cancelada: "Assinatura cancelada. Nenhum voto foi enviado.",
        firma: "Não deu para assinar o voto.",
      },
      conectar: {
        gratis: "Seu primeiro voto da temporada é grátis.",
        practica:
          "Ainda não há conexão com o Xaman, então a votação é com uma carteira de treino: nada vai para a blockchain.",
        xaman: "Para votar, conecte sua carteira Xaman na Testnet.",
        conectando: "Conectando…",
        usarPractica: "Usar a carteira de treino",
        conectarXaman: "Conectar o Xaman",
        guia: "Não tem carteira? Veja como criar uma de teste",
      },
      opciones: {
        sinLector: "Não conseguimos ler seus votos na blockchain, então o custo mostrado pode não ser exato.",
        gratis: (nombre: string) => `Dar meu voto grátis para ${nombre}`,
        gratisNota: (espera: string) => `Não custa nada, e você vai poder movê-lo em ${espera}.`,
        mover: "Mover meu voto grátis para cá",
        moverNota: (de: string) => `Agora ele está com ${de}. Mover não custa nada.`,
        moverEspera: (de: string, espera: string) =>
          `Seu voto grátis está com ${de}. Você vai poder movê-lo para cá em ${espera}.`,
        pagado: (costo: string) => `Somar um voto pago por ${costo}`,
        pagadoNota: (numero: number, tope: number, nombre: string) =>
          `Seria seu ${lugar(numero)} voto pago de ${tope} nesta temporada, e ele fica fixo em ${nombre}. `
          + "Cada um custa mais que o anterior. Na Testnet, o pagamento é com XRP de teste, sem valor.",
        pagadoTope: (tope: number) => `Você já usou seus ${tope} votos pagos desta temporada.`,
      },
      acciones: {
        compartir: "Compartilhar",
        otraVez: "Votar de novo",
        volver: "Voltar",
      },
      /** El texto que se comparte después de votar. */
      compartir: (nombre: string) => `Meu voto é de ${nombre}. Quem vem junto?`,
      sigue: "Pode fechar este painel: o voto segue seu caminho.",
    },
    /** Por qué un pago no contó como voto. */
    rechazos: {
      unknown_ranking: "Esse ranking não existe no catálogo.",
      no_season: "Não há nenhuma temporada aberta agora.",
      unknown_candidate: "Esse candidato não compete neste ranking.",
      not_yet_member: "Esse candidato ainda não tinha entrado no ranking.",
      retired_candidate: "Esse candidato já foi retirado do ranking.",
      underpaid: "O pagamento não foi suficiente para cobrir o custo desse voto.",
      same_candidate: "Seu voto grátis já estava com esse candidato.",
      cooldown: "Ainda não passou o tempo de espera para mover seu voto grátis.",
      paid_cap: "Você já usou todos os seus votos pagos desta temporada.",
      archived_ranking: "Esse ranking já foi arquivado: não recebe mais votos.",
      grouping_ranking: "Esse ranking soma os votos das suas regiões: vota-se no ranking de cada região.",
      payment_failed: "O pagamento falhou na rede, então não foi contado como voto.",
      sanctioned_wallet: "Esta carteira foi expulsa por fingir ser muitas pessoas, então os votos dela não contam.",
      otro: "O pagamento não contou porque não cumpriu as regras do voto.",
    },
    gratis: "grátis",
  },

  /** La wallet (carteira) en la cabecera y lo que puede fallar al usarla. */
  wallet: {
    xaman: {
      obtener: "Baixar o Xaman",
      cuenta: "Como criar sua conta",
      nota: "As duas páginas são do Xaman e estão em inglês. Não compre XRP: na Testnet, o XRP de teste é grátis.",
    },
    conectando: "Conectando…",
    practica: "Carteira de treino",
    conectar: "Conectar carteira",
    /** `{red}` es el nombre de la cadena. */
    errores: {
      conectar: "Não deu para conectar sua carteira",
      sin_clave: "Falta a chave do Xaman na configuração do site",
      no_es_prueba: "{red} não é uma rede de teste",
      no_lista: "O Xaman não está pronto para assinar",
      sin_solicitud: "O Xaman não criou o pedido",
      sin_cuenta: "Não deu para ler sua carteira",
      sin_firma: "O Xaman não devolveu a assinatura",
      cancelada: "Você não assinou, então nada foi conectado. Pode tentar de novo quando quiser.",
      otra_ventana: "Essa assinatura começou em outro navegador ou faz um tempo. Conecte de novo aqui.",
    },
  },

  /** La cuenta del fan en la cabecera: estado, apodo, dirección y edad (docs/CUENTA.md).
   * La pregunta de la edad es neutral: ningún texto dice qué respuesta deja pasar. */
  cuenta: {
    abrir: "Sua conta",
    cerrar: "Fechar",
    estado: { dentro: "Conectada", practica: "Treino", vencida: "Assine de novo" },
    vencida: "O Xaman lembra da sua assinatura por 24 horas. Assine mais uma vez para votar. Enquanto isso, você pode continuar lendo e escrevendo.",
    salir: "Sair",
    salirNota: "Sair encerra sua sessão e desconecta sua carteira neste navegador. Seus votos continuam lá.",
    direccion: {
      titulo: "O endereço da sua carteira",
      copiar: "Copiar endereço",
      copiada: "Copiado",
      sinCopiar: "Não deu para copiar. Selecione e copie à mão.",
      publica: "Aqui mostramos seu apelido em vez deste endereço. É uma comodidade, não anonimato: seus votos são públicos no XRP Ledger.",
    },
    apodo: {
      campo: "Apelido",
      guardar: "Salvar",
      reglas: "De 3 a 24 caracteres: letras, números, espaços e hifens. Você pode mudar uma vez por dia.",
      borrar: "Apagar meu apelido",
      otro: "Quero outro",
      guardado: "Salvo.",
      borrado: (n: string) => `Pronto. Agora você é ${n}.`,
      fallo: "Não deu para mudar seu apelido",
      /** Lo usa la moderación. */
      equipo: { titulo: "Remover um apelido", boton: "Remover apelido", listo: (n: string) => `Pronto. O novo apelido é ${n}.` },
    },
    /** El voto oculto (docs/VOTO_OCULTO.md). Nunca se le llama "secreto". */
    oculto: {
      titulo: "Oculto no voteRanking",
      que: "Seus votos contam do mesmo jeito, mas este site não diz que são seus. Vale também para os que você já deu.",
      enXrpl: "Não é um voto secreto: quem conhece o endereço da sua carteira ainda pode vê-lo no XRP Ledger.",
      prendido: "Ligado. O site não diz mais quais votos são seus.",
      apagado: "Desligado. O site pode voltar a dizer quais votos são seus.",
      fallo: "Não foi possível mudar",
      aqui: "O site não diz que estes votos são seus.",
      entra: "Seus votos estão ocultos aqui. Entre de novo para vê-los e votar.",
    },
    edad: {
      titulo: "Uma pergunta para terminar sua conta",
      campo: "Quantos anos você tem?",
      nota: "Só guardamos uma faixa de idade, nunca sua idade exata.",
      seguir: "Continuar",
      ahoraNo: "Agora não, sair",
      numero: "Escreva sua idade em anos, com números.",
      fallo: "Não deu para salvar sua resposta",
      sinCuenta: { titulo: "Obrigado por responder", texto: "Por enquanto não podemos abrir uma conta para você. Tudo aqui continua aberto para você ver.", seguir: "Continuar explorando" },
      sinPagos: "Os votos pagos não estão disponíveis nesta conta. Seu voto grátis vale do mesmo jeito.",
      sinApoyos: "Os pagamentos de apoio não estão disponíveis nesta conta. Obrigado por querer ajudar!",
    },
    errores: {
      salir: "Você está sem conexão, então sua sessão continua aberta neste navegador. Tente de novo quando ela voltar.",
      pausa: "Por enquanto não podemos abrir uma conta neste navegador. Você pode continuar explorando.",
    },
  },

  /** El foro: hilos (tópicos), mensajes, reportes (denúncias). */
  foro: {
    titulo: "Sala do júri",
    tituloHilo: "Tópico da Sala do júri",
    entrada:
      "Aqui o júri é você: proponha candidatos e rankings novos, discuta e defenda seu favorito. "
      + "Qualquer pessoa pode ler; para escrever, é só entrar com a carteira.",
    moderacion: "{enlace:Moderação e registro público}: o que foi ocultado, quem decidiu e por quê.",
    filtros: {
      etiqueta: "Tipo de tópico",
      todo: "Tudo",
      discussion: "Conversas",
      nomination: "Indicações",
      ranking_proposal: "Propostas de ranking",
    },
    tipos: { discussion: "Conversa", nomination: "Indicação", ranking_proposal: "Proposta de ranking", comments: "Comentários" },
    roles: { fan: "Fã", moderator: "Moderação", admin: "Admin" },
    /** Motivos para reportar algo. */
    motivos: {
      spam: "É spam ou propaganda",
      abuse: "Ataca ou assedia alguém",
      off_topic: "Não tem a ver com o assunto",
      illegal: "Pode ser ilegal",
      rights: "Usa algo sem permissão do dono",
      other: "Outro motivo",
    },
    cargandoHilos: "Carregando tópicos…",
    vacio: "Ainda não há tópicos aqui.",
    vacioDentro: "Abra o primeiro com o botão acima.",
    vacioFuera: "Entre com sua carteira para abrir o primeiro.",
    fila: {
      en: (ranking: string) => `em ${ranking}`,
      mensajes: (n: number) => cuenta(n, "mensagem", "mensagens"),
      /** "última mensagem há 2 horas". */
      ultimo: (hace: string) => `última mensagem ${hace}`,
      cerrado: "fechado para respostas",
      oculto: "oculto pela moderação",
    },
    nuevo: {
      titulo: "Abrir um tópico",
      que: "O que você quer abrir",
      conversacion: "Uma conversa",
      propuesta: "Uma proposta de ranking novo",
      campoTitulo: "Título",
      ejemplo: "Qual é o dragão mais temido?",
      campoMensaje: "Mensagem",
      nota:
        "Diga o que seria votado e quais candidatos entrariam. Por enquanto, a equipe cria os rankings a partir destas propostas.",
      publicado: "Tópico publicado. {ver:Ver o tópico}",
      publicando: "Publicando…",
      publicar: "Publicar tópico",
    },
    puerta: {
      cerrado: "A Sala do júri abre quando o servidor dela estiver no ar. Enquanto isso, você pode explorar os rankings.",
      /** `{direccion}` es la wallet, abreviada. */
      dentro: (rol: string, practica: boolean) =>
        `Você entrou como {direccion}${rol === "admin" ? " (admin)" : rol === "moderator" ? " (moderação)" : ""}`
        + `${practica ? " com uma carteira de treino" : ""}.`,
      salir: "Sair",
      entrando: "Entrando…",
      entrar: "Entrar com sua carteira",
      para: {
        escribir: "Entre para escrever. Para ler, não precisa entrar.",
        responder: "Entre para responder. Para ler, não precisa entrar.",
        postular: "Entre para indicar ou apoiar. Para ler, não precisa entrar.",
        equipo: "Entre se você é da equipe. Para ler, não precisa entrar.",
        bandeja: "Entre com a carteira do admin para ler as mensagens.",
        comentar: "Entre para comentar. Para ler não precisa.",
      },
    },
    firma: {
      fuerte: "Assine no Xaman para entrar na Sala do júri.",
      texto: "Assinar não custa nada e nada é enviado para a blockchain.",
      aviso: "Enviamos um aviso para o seu celular.",
      abrelo: "Abra pelo botão ou escaneie o código.",
      abrir: "Abrir o Xaman",
      qrAlt: "QR code para assinar a entrada na Sala do júri",
      sinFirma: "Você não assinou, então não entrou. Pode tentar de novo quando quiser.",
    },
    /** Lo que puede fallar, por código: los avisos que nacen en el navegador
     * y, además, una frase para cada código del servidor del foro. */
    /** Sanciones y escalera de alcance (docs/SANCIONES.md): lo que ve la propia wallet y su marca pública. */
    estado: {
      /** `motivo` es lo que escribió el equipo al advertir. */
      advertida: (motivo: string) =>
        `Aviso da equipe: ${motivo}. As regras proíbem fingir ser muitas pessoas (fazendas de carteiras, bots, contas falsas). `
        + "Só existe um aviso: na próxima vez, estas carteiras são expulsas.",
      expulsada: "Esta carteira foi expulsa por fingir ser muitas pessoas: os votos dela não contam e ela não pode escrever na Sala do júri.",
      revision: "Depois de duas faltas confirmadas, o que você escreve espera a aprovação da equipe antes que outros vejam.",
      fuera: "Depois de três faltas confirmadas, esta carteira não pode mais escrever na Sala do júri.",
      plegado: "Recolhido pela equipe por quebrar as regras.",
      mostrar: "Mostrar mesmo assim",
      pendiente: "Esperando a aprovação da equipe: só você e a equipe podem ver.",
      retirado: "Removido pela equipe.",
      sancionada: "Sancionada",
      sancionadaTitulo: "Expulsa por fingir ser muitas pessoas",
    },
    errores: {
      error: "Algo deu errado na Sala do júri.",
      offline: "Sem conexão. Confira sua internet e tente de novo.",
      bad_data: "Confira os dados: algo não está no formato esperado.",
      no_sign: "Esta carteira ainda não pode assinar para entrar na Sala do júri.",
      practice_disabled: "A Sala do júri não aceita carteiras de treino. Para escrever será preciso o Xaman, que ainda não está pronto no site. Ler continua aberto para todos.",
      grouping_ranking: "Este ranking soma os votos das suas regiões: as rodadas são abertas no ranking de cada região.",
      translation_off: "A tradução não está disponível agora.",
      translation_limit: "Você já pediu muitas traduções hoje. Tente de novo amanhã.",
      translation_month: "As traduções deste mês acabaram. Tente de novo no mês que vem.",
      translation_failed: "Não deu para traduzir agora. Tente de novo daqui a pouco.",
      archived: "Este ranking já se despediu: não recebe mais comentários.",
      comments_hidden: "A equipe ocultou os comentários deste ranking enquanto os revisa.",
      banned: "Esta carteira foi expulsa por fingir ser muitas pessoas. Se você acha que é um engano, escreva pelo formulário de contato.",
      forum_banned: "Depois de três faltas confirmadas, esta carteira não pode mais escrever na Sala do júri.",
      under_review: "Suas novas mensagens esperam a aprovação da equipe, então por enquanto você não pode abrir tópicos nem indicações.",
      single_off: "Entrar com uma só assinatura ainda não está pronto no servidor.",
      bad_receipt: "Não conseguimos confirmar sua assinatura com o Xaman. Tente de novo.",
      old_receipt: "Essa assinatura é de uma visita anterior. Entre de novo.",
      receipt_unavailable: "Não conseguimos verificar sua assinatura com o Xaman agora. Tente daqui a pouco.",
      wrong_network: "Sua carteira está em outra rede. No Xaman, mude para XRPL Testnet e conecte de novo.",
      wrong_wallet: "Sua sessão é de outra carteira. Saia e conecte esta.",
      bad_age: "Escreva sua idade em anos, com números.",
      age_set: "Você já respondeu a isso. Dá para mudar 30 dias depois da resposta.",
      age_required: "Para fazer isso, termine sua conta primeiro: falta sua idade.",
      pay_age: "Os pagamentos não estão disponíveis nesta conta. Seu voto grátis vale do mesmo jeito.",
      nickname_length: "Um apelido tem de 3 a 24 caracteres.",
      nickname_letters: "Use letras, números, espaços e hifens, com pelo menos uma letra.",
      nickname_taken: "Alguém já tem esse apelido, ou um que se lê igual. Tente outro.",
      nickname_reserved: "Esse apelido pode ser confundido com a equipe ou com alguém muito conhecido. Tente outro.",
      nickname_soon: "Você pode mudar seu apelido uma vez por dia. Apagar, pode sempre.",
      bad_reply: "Não dá mais para responder a essa mensagem.",
      bad_favorite: "Esse candidato não está mais neste ranking.",
      own_post: "As reações são para o que as outras pessoas escrevem.",
      bad_reaction: "Essa reação não existe.",
      bad_text: "A tradução deve ter entre 1 e 4.000 caracteres.",
      same_lang: "Esse texto já está escrito nesse idioma.",
      bad_status: "Esse estado não existe.",
      bad_lang: "Esse idioma não está no site.",
      entrar: "Não deu para entrar na Sala do júri.",
      // Códigos del servidor del foro (FORUM_CODES).
      bad_challenge: "O desafio expirou ou já foi usado. Tente de novo.",
      bad_signature: "A assinatura não vale para esta carteira.",
      login_required: "Entre com sua carteira para fazer isso.",
      master_disabled: "Essa conta está com a chave mestra desativada; assine com a chave que ela usa agora.",
      no_account: "Essa conta ainda não existe na rede. Ative com XRP de teste.",
      forbidden: "Você não tem permissão para fazer isso.",
      muted: "Sua carteira está em pausa na Sala do júri por enquanto.",
      signature_required: "O admin sempre entra assinando com a carteira dele.",
      not_found: "Isso não existe mais ou não foi encontrado.",
      already_member: "Esse candidato já compete neste ranking.",
      bad_community: "Esse nome curto já é outra coisa na rede, não uma comunidade.",
      bad_slug: "Escolha um nome curto com minúsculas, números e hifens.",
      closed: "Isso já está fechado e não recebe mais apoios nem mudanças.",
      curating: "A curadoria desta rodada ainda não terminou.",
      decided: "Esta indicação já foi decidida.",
      duplicate: "Alguém já indicou esse nome nesta rodada.",
      exists: "Esse ranking já existe.",
      is_admin: "Essa carteira é admin por configuração.",
      admin_only: "Só o admin pode pausar ou tirar a pausa de alguém da moderação.",
      locked: "Este tópico está fechado para respostas.",
      no_round: "Não há nenhuma rodada aberta.",
      not_closed: "Essa rodada ainda não tem lista final.",
      not_nominating: "Este ranking não está recebendo indicações agora.",
      not_open: "A rodada ainda não abriu.",
      own_content: "Você não pode denunciar o que você mesmo escreveu.",
      pending: "Ainda há indicações a decidir.",
      round_open: "Este ranking já tem uma rodada aberta.",
      too_few: "Há poucos candidatos aprovados para fechar a lista.",
      bad_action: "Essa ação não existe para isso.",
      bad_address: "Isso não parece um endereço da XRPL.",
      bad_anchor: "Essa transação não corresponde ao hash desta lista.",
      bad_decision: "As decisões são aprovar, unir ou rejeitar.",
      bad_kind: "Esse tipo de tópico não existe.",
      bad_length: "O texto está curto demais ou longo demais.",
      bad_merge: "Escolha outra indicação ativa da mesma rodada.",
      bad_reason: "Escolha um motivo da lista.",
      bad_role: "Só dá para nomear para a moderação ou voltar a ser fã.",
      bad_target: "Só dá para moderar ou denunciar mensagens ou tópicos.",
      bad_tx: "Isso não parece um identificador de transação da XRPL.",
      busy: "Há entradas demais em andamento. Tente de novo em alguns minutos.",
      rate_limited: "Você chegou ao limite de hoje. Volte amanhã.",
      chain_unavailable: "Não deu para consultar sua conta na XRPL. Tente de novo daqui a pouco.",
      no_chain: "Este servidor não consegue ler a blockchain agora.",
      no_server: "A Sala do júri abre quando o servidor dela estiver no ar. Enquanto isso, você pode explorar os rankings.",
      bad_origin: "Esta ação só pode ser feita a partir do voteRanking.",
      bridge_only: "O servidor da Sala do júri não aceitou o pedido. Tente de novo em alguns minutos.",
      too_big: "Isso é grande demais para enviar.",
      bad_server: "O servidor da Sala do júri respondeu algo que não deu para entender.",
    },
    lista: {
      herramientas: "Ordenar e filtrar",
      orden: "Ordenar por",
      ordenes: { active: "Atividade recente", new: "Mais novos", replies: "Mais mensagens", support: "Mais apoiados" },
      tema: "Tema",
      todos: "Todos os temas",
      personas: (n: number) => cuenta(n, "pessoa", "pessoas"),
      hoy: (n: number) => `${numero(n)} hoje`,
      apoyo: (n: number) => `${cuenta(n, "pessoa gostou", "pessoas gostaram")}`,
      nuevos: (n: number) => cuenta(n, "nova", "novas"),
      abrir: "Abrir um tópico",
      cerrar: "Fechar o formulário",
      mas: "Ver mais tópicos",
      cargando: "Carregando mais tópicos…",
      nadaAqui: "Nenhum tópico combina com este filtro.",
    },
    conversacion: {
      herramientas: "Navegar pelo tópico",
      mensajes: (n: number) => cuenta(n, "mensagem", "mensagens"),
      orden: "Ordem",
      ordenes: { viejas: "Do começo", nuevas: "Últimas primeiro", respondidas: "Mais respondidas", apoyadas: "Mais apoiadas" },
      ver: (n: number) => `Ver ${cuenta(n, "resposta", "respostas")}`,
      plegar: (n: number) => `Recolher ${cuenta(n, "resposta", "respostas")}`,
      verMas: (n: number) => `Ver mais ${cuenta(n, "resposta", "respostas")}`,
      plegarTodo: "Recolher tudo",
      desplegarTodo: "Expandir tudo",
      responder: "Responder",
      responderA: (quien: string) => `Responder a ${quien}`,
      responderAlHilo: "Responder ao tópico",
      contestaA: "em resposta a {quien}",
      autor: "Abriu o tópico",
      tu: "Você",
      nuevo: "Nova",
      irANuevo: (n: number) => `Ir para as novas (${numero(n)})`,
      siguienteNuevo: (i: number, n: number) => `Próxima nova (${numero(i)} de ${numero(n)})`,
      publicada: "Resposta publicada.",
      cancelar: "Cancelar",
    },
    reacciones: {
      etiqueta: "Reações",
      poner: "Reagir",
      tipos: { applause: "Aplauso", good_point: "Bom argumento", convinced: "Você me convenceu", fun: "Divertido" },
      cuantas: (que: string, n: number) => `${que}: ${cuenta(n, "pessoa", "pessoas")}`,
    },
    favorito: {
      campo: "Seu favorito",
      ninguno: "Sem favorito",
      nota: "Sua mensagem vai levar a cor dele. Só você escolhe: nunca vem dos seus votos.",
      defiende: "Defende {quien}",
      bandos: "Quem está sendo defendido aqui",
      bando: (quien: string, n: number) => `${quien}: ${cuenta(n, "pessoa", "pessoas")}`,
    },
    hilo: {
      noDisponible: "Tópico indisponível",
      volver: "Voltar à Sala do júri",
      cargando: "Carregando o tópico…",
      migas: "Você está em",
      postulacion: (estado: string) => `Indicação: ${estado}`,
      cerrado: "Fechado para respostas",
      oculto: (motivo: string) => `Oculto pela moderação${motivo ? `: ${motivo}` : ""}`,
      notaOculto: "Este tópico está oculto. Para responder, primeiro é preciso restaurá-lo.",
      notaCerrado: "Este tópico está fechado para respostas.",
      abrio: (hace: string) => `abriu o tópico ${hace}`,
      respondio: (hace: string) => `respondeu ${hace}`,
      retirado: "Quem escreveu retirou esta mensagem.",
      /** El botón para leer un mensaje en el idioma de la página (docs/TRADUCCION.md). */
      traduccion: {
        traducir: "Traduzir",
        verOriginal: "Ver o original",
        traduciendo: "Traduzindo…",
        automatica: "Tradução automática",
        escritoEn: "Escrito em",
      },
      ocultoRevision: "Mensagem oculta pela moderação enquanto é revisada.",
      ocultoMod: (motivo: string) => `Oculto${motivo ? `: ${motivo}` : ""}. Só a moderação vê.`,
      confirmarRetiro: "Retirar sua mensagem? O texto é apagado para sempre.",
      retirar: "Retirar minha mensagem",
      reportar: "Denunciar",
      sinRevisar: (n: number) => cuenta(n, "denúncia aguardando revisão", "denúncias aguardando revisão"),
      reporte: {
        elige: "Escolha um motivo.",
        ya: "Você já tinha denunciado isso.",
        ocultado: "Valeu. Com a sua denúncia, isso ficou oculto até a moderação revisar.",
        gracias: "Valeu. A moderação vai revisar.",
        porQue: "Por que você está denunciando?",
        porQueHilo: "Por que você está denunciando este tópico? A denúncia vale para o tópico inteiro.",
        nota: "Algo mais para a moderação (opcional)",
        privado: "Sua denúncia não é publicada: o registro de moderação nunca diz quem denunciou.",
        mandar: "Enviar denúncia",
        cancelar: "Cancelar",
      },
      mod: {
        ocultar: "Ocultar",
        dejarVisible: "Deixar visível",
        seQueda: "Revisado: fica",
        cerrar: "Fechar para respostas",
        reabrir: "Reabrir",
        elHilo: "o tópico",
        elMensaje: "a mensagem",
        motivo: "Motivo (vai para o registro público)",
        cancelar: "Cancelar",
        falta: "Confirmar uma falta",
        retirar: "Remover já",
        aprobar: "Aprovar",
        categoria: "Por que é removido",
        categorias: { threat: "Ameaça", personal_data: "Dados pessoais", child_abuse: "Abuso infantil", other_illegal: "Outro conteúdo ilegal" },
        /** Lo que pasó con el autor tras la falta. */
        escalon: { folded: "Falta 1: a mensagem fica recolhida.", review_required: "Falta 2: as novas mensagens esperam aprovação.", forum_banned: "Falta 3: não pode mais escrever na Sala do júri." },
      },
      responder: { titulo: "Responder", publicando: "Publicando…", publicar: "Publicar resposta" },
    },
    /** Avisos de un campo mal llenado; `campo` es uno de `campos`. */
    largo: {
      falta: (campo: string) => `${campo}: falta preencher.`,
      corto: (campo: string, minimo: number) => `${campo}: precisa de pelo menos ${minimo} caracteres.`,
      largo: (campo: string, maximo: number, lleva: number) =>
        `${campo}: pode ter até ${maximo} caracteres (está com ${lleva}).`,
    },
    campos: {
      comentario: "Comentário",
      titulo: "Título",
      mensaje: "Mensagem",
      respuesta: "Resposta",
      motivo: "Motivo",
      pregunta: "Pergunta",
      nombre: "Nome",
      porQue: "Por quê",
    },
  },

  /** El ciclo de un ranking: postular (indicar), curar (curadoria), lista final. */
  ciclo: {
    titulo: {
      fundadora: "Monte a lista fundadora",
      nuevos: "Rodada de novos candidatos",
      sinRonda: "Como a lista é montada",
    },
    /** Qué le dice la página a un fan sobre la ronda, en una frase.
     * `falta` llega ya escrito: "3 dias" o "menos de um dia". */
    frase: {
      proxima: (fecha: string) => `A próxima rodada para indicar novos candidatos abre em ${fecha}.`,
      sinRonda: "Por enquanto, não há rodada para indicar candidatos.",
      abre: (fecha: string) => `A rodada abre em ${fecha}.`,
      postular: (falta: string) => `Já dá para indicar candidatos: o prazo termina em ${falta}.`,
      porCerrar: "A equipe está prestes a fechar a lista final.",
      curando: (falta: string) => `A equipe está revisando as indicações; a lista final fecha em ${falta}.`,
      cerrada: "A lista final desta rodada já está fechada.",
    },
    postulaciones: "Indicações desta rodada",
    nadie: "Ninguém indicou ainda.",
    primera: "Você pode ser a primeira pessoa.",
    nota: (etapa: string, diasParaPostular: number, diasParaCurar: number) =>
      `Etapa: ${etapa}. Prazos provisórios: ${diasParaPostular} dias para indicar e ${diasParaCurar} para a `
      + "curadoria; eles vão ser ajustados com a experiência. Indicar e apoiar é grátis e não mexe na blockchain.",
    cinta: {
      etiqueta: (ronda: number, avance: number) => `Rodada ${ronda}: ${avance}% do caminho percorrido`,
      postular: "Indicações",
      curar: "Curadoria",
      hasta: (fecha: string) => `até ${fecha}`,
      listaFinal: "Lista final",
      hoy: "Hoje",
    },
    /** En femenino: hablan de una indicação. */
    estados: {
      pending: "A decidir",
      approved: "Aprovada",
      merged: "Unida a outra",
      rejected: "Rejeitada",
      withdrawn: "Retirada",
    },
    fila: {
      apoyos: (n: number) => cuenta(n, "apoio", "apoios"),
      apoyas: "Você apoia",
      apoyar: "Apoiar",
      motivoDelEquipo: (motivo: string) => `Motivo da equipe: ${motivo}`,
      retirar: "Retirar minha indicação",
      confirmarRetiro: (nombre: string) => `Retirar a indicação de ${nombre}?`,
      oculta: "Indicação oculta pela moderação",
    },
    curar: {
      aprobar: "Aprovar",
      juntarCon: "Unir a outra",
      juntar: "Unir",
      rechazar: "Rejeitar",
      slug: "Nome curto do candidato (vai nos votos; não muda depois)",
      seJunta: "Unir a",
      motivo: "Motivo (é publicado)",
      cancelar: "Cancelar",
      slugMalo: "O nome curto só pode ter minúsculas, números e hifens.",
      eligeCual: "Escolha a qual ela se une.",
    },
    postular: {
      titulo: "Indicar um candidato",
      nombre: "Nome",
      porQue: "Por que deve estar neste ranking",
      nota: "Um tópico é aberto para discutir a indicação. Ao indicar, você também a apoia.",
      postulando: "Indicando…",
      postular: "Indicar",
    },
    cierre: {
      fuerte: "A curadoria terminou.",
      texto: (fundadora: boolean) =>
        `Feche a lista para que os aprovados comecem a competir${fundadora ? " e a primeira temporada dê a largada" : ""}.`,
      boton: "Fechar a lista final",
      confirmar:
        "Fechar a lista final? Os aprovados entram na disputa a partir de agora e não dá mais para desfazer.",
    },
    huella: {
      resumen: (ronda: number, publicada: boolean) =>
        `Hash da lista final da rodada ${ronda}${publicada ? ": publicado na XRPL" : ""}`,
      /** `{fecha}` y `{huella}` llegan como piezas. */
      cerrada:
        "A lista foi fechada em {fecha}. O hash SHA-256 dela é {huella}. Qualquer pessoa pode refazê-lo com o texto abaixo.",
      publicada: "Publicado na Testnet da XRPL na transação {tx}.",
      publica:
        "Publique o hash pelo Xaman com a conta do projeto. É um AccountSet sem alterações: "
        + "só custa a taxa de rede da Testnet.",
      esperando: "Esperando a assinatura…",
      boton: "Publicar o hash na XRPL",
      abrir: "Abrir o Xaman para assinar",
      yaPublicada: "Já publicou? Cole o identificador da transação",
      comprobar: "Verificar",
      sinPublicar: "Ainda não foi publicado na blockchain.",
      noPuede: "Esta carteira não pode publicar o hash. Use o Xaman com a conta do projeto.",
      faltaCuenta: "Falta a conta do projeto na configuração do servidor.",
      sinFirma: "Não houve assinatura. O hash continua sem ser publicado.",
      espera: (problema: string) =>
        `${problema}. Se a transação for nova, espere alguns segundos e verifique de novo.`,
    },
  },

  /** La página de moderación: la cola del equipo, sus herramientas y el registro público. */
  moderacion: {
    /** La revisión de las traducciones del catálogo (docs/TRADUCCION.md). */
    traducciones: {
      tituloDePagina: "Traduções do catálogo",
      titulo: "Traduções do catálogo",
      entrada: "As perguntas dos rankings e os nomes da rede são escritos em espanhol. Aqui a equipe revisa a tradução para cada idioma: o que não foi revisado aparece no site marcado como tradução automática.",
      soloStaff: "Só a equipe revisa traduções.",
      idioma: "Idioma",
      filtro: "Mostrar",
      pendientes: "Para revisar",
      todas: "Todas",
      cargando: "Carregando traduções…",
      nada: "Nada para revisar neste idioma.",
      original: "Original",
      dondeSale: "Aparece em",
      traduccion: "Tradução",
      aprobar: "Salvar e aprovar",
      guardado: "Salvo.",
      estados: {"missing": "Sem tradução", "draft": "Rascunho automático", "reviewed": "Revisada"},
      cuenta: "{revisadas} revisadas, {borradores} rascunhos e {faltan} sem tradução.",
      mes: "Tradução da Sala do júri: {usado} de {tope} caracteres este mês.",
      apagada: "A tradução da Sala do júri está desligada: falta a chave do provedor.",
    },
    tituloDePagina: "Moderação da Sala do júri",
    titulo: "Moderação",
    entrada:
      "As mensagens saem na hora e são revisadas depois. O que é ocultado não é apagado, e cada decisão fica aqui "
      + "com seu motivo. Nunca publicamos quem denunciou.",
    pausas: "Pausas",
    equipo: { titulo: "A equipe", vacio: "Ainda não há ninguém nomeado." },
    registro: {
      titulo: "Registro público",
      vacio: "Ainda não há decisões.",
      porque: (motivo: string) => ` porque “${motivo}”`,
      /** `rol` es uno de `foro.roles`; `hace` llega ya escrito ("há 2 horas"). */
      decidio: (rol: string, quien: string, hace: string) => `. Quem decidiu: ${rol.toLowerCase()} ${quien}, ${hace}.`,
      automatico: (hace: string) => `. Foi automático, ${hace}.`,
      /** Cada decisión, con `{que}` en el lugar de aquello sobre lo que se decidió.
       * Donde el español dice "en {que}" o "de {que}" aquí van dos puntos: así no
       * hace falta contraer la preposición con un artículo ("em o", "de o"). */
      acciones: {
        hide: "Ocultou {que}",
        restore: "Deixou visível {que}",
        lock: "Fechou para respostas {que}",
        unlock: "Reabriu {que}",
        auto_hide: "As denúncias ocultaram sozinhas {que}",
        set_role: "Mudou o papel: {que}",
        mute: "Pausou {que}",
        unmute: "Tirou da pausa {que}",
        ranking_created: "Criou o ranking {que}",
        round_opened: "Abriu uma rodada: {que}",
        nomination_approved: "Aprovou a indicação {que}",
        nomination_merged: "Uniu a indicação {que}",
        nomination_rejected: "Rejeitou a indicação {que}",
        round_closed: "Fechou a lista: {que}",
        list_anchored: "Publicou na XRPL o hash da lista: {que}",
        translation_saved: "Revisou {que}",
        fault: "Confirmou uma falta em {que}",
        remove: "Removeu {que}",
        approve: "Aprovou {que}",
        warn_wallets: "Avisou {que}",
        ban_wallets: "Expulsou {que}",
        lift_sanction: "Retirou uma sanção de {que}",
        unlist_funder: "Tirou {que} da lista negra",
        nickname_reset: "Trocou o apelido de {que}",
      },
      objetos: {
        translation: "uma tradução do catálogo",
        post: "uma mensagem",
        thread: "um tópico",
        member: "uma carteira",
        ranking: "o ranking",
        nomination: "a indicação",
        wallet: "um grupo de carteiras",
      },
      ronda: (n: number) => `rodada ${n}`,
      /** En lugar del nombre de una postulación cuyo hilo está oculto. */
      oculta: "(oculta pela moderação)",
    },
    cola: {
      titulo: "Para revisar",
      vacio: "Nenhuma denúncia aguardando revisão.",
      reportes: (n: number) => cuenta(n, "denúncia", "denúncias"),
      /** `{reportes}` y `{hilo}` llegan como piezas. */
      enHilo: "{reportes} sobre o tópico {hilo}",
      enMensaje: "{reportes} sobre uma mensagem em {hilo}",
      yaOculto: " (já oculto)",
      /** Cuántos de esos reportes son de wallets nuevas (no suman para ocultar). */
      nuevas: (n: number) => (n === 1 ? " (1 é de uma carteira nova: não conta para ocultar)" : ` (${numero(n)} são de carteiras novas: não contam para ocultar)`),
      sinTexto: "Sem texto",
      detalle: (motivos: string) => `Motivos: ${motivos}. Autoria: {autor}.`,
    },
    /** Granjas de wallets: quien finge ser muchos (docs/SANCIONES.md). */
    sanciones: {
      titulo: "Fazendas de carteiras",
      nota: "Carteiras financiadas pela mesma conta que votam juntas. É um sinal para a equipe, não uma prova: as corretoras e a torneira da Testnet financiam muitos fãs reais. Primeiro um aviso, depois a expulsão.",
      leer: "Ler da rede quem as financiou",
      pendientes: (n: number) => `${n === 1 ? "1 carteira ainda não teve" : `${numero(n)} carteiras ainda não tiveram`} a conta de origem lida.`,
      leidas: (n: number, con: number) => `Verifiquei ${numero(n)}; ${numero(con)} com conta de origem.`,
      vacio: "Não há grupos de carteiras que votam com a mesma conta de origem.",
      /** `{fondeo}` llega como pieza. */
      grupo: (wallets: number, gratis: number, pagados: number) =>
        `${numero(wallets)} carteiras financiadas por {fondeo}: ${numero(gratis)} votos grátis e ${numero(pagados)} pagos.`,
      motivo: "Motivo (as carteiras veem)",
      advertir: "Avisar este grupo",
      expulsar: "Expulsar este grupo e pôr a conta de origem na lista negra",
      confirmar: "A expulsão não tem segunda chance e todos os votos são recontados. Expulsar estas carteiras?",
      enLista: "Conta de origem na lista negra",
      sancionadas: "Carteiras sancionadas",
      advertida: "avisada",
      expulsada: "expulsa",
      quitar: "Retirar (erro da equipe)",
      listaNegra: "Contas de origem na lista negra",
      sacar: "Tirar (erro da equipe)",
      hecho: "Pronto.",
    },
    admin: "Ferramentas do admin",
    ranking: {
      titulo: "Criar um ranking",
      nota:
        "Abre a rodada fundadora dele: 14 dias para indicar e 7 para a curadoria (provisório). "
        + "O nome curto não pode ser mudado depois, porque vai nos votos.",
      comunidad: "Comunidade",
      comunidadEjemplo: "Dragões",
      comunidadCorta: "Nome curto da comunidade",
      comunidadCortaEjemplo: "dragoes",
      pregunta: "Pergunta do ranking",
      preguntaEjemplo: "Qual é o dragão mais temido?",
      corto: "Nome curto do ranking",
      cortoEjemplo: "most-feared",
      descripcion: "Descrição (opcional)",
      crear: "Criar e abrir indicações",
      comunidadMala: "A comunidade precisa de um nome curto com minúsculas, números e hifens.",
      rankingMalo: "O ranking precisa de um nome curto com minúsculas, números e hifens.",
    },
    nombrar: {
      titulo: "Nomear para a moderação",
      wallet: "Carteira",
      motivo: "Motivo (opcional, é publicado)",
      boton: "Nomear",
      quitar: "Tirar da moderação",
    },
    pausa: {
      titulo: "Pausar uma carteira",
      nota: "Enquanto a pausa durar, ela não pode escrever, indicar nem denunciar, e quem é da moderação também não modera. Ler, pode. Só o admin pausa alguém da moderação.",
      wallet: "Carteira",
      dias: "Dias (0 tira a pausa)",
      motivo: "Motivo (é publicado)",
      pausada: (n: number) => `Pausada por ${dias(n)}.`,
      quitada: "Pausa removida.",
      guardar: "Salvar pausa",
    },
  },

  /** La guía para crear una wallet de prueba. `{b:…}` va en negritas.
   * Los menús de Xaman se quedan en inglés, como salen en la app. */
  guia: {
    titulo: "Sua carteira e seu primeiro voto",
    descripcion:
      "Guia para iniciantes: o que é uma carteira, como criar uma grátis com o Xaman na Testnet da XRPL e como fazer seu primeiro voto no voteRanking.",
    entrada:
      "Você não precisa saber nada de blockchain nem de criptomoedas. Aqui explicamos tudo do zero, passo a passo. "
      + "Nesta fase, tudo acontece numa rede de treino: você não usa dinheiro de verdade e não precisa comprar nada.",
    palabras: {
      titulo: "Primeiro, oito palavras",
      entrada: "Você vai ver estas palavras no guia e no Xaman. Elas querem dizer o seguinte:",
      lista: [
        {
          palabra: "Blockchain",
          explicacion:
            "Um caderno gigante compartilhado por milhares de computadores. O que se escreve ali não pode ser apagado nem mudado, "
            + "e qualquer pessoa pode ler. Por isso ninguém consegue trapacear nos votos.",
        },
        {
          palabra: "XRPL",
          explicacion: "O nome do caderno que o voteRanking usa: XRP Ledger. A moeda dele se chama XRP.",
        },
        {
          palabra: "Testnet",
          explicacion:
            "A cópia de treino da XRPL. Funciona igual, mas o XRP dela é de brinquedo: não vale dinheiro e é de graça.",
        },
        {
          palabra: "Carteira (wallet)",
          explicacion:
            "Sua carteira digital. Guarda seu XRP e deixa você assinar. O {b:Xaman} é um app de carteira grátis para o celular.",
        },
        {
          palabra: "Endereço",
          explicacion:
            "O nome público da sua carteira, como um número de conta. Começa com a letra r. Pode mostrar sem medo.",
        },
        {
          palabra: "Chave secreta",
          explicacion:
            "A chave da sua carteira, a que serve para recuperá-la. O Xaman te dá como {b:números secretos}: "
            + "8 linhas de 6 dígitos. Quem tiver fica com sua carteira. {b:Nunca mostre para ninguém}.",
        },
        {
          palabra: "Assinar",
          explicacion:
            "Dizer \"sim, fui eu\" pelo celular. Cada voto é assinado no Xaman, e ninguém pode votar por você sem sua assinatura.",
        },
        {
          palabra: "Faucet",
          explicacion: "Uma página que dá XRP de teste de graça, como uma torneira que você abre quando precisa.",
        },
      ],
    },
    pasos: {
      titulo: "Crie sua carteira em seis passos",
      lista: [
        "Instale o {xaman:Xaman} no celular pela loja oficial de apps. É grátis.",
        "Abra o Xaman e crie uma conta nova. Use só para brincar, nunca uma conta com XRP de verdade. A {cuenta:ajuda do Xaman} mostra passo a passo, em inglês.",
        "O Xaman vai mostrar seus números secretos: 8 linhas de 6 dígitos. Escreva no papel e guarde bem. "
        + "{b:Não tire foto nem compartilhe}: nem o voteRanking nem ninguém do suporte vai pedir isso.",
        "Ligue o modo de testes: no Xaman abra {b:Settings}, depois {b:Advanced}, e ligue {b:Developer mode}.",
        "Mude para a rede de treino: em {b:Home}, toque no botão de rede no canto superior direito e escolha {b:XRPL Testnet}.",
        "Peça seu XRP de teste: em {b:Home}, toque em {b:Activate your account} e depois em {b:Activate account}. "
        + "Em instantes você vai ver seu XRP de brinquedo, normalmente 1.000. Se não aparecer, copie seu endereço, "
        + "abra o {grifo:faucet de XRP de teste do xrpl.org}, escolha {b:Testnet} e toque em {b:Get Test XRP}.",
      ],
      nota:
        "Os nomes dos menus estão em inglês porque é assim que aparecem no Xaman. "
        + "Se algo não bater, siga a {ayuda:ajuda oficial do Xaman}.",
    },
    mas: {
      titulo: "Bom saber",
      texto: "Uma carteira não serve só para o voteRanking. Ela também é usada para enviar pagamentos e entrar em outros apps do XRP Ledger. Identidades e diplomas digitais estão sendo construídos.",
    },
    voto: {
      titulo: "Seu primeiro voto",
      lista: [
        "No voteRanking, abra um ranking e toque em {b:Votar} ao lado do seu favorito.",
        "Toque em {b:Conectar o Xaman}. No computador você verá um código QR: escaneie com o Xaman. No celular, o Xaman abre pela página.",
        "Escolha {b:Dar meu voto grátis para …}. Seu primeiro voto de cada temporada não custa nada.",
        "O Xaman mostra o que você vai assinar. Confira duas coisas: que diga {b:XRPL Testnet} e que o valor seja "
        + "minúsculo (0,000001 XRP no voto grátis).",
        "Se estiver tudo certo, deslize para assinar. Se algo parecer estranho, cancele: nada é enviado.",
        "Volte ao voteRanking. Primeiro você verá {b:Assinado!} e, alguns segundos depois, {b:Voto confirmado!} Pronto, você votou!",
      ],
      pagado:
        "Quer dar mais força ao seu favorito? Você pode somar votos pagos com XRP de teste. "
        + "Cada um custa um pouco mais que o anterior, e a página mostra o preço antes de você assinar.",
    },
    cuidado: {
      titulo: "Três regras para se proteger",
      lista: [
        "Sua chave secreta é só sua. Se alguém pedir, é golpe.",
        "O voteRanking nunca vê suas chaves: só seu endereço e os votos que você assina.",
        "Assine só o que você entende. Se o Xaman mostrar outra rede ou outro valor, cancele.",
      ],
    },
    dudas: {
      titulo: "Dúvidas comuns",
      lista: [
        {
          pregunta: "Votar custa alguma coisa?",
          respuesta:
            "Em cada ranking, seu primeiro voto da temporada é grátis e você pode mudá-lo de lugar. Os outros são pagos com "
            + "XRP de teste, que não vale dinheiro. Cada voto é um pagamento mínimo na Testnet com uma nota que diz "
            + "em quem você vota: por isso qualquer pessoa pode contar os votos.",
        },
        {
          pregunta: "Se é grátis, por que o Xaman diz que estou mandando XRP?",
          respuesta:
            "Para ficar escrito no caderno, o voto precisa viajar como um pagamento com sua nota. "
            + "O voto grátis manda o mínimo que a rede aceita, 0,000001 XRP de teste, mais uma taxa igualmente pequena.",
        },
        {
          pregunta: "Dá para explorar sem carteira?",
          respuesta:
            "Sim. Os rankings, os gráficos e a história aparecem sem conectar nada. A carteira só serve para votar.",
        },
        {
          pregunta: "E se eu perder o celular?",
          respuesta:
            "Instale o Xaman no novo e recupere sua carteira com seus números secretos. Sem eles não tem como "
            + "recuperar: por isso eles vão no papel.",
        },
        {
          pregunta: "Vi uma chave que começa com \"s\". Ela é minha?",
          respuesta:
            "Uma chave secreta pode ter três formas, dependendo de onde a conta foi criada. O Xaman dá 8 linhas de 6 dígitos. "
            + "O faucet do xrpl.org, se você pedir uma conta nova, mostra uma chave que começa com \"s\". Outras carteiras "
            + "dão uma frase de 12 ou 24 palavras. Se você criou sua conta no Xaman, sua chave são seus números: uma chave com "
            + "\"s\" do faucet é de outra conta. As três merecem o mesmo cuidado, e nenhuma se mostra para ninguém.",
        },
        {
          pregunta: "O que o voteRanking vê da minha carteira?",
          respuesta: "Seu endereço público, os votos que você assina e o que você nos conta: seu apelido e uma faixa de idade. Nunca suas chaves: a assinatura acontece dentro do Xaman.",
        },
      ],
    },
    aprender: {
      titulo: "Ficou curioso? Veja como funciona",
      texto: "O XRPL tem um {glosario:glossário de blockchain} e um {curso:curso básico}, os dois em inglês. Você também pode abrir o {explorador:explorador da Testnet} e ver os pagamentos sendo registrados.",
    },
    verRankings: "Ver os rankings",
  },

  /** La página de muestra de la identidad "Verbena" (el nombre no se traduce). */
  identidad: {
    titulo: "Identidade: Verbena",
    descripcion:
      "A cara e o som do voteRanking: as cores, a tipografia, a marca, os sons e as imagens próprias.",
    encabezado: "Verbena: essa é a cara e esse é o som do voteRanking",
    entrada:
      "Uma noite de festa de bairro: papel picado, bandeirinhas e uma marimba. Esta página é a amostra da "
      + "identidade. O que você vê e ouve aqui é o mesmo que o site inteiro usa.",
    marca: {
      titulo: "A marca",
      nota: "Um pódio de papel picado: três barras com as cores dos três primeiros lugares.",
    },
    colores: {
      titulo: "As cores",
      nombres: {
        noche: "Noite",
        noche2: "Noite alta",
        papel: "Papel",
        cempasuchil: "Cempasúchil",
        turquesa: "Turquesa",
        rosa: "Rosa",
        jacaranda: "Jacarandá",
        lima: "Limão",
      },
      usos: {
        noche: "O fundo do site inteiro.",
        noche2: "O que abre por cima: painéis e avisos.",
        papel: "O texto.",
        cempasuchil: "O primeiro lugar e o botão principal.",
        turquesa: "O segundo lugar e os links.",
        rosa: "O terceiro lugar e os avisos de erro.",
        jacaranda: "Os cartões e as linhas-guia dos gráficos.",
        lima: "O que deu certo: voto assinado, voto confirmado.",
      },
      graficas: "As cores dos gráficos",
      graficasNota: "Cada indicado recebe sempre a mesma cor, desta lista de dez.",
      graficasEtiqueta: "As dez cores dos gráficos",
    },
    letra: {
      titulo: "A tipografia",
      titular: "O júri é você",
      titularNota: "Bricolage Grotesque, apertada e grossa, para os títulos e as posições.",
      texto: "Vote na ordem do que você ama: cada voto fica gravado na blockchain, à vista de todo mundo.",
      textoNota:
        "Atkinson Hyperlegible Next para leitura: foi desenhada para que nenhuma letra se confunda com outra.",
    },
    sonido: {
      titulo: "O som",
      nota: "Marimba, palmas e chocalho, tudo em sol maior. O som é feito no seu navegador: não há arquivos de áudio.",
    },
    sonidos: {
      nombres: {
        tocar: "Tocar em um botão",
        cambiar: "Trocar de visualização",
        sube: "Alguém sobe de posição",
        baja: "Alguém desce de posição",
        firmado: "Voto assinado",
        confirmado: "Voto confirmado",
        masPeso: "Voto com mais peso",
        muchoPeso: "Voto com muito peso",
        cuentaAtras: "Contagem regressiva",
        ultimoPaso: "Último passo da contagem",
        despedida: "Despedida de um tema",
        gracias: "Agradecimento por um apoio",
      },
      fiesta: "Ver a festa completa",
      despedida: "Ver a despedida",
      gracias: "Ver o agradecimento por um apoio",
    },
    /** O nome de cada indicado nesta página (o catálogo o guarda em inglês). */
    nombres: {
      "mercury-planet": "Mercúrio (planeta)",
      venus: "Vênus",
      earth: "A Terra",
      mars: "Marte",
      jupiter: "Júpiter",
      saturn: "Saturno",
      uranus: "Urano",
      neptune: "Netuno",
      pluto: "Plutão (planeta anão)",
      octopus: "Polvo",
      "monarch-butterfly": "Borboleta-monarca",
      axolotl: "Axolote",
      "blue-whale": "Baleia-azul",
      hummingbird: "Beija-flor",
      sunflower: "Girassol",
      dahlia: "Dália",
      "lotus-flower": "Flor de lótus",
      watermelon: "Melancia",
      strawberry: "Morango",
      avocado: "Abacate",
      hydrogen: "Hidrogênio",
      gold: "Ouro",
      orion: "Órion",
      "milky-way": "A Via Láctea",
      jaguar: "Onça-pintada",
      jacaranda: "Jacarandá",
      mole: "Mole",
      mango: "Manga",
      blue: "Azul",
      spiral: "Espiral",
      pi: "Pi (π)",
      dragon: "Dragão",
      silence: "O silêncio",
      spring: "Primavera",
      friday: "Sexta-feira",
      sunday: "Domingo",
      tardigrade: "Tardígrado",
      raven: "Corvo",
      elephant: "Elefante",
      "golden-eagle": "Águia-real",
      rose: "Rosa",
      orchid: "Orquídea",
      poinsettia: "Bico-de-papagaio",
      banana: "Banana",
      pineapple: "Abacaxi",
      guava: "Goiaba",
      pitaya: "Pitaia",
      "montezuma-cypress": "Cipreste-de-montezuma",
      sequoia: "Sequoia",
      baobab: "Baobá",
      oak: "Carvalho",
      "weeping-willow": "Salgueiro-chorão",
      "olive-tree": "Oliveira",
      "big-dipper": "A Ursa Maior",
      cassiopeia: "Cassiopeia",
      scorpius: "Escorpião",
      "southern-cross": "O Cruzeiro do Sul",
      pleiades: "As Plêiades",
      helium: "Hélio",
      carbon: "Carbono",
      oxygen: "Oxigênio",
      iron: "Ferro",
      silver: "Prata",
      "mercury-element": "Mercúrio (elemento)",
      silicon: "Silício",
      uranium: "Urânio",
      red: "Vermelho",
      green: "Verde",
      yellow: "Amarelo",
      purple: "Roxo",
      orange: "Laranja",
      "mexican-pink": "Rosa-mexicano",
      black: "Preto",
      circle: "Círculo",
      triangle: "Triângulo",
      square: "Quadrado",
      hexagon: "Hexágono",
      sphere: "Esfera",
      fractal: "Fractal",
      zero: "Zero",
      "number-e": "O número e",
      "golden-ratio": "A razão áurea (φ)",
      seven: "Sete",
      infinity: "Infinito (∞)",
      "imaginary-unit": "A unidade imaginária (i)",
      one: "Um",
      "rain-on-the-roof": "A chuva no telhado",
      "ocean-waves": "As ondas do mar",
      "babys-laugh": "A risada de um bebê",
      "crackling-fire": "O crepitar do fogo",
      "birds-at-dawn": "Os pássaros ao amanhecer",
      "wind-in-the-trees": "O vento nas árvores",
      "distant-bells": "Os sinos ao longe",
      summer: "Verão",
      autumn: "Outono",
      winter: "Inverno",
      "rainy-season": "Estação chuvosa",
      monday: "Segunda-feira",
      tuesday: "Terça-feira",
      wednesday: "Quarta-feira",
      thursday: "Quinta-feira",
      saturday: "Sábado",
      phoenix: "Fênix",
      kraken: "Kraken",
      minotaur: "Minotauro",
      griffin: "Grifo",
      siren: "Sereia",
      unicorn: "Unicórnio",
      "great-pyramid-of-giza": "A Grande Pirâmide de Gizé",
      "hanging-gardens-of-babylon": "Os Jardins Suspensos da Babilônia",
      "colossus-of-rhodes": "O Colosso de Rodes",
      "lighthouse-of-alexandria": "O Farol de Alexandria",
      "temple-of-artemis": "O Templo de Ártemis",
      "statue-of-zeus": "A Estátua de Zeus em Olímpia",
      "mausoleum-at-halicarnassus": "O Mausoléu de Halicarnasso",
      "tacos-al-pastor": "Tacos al pastor",
      pozole: "Pozole",
      "chiles-en-nogada": "Chiles en nogada",
      tamales: "Tamales",
      paella: "Paella",
      ramen: "Ramen",
      "neapolitan-pizza": "Pizza napolitana",
      ceviche: "Ceviche",
      couscous: "Cuscuz marroquino",
      flan: "Pudim",
      churros: "Churros",
      "rice-pudding": "Arroz-doce",
      "tres-leches-cake": "Bolo três leites",
      baklava: "Baklava",
      tiramisu: "Tiramisu",
      "ice-cream": "Sorvete",
      c: "C",
      "c-plus-plus": "C++",
      lisp: "Lisp",
      fortran: "Fortran",
      cobol: "COBOL",
      assembly: "Assembly",
      ed: "ed",
      cvs: "CVS",
      "final-final-v2-folder": "A pasta “final_final_v2”",
      tabs: "Tabs",
      "two-spaces": "Dois espaços",
      "four-spaces": "Quatro espaços",
      "eight-spaces": "Oito espaços",
      "off-by-one": "O erro off-by-one",
      "null-pointer": "O ponteiro nulo",
      "race-condition": "A condição de corrida",
      "memory-leak": "O vazamento de memória",
      heisenbug: "O heisenbug",
      "time-zones": "Os fusos horários",
      "works-on-my-machine": "“Na minha máquina funciona”",
      "buffer-overflow": "O estouro de buffer",
      "rubber-duck": "Explicar para o patinho de borracha",
      "print-everywhere": "Imprimir em todo lugar",
      debugger: "O depurador",
      "sleep-on-it": "Dormir e voltar amanhã",
      "read-the-code": "Ler o código com calma",
      "ask-a-colleague": "Perguntar a um colega",
      "rewrite-everything": "Apagar tudo e reescrever",
      coffee: "Café",
      tea: "Chá",
      mate: "Chimarrão",
      water: "Água",
      horchata: "Horchata",
      "hot-chocolate": "Chocolate quente",
      "energy-drink": "Energético",
      abacus: "O ábaco",
      "jacquard-loom": "O tear de Jacquard",
      "analytical-engine": "A máquina analítica",
      "turing-machine": "A máquina de Turing",
      eniac: "O ENIAC",
      transistor: "O transistor",
      "slide-rule": "A régua de cálculo",
      "euclids-algorithm": "O algoritmo de Euclides",
      "sieve-of-eratosthenes": "O crivo de Eratóstenes",
      "binary-search": "A busca binária",
      quicksort: "Quicksort",
      "dijkstras-algorithm": "O algoritmo de Dijkstra",
      "fast-fourier-transform": "A transformada rápida de Fourier",
      "gradient-descent": "O gradiente descendente",
      array: "O array",
      "linked-list": "A lista ligada",
      "hash-table": "A tabela hash",
      "binary-tree": "A árvore binária",
      graph: "O grafo",
      stack: "A pilha",
      heap: "O heap",
      "legacy-code": "“Código legado”",
      "deploy-on-friday": "“Vou fazer o deploy na sexta”",
      "small-change": "“É uma mudança pequena”",
      "got-five-minutes": "“Tem cinco minutos?”",
      "it-works-dont-touch-it": "“Funciona, não mexe”",
      "we-will-migrate": "“Vamos migrar”",
      "hash-function": "A função hash",
      "digital-signature": "A assinatura digital",
      "merkle-tree": "A árvore de Merkle",
      "elliptic-curve": "A curva elíptica",
      "zero-knowledge-proof": "A prova de conhecimento zero",
      multisignature: "A multiassinatura",
      "public-key-cryptography": "A criptografia de chave pública",
      "proof-of-work": "A prova de trabalho",
      "proof-of-stake": "A prova de participação",
      "validator-list-consensus": "O consenso por listas de validadores",
      "byzantine-fault-tolerance": "A tolerância a falhas bizantinas",
      "proof-of-authority": "A prova de autoridade",
      "directed-acyclic-graph": "O grafo acíclico dirigido",
      hodl: "HODL",
      gm: "gm",
      wagmi: "WAGMI",
      "not-your-keys": "“Sem suas chaves, sem suas moedas”",
      wen: "“wen”",
      "few-understand": "“Poucos entendem”",
      "to-the-moon": "“Para a lua”",
      "lost-recovery-phrase": "Perder a frase de recuperação",
      "wrong-address": "Enviar para o endereço errado",
      "forgotten-destination-tag": "Esquecer a tag de destino",
      "fake-site-signature": "Assinar num site falso",
      "paying-more-in-fees": "Pagar mais de taxa do que enviou",
      "key-in-a-screenshot": "Guardar a chave num print",
    },
    imagenes: {
      titulo: "As imagens próprias",
      nota: (n: number) =>
        `Desenhos originais do projeto, como folhas de papel picado com uma janela redonda. Estes são os primeiros ${n}.`,
    },
    emblemas: {
      titulo: "Os emblemas",
      nota:
        "Enquanto um indicado não tem desenho, ele leva um emblema: a mesma folha de papel com uma roseta "
        + "recortada que nasce do nome dele. O mesmo indicado leva sempre o mesmo emblema.",
    },
  },

  permanencia: {
    /** `{nombre}` es el candidato del que se habla y `{rival}` el que tiene enfrente. */
    rivalidad: {
      lider: (ventaja: number) => `{nombre} está em primeiro lugar, com ${votos(ventaja)} de vantagem sobre {rival}.`,
      empate: (puesto: number, otros: number) => (otros === 1
        ? `{nombre} empata em ${lugar(puesto)} lugar com {rival}: um voto desfaz o empate.`
        : `{nombre} empata em ${lugar(puesto)} lugar com outros ${numero(otros)}: um voto desfaz o empate.`),
      persigue: (faltan: number, puesto: number) =>
        `{nombre} está a ${votos(faltan)} de alcançar {rival}, que está em ${lugar(puesto)} lugar.`,
      fila: {
        lider: (ventaja: number) => `Na frente por ${votos(ventaja)}`,
        empate: "Empate: um voto decide",
        persigue: (faltan: number, puesto: number) => `A ${votos(faltan)} do ${lugar(puesto)} lugar`,
      },
      carrera: (faltan: number, puesto: number) =>
        `A disputa mais apertada: {persigue} está a ${votos(faltan)} de alcançar {lider} no ${lugar(puesto)} lugar.`,
      carreraEmpate: (puesto: number) => `Empate no ${lugar(puesto)} lugar entre {a} e {b}: um voto desempata.`,
    },
    siguiente: {
      titulo: "Continue votando",
      motivos: {
        tema: "Escolha seu favorito dentro deste tema",
        dimension: "Outro olhar sobre o mesmo ranking",
        region: "O mesmo ranking em outra região: lá você tem outro voto grátis",
        tendencia: (recientes: number) => (recientes > 0
          ? `Em alta: ${votos(recientes)} nesta semana`
          : "Em alta nesta semana"),
      },
      misVotos: "Ver meus votos",
      foro: "Conversar na Sala do júri",
    },
    conversacion: {
      titulo: "Conversa",
      entrada: "O que a comunidade diz sobre este ranking na Sala do júri.",
      vacia: "Ninguém abriu uma conversa sobre este ranking ainda. A primeira pode ser sua.",
      ver: "Ver a conversa na Sala do júri",
      abrir: "Abrir uma conversa",
      sobre: "Tópicos sobre {ranking}.",
      todo: "Ver a Sala do júri inteira",
      ligado: "Seu tópico vai ficar ligado a este ranking.",
    },
    misVotos: {
      sancionada: "Esta carteira foi expulsa por fingir ser muitas pessoas: os votos dela não contam.",
      titulo: "Meus votos",
      descripcion: "Onde estão seus votos desta temporada, como vão seus favoritos e o que mudou desde sua última visita.",
      entrada: "Seus votos desta temporada em um só lugar: como vão seus favoritos e quantos votos faltam para eles subirem.",
      enlace: "Meus votos",
      sinWallet: "Conecte sua carteira para ver onde estão seus votos. Para explorar os rankings você não precisa dela.",
      cargando: "Procurando seus votos…",
      sinLector: "Não deu para ler seus votos agora. Tente de novo daqui a pouco.",
      vacio: "Você ainda não votou nesta temporada. Seu primeiro voto em cada ranking é grátis.",
      irARankings: "Ver os rankings",
      resumen: (rankings: number, vigentes: number) =>
        `Você tem ${votos(vigentes)} em ${cuenta(rankings, "ranking", "rankings")}.`,
      temporada: (n: number) => `Temporada ${n}`,
      candidato: (puesto: number, total: number) => `${lugar(puesto)} lugar, com ${votos(total)}`,
      empatado: (puesto: number, total: number) => `Empate no ${lugar(puesto)} lugar, com ${votos(total)}`,
      votar: "Ir votar",
      cambios: {
        titulo: (hace: string) => `Desde sua última visita (${hace})`,
        subio: (de: number, a: number) => `{nombre} subiu do ${lugar(de)} para o ${lugar(a)} lugar.`,
        bajo: (de: number, a: number) => `{nombre} caiu do ${lugar(de)} para o ${lugar(a)} lugar.`,
        sumo: (n: number, puesto: number) => `{nombre} ganhou ${votos(n)} e continua no ${lugar(puesto)} lugar.`,
        nada: (hace: string) => `Desde sua última visita (${hace}), nada mudou entre seus favoritos.`,
      },
      practica: "Modo de treino: estes votos ficam só neste navegador.",
      soloTuya: "Só você pode ver esta lista. Entre com sua carteira para abri-la.",
      soloTu:
        "Aqui, só você pode ver esta lista. Seus votos continuam públicos no XRP Ledger. O que mudou desde sua última visita é comparado neste navegador e não fica guardado em nenhum servidor.",
      privacidad:
        "Esta página reúne o que já é público: os votos em vigor da sua carteira em cada ranking. "
        + "O que mudou desde sua última visita é comparado neste navegador e não fica guardado em nenhum servidor.",
    },
  },

  /** El botón Apoyar y su página (docs/APOYO.md). */
  apoyo: {
    boton: "Apoiar",
    enlaceDelPie: "Apoie o voteRanking",
    pagina: {
      titulo: "Apoie o voteRanking",
      descripcion:
        "Apoie o voteRanking com um pagamento voluntário na XRPL. Por enquanto na Testnet, com XRP de "
        + "teste, que não vale dinheiro.",
      entrada:
        "O voteRanking é de acesso livre. Se você gosta do que vê, pode apoiar o projeto com o valor que "
        + "quiser. É voluntário e não compra votos nem vantagens.",
    },
    panel: {
      titulo: "Seu apoio",
      elegir: "Escolha quanto",
      otroMonto: "Outro valor",
      campo: (moneda: string) => `Outro valor, em ${moneda}`,
      limites: (minimo: string, maximo: string) => `Entre ${minimo} e ${maximo}.`,
      apoyar: (monto: string) => `Apoiar com ${monto}`,
      conectar: "Conectar o Xaman",
      conectarPractica: "Usar a carteira de treino",
      conectando: "Conectando…",
      paraApoyar: "Para apoiar, conecte sua carteira Xaman na Testnet.",
      deTestnet: "Na Testnet, o apoio é com XRP de teste, sem valor.",
      dePractica: "Ainda não há conexão com o Xaman, então o apoio é de treino: nada é enviado para a blockchain.",
      sinCuenta: "A conta do projeto ainda não está configurada: por enquanto, não dá para apoiar na blockchain.",
      sinForma: "Esta rede ainda não tem uma forma de apoiar.",
      guia: "Não tem carteira? Veja como criar uma de teste",
    },
    problemas: {
      vacio: "Digite um valor.",
      formato: "Digite o valor só com números, por exemplo 2,5.",
      minimo: (minimo: string) => `O menor apoio é de ${minimo}.`,
      maximo: (maximo: string) => `O maior apoio é de ${maximo}.`,
    },
    firma: {
      preparando: "Preparando o pedido de assinatura…",
      conPractica: "Assinando com a carteira de treino…",
      enviada: "Enviamos o pedido para o Xaman no seu celular. Você também pode abri-lo por aqui.",
      abre: "Abra o Xaman para revisar e assinar seu apoio.",
      abrir: "Abrir o Xaman para assinar",
      qr: "QR code do pedido de assinatura",
      qrPie: "No computador: escaneie com o Xaman.",
      esperando: "Esperando sua assinatura",
      cancelada: "Assinatura cancelada. Nada foi enviado.",
      fallo: "Não deu para assinar o apoio.",
      sinFirma: "Esta carteira ainda não consegue assinar um apoio.",
    },
    gracias: {
      titulo: "Obrigado pelo seu apoio!",
      sello: "Obrigado",
      enviado: (monto: string) => `Seu apoio de ${monto} foi assinado e enviado para a conta do projeto.`,
      dePractica: (monto: string) => `Foi um apoio de treino de ${monto}: nada foi enviado para a blockchain.`,
      ver: "Ver a transação na Testnet",
      otraVez: "Apoiar de novo",
      volver: "Ver os rankings",
    },
    saber: {
      titulo: "O que você precisa saber",
      puntos: [
        {
          titulo: "É voluntário",
          texto:
            "Apoiar não dá votos, posições nem vantagens em nenhum ranking. Seu voto vale o mesmo, apoiando "
            + "ou não.",
        },
        {
          titulo: "Fica à vista de todos",
          texto: "Cada apoio é um pagamento público na XRPL para a conta do projeto. Qualquer pessoa pode ver.",
        },
        {
          titulo: "Confira antes de assinar",
          texto: "Um pagamento na blockchain não pode ser desfeito. Olhe bem o valor na sua carteira.",
        },
        {
          titulo: "Por enquanto é de teste",
          texto: "Estamos na Testnet: o XRP daqui não vale dinheiro e ninguém recebe dinheiro de verdade.",
        },
      ],
    },
    otras: {
      titulo: "Outras formas de apoiar",
      texto:
        "Hoje o apoio é com XRP na Testnet. Mais adiante queremos incluir outras criptomoedas e outros "
        + "meios de pagamento.",
      sinPagar: "Você também pode apoiar sem pagar nada: vote, proponha rankings na Sala do júri e compartilhe seus favoritos.",
      votar: "Ir votar",
      foro: "Ir à Sala do júri",
    },
  },

  /** El formulario de contacto y su bandeja (docs/CONTACTO.md). */
  medicion: {
    aviso: {
      region: "Sua escolha sobre a medição",
      titulo: "Quer nos ajudar a melhorar a alpha?",
      texto: "Se você disser sim, contamos quais páginas você abre e quando vota ou compartilha. Sem endereço IP, sem serviços de fora, e apagamos depois de 90 dias.",
      si: "Sim, conte minhas visitas",
      no: "Não, obrigado",
      mas: "O que contamos",
    },
    eleccion: {
      titulo: "Sua escolha sobre a medição",
      si: "Você disse sim. Contamos suas visitas com um código aleatório que só este navegador conhece.",
      no: "Você disse não. Não contamos nada deste navegador.",
      nada: "Você ainda não escolheu. Não contamos nada até você dizer sim.",
      bloqueado: "Seu navegador pede aos sites que não rastreiem você, então não perguntamos e não contamos nada.",
      activar: "Contar minhas visitas",
      retirar: "Parar e apagar meus dados",
      borrando: "Apagando…",
      borrado: "Pronto. Paramos de contar e apagamos o que este navegador enviou.",
      sinBorrar: "Paramos de contar, mas não conseguimos apagar o que já foi enviado. Tente mais tarde ou escreva para nós pelo Contato.",
    },
  },
  alpha: {
    titulo: "Boas-vindas à alpha do voteRanking",
    descripcion: "Você foi convidado a testar o voteRanking antes de abrir para todos.",
    entrada: "Obrigado por vir! Você é um dos poucos fãs que testam o voteRanking antes de todo mundo. Tudo roda na Testnet do XRPL: seus votos são registros de verdade, mas o XRP é dinheiro de teste sem valor.",
    probarTitulo: "O que testar",
    probar: [
      "Escolha um ranking que importa para você e dê seu voto grátis. Você pode mudá-lo depois.",
      "Pegue XRP de teste para sua carteira e some um voto pago. Cada um custa um pouco mais que o anterior.",
      "Deixe um comentário em um ranking ou abra um tópico na Sala do júri.",
      "Compartilhe com alguém um ranking de que você gosta.",
    ],
    avisarTitulo: "Conte o que quebra",
    avisar: "Se algo falhar, confundir você ou ficar lento, escreva para nós pelo {contacto:Contato} e escolha “Algo não funciona”. Você verá um número de protocolo na tela.",
    medirTitulo: "Podemos contar suas visitas?",
    medir: "Isso nos mostra o que funciona e o que não. Você decide, e pode mudar de ideia quando quiser na {privacidad:página de privacidade}.",
    empezar: "Ir para os rankings",
    guia: "Primeiro prepare uma carteira",
  },
  contacto: {
    pagina: {
      titulo: "Contato",
      descripcion:
        "Escreva para a equipe do voteRanking sobre seus dados, a retirada de um conteúdo, imprensa ou um "
        + "problema no site. Ao enviar, você recebe um protocolo.",
      entrada: "Para os assuntos que precisam da equipe. Uma pessoa de verdade lê a sua mensagem.",
      sinWallet: "Não precisa de carteira nem de conta.",
    },
    antes: {
      titulo: "Antes de escrever",
      foro: "Ideias, opiniões e rankings novos vão {enlace:na Sala do júri}.",
      seguridad: "Se for uma falha de segurança, avise em particular: {enlace:veja como}.",
    },
    formulario: {
      titulo: "Escreva para nós",
      motivo: "Sobre o que você quer escrever?",
      motivos: {
        privacy: "Meus dados",
        takedown: "Retirar um conteúdo",
        press: "Imprensa e parcerias",
        support: "Algo não funciona",
        other: "Outro assunto",
      },
      ayudas: {
        privacy: "Para pedir acesso, correção ou exclusão dos seus dados que o voteRanking guarda fora da blockchain.",
        takedown: "Para pedir que algo saia do site: por direitos autorais, por uma marca ou por privacidade.",
        press: "Para entrevistas, matérias e propostas de parceria.",
        support: "Para avisar sobre algo que não está funcionando no site.",
        other: "Para o que não cabe nos outros assuntos.",
      },
      nombre: "Seu nome",
      correo: "Seu e-mail",
      correoAyuda: "Só para responder a você. Não é publicado.",
      contenido: "Qual conteúdo?",
      contenidoAyuda:
        "O link dele, ou o nome do ranking e do candidato. Se você é titular dos direitos, diga na mensagem qual é a sua obra.",
      mensaje: "Sua mensagem",
      faltan: (n: number) =>
        `Conte um pouco mais: ${n === 1 ? "falta" : "faltam"} ${cuenta(n, "caractere", "caracteres")}.`,
      suficiente: "Já está bom assim. Se quiser, pode dar mais detalhes.",
      confirmo: "Confirmo que o que escrevo é verdadeiro e que é um assunto real.",
      trampa: "Deixe este campo vazio",
      guardamos:
        "Guardamos o que você escreve aqui e a data, para poder atender você. Sem rastreadores nem serviços de terceiros.",
      enviar: "Enviar mensagem",
      enviando: "Enviando",
      cerrado: "O formulário abre quando o servidor dela estiver no ar. Tente de novo mais tarde.",
      bandeja: "Abrir a caixa de contato",
    },
    recibo: {
      sello: "Recebido",
      titulo: "Recebemos sua mensagem",
      folio: "Seu protocolo",
      copiar: "Copiar protocolo",
      copiado: "Protocolo copiado",
      recibidoEl: (fecha: string) => `Recebido em ${fecha}.`,
      guarda: "Guarde este protocolo: ele identifica a sua mensagem se você nos escrever de novo.",
      sigue:
        "Uma pessoa da equipe vai ler. O voteRanking é um projeto pequeno: respondemos assim que podemos, "
        + "sem prazos garantidos.",
      respuesta: (correo: string) => `Se for preciso responder, vamos escrever para ${correo}.`,
      otro: "Escrever outra mensagem",
      volver: "Voltar para a página inicial",
    },
    errores: {
      error: "Não deu para enviar a mensagem. Tente de novo.",
      offline: "Sem conexão. Confira a sua internet e tente de novo.",
      no_server: "O servidor não está respondendo agora. Tente daqui a pouco.",
      bad_data: "Confira os dados: algo não está no formato esperado.",
      bad_origin: "A mensagem só pode ser enviada a partir do voteRanking.",
      bridge_only: "O servidor não aceitou a mensagem. Tente de novo em alguns minutos.",
      bad_ticket: "O formulário expirou. Já renovamos: envie a mensagem de novo.",
      too_fast: "Foi rápido demais. Confira a sua mensagem e envie daqui a alguns segundos.",
      trap: "Não conseguimos receber a mensagem. Recarregue a página e tente de novo.",
      bad_reason: "Escolha o assunto da mensagem.",
      bad_name: "Escreva o seu nome, de 2 a 80 caracteres.",
      bad_email: "Isso não parece um e-mail. Confira.",
      bad_content: "Diga qual conteúdo você pede para retirar: o link dele, ou o ranking e o candidato.",
      too_short: "Conte um pouco mais: a mensagem precisa de mais detalhes.",
      too_long: "A mensagem está longa demais: o máximo são 4.000 caracteres.",
      not_confirmed: "Marque a caixa para confirmar que a sua mensagem é verdadeira.",
      duplicate: "Já recebemos essa mensagem. Não precisa enviar de novo.",
      rate_limited: "Você chegou ao limite de mensagens por dia. Volte amanhã.",
      contact_full: "Hoje chegaram mensagens demais. Tente amanhã.",
      busy: "Não conseguimos dar um protocolo. Tente daqui a pouco.",
    },
    bandeja: {
      tituloDePagina: "Caixa de contato",
      titulo: "Caixa de contato",
      entrada: "As mensagens que chegam pelo formulário de contato. Só o admin vê.",
      soloAdmin: "Esta caixa é só para o admin do site.",
      filtros: { new: "Novas", attended: "Atendidas", discarded: "Descartadas", all: "Todas" },
      estados: { new: "Nova", attended: "Atendida", discarded: "Descartada" },
      acciones: { attended: "Marcar como atendida", discarded: "Descartar", new: "Voltar para nova" },
      vacia: "Não há mensagens aqui.",
      contenido: "Conteúdo em questão",
      idioma: "Idioma da página",
      responder: "Responder por e-mail",
      mas: "Ver mais antigas",
      fallo: "Não deu para carregar a caixa.",
    },
  },

  /** Comentários em cada ranking (docs/COMENTARIOS.md). Ficam no fórum e são moderados do mesmo jeito. */
  comentarios: {
    titulo: "Comentários",
    entrada: "O que os fãs estão dizendo sobre este ranking. Seja gentil: a equipe modera.",
    vacia: "Ainda não há comentários. O primeiro pode ser o seu.",
    cuenta: (n: number) => `${numero(n)} ${n === 1 ? "comentário" : "comentários"}`,
    campo: "Seu comentário",
    /** Debajo del campo. */
    ayuda: (maximo: number) => `Até ${numero(maximo)} caracteres. Sai na hora e qualquer pessoa pode ler.`,
    quedan: (n: number) => (n < 0 ? `${numero(Math.abs(n))} a mais` : `Restam ${numero(n)}`),
    publicar: "Comentar",
    publicando: "Publicando…",
    publicado: "Comentário publicado.",
    cerrados: "A equipe fechou os comentários deste ranking por enquanto. O que já foi dito continua aqui.",
    ocultos: "A equipe ocultou os comentários deste ranking enquanto os revisa.",
    despedida: "Este ranking se despediu: não recebe mais comentários.",
    anteriores: "Ver comentários anteriores",
    cargando: "Carregando comentários…",
    compartir: "Compartilhar",
    /** Para el lector de pantalla: el botón dice "Compartir" y esto dice qué. */
    compartirQue: "este comentário",
    enlace: "Link para este comentário",
    moderar: "Moderar a seção inteira",
    /** El texto que viaja con el enlace del comentario. */
    textoCompartido: (titulo: string) => `Um comentário sobre "${titulo}" no voteRanking.`,
    /** El encabezado de la hoja de compartir. */
    sobre: (titulo: string) => `Comentário em ${titulo}`,
    /** La página propia de cada comentario y su imagen de 1200 × 630. */
    pagina: {
      tituloDeRespaldo: "Comentário",
      titulo: (titulo: string) => `Um comentário sobre ${titulo}`,
      dijo: "Um fã comentou",
      ver: "Ver o ranking e comentar",
      imagen: "A imagem para compartilhar: {descargar:baixe aqui}.",
      alt: (titulo: string) => `Cartão com um comentário sobre ${titulo}`,
      pie: "Comente e vote no voteRanking",
      noExiste: "Não encontrado",
    },
  },
  misiones: {
    titulo: "Missões",
    enlace: "Missões",
    descripcion: "Treze peças que começam como um esboço e crescem com seus votos e com o que você traz para a Sala do júri.",
    entrada: "Treze peças começam como um esboço e crescem com o que você faz aqui. Seu primeiro voto abre quatro caminhos.",
    etapas: ["Esboço", "Papel", "Cor", "Vida", "Festa"],
    ramas: { root: "O começo", explore: "Explorar", back: "Apoiar seus favoritos", community: "Criar comunidade", return: "Voltar" },
    piezas: {
      evolve: { nombre: "Evoluir", objeto: "O gatinho", como: "Cresce a cada voto que você dá." },
      arrive: { nombre: "Chegar", objeto: "A montanha", como: "Vote em rankings em que você ainda não votou." },
      complete: { nombre: "Completar", objeto: "O pergaminho", como: "Vote em todos os rankings de uma comunidade." },
      open: { nombre: "Abrir", objeto: "O cofre", como: "Vote em comunidades diferentes." },
      climb: { nombre: "Subir", objeto: "O trem", como: "Vote em alguém e veja essa pessoa subir de lugar." },
      repair: { nombre: "Consertar", objeto: "A placa", como: "Apoie quem tem menos votos no ranking." },
      build: { nombre: "Construir", objeto: "A ponte", como: "Vote nos vários lados de um tema: o melhor, o mais rápido, o mais elegante…" },
      sculpt: { nombre: "Esculpir", objeto: "O bloco", como: "Chega mais adiante, com uma ferramenta que ainda estamos construindo." },
      distill: { nombre: "Destilar", objeto: "O perfume", como: "Escreva na Sala do júri mensagens que outros fãs apoiem." },
      help: { nombre: "Ajudar", objeto: "O carrinho", como: "Responda a alguém novo na Sala do júri." },
      design: { nombre: "Desenhar", objeto: "A mesa de desenho", como: "Indique um candidato e consiga a aprovação." },
      fill: { nombre: "Encher", objeto: "O barril", como: "Volte para votar ou conversar em semanas diferentes." },
      cook: { nombre: "Cozinhar", objeto: "O fogão", como: "Participe na primeira ou na última semana de uma temporada." },
    },
    pieza: {
      sinEmpezar: "Não começou",
      etapa: (nombre: string, n: number) => `${nombre}, etapa ${n} de 5`,
      falta: (n: number, etapa: string) => `${n === 1 ? "Falta 1 passo" : `Faltam ${numero(n)} passos`} para ${etapa}`,
      esperan: (n: number) => `${n === 1 ? "Mais 1 passo entra" : `Mais ${numero(n)} passos entram`} nos próximos dias.`,
      completa: "Completa!",
      cerrada: (objeto: string, etapa: string) => `Abre quando ${minuscula(objeto)} chega a ${etapa}. O que você já fez conta.`,
      conElPrimerVoto: "Abre com seu primeiro voto.",
      pronto: "Mais adiante",
      nueva: "Cresceu!",
      crecioCon: "Cresceu com {ranking}",
      avance: (objeto: string) => `Progresso: ${minuscula(objeto)}`,
    },
    compartir: {
      boton: (objeto: string) => `Compartilhar: ${minuscula(objeto)}`,
      texto: (objeto: string, etapa: string) => `${objeto} da minha estante chegou a ${etapa} no voteRanking. E você, vota em quê?`,
      leon: "Meu gatinho já virou leão no voteRanking. E você, vota em quê?",
      estanteria: (n: number) => `Assim ficou minha estante na temporada ${n} do voteRanking. E você, vota em quê?`,
      pregunta: "E você, vota em quê?",
    },
    estanteria: {
      titulo: "Sua estante",
      resumen: (empezadas: number, total: number) => `${empezadas} de ${total} peças em andamento.`,
      cerca: "A mais perto de crescer: {pieza}. {falta}.",
      ver: "Ver todas as missões",
      cargando: "Procurando sua estante…",
      sinLector: "Não conseguimos ler sua estante agora. Tente de novo daqui a pouco.",
      crecieron: (nombres: string) => `Desde sua última visita, cresceu: ${nombres}.`,
      soloTuya: "Só você vê sua estante. Os outros veem uma peça quando você a compartilha.",
      sancionada: "Esta wallet foi expulsa por fingir ser muitas pessoas: suas missões não contam mais.",
    },
    muestra: {
      titulo: "Veja como elas crescem",
      texto: "Conecte sua wallet para começar sua estante. Enquanto isso, escolha uma etapa e veja as peças.",
      elegir: "Etapa",
    },
    reglas: {
      titulo: "Como funciona",
      pagar: (voto: number, empujon: number) => `Seu voto vale ${pasos(voto)} e um Empurrão vale ${numero(empujon)}. O Empurrão só acelera: nenhuma peça precisa dele para ficar completa.`,
      tope: (n: number) => `Cada peça recebe até ${pasos(n)} por dia. O que passar disso entra nos dias seguintes.`,
      nunca: "O que você ganha não é tirado, faltar não custa nada e nada depende da sorte.",
      jurado: (horas: number, fans: number) => `Na Sala do júri, uma mensagem conta quando continua visível depois de ${horas} horas e ${fans} fãs diferentes a apoiaram. Participar nunca dá votos.`,
      dibujos: "Os desenhos são uma primeira versão.",
    },
    sellos: {
      titulo: "Selos dos seus rankings",
      entrada: "Um para cada ranking em que você votou, com seu favorito.",
      favorito: "Seu favorito: {nombre}",
    },
    temporadas: {
      titulo: "Selos de temporada",
      entrada: "Quando uma temporada fecha, você recebe o selo dela e uma imagem de toda a sua estante, pronta para compartilhar.",
      primero: "O primeiro chega quando esta temporada fechar: {fecha}.",
      sello: (n: number) => `Temporada ${n}`,
      detalle: (rankings: number, v: number) => `${votos(v)} em ${rankings === 1 ? "1 ranking" : `${numero(rankings)} rankings`}`,
      compartir: (n: number) => `Compartilhar a estante da temporada ${n}`,
      miEstanteria: "Minha estante",
    },
    fiesta: { ya: "É semana de festa: votar ou conversar hoje faz o fogão crescer.", proxima: "A próxima semana de festa começa em {fecha}." },
  },
  historico: {
    titulo: "O Arquivo",
    enlace: "O Arquivo",
    descripcion: "Como terminou cada temporada de cada ranking: a ordem final, os votos e os fãs.",
    entrada: "Como terminou cada temporada de cada ranking, e os rankings que já se despediram.",
    vacio: {
      titulo: "Nenhuma temporada terminou ainda",
      cierra: (n: number) => `A temporada ${n} fecha em {fecha}.`,
      guarda: "Nesse dia, cada ranking deixa aqui sua ordem final, seus votos e quantos fãs votaram.",
      votar: "Enquanto isso, {rankings:vote nos rankings}: sua escolha conta para esse resultado.",
    },
    enCurso: (n: number, rankings: number, total: number) =>
      `Temporada ${n} em andamento: ${cuenta(rankings, "ranking", "rankings")} e ${votos(total)} até agora.`,
    temporadas: "Temporada",
    temporada: (n: number) => `Temporada ${n}`,
    tema: "Tema",
    todosLosTemas: "Todos os temas",
    filtrar: "Filtrar",
    vida: "Todas as temporadas encerradas de {ranking}.",
    verTodo: "Ver O Arquivo inteiro",
    cuantos: (n: number) => cuenta(n, "resultado final", "resultados finais"),
    nada: "Não há nenhuma temporada encerrada aqui.",
    primero: "Primeiro lugar",
    empate: "Empate em primeiro lugar",
    sinVotos: "Ninguém votou nesta temporada.",
    fans: (n: number) => cuenta(n, "fã", "fãs"),
    orden: (n: number) => `Ordem final (${numero(n)})`,
    tabla: (titulo: string, n: number) => `Ordem final de ${titulo}, temporada ${n}`,
    verComoTermino: "Ver como se moveu",
    susTemporadas: "Todas as suas temporadas",
    huella: "Hash",
    notaHuella: "Quando uma temporada fecha, o resultado é salvo com um hash que qualquer pessoa pode recalcular lendo a blockchain.",
    paginas: "Páginas de resultados",
    siguientes: "Próximos",
    anteriores: "Anteriores",
    archivados: {
      titulo: "Rankings arquivados",
      entrada: "Não recebem mais votos, mas a história deles continua aberta.",
      ninguno: "Nenhum ranking se despediu ainda.",
      desde: "Despediu-se em {fecha}",
      lider: "Líder de todos os tempos: {nombre}",
      sinVotos: "Despediu-se sem votos",
    },
    deEsteRanking: "Este ranking em O Arquivo",
    yaNoSeVota: "Este ranking já se despediu e não recebe mais votos. {pasadas:Veja como terminou cada temporada}.",
  },

  teatro: {
    ceja: "A disputa mais acirrada da semana",
    cejaCalma: "Como está a disputa da semana",
    cejaEjemplo: "Uma disputa de exemplo para estrear o palco",
    notaEjemplo: "Exemplo com votos inventados: as disputas reais da semana aparecem aqui quando houver votos.",
    conSonido: "Ver com som",
    titulo: (a: string, b: string) => `${a} contra ${b}`,
    donde: "em {r}",
    lidera: (a: string, n: number) => `${a} está na frente por ${votos(n)}.`,
    cambios: (n: number, d: number) => `Trocaram de lugar ${n === 1 ? "1 vez" : `${numero(n)} vezes`} em ${d === 7 ? "uma semana" : dias(d)}.`,
    sinCambios: (d: number) => `O primeiro lugar não trocou de mãos em ${d === 7 ? "uma semana" : dias(d)}.`,
    llamado: "Seu voto pode decidir.",
    calma: "Semana tranquila: sem festa desta vez, mas seu voto pode mudar isso.",
    entreFrases: " ",
    votarPor: (x: string) => `Votar em ${x}`,
    verRanking: "Ver o ranking completo",
    datoDiferencia: (n: number) => (n === 1 ? "voto de diferença" : "votos de diferença"),
    datoCambios: (n: number) => (n === 1 ? "troca de líder" : "trocas de líder"),
    datoVotos: (d: number) => `votos em ${dias(d)}`,
    saltar: "Pular",
    otra: "Ver de novo",
    verFuncion: "Ver o espetáculo",
    fiesta: "Ajustar a festa",
    calidades: { completa: "Completa", ligera: "Leve", quieta: "Parada" },
    notas: {
      completa: "Completa: o espetáculo inteiro, com luzes, faíscas e um repouso que respira.",
      ligera: "Leve: metade do tempo, poucas faíscas, sem holofotes nem clarão.",
      quieta: "Parada: só o resultado, sem movimento. O espetáculo aparece se você pedir.",
    },
    menosMovimiento: "Seu aparelho pede para reduzir o movimento.",
    enPausa: "As animações do site estão pausadas.",
    lienzo: { hoy: "Hoje", hace: (d: number) => (d === 7 ? "Há uma semana" : `Há ${dias(d)}`) },
  },
  /** Lo que se ve en cada dibujo propio, para quien no lo ve (lib/imagenes.ts). */
  teatroPrueba: {
    titulo: "O teatro, em teste",
    entrada: "Assim fica o teatro da página inicial com uma disputa inventada, para vê-lo antes de haver votos reais. Os nomes e os votos não são reais, e aqui os botões não votam.",
    verComo: "Ver como",
    fiesta: "Disputa acirrada",
    calma: "Semana tranquila",
  },
  /** La página de prueba de las fiestas (/parties, components/Fiestas.tsx). */
  fiestasPrueba: {
    titulo: "As festas, em teste",
    entrada: "Todas as festas do site, para ver cada uma antes de chegar a hora. Aqui nada vota, e os números de votos são exemplos.",
    pausa: "As animações estão pausadas neste navegador: as festas por marcos mostram um quadro parado e as outras não aparecem. O botão de animações fica no cabeçalho.",
    sonido: "O som está desligado: ligue com o botão do cabeçalho.",
    voto: {
      titulo: "Quando você vota",
      entrada: "Aparecem por cima da página inteira. Um toque ou a tecla Escape encerra.",
      nombres: {
        firma: "Voto assinado",
        gratis: "Voto grátis confirmado",
        pagado: "Voto pago confirmado",
        maximo: "O maior voto pago",
        apoyo: "Obrigado pelo apoio",
        despedida: "Um tema se despede",
        cierre: "A temporada fecha",
      },
    },
    hitos: {
      titulo: "As sete festas por marcos",
      entrada: "Da menor à maior, para quando um ranking juntar muitos votos.",
      nombres: {
        primeraGuirnalda: "Primeira guirlanda",
        redoble: "Rufar de tambores",
        farolesYCohetes: "Lanternas e foguetes",
        saleLaMarimba: "Lá vem a marimba",
        feria: "A feira",
        verbenaMayor: "A grande festa de rua",
        granPinata: "A grande piñata",
      },
      ver: "Ver",
      detener: "Parar",
      ejemplo: (n: number) => `Exemplo: ${votos(n)}`,
      /** El rótulo pintado en el cartel, bajo el número. */
      rotulo: "votos",
    },
    cuenta: {
      titulo: "A contagem regressiva",
      entrada: "É assim que ela muda quando o fim se aproxima. As datas daqui são inventadas; a de verdade está na página inicial e em cada ranking.",
      lejos: "Faltando 69 dias",
      semana: "Na última semana",
      dia: "No último dia",
      final: "Ver os últimos 15 segundos",
    },
    teatro: {
      titulo: "A piñata do teatro",
      texto: "A festa da página inicial tem sua própria página: {teatro:o teatro}.",
    },
  },
  /** La página de prueba de las animaciones (/animations, lib/escenas). */
  escenasPrueba: {
    titulo: "As animações, em teste",
    entrada: "Sete cenas próprias para os grandes momentos do site, desenhadas com as cores da quermesse. Os candidatos são árvores de exemplo e os votos não são reais.",
    pausa: "As animações estão pausadas neste navegador, então cada cena mostra seu quadro final. O botão de cada uma a mostra uma vez.",
    ver: "Ver",
    verDeNuevo: "Ver de novo",
    detener: "Parar",
    escenas: {
      telon: { titulo: "Começa o show", texto: "A abertura: refletores e bandeirinhas, o logo cresce coluna por coluna, saem as gemas, cai o nome e estouram fogos." },
      voto: { titulo: "Voto contado", texto: "A cédula se dobra em losango, voa até a coluna do seu candidato, a coluna cresce e chega o carimbo." },
      "voto-pagado": { titulo: "Voto com força", texto: "O mesmo com um voto pago: chegam moedas e a coluna cresce mais." },
      relevo: { titulo: "Novo líder", texto: "O segundo lugar alcança e ultrapassa o primeiro, e o diamante pula para o novo topo." },
      podio: { titulo: "No pódio", texto: "O terceiro lugar sai do pódio e um candidato novo sobe com um jato de papel." },
      nuevo: { titulo: "Candidato novo", texto: "Desce uma lanterna de papel, abre-se em gomos e aparece o cartão do candidato com zero votos." },
      carrera: { titulo: "A corrida da semana", texto: "Uma semana de votos em barras que se ultrapassam, terminando com o pódio e o convite para votar." },
    },
    lienzo: {
      nuevoPrimero: "NOVO 1º LUGAR!",
      entraPodio: "NO PÓDIO!",
      votoListo: "Voto contado!",
      votoPagado: "Voto com força!",
      votos: "votos",
      nuevoCandidato: "CANDIDATO NOVO",
      llega: "entra no ranking",
      carrera: "A árvore mais majestosa",
      carreraSub: "Os fãs decidem a ordem",
      vota: "Dê seu voto",
      lema: SITIO.lema,
    },
    nombres: {
      ceiba: "Paineira",
      baobab: "Baobá",
      sequoia: "Sequoia",
      jacaranda: "Jacarandá",
      "montezuma-cypress": "Ahuehuete",
      oak: "Carvalho",
      "weeping-willow": "Salgueiro-chorão",
      "olive-tree": "Oliveira",
    },
  },
  dibujos: {
    "mercury-planet": "Mercúrio, cinza e cheio de crateras, entre estrelas.",
    venus: "Vênus, dourado, envolto em faixas de nuvens.",
    earth: "A Terra, azul com continentes verdes e nuvens, e a Lua ao lado.",
    mars: "Marte, vermelho, com sua calota branca e suas duas luas pequenas.",
    jupiter: "Júpiter, de faixas laranja e creme, com sua grande mancha rosa.",
    saturn: "Saturno, dourado, cercado pelos seus anéis.",
    uranus: "Urano, verde-água, com seu anel fininho quase em pé.",
    neptune: "Netuno, azul intenso, com uma mancha escura e nuvens finas.",
    pluto: "Plutão, cor de areia, com uma região clara em forma de coração.",
    octopus: "Um polvo rosa de oito braços enrolados, entre bolhas.",
    "monarch-butterfly": "Uma borboleta-monarca de asas laranja com veias escuras e borda de bolinhas brancas.",
    axolotl: "Um axolote rosa sorrindo, com as brânquias como plumas dos lados.",
    "blue-whale": "Uma baleia-azul nadando sobre as ondas e soltando seu jato.",
    hummingbird: "Um beija-flor verde de garganta rosa, com o bico voltado para uma flor amarela.",
    sunflower: "Um girassol de pétalas amarelas e miolo marrom cheio de sementes.",
    dahlia: "Uma dália rosa com muitas camadas de pétalas.",
    "lotus-flower": "Uma flor de lótus rosa aberta sobre sua folha, na água.",
    watermelon: "Meia melancia com suas sementes e uma fatia ao lado.",
    strawberry: "Um morango vermelho com sementes claras e folhas verdes.",
    avocado: "Meio abacate com seu caroço.",
    tardigrade: "Um tardígrado lilás e rechonchudo, com oito patas curtas e garrinhas, andando sobre uma folha de musgo.",
    jaguar: "O rosto de uma onça-pintada de frente, dourado com rosetas escuras e olhos verdes, entre folhas da selva.",
    raven: "Um corvo pousado num galho diante da lua cheia, com um graveto no bico.",
    elephant: "Uma elefanta e seu filhote caminhando pela savana ao pôr do sol.",
    "golden-eagle": "Uma águia-real de asas bem abertas sobre montanhas nevadas.",
    rose: "Uma rosa vermelha aberta com caule, folhas e espinhos.",
    orchid: "Uma orquídea lilás com o labelo rosa e amarelo, agarrada a um galho.",
    poinsettia: "Um bico-de-papagaio com folhas vermelhas em forma de estrela e florzinhas amarelas no centro.",
    mango: "Uma manga inteira avermelhada e outra cortada em cubos amarelos.",
    banana: "Uma banana inteira e outra meio descascada.",
    pineapple: "Um abacaxi inteiro com sua coroa verde e duas rodelas douradas.",
    guava: "Uma goiaba verde inteira e outra aberta, rosada por dentro e com sementes.",
    pitaya: "Uma pitaia rosa inteira com escamas verdes e outra aberta, vermelha por dentro com sementes pretas.",
    "montezuma-cypress": "Um cipreste-de-montezuma de tronco enorme e copa densa, sob a lua.",
    sequoia: "Uma sequoia altíssima de tronco vermelho ao lado de árvores bem menores.",
    baobab: "Um baobá de tronco grosso e galhos curtos diante do sol poente.",
    jacaranda: "Um jacarandá florido, com pétalas lilás no chão.",
    oak: "Um carvalho de copa larga com bolotas, contra um céu turquesa.",
    "weeping-willow": "Um salgueiro-chorão com longos galhos pendendo sobre a água, sob a lua.",
    "olive-tree": "Uma oliveira velha de tronco retorcido e folhas prateadas.",
    orion: "Mapa estelar de Órion: uma estrela avermelhada num ombro, uma azulada num pé e três em fila no cinturão.",
    "big-dipper": "Mapa estelar da Ursa Maior: sete estrelas ligadas em forma de concha.",
    cassiopeia: "Mapa estelar de Cassiopeia: cinco estrelas brilhantes ligadas em forma de W.",
    scorpius: "Mapa estelar de Escorpião: pinças no alto, uma grande estrela vermelha no coração e uma cauda longa com ferrão.",
    "southern-cross": "Mapa estelar do Cruzeiro do Sul: quatro estrelas brilhantes em forma de cruz e uma quinta mais fraca.",
    pleiades: "As Plêiades: um aglomerado compacto de estrelas branco-azuladas envolto numa suave névoa azul.",
    "milky-way": "A faixa brilhante da Via Láctea cruzando o céu noturno sobre uma colina escura com um cacto.",
    hydrogen: "O quadro do hidrogênio na tabela periódica, marcado H, ao lado de uma estrela brilhante.",
    helium: "O quadro do hélio na tabela periódica, marcado He, ao lado de um balão rosa subindo.",
    carbon: "O quadro do carbono na tabela periódica, marcado C, com um lápis e um diamante lapidado.",
    oxygen: "O quadro do oxigênio na tabela periódica, marcado O, com uma chama e bolhas de ar.",
    iron: "O quadro do ferro na tabela periódica, marcado Fe, com uma bigorna, um martelo e faíscas.",
    gold: "O quadro do ouro na tabela periódica, marcado Au, com uma pepita de ouro reluzente.",
    silver: "O quadro da prata na tabela periódica, marcado Ag, com um espelho de mão antigo.",
    "mercury-element": "O quadro do mercúrio na tabela periódica, marcado Hg, com gotas redondas de metal líquido.",
    silicon: "O quadro do silício na tabela periódica, marcado Si, com um monte de areia e um chip.",
    uranium: "O quadro do urânio na tabela periódica, marcado U, com uma rocha que brilha num verde fraco.",
    blue: "Uma mancha de tinta azul vivo sobre papel creme, com um pincel molhado de azul.",
    red: "Uma mancha de tinta vermelha sobre papel creme, com um pincel molhado de vermelho.",
    green: "Uma mancha de tinta verde sobre papel creme, com um pincel molhado de verde.",
    yellow: "Uma mancha de tinta amarela sobre papel creme, com um pincel molhado de amarelo.",
    purple: "Uma mancha de tinta roxa sobre papel creme, com um pincel molhado de roxo.",
    orange: "Uma mancha de tinta laranja sobre papel creme, com um pincel molhado de laranja.",
    "mexican-pink": "Uma mancha de tinta rosa-mexicano sobre papel creme, com um pincel molhado de rosa-mexicano.",
    black: "Uma mancha de tinta preta sobre papel creme, com um pincel molhado de preto.",
    circle: "Um círculo traçado com uma linha turquesa limpa em papel quadriculado, com o centro e o raio marcados.",
    triangle: "Um triângulo equilátero traçado com linhas douradas limpas em papel quadriculado.",
    square: "Um quadrado traçado com linhas cor-de-rosa limpas em papel quadriculado, com o ângulo reto marcado.",
    hexagon: "Um hexágono dourado com contorno branco no centro de um favo de mel.",
    spiral: "Uma espiral traçada com uma única linha lilás limpa em papel quadriculado.",
    sphere: "Uma esfera azul-celeste com um brilho suave, contorno limpo e sombra em papel quadriculado.",
    fractal: "Um fractal verde em forma de samambaia cujos ramos se repetem em ramos cada vez menores.",
    zero: "Um grande 0 dourado ao lado de um cesto trançado vazio.",
    pi: "Um grande π ao lado de um círculo com o diâmetro marcado.",
    "number-e": "Uma grande letra e ao lado de uma curva que sobe cada vez mais rápido.",
    "golden-ratio": "Um grande φ ao lado de um retângulo áureo dividido em quadrados, percorrido por uma espiral.",
    seven: "Um grande 7 ao lado de um arco-íris de sete faixas apoiado em duas nuvens.",
    infinity: "Um grande ∞ sobre uma estrada que some no horizonte ao pôr do sol.",
    "imaginary-unit": "Uma grande letra i ao lado de um plano onde uma seta gira um quarto de volta.",
    one: "Um grande 1 ao lado de uma única pedra lisa.",
    "rain-on-the-roof": "Uma casinha na chuva, com ondas sonoras subindo do telhado.",
    "ocean-waves": "Uma onda se enrolando e quebrando na praia, com ondas sonoras desenhadas ao lado.",
    "babys-laugh": "Um bebê rindo de olhos fechados e bochechas rosadas, com ondas sonoras dos dois lados.",
    "crackling-fire": "Uma fogueira à noite com faíscas subindo e ondas sonoras dos dois lados.",
    "birds-at-dawn": "Dois passarinhos cantando num galho diante do sol nascente, com ondas sonoras.",
    silence: "Um lago calmo ao amanhecer com o reflexo do sol e uma única onda sonora plana.",
    "wind-in-the-trees": "Duas árvores se curvando ao vento, com rajadas em redemoinho e ondas sonoras entre as folhas.",
    "distant-bells": "Um pequeno campanário ao longe num vale verde, com ondas sonoras chegando de leve.",
    spring: "Um campo de flores recém-abertas sob uma árvore coberta de flores cor-de-rosa.",
    summer: "Uma praia com o sol alto e forte, um guarda-sol vermelho e branco e uma bola na areia.",
    autumn: "Uma trilha entre árvores laranja e vermelhas, coberta de folhas douradas e avermelhadas.",
    winter: "Uma paisagem nevada à noite com uma casinha cuja janela brilha num amarelo quente.",
    "rainy-season": "Um campo muito verde sob nuvens escuras e chuva constante, com poças.",
    monday: "Uma folha de calendário com o primeiro dia da semana marcado, ao lado de um despertador vermelho.",
    tuesday: "Uma folha de calendário com o segundo dia da semana marcado, ao lado de uma lista de tarefas meio riscada.",
    wednesday: "Uma folha de calendário com o dia do meio da semana marcado, ao lado de uma colina com uma bandeira no topo.",
    thursday: "Uma folha de calendário com o quarto dia da semana marcado, ao lado de uma xícara fumegante e um relógio.",
    friday: "Uma folha de calendário com o quinto dia da semana marcado, ao lado de serpentinas coloridas e confete.",
    saturday: "Uma folha de calendário com o sexto dia da semana marcado, ao lado de uma bola e uma bicicleta.",
    sunday: "Uma folha de calendário com o último dia da semana marcado, ao lado de uma mesa posta para o café da manhã.",
    dragon: "Um dragão vermelho de asas abertas, de pé sobre uma colina sob a lua.",
    phoenix: "Uma ave de fogo com asas em chamas bem abertas, erguendo-se de um ninho de cinzas.",
    kraken: "Enormes tentáculos roxos saindo do mar em volta de um pequeno veleiro.",
    minotaur: "Uma pequena figura com corpo humano e cabeça de touro no centro de um labirinto redondo.",
    griffin: "Um grifo de perfil, com corpo de leão, cabeça de águia e asas erguidas.",
    siren: "Uma sereia com cauda de peixe turquesa sentada numa rocha ao pôr do sol, com um navio ao longe.",
    unicorn: "Um unicórnio branco com chifre dourado e crina lilás numa clareira cheia de flores.",
    "great-pyramid-of-giza": "A Grande Pirâmide ao pôr do sol, com duas pirâmides menores atrás e uma pequena caravana cruzando a areia.",
    "hanging-gardens-of-babylon": "Terraços de pedra em degraus, cobertos de trepadeiras e flores, com palmeiras no alto e uma cascata ao lado.",
    "colossus-of-rhodes": "Uma gigantesca figura de bronze de pernas abertas sobre a entrada de um porto, com um barquinho passando embaixo.",
    "lighthouse-of-alexandria": "Um alto farol de pedra de três andares com fogo no topo, lançando feixes de luz sobre o mar noturno.",
    "temple-of-artemis": "Um templo grego de mármore branco com uma fileira de colunas e um frontão triangular, entre dois ciprestes.",
    "statue-of-zeus": "Uma enorme figura sentada de ouro e marfim num trono, segurando um cetro, dentro de um templo.",
    "mausoleum-at-halicarnassus": "Um túmulo alto com base de pedra, um anel de colunas e um telhado em degraus coroado por uma biga de bronze.",
    mole: "Um prato de mole escuro com gergelim e arroz vermelho, visto de cima.",
    "tacos-al-pastor": "Três tacos al pastor com abacaxi, cebola e coentro, com metades de limão, vistos de cima.",
    pozole: "Uma tigela de barro com pozole vermelho, milho canjica, alface, rabanete e orégano, vista de cima.",
    "chiles-en-nogada": "Uma pimenta verde coberta de molho branco de nozes com sementes de romã e salsinha, vista de cima.",
    tamales: "Três tamales abertos sobre a palha de milho, com recheios vermelho e verde, vistos de cima.",
    paella: "Uma paella na sua panela larga com camarões, mexilhões, ervilhas e limão, vista de cima.",
    ramen: "Uma tigela de ramen com macarrão, ovos cortados ao meio, porco fatiado, cebolinha e alga, com hashis, vista de cima.",
    "neapolitan-pizza": "Uma pizza napolitana de borda alta e tostada, com tomate, muçarela e manjericão sobre toalha xadrez, vista de cima.",
    ceviche: "Um prato de ceviche com peixe branco, cebola roxa, tomate e coentro, com metades de limão, visto de cima.",
    couscous: "Um grande prato de barro com cuscuz, cenoura, abobrinha e grão-de-bico dispostos em estrela, visto de cima.",
    flan: "Um pudim dourado com calda de caramelo escorrendo pelos lados até o prato.",
    churros: "Churros polvilhados com açúcar num prato ao lado de uma xícara fumegante de chocolate quente.",
    "rice-pudding": "Uma tigela de arroz-doce polvilhado com canela, com um pau de canela e uvas-passas.",
    "tres-leches-cake": "Uma fatia úmida de bolo três leites com chantili e um morango, numa pocinha de leite.",
    baklava: "Losangos dourados de baklava folhada, cobertos de pistache verde.",
    tiramisu: "Uma porção quadrada de tiramisu com camadas de café e creme polvilhadas com cacau, com uma colher.",
    "ice-cream": "Três bolas de sorvete rosa, de menta e de chocolate numa taça de vidro com um biscoito wafer e uma cereja.",
    c: "Um cinzel de aço apoiado num bloco de granito meio esculpido, com degraus limpos no alto.",
    "c-plus-plus": "Uma catedral gótica com torres de épocas diferentes, andaimes numa torre e um guindaste ainda construindo.",
    lisp: "Cinco matrioscas em fila, da maior para a menor.",
    fortran: "Uma pilha de cartões perfurados ao lado de uma régua e um mapa do tempo com isóbaras e uma frente.",
    cobol: "Um velho livro-caixa aberto numa mesa ao lado de um carimbo de escritório e uma almofada de tinta.",
    assembly: "Uma placa de circuito vista pela lupa enquanto uma pinça coloca um chip minúsculo.",
    ed: "Uma janela de terminal quase vazia que mostra só um ponto de interrogação e um cursor.",
    cvs: "Um velho fichário de madeira com uma gaveta aberta, cheia de fichas amareladas.",
    "final-final-v2-folder": "Uma tela de computador lotada de pastas quase idênticas.",
    tabs: "Fileiras de blocos de código coloridos cuja indentação é marcada por uma única seta por nível.",
    "two-spaces": "Fileiras de blocos de código coloridos com indentação curta, dois pontinhos por nível.",
    "four-spaces": "Fileiras de blocos de código coloridos com indentação média, quatro pontinhos por nível.",
    "eight-spaces": "Fileiras de blocos de código coloridos com indentação bem larga, oito pontinhos por nível.",
    "off-by-one": "Um monstrinho verde conta com uma mão de seis dedos sob cinco vagas com seis bolas; a última sai rolando.",
    "null-pointer": "Um monstrinho pálido, quase transparente, apontando para um buraco negro vazio no chão.",
    "race-condition": "Dois monstrinhos idênticos entalados lado a lado na mesma porta estreita.",
    "memory-leak": "Um monstrinho em forma de balde furado, pingando numa poça.",
    heisenbug: "Um monstrinho borrado que se desfaz em várias cópias fracas sob uma lupa.",
    "time-zones": "Um monstrinho laranja carregado com cinco relógios em horas diferentes, metade sob céu de dia e metade de noite.",
    "works-on-my-machine": "Um monstrinho rosa sorridente abraçando um único computador com um visto verde na tela.",
    "buffer-overflow": "Um grande monstrinho verde-limão transbordando de um copo pequeno demais.",
    "rubber-duck": "Uma pessoa aponta para a tela enquanto explica tudo a um patinho de borracha amarelo sobre a mesa.",
    "print-everywhere": "Uma tela escura de código cruzada por uma trilha sinuosa de mensagenzinhas brilhantes, como migalhas de pão.",
    debugger: "Uma pessoa com uma lanterna ilumina um programa pausado, onde um bichinho se esconde num bloco.",
    "sleep-on-it": "Uma pessoa dormindo à noite ao lado de um computador desligado, com uma lâmpada acesa sobre a cabeça.",
    "read-the-code": "Uma pessoa grisalha lendo com calma um código impresso, com uma caneca fumegante ao lado.",
    "ask-a-colleague": "Duas pessoas vistas de costas olham a mesma tela enquanto uma aponta para uma linha destacada.",
    "rewrite-everything": "Uma enorme página em branco sobre uma mesa ao lado de um cesto transbordando de papéis amassados.",
    coffee: "Uma xícara de café fumegante no pires ao lado de um teclado.",
    tea: "Uma xícara de chá com o fio e a etiqueta do saquinho e uma rodela de limão, ao lado de um teclado.",
    mate: "Uma cuia de chimarrão com bomba de metal e uma garrafa térmica alta ao lado de um teclado.",
    water: "Um copo de água cristalina ao lado de um teclado.",
    horchata: "Um copo alto de horchata com gelo, canela em pó e um pau de canela, ao lado de um teclado.",
    "hot-chocolate": "Uma caneca vermelha de chocolate quente com espuma grossa, fumegando ao lado de um teclado.",
    "energy-drink": "Uma lata aberta e sem marca numa mesa à noite, iluminada por uma tela, ao lado de um teclado.",
    abacus: "Um ábaco de madeira em estilo gravura com contas coloridas em cinco hastes.",
    "jacquard-loom": "Um tear em estilo gravura com uma corrente em zigue-zague de cartões perfurados e um tecido estampado saindo.",
    "analytical-engine": "Uma máquina em estilo gravura de engrenagens de latão empilhadas em colunas.",
    "turing-machine": "Uma fita infinita em estilo gravura com células pontilhadas e um cabeçote vermelho lendo uma célula.",
    eniac: "Uma sala em estilo gravura com painéis cheios de válvulas acesas, botões e cabos pendurados.",
    transistor: "Um close em estilo gravura de um pequeno transistor com suas três pernas.",
    "slide-rule": "Uma régua de cálculo em estilo gravura com a parte central puxada e um cursor de vidro com linha vermelha.",
    "euclids-algorithm": "Duas barras, uma longa e uma curta, em que a longa é aparada várias vezes até as duas ficarem iguais.",
    "sieve-of-eratosthenes": "Uma grade de quadrados em que a maioria está riscada e os primos brilham em cores.",
    "binary-search": "Uma fileira ordenada de pontos dividida ao meio várias vezes até restar um único ponto brilhante.",
    quicksort: "Barras de alturas diferentes separadas por um pivô dourado: as curtas azuis à esquerda, as altas rosa à direita.",
    "dijkstras-algorithm": "Um mapa de pontos e caminhos em que a rota mais curta do verde ao rosa se acende em dourado.",
    "fast-fourier-transform": "Uma onda branca complexa se dividindo em três ondas simples coloridas.",
    "gradient-descent": "Uma bola dourada rolando passo a passo por uma encosta até o fundo de um vale.",
    array: "Uma fileira de caixas coloridas lado a lado, cada uma com sua posição marcada embaixo.",
    "linked-list": "Caixas coloridas separadas e unidas por setas, cada uma apontando para a próxima e a última para o nada.",
    "hash-table": "Uma chave passa por um funil com uma engrenagem e cai direto numa casa acesa de uma coluna.",
    "binary-tree": "Uma árvore de caixas em que cada caixa se ramifica em duas.",
    graph: "Pontos coloridos ligados por linhas em todas as direções.",
    stack: "Caixas coloridas empilhadas, com setas mostrando que só se entra e sai pelo topo.",
    heap: "Uma árvore de caixas cujas barras de preenchimento mostram valores, com a caixa mais cheia no topo.",
    "legacy-code": "Um balão de fala sob uma nuvem de tempestade com um velho baú empoeirado coberto de teias de aranha.",
    "deploy-on-friday": "Um balão de fala sob uma nuvem de tempestade com um calendário de quinto dia riscado e um foguete decolando.",
    "small-change": "Um balão de fala sob uma nuvem de tempestade onde um dominó minúsculo derruba uma fila de dominós cada vez maiores.",
    "got-five-minutes": "Um balão de fala sob uma nuvem de tempestade com um relógio de uma fatia fina envolta em muitas voltas em espiral.",
    "it-works-dont-touch-it": "Um balão de fala sob uma nuvem de tempestade com uma pilha bamba de pedras equilibradas e um aviso de não tocar.",
    "we-will-migrate": "Um balão de fala sob uma nuvem de tempestade com uma pilha de caixas de mudança e uma seta para uma casa nova.",
    "hash-function": "Longas linhas de texto coloridas entram num funil e saem como uma pequena impressão digital dourada.",
    "digital-signature": "Uma mensagem selada com cera vermelha por uma chave e conferida com um visto verde por outra.",
    "merkle-tree": "Oito caixinhas embaixo se juntam de duas em duas, nível após nível, numa única caixa raiz brilhante no topo.",
    "elliptic-curve": "Uma curva suave numa grade em que uma reta por dois pontos rosa encontra um terceiro ponto dourado.",
    "zero-knowledge-proof": "Uma caverna em forma de anel com uma porta secreta no fundo; uma pessoa sai pelo lado que o observador pediu.",
    multisignature: "Uma pesada porta de madeira com três cadeados coloridos e três chaves combinando.",
    "public-key-cryptography": "Um cadeado aberto viaja até outra pessoa enquanto a chave fica num cofre em casa.",
    "proof-of-work": "Quatro grupos de peças de quebra-cabeça; o primeiro a terminar propõe um bloco dourado.",
    "proof-of-stake": "Quatro nós jogam moedas numa urna de vidro sob um bloco dourado.",
    "validator-list-consensus": "Quatro nós, cada um com uma lista conferida, concordam num único visto dourado no centro.",
    "byzantine-fault-tolerance": "Tendas coloridas em volta de uma cidade murada trocam mensagens; duas cinzentas mentem e as outras ainda concordam.",
    "proof-of-authority": "Três figuras com crachás em fila assinam por turnos, passando uma caneta de uma para a outra.",
    "directed-acyclic-graph": "Uma rede de pontos ligados por setas que sempre avançam e nunca voltam.",
    hodl: "Um letreiro de neon num muro de tijolos com duas mãos apertando firme uma moeda.",
    gm: "Um letreiro de neon num muro de tijolos com um sol nascente e uma xícara fumegante.",
    wagmi: "Um letreiro de neon num muro de tijolos com cinco pessoas de mãos dadas.",
    "not-your-keys": "Um letreiro de neon num muro de tijolos com uma chave ligada a uma moeda.",
    wen: "Um letreiro de neon num muro de tijolos com uma ampulheta ao lado de um enorme ponto de interrogação.",
    "few-understand": "Uma única figura de neon acesa entre muitas figuras escuras e apagadas num muro de tijolos.",
    "to-the-moon": "Um letreiro de neon num muro de tijolos com um foguete voando rumo à lua.",
    "lost-recovery-phrase": "Uma pessoa revira uma cômoda com as gavetas escancaradas e papéis soltos por todo o chão.",
    "wrong-address": "Um pacote passa voando por uma caixa de correio verde direto para a vermelha errada.",
    "forgotten-destination-tag": "Um pacote com a etiqueta em branco diante de um prédio com muitas portas idênticas.",
    "fake-site-signature": "Duas portas idênticas; uma máscara espia por trás da segunda.",
    "paying-more-in-fees": "Um caminhão enorme levando uma única moeda minúscula.",
    "key-in-a-screenshot": "Uma galeria de fotos do celular com imagens do dia a dia em que uma, marcada em vermelho, mostra uma chave.",
  },
};
