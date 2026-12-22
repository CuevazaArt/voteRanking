// Todos los textos de la web en inglés de Estados Unidos (en-US), el idioma
// de partida del sitio. Es un BORRADOR: tuvo una pasada de pulido el 15 de
// diciembre de 2026, pero todavía no lo ha revisado una persona nativa. Tiene
// exactamente la misma forma que es.ts (el diccionario de origen).
//
// La voz: de fiesta y de tú ("you"), con frases cortas y palabras de todos los
// días. Cada texto dice una sola cosa. Un botón dice lo que pasa al tocarlo.
import type { Textos } from "./es.ts";

const LOCALIDAD = "en-US";
const numero = (n: number) => n.toLocaleString(LOCALIDAD);
/** "1 vote", "2 votes", "0 votes". */
const cuenta = (n: number, uno: string, varios: string) => `${numero(n)} ${n === 1 ? uno : varios}`;
const votos = (n: number) => cuenta(n, "vote", "votes");
/** El ordinal con su sufijo: 1st, 2nd, 3rd, 4th, 11th, 12th, 13th, 21st, 101st, 111th… */
const lugar = (n: number) => {
  const decenas = n % 100;
  const unidad = n % 10;
  const sufijo = decenas >= 11 && decenas <= 13 ? "th" : unidad === 1 ? "st" : unidad === 2 ? "nd" : unidad === 3 ? "rd" : "th";
  return `${numero(n)}${sufijo}`;
};
const dias = (n: number) => cuenta(n, "day", "days");
const horas = (n: number) => cuenta(n, "hour", "hours");
const minutos = (n: number) => cuenta(n, "minute", "minutes");
const segundos = (n: number) => cuenta(n, "second", "seconds");
/** "A", "A and B", "A, B, and C" (con la coma de Oxford, como se usa en Estados Unidos). */
const enumerar = (nombres: string[]) => {
  if (nombres.length === 1) return `${nombres[0]}`;
  if (nombres.length === 2) return `${nombres[0]} and ${nombres[1]}`;
  return `${nombres.slice(0, -1).join(", ")}, and ${nombres.at(-1)}`;
};
const SITIO = {
  nombre: "voteRanking",
  lema: "Rank what you love. Together, live.",
  /** El título de la pestaña del navegador en la portada. */
  titulo: "voteRanking: Rank what you love. Together, live.",
  descripcion:
    "Fan-voted rankings: public, open, and forever. "
    + "Pick the order of what you love; every vote is written on XRPL.",
};

export const EN: Textos = {
  /** Con qué reglas se escriben los números y las fechas. */
  localidad: LOCALIDAD,

  /** Lo que el sitio dice de sí mismo: pestaña del navegador, buscadores y redes. */
  sitio: SITIO,

  comun: {
    numero,
    votos,
    /** Lo que sigue a un número que se anima aparte: "12" + " votes". */
    unidadDeVotos: (n: number): string => (n === 1 ? " vote" : " votes"),
    /** "3rd". */
    lugar,
    /** "3rd place". */
    lugarLargo: (n: number) => `${lugar(n)} place`,
    rankings: (n: number) => cuenta(n, "ranking", "rankings"),
    cargando: "Loading…",
    punto: " · ",
  },

  tiempo: {
    dias,
    horas,
    minutos,
    segundos,
    menosDeUnMinuto: "less than a minute",
    menosDeUnDia: "less than a day",
    haceUnMomento: "just now",
    haceMinutos: (n: number) => `${minutos(n)} ago`,
    haceHoras: (n: number) => `${horas(n)} ago`,
    ayer: "yesterday",
    /** Con una fecha ya escrita: "on January 3, 2027". */
    elDia: (fecha: string) => `on ${fecha}`,
    /** Una temporada con principio y fin: "Dec 1, 2026 – Feb 28, 2027". */
    rango: (inicio: string, fin: string) => `${inicio} – ${fin}`,
    sinFin: (inicio: string) => `from ${inicio}, with no end date`,
    utc: (fecha: string, local: string | null) => (local ? `${fecha} (UTC; your time: ${local})` : `${fecha} (UTC)`),
  },

  /** La cuenta regresiva al cierre de la temporada (components/CierreDeTemporada.tsx). */
  cierre: {
    /** Mientras el navegador dice la hora. */
    temporada: (n: number) => `Season ${n} is on`,
    /** `tiempo` llega ya escrito: "69 días", "6 días y 23 horas". */
    faltan: (n: number, tiempo: string) => `Season ${n} closes in ${tiempo}`,
    /** Junta las dos medidas de `tiempo`. */
    y: (a: string, b: string) => `${a} and ${b}`,
    /** Con la fecha exacta ya escrita, en UTC y en la hora de quien visita. */
    fecha: (fecha: string) => `Closes ${fecha}`,
    cerrada: (n: number) => `Season ${n} is closed. Thanks for every vote.`,
    teEspera: "Your free vote is still waiting for you.",
    /** En la última hora. */
    margen: "Your vote counts at the time the network confirms it, so leave yourself a few minutes.",
    /** En "Mis votos": en cuántos rankings no ha usado su voto gratis. */
    porVotar: (n: number) => `${cuenta(n, "ranking still has", "rankings still have")} your free vote waiting.`,
    elegir: "Pick one",
  },

  cabecera: {
    saltar: "Skip to content",
    inicio: "voteRanking, home",
    principal: "Main",
    /** Los enlaces principales, en el orden en que se muestran. */
    navegacion: {
      tendencias: "Trending",
      rankings: "Rankings",
      red: "The Galaxy",
      buscar: "Search",
      foro: "Jury Room",
      guia: "Wallet guide",
    },
    sonido: "Sound",
    ambiente: "Sound and animations",
    encenderSonido: "Turn the sound on",
    apagarSonido: "Turn the sound off",
    sonidoEncendido: "Sound on",
    sonidoApagado: "Sound off",
    animaciones: "Animations",
    pausarAnimaciones: "Pause animations",
    reanudarAnimaciones: "Resume animations",
    animacionesEnPausa: "Animations paused",
    animacionesEnMarcha: "Animations playing",
  },

  idioma: {
    boton: "Language",
    elegir: "Choose a language",
    actual: "current language",
  },

  pie: {
    prototipoFuerte: "Experimental prototype, on the XRPL Testnet only.",
    prototipo: "No real money involved. Provided as is, with no warranties. It's not an offer, a bet, or an investment.",
    marcas:
      "voteRanking isn't affiliated with the owners of the characters, works, or brands that appear "
      + "in the rankings. Names are used only as fan opinion; official images only under license, "
      + "and fan art is always labeled as fan art.",
    identidad: "How voteRanking looks and sounds",
    contacto: "Contact",
  },

  indicativos: {
    titulo: "Where voteRanking lives",
    estados: { prueba: "On the test network (Testnet)", proximamente: "Coming soon" },
    xrpl: "Runs on {nombre}",
    xamanActivo: "Votes are signed with {nombre}",
    xamanPendiente: "Signing with {nombre}",
    aviso:
      "The names and logos belong to their respective projects and appear only to show "
      + "where voteRanking runs. There is no sponsorship, partnership, or affiliation with them.",
    emblemaXrp: {
      alt: "voteRanking emblem with the letters XRP",
      nota: "The emblem with the letters XRP is voteRanking's own drawing, not the XRP symbol.",
    },
  },

  noEncontrado: {
    titulo: "We couldn't find that page",
    texto: "The ranking may not exist yet, or the address may have a typo. Try searching for it:",
    volver: "Back to the home page",
  },

  portada: {
    inicio: {
      titulo: SITIO.lema,
      entrada:
        "You're the jury here. Vote on the order of what you love: every vote is written on-chain "
        + "for everyone to see. You don't need a wallet to explore, only to vote.",
    },

    granRanking: {
      tituloDeRespaldo: "The grand ranking",
      resumen:
        "Each topic on this list is a full ranking. Vote for the one you care about most: "
        + "whichever finishes on top wins the season.",
      total: (n: number, temporada: number | null | undefined) =>
        temporada ? `${votos(n)} in season ${temporada}` : votos(n),
      /** En la fila de un tema: quién va primero en su ranking, con enlace al ranking. */
      lider: "{lider} leads in {ranking}",
      sinVotos: "No votes yet in {ranking}",
      /** Lo que se anuncia cuando el gran ranking se mueve. */
      fiesta: {
        finDeTemporada: "The season is over",
        nuevoLider: (nombre: string) => `${nombre} took 1st place`,
        hito: (n: number) => `The grand ranking hit ${votos(n)}`,
        subio: (nombre: string, puesto: number) => `${nombre} climbed to ${lugar(puesto)} place`,
        racha: "Vote streak in the grand ranking",
      },
    },

    despedida: {
      titulo: "Farewells",
      resumen: "These topics have left the grand ranking. Thanks for every vote.",
      /** En la fila de un tema que se va: lo que falta, con las dos medidas más grandes. */
      cuentaAtras: (d: number, h: number, m: number, s: number) => {
        const partes = [[d, dias], [h, horas], [m, minutos], [s, segundos]] as const;
        const desde = partes.findIndex(([n]) => n > 0);
        if (desde < 0) return "Saying goodbye now";
        const dichas = partes.slice(desde, desde + 2).filter(([n]) => n > 0).map(([n, decir]) => decir(n));
        return `Says goodbye in ${dichas.join(" and ")}`;
      },
      /** Para quien llega a la fila: por qué tiene cuenta atrás. */
      porQue: "All of its rankings were archived. You can still vote for it.",
      adios: (nombre: string) => `See you soon, ${nombre}`,
      cierre: (puesto: number | null, n: number) =>
        puesto ? `Left in ${lugar(puesto)} place, with ${votos(n)}.` : `Left with ${votos(n)}.`,
      /** Lo que oye quien usa lector de pantalla cuando empieza la fiesta de despedida. */
      aviso: (nombres: string[]) => `${enumerar(nombres)} said goodbye to the grand ranking.`,
    },

    tendencias: {
      titulo: "Trending this week",
      resumen:
        "The rankings with the most action. Recent votes and the number of different fans voting count the most.",
      vacio: "Nothing is trending yet: nobody has voted this week. Pick a ranking and cast the first vote.",
      podio: "Current podium",
      carrusel: {
        /** Cómo se llaman el carrusel y cada una de sus láminas para un lector de pantalla. */
        rol: "carousel",
        lamina: "slide",
        /** "2 of 6: Best planet". */
        posicion: (i: number, total: number, titulo: string) => `${i} of ${total}: ${titulo}`,
        ver: (i: number, titulo: string) => `Show ${i}: ${titulo}`,
        anterior: "Previous trend",
        siguiente: "Next trend",
        pausar: "Pause",
        reanudar: "Resume",
        pausarCarrusel: "Pause the carousel",
        reanudarCarrusel: "Resume the carousel",
        elegir: "Choose a trend",
        notaQuieta:
          "Animations are paused, so the carousel doesn't advance on its own. Use the arrows or the dots.",
        notaEnMarcha: (s: number) =>
          `The strongest trends stay on screen longer: this one, about ${s} seconds. `
          + "The carousel pauses while your pointer or keyboard focus is on it.",
      },
      conVotos: (recientes: number, fans: number) =>
        `${votos(recientes)} this week, from ${cuenta(fans, "fan", "fans")}`,
      sinVotos: (enTemporada: number) => `No votes this week; ${votos(enTemporada)} this season`,
      subio: (nombre: string, desde: number, hasta: number) =>
        `${nombre} climbed from ${lugar(desde)} to ${lugar(hasta)}`,
    },

    rankings: {
      titulo: "All rankings",
      /** Los votos vigentes de la temporada en curso y, si se conocen, los de siempre. */
      votos: (enTemporada: number, enTotal?: number) =>
        enTotal === undefined
          ? `${votos(enTemporada)} this season`
          : `${votos(enTemporada)} this season, ${numero(enTotal)} all-time`,
      dimensiones: (ranking: string) => `Dimensions of ${ranking}`,
      red: "Explore The Galaxy",
    },

    pulso: {
      titulo: "The pulse of the votes",
      resumen: "Each dot is a vote that still counts. There's one row per ranking and one color per candidate.",
      vacio: "No votes yet. The first one will show up here as a dot.",
    },

    fiesta: {
      titulo: "Try the party",
      texto:
        "This is what a confirmed vote looks and sounds like. Sound starts muted: turn it on with the button "
        + "in the header. With animations paused, no papel picado falls.",
      celebrar: "Celebrate a vote",
      celebrarFuerte: "Celebrate a big vote",
      sonidosDeInterfaz: "Interface sounds",
    },

    ejemplo:
      "This is sample data. The site isn't reading the chain yet, "
      + "so the votes you see are made up.",
  },

  /** Los valores de temporada y espera son provisionales: se dice en la página. */
  paradigma: {
    fuerte: "Provisional settings:",
    /** `espera` llega ya escrita ("7 days"). */
    nota: (meses: number, espera: string, diasParaPostular: number) =>
      `${meses}-month seasons, a wait of ${espera} to move your vote for free, and a round for new `
      + `candidates at the start of each season, with ${diasParaPostular} days to nominate.`,
    tope: (n: number) => `Up to ${n} paid votes per wallet each season.`,
    freno: "Paid votes also get pricier as a candidate gathers paid votes in the season.",
    cierre: "We'll tune them as we learn.",
  },

  graficas: {
    cargando: "Loading chart…",
    verTabla: "View the data as a table",
    /** En la gráfica de posiciones, al pasar por un punto: "3rd place". */
    lugar: (n: number) => `${lugar(n)} place`,
  },

  ranking: {
    /** De qué está hecho cada voto (lib/composicion.ts): gratis contra pagados, y fans. */
    composicion: {
      gratis: "Love votes (free)",
      pagados: "Bought boosts (paid)",
      fans: "Fans",
      leyenda: "Solid: love votes, free and movable. Striped: bought boosts, paid and locked in. Paying is allowed; it just shows.",
      /** `{nombre}` llega como pieza. */
      otro: "Love alone would crown {nombre}: money can push a bar, but it can't buy love.",
      igual: "{nombre} also leads on love votes alone.",
    },
    podio: "Podium",
    /** Va después de una flecha hacia arriba: "▲ up 2 places". */
    subio: (n: number) => `up ${n} ${n === 1 ? "place" : "places"}`,
    vistas: {
      etiqueta: "Ranking view",
      hoy: "Today",
      hoyNota: "votes that count in the current season",
      historico: "All-time",
      historicoNota: "how every season ended, added up",
    },
    /** En qué etapa está el ranking. */
    estado: {
      nomination: "Nominations open",
      curation: "In curation",
      voting: "Voting open",
      consolidated: "Established",
      archived: "Archived",
    },
    estadoDeTemporada: { current: "in progress", upcoming: "upcoming", closed: "closed" },
    general: "Overall",
    familia: { etiqueta: "Dimensions of this ranking", titulo: "See it by dimension:" },
    regiones: {
      etiqueta: "This ranking by region",
      titulo: "See it by region:",
      todas: "All regions",
      tuya: "your region",
      suma: (n: number) => `Adds up the votes of ${cuenta(n, "region", "regions")}, vote by vote.`,
      hermano: (region: string) => `${region} region. Its votes also count in {todas:all regions}.`,
      votar: {
        titulo: "Vote in your region",
        entrada: "You can't vote here: this ranking adds up the votes of its regions. Your wallet has one free vote in each of them.",
        ir: (region: string) => `Vote in ${region}`,
        votos: (n: number) => votos(n),
      },
      grafica: {
        parte: (region: string, n: number) => `${region}, ${votos(n)}`,
        resumen: (partes: string[]) => `By region: ${partes.join("; ")}.`,
        total: "Total",
        tabla: "Votes for each candidate by region",
      },
    },
    migas: { etiqueta: "You are here", inicio: "Home" },
    datos: {
      /** `rango` llega ya escrito ("Dec 1, 2026 – Feb 28, 2027"). */
      temporada: (n: number, rango: string) => `Season ${n}: ${rango}`,
      votosEnTotal: (n: number) => `${votos(n)} all-time`,
      votosEnTemporada: (n: number) => `${votos(n)} this season`,
    },
    temporadasNav: { etiqueta: "Seasons", titulo: "Season:" },
    irAVotar: (temporada: number) =>
      `Voting happens in the current season: {ir:go vote in season ${temporada}}.`,
    grafica: {
      tituloHistorico: "All-time ranking",
      tituloHoy: "Today's ranking",
      posicionesHistorico: "All-time positions, across every season",
      posicionesDeTemporada: (temporada: number) => `Positions in season ${temporada}`,
      columnas: {
        candidato: "Candidate",
        lugar: "Place",
        votos: "Votes",
        fans: "Fans",
        temporadasConVotos: "Seasons with votes",
        gratis: "Free",
        pagados: "Paid",
        fecha: "Date",
      },
    },
    /** Una frase que resume el ranking, para lectores de pantalla. */
    resumen: {
      vacio: "This ranking doesn't have any candidates yet.",
      sinVotos: (historico: boolean, miembros: number) =>
        `${historico ? "No all-time votes yet" : "No votes this season yet"}. `
        + `${cuenta(miembros, "candidate", "candidates")} tied at zero.`,
      puesto: (puesto: number, nombre: string, n: number) => `${lugar(puesto)}: ${nombre} with ${votos(n)}`,
      conVotos: (historico: boolean, total: number, puestos: string[]) =>
        `${votos(total)} ${historico ? "all-time" : "this season"}. ${puestos.join("; ")}.`,
    },
    historia: {
      titulo: "How it has moved",
      resumen: (temporada: number) =>
        `Each candidate's place throughout season ${temporada}. 1st place is at the top.`,
      tabla: (temporada: number) => `Position changes in season ${temporada}`,
      enHoy: "Position history is saved by season: you can see it in the {hoy:Today} view.",
    },
    dimensiones: {
      titulo: "By dimension",
      resumen: (ejes: string[]) =>
        "Each candidate's share of the votes in the overall ranking and in its dimensions "
        + `(${ejes.join(", ")}). Each dimension is its own vote.`,
      tabla: "Share of votes by dimension",
    },
    temporadas: {
      titulo: "Seasons",
      resumen:
        "When a season closes, it saves a snapshot with its fingerprint: anyone can recalculate it by reading the chain.",
      tabla: "Seasons of this ranking",
      columnas: { temporada: "Season", fechas: "Dates", estado: "Status", huella: "Snapshot fingerprint" },
    },
  },

  /** La página que se comparte después de votar: "I voted for X". */
  compartido: {
    tituloDeRespaldo: "Vote",
    votePor: "I voted for",
    titulo: (nombre: string) => `I voted for ${nombre}`,
    /** `titulo` es el del ranking, que ya termina con su signo. */
    descripcion: (titulo: string) => `${titulo} See how it's going and cast your own vote on voteRanking.`,
    /** `{lugar}` y `{votos}` llegan como números sueltos: "#3 with 12 votes". */
    vaEn: (n: number) => `Right now it's #{lugar} with {votos} ${n === 1 ? "vote" : "votes"} this season.`,
    ver: "See the ranking and vote",
    imagen: "The image to share: {descargar:download it}.",
    alt: (nombre: string, titulo: string) => `Card: I voted for ${nombre} in ${titulo}`,
    /** Al pie de la imagen para compartir. */
    pieDeImagen: (puesto: number, n: number) => `${lugar(puesto)} place · ${votos(n)}`,
    noExiste: "Not found",
  },

  /** Los botones para compartir en redes y mensajeros (docs/COMPARTIR.md). Los nombres de las redes no se traducen. */
  compartir: {
    boton: "Share",
    titulo: "Share",
    candidato: (nombre: string) => `Share ${nombre}`,
    cerrar: "Close",
    menu: "More options",
    menuImagen: "Share with image",
    masFormas: "More ways to share",
    guardar: "Save image",
    preparando: "Getting the image ready…",
    otraVez: "Ready. Tap again to share.",
    copiar: "Copy link",
    copiado: "Link copied.",
    sinCopiar: "Couldn't copy the link. Copy it from the address bar.",
    lista: "Social networks and messengers",
    en: "Share on {red}",
    nuevaPestana: "opens in a new tab",
    proximamente: "Coming soon",
    proximasNota: "The grayed-out ones can't take links from the web yet. Save the image and post it from their app.",
    aviso:
      "Network names and logos belong to their owners and appear only to say where each button takes you. "
      + "voteRanking loads nothing from them until you tap one. No sponsorship, partnership, or affiliation.",
    /** `titulo` es el del ranking, que ya termina con su signo. */
    textoRanking: (titulo: string) => `${titulo} Vote on voteRanking.`,
    textoCandidato: (nombre: string, titulo: string) => `Vote for ${nombre} in “${titulo}”.`,
    textoSubio: (nombre: string, puesto: number) => `${nombre} just climbed to ${lugar(puesto)}. One more vote?`,
    textoMapa: "Look what's voted on here.",
    imagen: {
      alt: (titulo: string) => `Ranking card: ${titulo}`,
      podio: "Today's podium",
      invitacion: "Cast your vote too",
      sinVotos: "No votes yet: the first one could be yours",
      descripcion: (titulo: string) => `${titulo} See today's podium and vote on voteRanking.`,
    },
  },
  cadena: {
    verVoto: "See your vote on the ledger",
    aviso: "The explorer is public: it shows your address and every vote you've signed with it.",
    contar: "Check the count yourself",
    contarNota: "Every vote is a payment to this account, with a note saying who it's for.",
  },
  red: {
    titulo: "The Galaxy",
    entrada:
      "Every community is a galaxy, every ranking is a system, and every candidate is a star that shines brighter when it gets votes. "
      + "A candidate can shine in several systems at once.",
    mapa: {
      titulo: "The star map",
      resumen: (nodos: number, rankings: number, relaciones: number) =>
        `So far it has ${cuenta(rankings, "ranking", "rankings")} and ${cuenta(nodos, "thing", "things")} to discover, `
        + `with ${cuenta(relaciones, "connection", "connections")} between them. Tap anything to fly to it.`,
      gestos: "Drag to move around. To zoom, pinch, use the buttons, or hold Ctrl and scroll.",
      controles: "Move around the map",
      acercar: "Zoom in",
      alejar: "Zoom out",
      centrar: "Fit the drawing",
      todo: "All of The Galaxy",
      sorpresa: "Surprise me",
      buscar: "Find something in The Galaxy",
      filtros: "Show on the map",
      activos: "With votes this week",
      camino: "Where you are in The Galaxy",
      viendoTodo: (desde: number, hasta: number, total: number) =>
        `Communities ${numero(desde)} to ${numero(hasta)} of ${numero(total)}, with what's around them.`,
      viendo: (desde: number, hasta: number, total: number) =>
        `Showing ${numero(desde)} to ${numero(hasta)} of ${cuenta(total, "connection", "connections")}.`,
      nada: "There's nothing to show with these filters.",
      anteriores: "Previous",
      siguientes: "Next",
      abrirRanking: "Open this ranking",
      verDondeCompite: "See where it competes and how it's doing",
      votosRecientes: (n: number) => `${votos(n)} in the last 7 days`,
      enlaces: (n: number) => cuenta(n, "connection", "connections"),
    },
    lista: {
      titulo: "The same, as a list",
      resumen: "Everything on the map, to read at your own pace, with a keyboard, or with a screen reader.",
      porComunidad: "Communities and their rankings",
      alrededor: (nombre: string) => `Around ${nombre}`,
    },
    /** Cada relación, como frase: {a} y {b} son los dos extremos y {r:…} lo que los une. */
    relaciones: {
      "pertenece-a": "{a} {r:belongs to} {b}",
      "subcategoria-de": "{a} {r:is a subcategory of} {b}",
      "subdimension-de": "{a} {r:is a subdimension of} {b}",
      "relacionado-con": "{a} {r:is related to} {b}",
      "compite-en": "{a} {r:competes in} {b}",
      "se-ancla-en": "{a} {r:is anchored to} {b}",
      mide: "{a} {r:measures} {b}",
      "dimension-de": "{a} {r:is a dimension of} {b}",
      "de-region": "{a} {r:is from the region} {b}",
      "de-comunidad": "{a} {r:is part of} {b}",
    },
    /** Los tipos de nodo, en la leyenda del mapa. */
    tipos: {
      ranking: "Ranking",
      comunidad: "Community",
      categoria: "Category",
      dimension: "Dimension",
      candidato: "Candidate",
      region: "Region",
      clase: "Class",
      tipo: "Type",
      otro: "Other",
    },
    /** Los tipos en plural, en los botones que filtran el mapa. */
    plurales: {
      ranking: "Rankings",
      comunidad: "Communities",
      categoria: "Categories",
      dimension: "Dimensions",
      candidato: "Candidates",
      region: "Regions",
      clase: "Classes",
      tipo: "Types",
      otro: "Others",
    },
  },

  buscar: {
    caja: {
      etiqueta: "Search for a ranking, a candidate, or a community",
      ejemplo: "Search rankings, candidates, communities…",
      ejemploCorto: "Ranking or candidate…",
      boton: "Search",
      sugerencias: "Suggestions",
      cuantas: (n: number) => `${cuenta(n, "suggestion", "suggestions")}. Use the up and down arrows to choose.`,
      sinSugerencias: "No suggestions. Press Enter to search.",
      tambien: (nombre: string) => `also “${nombre}”`,
      parecido: "Closest matches",
    },
    titulo: "Search",
    entrada:
      "Find a ranking, a candidate, a community, or a dimension, in any of the site's six languages. "
      + "Accents and small typos don't matter.",
    resultados: (n: number, q: string) => `${cuenta(n, "result", "results")} for “${q}”.`,
    nada: (q: string) => `Nothing matches “${q}”.`,
    parecidos: (q: string) => `Nothing is called exactly “${q}”. These are the closest matches.`,
    verTodos: (n: number) => `See all ${numero(n)}`,
    volverATodo: "Back to all results",
    verEnElMapa: "See on the map",
    prueba: "Try another word, or explore {rankings:all rankings} and {red:The Galaxy}.",
    rankings: "Rankings",
    dimension: (nombre: string) => `${nombre} dimension`,
    region: (nombre: string) => `${nombre} region`,
    todasLasRegiones: "all regions",
    candidatos: "Candidates",
    /** En qué lugar va un candidato en un ranking; {ranking} es el enlace al ranking. */
    conLugar: (puesto: number) => `${lugar(puesto)} in {ranking}`,
    sinLugar: "In {ranking}",
    votosHoy: (n: number) => `${votos(n)} this season`,
    sinRanking: "not competing in any ranking yet",
    enLaRed: "In The Galaxy",
    verEnLaRed: "Explore The Galaxy",
  },

  /** Votar: la mesa de candidatos y la hoja que sube al tocar "Vote". */
  voto: {
    mesa: {
      titulo: "Vote",
      sinTemporada: "There's no open season right now, so voting is on hold for the moment.",
      sinWallet:
        "Your first vote of the season is free, and you can move it. You don't need a wallet to explore: "
        + "we only ask for one when you tap Vote. {guia:How to create a test wallet}.",
      sinVotar: "You haven't voted this season yet: your first vote is free.",
      /** `{nombre}` es el candidato que tiene el voto gratis. */
      gratisCon: (yaSePuedeMover: boolean, espera: string) => (yaSePuedeMover
        ? "Your free vote is with {nombre}, and you can move it now."
        : `Your free vote is with {nombre}; you can move it in ${espera}.`),
      pagados: (quedan: number, tope: number, costo: string) => (quedan > 0
        ? `You have ${quedan} of ${tope} paid votes left; the next one starts at ${costo}.`
        : `You've used all ${tope} of your paid votes this season.`),
      practicaFuerte: "Practice mode.",
      practica:
        "There's no connection to Xaman yet: these votes are saved only in this browser and don't go on-chain. "
        + "They're here so you can get a feel for voting.",
      borrar: "Delete my practice votes",
      tuVotoGratis: "Your free vote",
      votosTuyos: (n: number) => `${votos(n)} from you`,
      votarPor: (nombre: string) => `Vote for ${nombre}`,
      votar: "Vote",
      reglas: (espera: string, tope: number, precios: string[]) =>
        `Free vote: one per wallet each season, and you can move it every ${espera}. `
        + `Paid votes: up to ${tope} per season, each one pricier than the last (${precios.join(", ")}…), `
        + "and they're locked in. These settings are provisional.",
      /** El freno por candidato (cost.py), cuando la temporada lo tiene. */
      freno:
        "The more paid votes a candidate already has this season, from anyone, the pricier the next one: "
        + "spreading votes across many wallets doesn't make them cheaper.",
    },
    hoja: {
      pasos: { etiqueta: "Voting steps", elegir: "Choose", firmar: "Sign", confirmar: "Confirm", listo: "Done: " },
      cerrar: "Close",
      titulo: {
        confirmado: "Vote confirmed!",
        rechazado: "This payment didn't count as a vote",
        votarPor: (nombre: string) => `Vote for ${nombre}`,
      },
      firma: {
        practica: "Signing with the practice wallet…",
        preparando: "Preparing the signature request…",
        enviada: "We sent the request to Xaman on your phone. You can also open it from here.",
        abre: "Open Xaman to review and sign your vote.",
        abrir: "Open Xaman to sign",
        qrAlt: "QR code for the signature request",
        qrPie: "On a computer: scan it with Xaman.",
        esperando: "Waiting for your signature",
      },
      firmado: {
        linea: "Signed! Your vote is on its way.",
        practica: "Confirming in practice mode",
        cadena: "Waiting for the chain to confirm it",
      },
      hecho: {
        sello: "Vote confirmed",
        movido: (de: string, a: string) => `You moved your free vote from ${de} to ${a}.`,
        pagado: (nombre: string) => `Your paid vote now counts for ${nombre} and is locked in for the whole season.`,
        gratis: (nombre: string, espera: string) =>
          `Your free vote is with ${nombre}. You can move it in ${espera}.`,
        /** `{nombre}`, `{lugar}` (el número del lugar) y `{votos}` (el número de votos) llegan como piezas. */
        posicion: (n: number) => `{nombre} is #{lugar} with {votos} ${n === 1 ? "vote" : "votes"}.`,
        practica: "That was a practice vote: it was saved only in this browser.",
      },
      tarde: "Your vote is signed, but it isn't in the count yet. You'll see it in the ranking in a few moments.",
      errores: {
        sinCuenta:
          "The project account isn't set up yet, so on-chain voting isn't available for now.",
        cancelada: "Signature canceled. No vote was sent.",
        firma: "The vote couldn't be signed.",
      },
      conectar: {
        gratis: "Your first vote of the season is free.",
        practica: "There's no connection to Xaman yet, so you vote with a practice wallet: nothing goes on-chain.",
        xaman: "To vote, connect your Xaman wallet on the Testnet.",
        conectando: "Connecting…",
        usarPractica: "Use the practice wallet",
        conectarXaman: "Connect Xaman",
        guia: "No wallet? Here's how to create a test one",
      },
      opciones: {
        sinLector: "We couldn't read your votes from the chain, so the cost shown may not be exact.",
        gratis: (nombre: string) => `Give my free vote to ${nombre}`,
        gratisNota: (espera: string) => `It costs nothing, and you can move it in ${espera}.`,
        mover: "Move my free vote here",
        moverNota: (de: string) => `It's with ${de} right now. Moving it is free.`,
        moverEspera: (de: string, espera: string) =>
          `Your free vote is with ${de}. You can move it here in ${espera}.`,
        pagado: (costo: string) => `Add a paid vote for ${costo}`,
        pagadoNota: (cual: number, tope: number, nombre: string) =>
          `This would be your ${lugar(cual)} of ${tope} paid votes this season, and it's locked in with ${nombre}. `
          + "Each one costs more than the last. On the Testnet you pay with test XRP, which has no value.",
        pagadoTope: (tope: number) => `You've used all ${tope} of your paid votes this season.`,
      },
      acciones: {
        compartir: "Share",
        otraVez: "Vote again",
        volver: "Back",
      },
      /** El texto que se comparte después de votar. */
      compartir: (nombre: string) => `I back ${nombre}. Who's with me?`,
      sigue: "You can close this sheet: your vote is still on its way.",
    },
    /** Por qué un pago no contó como voto. */
    rechazos: {
      unknown_ranking: "That ranking isn't in the catalog.",
      no_season: "There's no open season right now.",
      unknown_candidate: "That candidate isn't competing in this ranking.",
      not_yet_member: "That candidate hadn't joined the ranking yet.",
      retired_candidate: "That candidate has been removed from the ranking.",
      underpaid: "The payment wasn't enough to cover the cost of that vote.",
      same_candidate: "Your free vote was already with that candidate.",
      cooldown: "The wait to move your free vote isn't over yet.",
      paid_cap: "You've already used all your paid votes this season.",
      archived_ranking: "That ranking has been archived and no longer takes votes.",
      grouping_ranking: "That ranking adds up the votes of its regions: you vote in each region's ranking.",
      payment_failed: "The payment failed on the network, so it wasn't counted as a vote.",
      sanctioned_wallet: "This wallet was banned for pretending to be many people, so its votes don't count.",
      otro: "The payment didn't count because it didn't meet the voting rules.",
    },
    gratis: "free",
  },

  /** La wallet en la cabecera y lo que puede fallar al usarla. */
  wallet: {
    xaman: {
      obtener: "Get Xaman",
      cuenta: "How to create your account",
      nota: "Both pages are Xaman's own. Don't buy XRP: on the Testnet, test XRP is free.",
    },
    conectando: "Connecting…",
    practica: "Practice wallet",
    conectar: "Connect wallet",
    /** Por código (lib/wallets/types.ts). `{red}` es el nombre de la cadena. */
    errores: {
      conectar: "We couldn't connect your wallet",
      sin_clave: "The Xaman key is missing from the site's settings",
      no_es_prueba: "{red} isn't a test network",
      no_lista: "Xaman isn't ready to sign",
      sin_solicitud: "Xaman didn't create the request",
      sin_cuenta: "We couldn't read your wallet",
      sin_firma: "Xaman didn't return the signature",
      cancelada: "You didn't sign, so nothing was connected. You can try again anytime.",
      otra_ventana: "That signature started in another browser or a while ago. Connect again here.",
    },
  },

  /** La cuenta del fan en la cabecera: estado, apodo, dirección y edad (docs/CUENTA.md).
   * La pregunta de la edad es neutral: ningún texto dice qué respuesta deja pasar. */
  cuenta: {
    abrir: "Your account",
    cerrar: "Close",
    estado: { dentro: "Connected", practica: "Practice", vencida: "Sign in again" },
    vencida: "Xaman remembers your signature for 24 hours. Sign once more to vote. You can keep reading and writing in the meantime.",
    salir: "Sign out",
    salirNota: "Signing out closes your session and disconnects your wallet in this browser. Your votes stay.",
    direccion: {
      titulo: "Your wallet address",
      copiar: "Copy address",
      copiada: "Copied",
      sinCopiar: "It couldn't be copied. Select it and copy it by hand.",
      publica: "Here we show your nickname instead of this address. It's a convenience, not anonymity: your votes are public on the XRP Ledger.",
    },
    apodo: {
      campo: "Nickname",
      guardar: "Save",
      reglas: "3 to 24 characters: letters, numbers, spaces, and hyphens. You can change it once a day.",
      borrar: "Delete my nickname",
      otro: "Give me another one",
      guardado: "Saved.",
      borrado: (n: string) => `Done. Now you're ${n}.`,
      fallo: "Your nickname couldn't be changed",
      /** Lo usa la moderación. */
      equipo: { titulo: "Reset a nickname", boton: "Reset nickname", listo: (n: string) => `Done. Its new nickname is ${n}.` },
    },
    /** El voto oculto (docs/VOTO_OCULTO.md). Nunca se le llama "secreto". */
    oculto: {
      titulo: "Hidden on voteRanking",
      que: "Your votes count the same, but this site doesn't say they're yours. It covers the votes you already cast too.",
      enXrpl: "It isn't a secret vote: anyone who knows your wallet address can still see it on the XRP Ledger.",
      prendido: "On. The site no longer says which votes are yours.",
      apagado: "Off. The site can say which votes are yours again.",
      fallo: "It couldn't be changed",
      aqui: "The site doesn't say these votes are yours.",
      entra: "Your votes are hidden here. Sign in again to see them and vote.",
    },
    /** Hasta tres temas, privados (docs/CUENTA.md). */
    gustos: {
      titulo: "Your topics",
      pregunta: "Which topics do you like most?",
      que: (n: number) => `Choose up to ${n}. They go first on your home page, and only you can see them.`,
      van: (n: number, tope: number) => `Saved: ${n} of ${tope}.`,
      lleno: (n: number) => `That makes ${n}. Remove one to choose another.`,
      borrados: "Done. We no longer keep your topics.",
      borrar: "Clear my topics",
      listo: "Done",
      saltar: "Skip",
      primero: "Your topics go first. You can change them in your account.",
      idioma: "Your account also remembers the language you're using now. You can change or delete both in your account.",
      fallo: "Your topics couldn't be saved",
    },
    /** El idioma que recuerda la cuenta. */
    idioma: {
      titulo: "Language",
      sin: "Your account doesn't keep a language.",
      que: "When you sign in on another device, the site opens in it. Others can see it next to your nickname.",
      guardar: (nombre: string) => `Remember ${nombre}`,
      borrar: "Delete my language",
      fallo: "Your language couldn't be changed",
    },
    /** Borrar la cuenta: qué se va y qué se queda. */
    borrar: {
      boton: "Delete my account",
      titulo: "Delete your account?",
      seVa: "Your nickname, avatar, topics, language, and reactions are deleted, and you're signed out on every device.",
      imagenes: "Your photo and the images you posted are deleted too.",
      votos: "Your votes stay: they're written on the XRP Ledger and nobody can delete them. If they were hidden here, they stop being hidden.",
      mensajes: "Your posts and comments stay without your nickname, next to your shortened wallet address. If you don't want that, remove them before you delete your account.",
      edad: "We keep your age range until 30 days after you answered. Then it's deleted too.",
      confirmar: "Delete my account",
      cancelar: "Keep my account",
      fallo: "Your account couldn't be deleted",
    },
    edad: {
      titulo: "One question to finish your account",
      campo: "How old are you, in years?",
      nota: "We only keep an age range, never your exact age.",
      seguir: "Continue",
      ahoraNo: "Not now, sign out",
      numero: "Write your age in years, using numbers.",
      fallo: "Your answer couldn't be saved",
      sinCuenta: { titulo: "Thanks for answering", texto: "We can't open an account for you right now. Everything here stays open for you to look at.", seguir: "Keep exploring" },
      sinPagos: "Paid votes aren't available for this account. Your free vote counts all the same.",
      sinApoyos: "Support payments aren't available for this account. Thank you for wanting to help!",
    },
    errores: {
      salir: "You're offline, so you're still signed in on this browser. Try again when you're back.",
      pausa: "We can't open an account in this browser right now. You can keep exploring.",
    },
  },

  imagenes: {
    reglas: (mb: number, dia: number) => `JPG, PNG, or WebP, up to ${mb} MB. You can upload ${dia} a day. No photos of other people, sexual content, logos, or copies of official art.`,
    declaro: "I made this image or have permission to use it, and nobody else appears in it.",
    revision: "A person reviews every image before it's published.",
    revisionAVeces: "A person may review it before it's published.",
    datos: "We remove its hidden data, like where it was taken.",
    previa: "Preview of your image",
    enviar: "Send for review",
    enviando: "Sending…",
    enviada: "Done. Your image is waiting for review.",
    cancelar: "Cancel",
    fallo: "The image couldn't be sent",
    quitada: "Deleted. It can take up to 10 minutes to disappear from other screens.",
    noPaso: (motivo: string) => `Your image wasn't approved. Reason: ${motivo}.`,
    seQuito: (motivo: string) => `The team took down your image. Reason: ${motivo}.`,
    motivos: {
      other_people: "It shows someone else",
      sexual: "It has sexual content",
      logo: "It uses a logo or a brand",
      copy: "It copies official art or someone else's work",
      personal_data: "It shows personal information",
      hate: "It attacks people or groups",
      child_abuse: "It might be child abuse",
      other: "It doesn't follow the image rules",
    },
    foto: {
      titulo: "Your photo",
      que: "It's optional. Without one, you keep your drawn creature.",
      elegir: "Choose an image",
      poner: "Add a photo",
      cambiar: "Change photo",
      quitar: "Delete photo",
      confirmar: "Delete your photo? The file is erased for good.",
      quitadaEnEspera: "Deleted.",
      espera: "Waiting for review. For now, only you can see it.",
    },
    arte: {
      etiqueta: "Fan art",
      agregar: "Add fan art",
      elegir: "Choose your drawing",
      describe: "Describe the image",
      paraQue: "For people who can't see it.",
      sinImagen: "Don't add an image",
      quitar: "Delete image",
      confirmar: "Delete this image? The file is erased for good.",
      espera: "Waiting for review. For now, only you can see it.",
      esperaEquipo: "Waiting for review in Moderation.",
      sinSubir: (problema: string) => `Your post is up, but the image wasn't uploaded. ${problema}`,
    },
    bandeja: {
      titulo: "Fan images",
      entrada: "Nothing is published until you approve it. Every image arrives covered: open it to decide.",
      cuales: "Which images to see",
      enEspera: (n: number) => `Waiting (${n})`,
      publicadas: (n: number) => `Published (${n})`,
      nadaEnEspera: "No images are waiting.",
      nadaPublicado: "No images have been published yet.",
      ver: "Show image",
      foto: "Profile photo",
      fotoDe: "Profile photo under review",
      dice: (alt: string) => `Its author says: ${alt}`,
      irAlMensaje: "Go to the post",
      aprobar: "Approve",
      rechazar: "Reject",
      retirar: "Take down",
      motivo: "Reason",
      elige: "Choose a reason.",
      aprobada: "Published.",
      rechazada: "Done. The file was erased.",
      sellada: "Sealed. Nobody can see it here anymore.",
      selladas: (n: number) => `Sealed images: ${n}. They aren't shown or erased. Follow the image guide.`,
      sellar: "The image gets sealed: nobody sees it here again, and it isn't erased because the law may require keeping it. Don't download, copy, or forward it. Follow the image guide to report it.",
    },
  },

  /** El foro: hilos, mensajes, reportes. */
  foro: {
    titulo: "Jury Room",
    tituloHilo: "Jury Room thread",
    entrada:
      "You're on the jury: propose candidates and new rankings, talk them over, and defend your favorite. "
      + "Anyone can read; to post, sign in with your wallet.",
    moderacion: "{enlace:Moderation and public log}: what was hidden, who decided it, and why.",
    filtros: {
      etiqueta: "Thread type",
      todo: "All",
      discussion: "Conversations",
      nomination: "Nominations",
      ranking_proposal: "Ranking proposals",
    },
    tipos: { discussion: "Conversation", nomination: "Nomination", ranking_proposal: "Ranking proposal", comments: "Comments" },
    roles: { fan: "Fan", moderator: "Moderator", admin: "Admin" },
    /** Motivos para reportar algo. */
    motivos: {
      spam: "It's spam or advertising",
      abuse: "It attacks or harasses someone",
      off_topic: "It's off-topic",
      illegal: "It may be illegal",
      rights: "It uses something without the owner's permission",
      other: "Another reason",
    },
    cargandoHilos: "Loading threads…",
    vacio: "No threads here yet.",
    vacioDentro: "Start the first one with the button above.",
    vacioFuera: "Sign in with your wallet to start the first one.",
    fila: {
      en: (ranking: string) => `in ${ranking}`,
      mensajes: (n: number) => cuenta(n, "post", "posts"),
      /** `hace` llega ya escrito: "5 minutes ago", "yesterday", "on January 3, 2027". */
      ultimo: (hace: string) => `last post ${hace}`,
      cerrado: "closed to replies",
      oculto: "hidden by moderators",
    },
    nuevo: {
      titulo: "Start a thread",
      que: "What do you want to start?",
      conversacion: "A conversation",
      propuesta: "A proposal for a new ranking",
      campoTitulo: "Title",
      ejemplo: "Which dragon is the most feared?",
      campoMensaje: "Message",
      nota:
        "Say what people would vote on and which candidates would be in. For now, the team creates rankings from these proposals.",
      publicado: "Thread posted. {ver:See the thread}",
      publicando: "Posting…",
      publicar: "Post thread",
    },
    puerta: {
      cerrado: "The Jury Room opens once its server is up and running. Meanwhile, you can explore the rankings.",
      /** `{direccion}` es la wallet, abreviada. */
      dentro: (rol: string, practica: boolean) =>
        `You're signed in as {direccion}${rol === "admin" ? " (admin)" : rol === "moderator" ? " (moderator)" : ""}`
        + `${practica ? " with a practice wallet" : ""}.`,
      salir: "Sign out",
      entrando: "Signing in…",
      entrar: "Sign in with your wallet",
      para: {
        escribir: "Sign in to post. You don't need to sign in to read.",
        responder: "Sign in to reply. You don't need to sign in to read.",
        postular: "Sign in to nominate or support. You don't need to sign in to read.",
        equipo: "Sign in if you're on the team. You don't need to sign in to read.",
        bandeja: "Sign in with the admin wallet to read the messages.",
        comentar: "Sign in to comment. You can read without signing in.",
      },
    },
    firma: {
      fuerte: "Sign with Xaman to enter the Jury Room.",
      texto: "Signing is free, and nothing is sent to the chain.",
      aviso: "We sent a notification to your phone.",
      abrelo: "Open it with the button or scan the code.",
      abrir: "Open Xaman",
      qrAlt: "QR code to sign in to the Jury Room",
      sinFirma: "You didn't sign, so you're not signed in. You can try again anytime.",
    },
    /** Lo que puede fallar, por código: los avisos que nacen en el navegador y,
     * después, la versión en inglés de cada aviso del servidor del foro. */
    /** Sanciones y escalera de alcance (docs/SANCIONES.md): lo que ve la propia wallet y su marca pública. */
    estado: {
      /** `motivo` es lo que escribió el equipo al advertir. */
      advertida: (motivo: string) =>
        `Warning from the team: ${motivo}. The rules forbid pretending to be many people (wallet farms, bots, fake accounts). `
        + "There's only one warning: next time, these wallets are banned.",
      expulsada: "This wallet was banned for pretending to be many people: its votes don't count and it can't write in the Jury Room.",
      revision: "After two confirmed faults, what you write waits for the team's approval before others see it.",
      fuera: "After three confirmed faults, this wallet can no longer write in the Jury Room.",
      plegado: "Folded by the team for breaking the rules.",
      mostrar: "Show it anyway",
      pendiente: "Waiting for the team's approval: only you and the team can see it.",
      retirado: "Removed by the team.",
      sancionada: "Sanctioned",
      sancionadaTitulo: "Banned for pretending to be many people",
    },
    errores: {
      error: "Something went wrong in the Jury Room.",
      offline: "No connection. Check your internet and try again.",
      bad_data: "Check what you entered: something isn't in the expected format.",
      no_sign: "This wallet can't sign in to the Jury Room yet.",
      practice_disabled: "The Jury Room doesn't accept practice wallets. Writing will need Xaman, which isn't ready on the site yet. Reading stays open to everyone.",
      grouping_ranking: "This ranking adds up the votes of its regions: rounds open in each region's ranking.",
      translation_off: "Translation isn't available right now.",
      translation_limit: "You've asked for a lot of translations today. Try again tomorrow.",
      translation_month: "This month's translations are used up. Try again next month.",
      translation_failed: "Couldn't translate right now. Try again in a little while.",
      archived: "This ranking already said goodbye, so it doesn't take comments anymore.",
      comments_hidden: "The team hid the comments on this ranking while they review them.",
      banned: "This wallet was banned for pretending to be many people. If you think it's a mistake, write to us through the contact form.",
      forum_banned: "After three confirmed faults, this wallet can no longer write in the Jury Room.",
      under_review: "Your new posts wait for the team's approval, so you can't start threads or nominations for now.",
      single_off: "Signing in with one signature isn't ready on the server yet.",
      bad_receipt: "We couldn't confirm your signature with Xaman. Try again.",
      old_receipt: "That signature is from an earlier visit. Sign in again.",
      receipt_unavailable: "We couldn't check your signature with Xaman right now. Try again in a moment.",
      wrong_network: "Your wallet is on another network. In Xaman, switch to XRPL Testnet and connect again.",
      wrong_wallet: "You're signed in with another wallet. Sign out and connect this one.",
      bad_age: "Write your age in years, using numbers.",
      age_set: "You already answered this. You can change it 30 days after answering.",
      age_required: "To do this, finish your account first: we're missing your age.",
      pay_age: "Payments aren't available for this account. Your free vote counts all the same.",
      too_many_tastes: "You can choose up to three topics.",
      bad_taste: "That topic isn't in the catalog anymore. Reload the page and choose again.",
      nickname_length: "A nickname has 3 to 24 characters.",
      nickname_letters: "Use letters, numbers, spaces, and hyphens, with at least one letter.",
      nickname_taken: "Someone already has that nickname, or one that reads the same. Try another.",
      nickname_reserved: "That nickname could pass for the team or a well-known person. Try another.",
      nickname_soon: "You can change your nickname once a day. You can delete it anytime.",
      bad_reply: "That post can't be replied to anymore.",
      image_missing: "Choose an image.",
      image_too_big: "That image's file is too big. Try a lighter one.",
      image_too_large: "That image has too many pixels. Make it smaller and try again.",
      image_too_small: "That image is too small. It needs at least 128 pixels on each side.",
      image_bad: "We couldn't open that file. Use a JPG, PNG, or WebP image.",
      image_not_declared: "Check the box to confirm the image is yours.",
      image_alt: "Describe the image in 3 to 200 characters.",
      image_exists: "That post already has an image.",
      image_decided: "That image was already decided, or its author removed it.",
      images_off: "Images aren't available yet.",
      images_new: "To upload images, your account needs to be a few days old and have at least one counted vote.",
      images_day: "You've reached today's image limit. Come back tomorrow.",
      images_full: "Many images are waiting for review. Try again tomorrow.",
      images_blocked: "This wallet can't upload images.",
      images_busy: "Lots of images are arriving. Try again in a moment.",
      images_down: "Image storage isn't responding. Try again in a moment.",
      bad_favorite: "That candidate isn't in this ranking anymore.",
      own_post: "Reactions are for what other people write.",
      bad_reaction: "That reaction doesn't exist.",
      bad_text: "The translation must be between 1 and 4,000 characters.",
      same_lang: "That text is already written in that language.",
      bad_status: "That status doesn't exist.",
      bad_lang: "That language isn't on the site.",
      entrar: "We couldn't sign you in to the Jury Room.",
      // Avisos del servidor del foro.
      bad_challenge: "The sign-in request expired or was already used. Try again.",
      bad_signature: "The signature isn't valid for this wallet.",
      login_required: "Sign in with your wallet to do this.",
      master_disabled: "That account has its master key turned off; sign with the key it uses now.",
      no_account: "That account doesn't exist on the network yet. Activate it with test XRP.",
      forbidden: "You don't have permission to do this.",
      muted: "Your wallet is paused in the Jury Room for now.",
      signature_required: "The admin always signs in with a wallet signature.",
      not_found: "That no longer exists or couldn't be found.",
      already_member: "That candidate is already competing in this ranking.",
      bad_community: "That short name is already something else in the network, not a community.",
      bad_slug: "Choose a short name with lowercase letters, numbers, and hyphens.",
      closed: "This is closed and no longer takes support or changes.",
      curating: "Curation for this round isn't finished yet.",
      decided: "This nomination has already been decided.",
      duplicate: "Someone already nominated that name in this round.",
      exists: "That ranking already exists.",
      is_admin: "That wallet is an admin by configuration.",
      admin_only: "Only the admin can pause or unpause a moderator.",
      locked: "This thread is closed to replies.",
      no_round: "There's no open round.",
      not_closed: "That round doesn't have a final list yet.",
      not_nominating: "This ranking isn't taking nominations right now.",
      not_open: "The round isn't open yet.",
      own_content: "You can't report something you wrote.",
      pending: "There are still nominations to decide.",
      round_open: "This ranking already has an open round.",
      too_few: "There are too few approved candidates to close the list.",
      bad_action: "That action doesn't exist for this.",
      bad_address: "That doesn't look like an XRPL address.",
      bad_anchor: "That transaction doesn't match this list's fingerprint.",
      bad_decision: "The decisions are approve, merge, or reject.",
      bad_kind: "That thread type doesn't exist.",
      bad_length: "The text is too short or too long.",
      bad_merge: "Choose another active nomination from the same round.",
      bad_reason: "Choose a reason from the list.",
      bad_role: "You can only appoint a moderator or switch back to fan.",
      bad_target: "Only posts or threads can be moderated or reported.",
      bad_tx: "That doesn't look like an XRPL transaction ID.",
      busy: "Too many sign-ins are in progress. Try again in a few minutes.",
      rate_limited: "You've hit today's limit. Come back tomorrow.",
      chain_unavailable: "We couldn't check your account on XRPL. Try again in a moment.",
      no_chain: "This server can't read the chain right now.",
      no_server: "The Jury Room opens once its server is up and running. Meanwhile, you can explore the rankings.",
      bad_origin: "This can only be done from voteRanking.",
      bridge_only: "The Jury Room server didn't accept the request. Try again in a few minutes.",
      too_big: "That's too big to send.",
      bad_server: "The Jury Room server sent a response we couldn't understand.",
    },
    lista: {
      herramientas: "Sort and filter",
      orden: "Sort by",
      ordenes: { active: "Latest activity", new: "Newest", replies: "Most posts", support: "Most liked" },
      tema: "Topic",
      todos: "All topics",
      personas: (n: number) => cuenta(n, "person", "people"),
      hoy: (n: number) => `${numero(n)} today`,
      apoyo: (n: number) => `${cuenta(n, "person", "people")} liked it`,
      nuevos: (n: number) => `${numero(n)} new`,
      abrir: "Start a thread",
      cerrar: "Close the form",
      mas: "See more threads",
      cargando: "Loading more threads…",
      nadaAqui: "No threads match this filter.",
    },
    conversacion: {
      herramientas: "Navigate the thread",
      mensajes: (n: number) => cuenta(n, "post", "posts"),
      orden: "Order",
      ordenes: { viejas: "From the start", nuevas: "Latest first", respondidas: "Most replies", apoyadas: "Most liked" },
      ver: (n: number) => `Show ${cuenta(n, "reply", "replies")}`,
      plegar: (n: number) => `Hide ${cuenta(n, "reply", "replies")}`,
      verMas: (n: number) => `Show ${cuenta(n, "more reply", "more replies")}`,
      plegarTodo: "Collapse all",
      desplegarTodo: "Expand all",
      responder: "Reply",
      responderA: (quien: string) => `Reply to ${quien}`,
      responderAlHilo: "Reply to the thread",
      contestaA: "replying to {quien}",
      autor: "Started the thread",
      tu: "You",
      nuevo: "New",
      irANuevo: (n: number) => `Jump to what's new (${numero(n)})`,
      siguienteNuevo: (i: number, n: number) => `Next new post (${numero(i)} of ${numero(n)})`,
      publicada: "Reply posted.",
      cancelar: "Cancel",
    },
    reacciones: {
      etiqueta: "Reactions",
      poner: "React",
      tipos: { applause: "Applause", good_point: "Good point", convinced: "You convinced me", fun: "Fun" },
      cuantas: (que: string, n: number) => `${que}: ${cuenta(n, "person", "people")}`,
    },
    favorito: {
      campo: "Your favorite",
      ninguno: "No favorite",
      nota: "Your post will carry its color. Only you choose it: it never comes from your votes.",
      defiende: "Defends {quien}",
      bandos: "Who's being defended here",
      bando: (quien: string, n: number) => `${quien}: ${cuenta(n, "person", "people")}`,
    },
    hilo: {
      noDisponible: "Thread unavailable",
      volver: "Back to the Jury Room",
      cargando: "Loading the thread…",
      migas: "You are here",
      postulacion: (estado: string) => `Nomination: ${estado}`,
      cerrado: "Closed to replies",
      oculto: (motivo: string) => `Hidden by moderators${motivo ? `: ${motivo}` : ""}`,
      notaOculto: "This thread is hidden. It has to be restored before anyone can reply.",
      notaCerrado: "This thread is closed to replies.",
      abrio: (hace: string) => `started the thread ${hace}`,
      respondio: (hace: string) => `replied ${hace}`,
      retirado: "The author removed this post.",
      /** El botón para leer un mensaje en el idioma de la página (docs/TRADUCCION.md). */
      traduccion: {
        traducir: "Translate",
        verOriginal: "See the original",
        traduciendo: "Translating…",
        automatica: "Automatic translation",
        escritoEn: "Written in",
      },
      ocultoRevision: "Post hidden by moderators while it's under review.",
      ocultoMod: (motivo: string) => `Hidden${motivo ? `: ${motivo}` : ""}. Only moderators can see it.`,
      confirmarRetiro: "Remove your post? Its text will be deleted forever.",
      retirar: "Remove my post",
      reportar: "Report",
      sinRevisar: (n: number) => cuenta(n, "unreviewed report", "unreviewed reports"),
      reporte: {
        elige: "Choose a reason.",
        ya: "You already reported this.",
        ocultado: "Thanks. Your report hid it until the moderators review it.",
        gracias: "Thanks. The moderators will review it.",
        porQue: "Why are you reporting this?",
        porQueHilo: "Why are you reporting this thread? The whole thread gets reported.",
        nota: "Anything else for the moderators (optional)",
        privado: "Your report isn't published: the moderation log never says who reported.",
        mandar: "Send report",
        cancelar: "Cancel",
      },
      mod: {
        ocultar: "Hide",
        dejarVisible: "Restore",
        seQueda: "Reviewed: it stays",
        cerrar: "Close to replies",
        reabrir: "Reopen",
        elHilo: "the thread",
        elMensaje: "the post",
        motivo: "Reason (published in the log)",
        cancelar: "Cancel",
        falta: "Confirm a fault",
        retirar: "Remove now",
        aprobar: "Approve",
        categoria: "Why it's removed",
        categorias: { threat: "Threat", personal_data: "Personal data", child_abuse: "Child abuse", other_illegal: "Other illegal content" },
        /** Lo que pasó con el autor tras la falta. */
        escalon: { folded: "Fault 1: the post is folded.", review_required: "Fault 2: their new posts wait for approval.", forum_banned: "Fault 3: they can no longer write in the Jury Room." },
      },
      responder: { titulo: "Reply", publicando: "Posting…", publicar: "Post reply" },
    },
    /** Avisos de un campo mal llenado; `campo` es uno de `campos`. */
    largo: {
      falta: (campo: string) => `${campo}: please fill this in.`,
      corto: (campo: string, minimo: number) => `${campo}: needs at least ${minimo} characters.`,
      largo: (campo: string, maximo: number, lleva: number) =>
        `${campo}: can be up to ${maximo} characters (you're at ${lleva}).`,
    },
    campos: {
      comentario: "Comment",
      titulo: "Title",
      mensaje: "Message",
      respuesta: "Reply",
      motivo: "Reason",
      pregunta: "Question",
      nombre: "Name",
      porQue: "Why",
    },
  },

  /** El ciclo de un ranking: postular, curar, lista final. */
  ciclo: {
    titulo: {
      fundadora: "Build the founding list",
      nuevos: "Round for new candidates",
      sinRonda: "How the list gets built",
    },
    /** Qué le dice la página a un fan sobre la ronda, en una frase. */
    frase: {
      /** `fecha` llega ya escrita: "January 3, 2027". */
      proxima: (fecha: string) => `The next round to nominate new candidates opens on ${fecha}.`,
      sinRonda: "There's no round for nominating candidates right now.",
      abre: (fecha: string) => `The round opens on ${fecha}.`,
      /** `falta` llega ya escrito: "3 days" o "less than a day". */
      postular: (falta: string) => `Nominations are open: they close in ${falta}.`,
      porCerrar: "The team is about to close the final list.",
      curando: (falta: string) => `The team is curating the nominations; the final list closes in ${falta}.`,
      cerrada: "The final list for this round is already closed.",
    },
    postulaciones: "Nominations in this round",
    nadie: "No nominations yet.",
    primera: "You could be the first.",
    nota: (etapa: string, diasParaPostular: number, diasParaCurar: number) =>
      `Stage: ${etapa}. Provisional deadlines: ${diasParaPostular} days to nominate and ${diasParaCurar} to curate; `
      + "we'll tune them as we learn. Nominating and supporting are free and don't touch the chain.",
    cinta: {
      etiqueta: (ronda: number, avance: number) => `Round ${ronda}: ${avance}% of the way there`,
      postular: "Nominate",
      curar: "Curate",
      hasta: (fecha: string) => `until ${fecha}`,
      listaFinal: "Final list",
      hoy: "Today",
    },
    estados: {
      pending: "Pending",
      approved: "Approved",
      merged: "Merged with another",
      rejected: "Rejected",
      withdrawn: "Withdrawn",
    },
    fila: {
      apoyos: (n: number) => cuenta(n, "supporter", "supporters"),
      apoyas: "Supporting",
      apoyar: "Support",
      motivoDelEquipo: (motivo: string) => `The team's reason: ${motivo}`,
      retirar: "Withdraw my nomination",
      confirmarRetiro: (nombre: string) => `Withdraw the nomination for ${nombre}?`,
      oculta: "Nomination hidden by moderators",
    },
    curar: {
      aprobar: "Approve",
      juntarCon: "Merge with another",
      juntar: "Merge",
      rechazar: "Reject",
      slug: "Candidate's short name (it goes in the votes; it can't be changed later)",
      seJunta: "Merges with",
      motivo: "Reason (published)",
      cancelar: "Cancel",
      slugMalo: "The short name uses lowercase letters, numbers, and hyphens.",
      eligeCual: "Choose which one it merges with.",
    },
    postular: {
      titulo: "Nominate a candidate",
      nombre: "Name",
      porQue: "Why it belongs in this ranking",
      nota: "A thread opens to discuss it. Nominating it also counts as your support.",
      postulando: "Nominating…",
      postular: "Nominate",
    },
    cierre: {
      fuerte: "Curation is done.",
      texto: (fundadora: boolean) =>
        `Close the list so the approved candidates start competing${fundadora ? " and the first season kicks off" : ""}.`,
      boton: "Close the final list",
      confirmar:
        "Close the final list? The approved candidates start competing right away, and this can't be undone.",
    },
    huella: {
      resumen: (ronda: number, publicada: boolean) =>
        `Fingerprint of the final list for round ${ronda}${publicada ? ": published on XRPL" : ""}`,
      /** `{fecha}` y `{huella}` llegan como piezas. */
      cerrada:
        "The list was closed on {fecha}. Its SHA-256 fingerprint is {huella}. Anyone can recreate it from the text below.",
      publicada: "Published on the XRPL Testnet in transaction {tx}.",
      publica:
        "Publish the fingerprint from Xaman with the project account. It's an AccountSet with no changes: "
        + "it only costs the Testnet network fee.",
      esperando: "Waiting for the signature…",
      boton: "Publish the fingerprint on XRPL",
      abrir: "Open Xaman to sign",
      yaPublicada: "Already published it? Paste the transaction ID",
      comprobar: "Check",
      sinPublicar: "Not published on-chain yet.",
      noPuede: "This wallet can't publish the fingerprint. Use Xaman with the project account.",
      faltaCuenta: "The project account is missing from the server's settings.",
      sinFirma: "It wasn't signed. The fingerprint is still unpublished.",
      espera: (problema: string) =>
        `${problema}. If the transaction is new, wait a few seconds and check again.`,
    },
  },

  /** La página de moderación: la cola del equipo, sus herramientas y el registro público. */
  moderacion: {
    /** La revisión de las traducciones del catálogo (docs/TRADUCCION.md). */
    traducciones: {
      tituloDePagina: "Catalog translations",
      titulo: "Catalog translations",
      entrada: "Ranking questions and network names are written in Spanish. Here the staff reviews their translation into each language: anything not reviewed shows on the site marked as an automatic translation.",
      soloStaff: "Only the staff reviews translations.",
      idioma: "Language",
      filtro: "Show",
      pendientes: "To review",
      todas: "All",
      cargando: "Loading translations…",
      nada: "Nothing to review in this language.",
      original: "Original",
      dondeSale: "Shown in",
      traduccion: "Translation",
      aprobar: "Save and approve",
      guardado: "Saved.",
      estados: {"missing": "Not translated", "draft": "Automatic draft", "reviewed": "Reviewed"},
      cuenta: "{revisadas} reviewed, {borradores} drafts and {faltan} not translated.",
      mes: "Jury Room translation: {usado} of {tope} characters this month.",
      apagada: "Jury Room translation is off: the provider key is missing.",
    },
    tituloDePagina: "Jury Room moderation",
    titulo: "Moderation",
    entrada:
      "Posts go up instantly and get reviewed afterward. What gets hidden isn't deleted, and every decision is "
      + "recorded here with its reason. We never publish who reported.",
    pausas: "Pauses",
    equipo: { titulo: "The team", vacio: "Nobody has been appointed yet." },
    registro: {
      titulo: "Public log",
      vacio: "No decisions yet.",
      porque: (motivo: string) => ` because “${motivo}”`,
      /** `rol` es uno de `foro.roles` y `hace` llega ya escrito ("5 minutes ago"). */
      decidio: (rol: string, quien: string, hace: string) => `. Decided by ${rol.toLowerCase()} ${quien}, ${hace}.`,
      automatico: (hace: string) => `. It was automatic, ${hace}.`,
      /** Cada decisión, con `{que}` en el lugar de aquello sobre lo que se decidió. */
      acciones: {
        hide: "Hid {que}",
        restore: "Restored {que}",
        lock: "Closed {que} to replies",
        unlock: "Reopened {que}",
        auto_hide: "Reports automatically hid {que}",
        set_role: "Changed the role of {que}",
        mute: "Paused {que}",
        unmute: "Lifted the pause on {que}",
        ranking_created: "Created the ranking {que}",
        round_opened: "Opened a round in {que}",
        nomination_approved: "Approved the nomination {que}",
        nomination_merged: "Merged the nomination {que}",
        nomination_rejected: "Rejected the nomination {que}",
        round_closed: "Closed the list for {que}",
        list_anchored: "Published the fingerprint of {que} on XRPL",
        translation_saved: "Reviewed {que}",
        fault: "Confirmed a fault in {que}",
        remove: "Removed {que}",
        approve: "Approved {que}",
        warn_wallets: "Warned {que}",
        ban_wallets: "Banned {que}",
        lift_sanction: "Lifted a sanction on {que}",
        unlist_funder: "Took {que} off the blacklist",
        nickname_reset: "Reset the nickname of {que}",
        image_removed: "Took down {que}",
      },
      objetos: {
        translation: "a catalog translation",
        post: "a post",
        thread: "a thread",
        member: "a wallet",
        ranking: "the ranking",
        nomination: "the nomination",
        wallet: "a group of wallets",
        image: "a fan's image",
      },
      ronda: (n: number) => `round ${n}`,
      /** En lugar del nombre de una postulación cuyo hilo está oculto. */
      oculta: "(hidden by moderators)",
    },
    cola: {
      titulo: "To review",
      vacio: "No unreviewed reports.",
      reportes: (n: number) => cuenta(n, "report", "reports"),
      /** `{reportes}` y `{hilo}` llegan como piezas. */
      enHilo: "{reportes} about the thread {hilo}",
      enMensaje: "{reportes} about a post in {hilo}",
      yaOculto: " (already hidden)",
      /** Cuántos de esos reportes son de wallets nuevas (no suman para ocultar). */
      nuevas: (n: number) => (n === 1 ? " (1 is from a new wallet and doesn't count toward hiding)" : ` (${numero(n)} are from new wallets and don't count toward hiding)`),
      sinTexto: "No text",
      detalle: (motivos: string) => `Reasons: ${motivos}. Author: {autor}.`,
    },
    /** Los reportes de un toque, solo para el equipo (docs/REPORTE_RAPIDO.md). */
    senales: {
      titulo: "Quick signals",
      nota: (dias: number) => `One-tap reports. They count people, not taps, and hide nothing. They're deleted after ${cuenta(dias, "day", "days")}.`,
      apagado: "The Report button is off.",
      resumen: (personas: number, cosas: number) => `${cuenta(personas, "person", "people")} in the last 24 hours. ${cuenta(cosas, "thing", "things")} to look at.`,
      vacio: "No signals to look at.",
      /** `{que}` llega como pieza. */
      tipos: {
        ranking: "Ranking: {que}", candidate: "Candidate: {que}", thread: "Thread: {que}", post: "Post in: {que}", image: "Image: {que}",
      },
      personas: (n: number, dia: number, hora: number) => `${cuenta(n, "person", "people")}: ${numero(dia)} in the last 24 hours, ${numero(hora)} in the last hour`,
      sinCuenta: (n: number) => `${numero(n)} without an account (counted once per day)`,
      autor: "Author: {autor}",
      otras: (n: number) => (n === 1 ? "1 other thing by the same author has signals" : `${numero(n)} other things by the same author have signals`),
      formales: (n: number) => `${cuenta(n, "report", "reports")} with a reason, in “To review”`,
      /** `{origen}` llega como pieza. */
      mismoOrigen: (n: number) => `${cuenta(n, "wallet", "wallets")} reporting this were funded by {origen}. It may be a group.`,
      origenDelAutor: (n: number) => `${cuenta(n, "wallet", "wallets")} share a funding account with the author.`,
      sinLeer: (n: number) => `${cuenta(n, "wallet", "wallets")} with no funding account read yet. Read it below, in “Wallet farms”.`,
      quienes: (n: number) => (n === 1 ? "The wallet that reported it" : `The ${numero(n)} wallets that reported it`),
      sancionada: "banned",
      mas: (n: number) => `and ${numero(n)} more`,
      detalle: (idiomas: string, paginas: string) => [idiomas && `Languages: ${idiomas}.`, paginas && `Pages: ${paginas}.`].filter(Boolean).join(" "),
      cuando: (primero: string, ultimo: string) => `First: ${primero}. Latest: ${ultimo}.`,
      yaOculto: "Already hidden",
      revisado: "Mark as seen",
    },
    /** Granjas de wallets: quien finge ser muchos (docs/SANCIONES.md). */
    sanciones: {
      titulo: "Wallet farms",
      nota: "Wallets funded by the same account that vote together. It's a signal for the team, not proof: exchanges and the Testnet faucet fund many real fans. One warning first, then a ban.",
      leer: "Read funding accounts from the chain",
      pendientes: (n: number) => `${numero(n)} ${n === 1 ? "wallet still has" : "wallets still have"} no funding account read.`,
      leidas: (n: number, con: number) => `Checked ${numero(n)}; ${numero(con)} with a funding account.`,
      vacio: "No groups of voting wallets with the same funding account.",
      /** `{fondeo}` llega como pieza. */
      grupo: (wallets: number, gratis: number, pagados: number) =>
        `${numero(wallets)} wallets funded by {fondeo}: ${numero(gratis)} free and ${numero(pagados)} paid votes.`,
      motivo: "Reason (the wallets see it)",
      advertir: "Warn this group",
      expulsar: "Ban this group and blacklist its funder",
      confirmar: "Banning has no second chance and every vote gets recounted. Ban these wallets?",
      enLista: "Funder on the blacklist",
      sancionadas: "Sanctioned wallets",
      advertida: "warned",
      expulsada: "banned",
      quitar: "Lift (team mistake)",
      listaNegra: "Blacklisted funders",
      sacar: "Remove (team mistake)",
      hecho: "Done.",
    },
    admin: "Admin tools",
    ranking: {
      titulo: "Create a ranking",
      nota:
        "This opens its founding round: 14 days to nominate and 7 to curate (provisional). "
        + "The short name can't be changed later, because it goes in the votes.",
      comunidad: "Community",
      comunidadEjemplo: "Dragons",
      comunidadCorta: "Community's short name",
      comunidadCortaEjemplo: "dragons",
      pregunta: "Ranking question",
      preguntaEjemplo: "Which dragon is the most feared?",
      corto: "Ranking's short name",
      cortoEjemplo: "most-feared",
      descripcion: "Description (optional)",
      crear: "Create and open nominations",
      comunidadMala: "The community needs a short name with lowercase letters, numbers, and hyphens.",
      rankingMalo: "The ranking needs a short name with lowercase letters, numbers, and hyphens.",
    },
    nombrar: {
      titulo: "Appoint a moderator",
      wallet: "Wallet",
      motivo: "Reason (optional, published)",
      boton: "Appoint",
      quitar: "Remove as moderator",
    },
    pausa: {
      titulo: "Pause a wallet",
      nota: "While it's paused, it can't post, nominate, or report, and a moderator can't moderate either. It can still read. Only the admin can pause a moderator.",
      wallet: "Wallet",
      dias: "Days (0 lifts the pause)",
      motivo: "Reason (published)",
      pausada: (n: number) => `Paused for ${dias(n)}.`,
      quitada: "Pause lifted.",
      guardar: "Save pause",
    },
  },

  /** La guía para crear una wallet de prueba. `{b:…}` va en negritas. */
  guia: {
    titulo: "Your wallet and your first vote",
    descripcion:
      "A beginner's guide: what a wallet is, how to create a free one with Xaman on the XRPL Testnet, and how to cast your first vote on voteRanking.",
    entrada:
      "You don't need to know anything about blockchain or crypto. We'll explain everything from scratch, step by step. "
      + "Right now everything happens on a practice network: you don't use real money and you don't have to buy anything.",
    palabras: {
      titulo: "First, eight words",
      entrada: "You'll see these words in this guide and in Xaman. Here's what they mean:",
      lista: [
        {
          palabra: "Blockchain",
          explicacion:
            "A giant notebook shared by thousands of computers. What gets written there can't be erased or changed, "
            + "and anyone can read it. That's why nobody can cheat with the votes.",
        },
        {
          palabra: "XRPL",
          explicacion: "The name of the notebook voteRanking uses: the XRP Ledger. Its currency is called XRP.",
        },
        {
          palabra: "Testnet",
          explicacion:
            "The practice copy of XRPL. It works the same way, but its XRP is play money: it's worth nothing and it's free.",
        },
        {
          palabra: "Wallet",
          explicacion:
            "Your digital wallet. It holds your XRP and lets you sign. {b:Xaman} is a free wallet app for your phone.",
        },
        {
          palabra: "Address",
          explicacion:
            "Your wallet's public name, like an account number. It starts with the letter r. It's safe to show it to anyone.",
        },
        {
          palabra: "Secret key",
          explicacion:
            "The key to your wallet, the one you use to recover it. Xaman gives it to you as {b:secret numbers}: "
            + "8 rows of 6 digits. Whoever has it gets your wallet. {b:Never show it to anyone}.",
        },
        {
          palabra: "Sign",
          explicacion:
            "Saying \"yes, it was me\" from your phone. Every vote is signed in Xaman, and nobody can vote for you without your signature.",
        },
        {
          palabra: "Faucet",
          explicacion: "A page that gives away test XRP, like a tap you turn on whenever you need some.",
        },
      ],
    },
    pasos: {
      titulo: "Create your wallet in six steps",
      lista: [
        "Install {xaman:Xaman} on your phone from the official app store. It's free.",
        "Open Xaman and create a new account. Use it only for playing, never one that holds real XRP. {cuenta:Xaman's help} shows it step by step.",
        "Xaman will show you your secret numbers: 8 rows of 6 digits. Write them on paper and keep them safe. "
        + "{b:Don't take a photo of them or share them}: neither voteRanking nor any support team will ever ask for them.",
        "Turn on test mode: in Xaman open {b:Settings}, then {b:Advanced}, and turn on {b:Developer mode}.",
        "Switch to the practice network: on {b:Home}, tap the network button at the top right and choose {b:XRPL Testnet}.",
        "Get your test XRP: on {b:Home}, tap {b:Activate your account} and then {b:Activate account}. "
        + "In a moment you'll see your play XRP, usually 1,000. If that doesn't show up, copy your address, "
        + "open the {grifo:test XRP faucet at xrpl.org}, choose {b:Testnet}, and press {b:Get Test XRP}.",
      ],
      nota:
        "The menu names are in English because that's how they appear in Xaman. "
        + "If something doesn't match, follow {ayuda:Xaman's official help}.",
    },
    mas: {
      titulo: "Good to know",
      texto: "A wallet isn't only for voteRanking. People also use one to send payments and sign in to other XRP Ledger apps. Digital IDs and diplomas are being built too.",
    },
    voto: {
      titulo: "Your first vote",
      lista: [
        "On voteRanking, open a ranking and tap {b:Vote} next to your favorite.",
        "Tap {b:Connect Xaman}. On a computer you'll see a QR code: scan it with Xaman. On your phone, Xaman opens from the page.",
        "Choose {b:Give my free vote to …}. Your first vote each season costs nothing.",
        "Xaman shows you what you're about to sign. Check two things: that it says {b:XRPL Testnet} and that the amount is "
        + "tiny (0.000001 XRP for the free vote).",
        "If everything looks right, slide to sign. If something seems off, cancel: nothing gets sent.",
        "Go back to voteRanking. First you'll see {b:Signed!} and, a few seconds later, {b:Vote confirmed!} That's it, you voted!",
      ],
      pagado:
        "Want to give your favorite an extra push? You can add paid votes with test XRP. "
        + "Each one costs a bit more than the last, and the page tells you the price before you sign.",
    },
    cuidado: {
      titulo: "Three rules to stay safe",
      lista: [
        "Your secret key is yours alone. If someone asks for it, it's a trap.",
        "voteRanking never sees your keys: only your address and the votes you sign.",
        "Only sign what you understand. If Xaman shows a different network or amount, cancel.",
      ],
    },
    dudas: {
      titulo: "Common questions",
      lista: [
        {
          pregunta: "Does voting cost anything?",
          respuesta:
            "In each ranking, your first vote of the season is free and you can move it. The rest are paid with "
            + "test XRP, which isn't worth any money. Each vote is a tiny payment on the Testnet with a note saying "
            + "who you're voting for: that's why anyone can count the votes.",
        },
        {
          pregunta: "If it's free, why does Xaman say I'm sending XRP?",
          respuesta:
            "To get written in the notebook, the vote has to travel as a payment with its note. "
            + "The free vote sends the smallest amount the network accepts, 0.000001 test XRP, plus an equally tiny fee.",
        },
        {
          pregunta: "Can I explore without a wallet?",
          respuesta:
            "Yes. Rankings, charts, and history are all visible without connecting anything. The wallet is only for voting.",
        },
        {
          pregunta: "What if I lose my phone?",
          respuesta:
            "Install Xaman on the new one and recover your wallet with your secret numbers. Without them there's no way "
            + "to get it back: that's why they go on paper.",
        },
        {
          pregunta: "I saw a key that starts with \"s\". Is it mine?",
          respuesta:
            "A secret key can look three ways, depending on where the account was made. Xaman gives 8 rows of 6 digits. "
            + "The xrpl.org faucet, if you ask it for a new account, shows a key that starts with \"s\". Other wallets "
            + "give a phrase of 12 or 24 words. If you made your account in Xaman, your key is your numbers: an \"s\" key "
            + "from the faucet belongs to a different account. All three need the same care, and you never show any of them to anyone.",
        },
        {
          pregunta: "What does voteRanking see from my wallet?",
          respuesta: "Your public address, the votes you sign, and what you tell us: your nickname and an age range. Never your keys: signing happens inside Xaman.",
        },
      ],
    },
    aprender: {
      titulo: "Curious? Learn how it works",
      texto: "XRPL has a {glosario:blockchain glossary} and a {curso:basics course}. You can also open the {explorador:Testnet explorer} and watch payments as they get written.",
    },
    verRankings: "See the rankings",
  },

  /** La página de muestra de la identidad "Verbena". */
  identidad: {
    titulo: "Identity: Verbena",
    descripcion:
      "How voteRanking looks and sounds: the colors, the type, the logo, the sounds, and our own artwork.",
    encabezado: "Verbena: how voteRanking looks and sounds",
    entrada:
      "A night at the fair: papel picado, bunting, and a marimba. This page is the showcase for the identity. "
      + "What you see and hear here is exactly what the whole site uses.",
    marca: {
      titulo: "The logo",
      nota: "A papel picado podium: three bars in the colors of the top three places.",
    },
    colores: {
      titulo: "The colors",
      nombres: {
        noche: "Night",
        noche2: "Late night",
        papel: "Paper",
        cempasuchil: "Cempasúchil",
        turquesa: "Turquoise",
        rosa: "Pink",
        jacaranda: "Jacaranda",
        lima: "Lime",
      },
      usos: {
        noche: "The background of the whole site.",
        noche2: "What opens on top: sheets and notices.",
        papel: "The text.",
        cempasuchil: "1st place and the main button.",
        turquesa: "2nd place and links.",
        rosa: "3rd place and error messages.",
        jacaranda: "Cards and chart gridlines.",
        lima: "What went well: vote signed, vote confirmed.",
      },
      graficas: "The chart colors",
      graficasNota: "Each nominee always gets the same color, from this list of ten.",
      graficasEtiqueta: "The ten chart colors",
    },
    letra: {
      titulo: "The type",
      titular: "You're the jury",
      titularNota: "Bricolage Grotesque, tight and bold, for headings and place numbers.",
      texto: "Vote on the order of what you love: every vote is written on-chain for everyone to see.",
      textoNota:
        "Atkinson Hyperlegible Next for reading: it's drawn so no letter gets mistaken for another.",
    },
    sonido: {
      titulo: "The sound",
      nota: "Marimba, handclaps, and a shaker, all in G major. The sound is made in your browser: there are no audio files.",
    },
    sonidos: {
      nombres: {
        tocar: "Tapping a button",
        cambiar: "Switching views",
        sube: "Someone moves up",
        baja: "Someone moves down",
        firmado: "Vote signed",
        confirmado: "Vote confirmed",
        masPeso: "Heavier vote",
        muchoPeso: "Much heavier vote",
        cuentaAtras: "Countdown",
        ultimoPaso: "Last tick of the countdown",
        despedida: "Farewell to a topic",
        gracias: "Thank-you for support",
      },
      fiesta: "See the full party",
      despedida: "See the farewell",
      gracias: "See the thank-you for support",
    },
    /** Each nominee's name on this page (the catalog keeps it in English). */
    nombres: {
      "mercury-planet": "Mercury (planet)",
      venus: "Venus",
      earth: "Earth",
      mars: "Mars",
      jupiter: "Jupiter",
      saturn: "Saturn",
      uranus: "Uranus",
      neptune: "Neptune",
      pluto: "Pluto (dwarf planet)",
      octopus: "Octopus",
      "monarch-butterfly": "Monarch butterfly",
      axolotl: "Axolotl",
      "blue-whale": "Blue whale",
      hummingbird: "Hummingbird",
      sunflower: "Sunflower",
      dahlia: "Dahlia",
      "lotus-flower": "Lotus flower",
      watermelon: "Watermelon",
      strawberry: "Strawberry",
      avocado: "Avocado",
      hydrogen: "Hydrogen",
      gold: "Gold",
      orion: "Orion",
      "milky-way": "The Milky Way",
      jaguar: "Jaguar",
      jacaranda: "Jacaranda",
      mole: "Mole",
      mango: "Mango",
      blue: "Blue",
      spiral: "Spiral",
      pi: "Pi (π)",
      dragon: "Dragon",
      silence: "Silence",
      spring: "Spring",
      friday: "Friday",
      sunday: "Sunday",
      tardigrade: "Tardigrade",
      raven: "Raven",
      elephant: "Elephant",
      "golden-eagle": "Golden eagle",
      rose: "Rose",
      orchid: "Orchid",
      poinsettia: "Poinsettia",
      banana: "Banana",
      pineapple: "Pineapple",
      guava: "Guava",
      pitaya: "Pitaya",
      "montezuma-cypress": "Montezuma cypress",
      sequoia: "Sequoia",
      baobab: "Baobab",
      oak: "Oak",
      "weeping-willow": "Weeping willow",
      "olive-tree": "Olive tree",
      "big-dipper": "The Big Dipper",
      cassiopeia: "Cassiopeia",
      scorpius: "Scorpius",
      "southern-cross": "The Southern Cross",
      pleiades: "The Pleiades",
      helium: "Helium",
      carbon: "Carbon",
      oxygen: "Oxygen",
      iron: "Iron",
      silver: "Silver",
      "mercury-element": "Mercury (element)",
      silicon: "Silicon",
      uranium: "Uranium",
      red: "Red",
      green: "Green",
      yellow: "Yellow",
      purple: "Purple",
      orange: "Orange",
      "mexican-pink": "Mexican pink",
      black: "Black",
      circle: "Circle",
      triangle: "Triangle",
      square: "Square",
      hexagon: "Hexagon",
      sphere: "Sphere",
      fractal: "Fractal",
      zero: "Zero",
      "number-e": "The number e",
      "golden-ratio": "The golden ratio (φ)",
      seven: "Seven",
      infinity: "Infinity (∞)",
      "imaginary-unit": "The imaginary unit (i)",
      one: "One",
      "rain-on-the-roof": "Rain on the roof",
      "ocean-waves": "Ocean waves",
      "babys-laugh": "A baby's laugh",
      "crackling-fire": "A crackling fire",
      "birds-at-dawn": "Birds at dawn",
      "wind-in-the-trees": "Wind in the trees",
      "distant-bells": "Distant bells",
      summer: "Summer",
      autumn: "Autumn",
      winter: "Winter",
      "rainy-season": "Rainy season",
      monday: "Monday",
      tuesday: "Tuesday",
      wednesday: "Wednesday",
      thursday: "Thursday",
      saturday: "Saturday",
      phoenix: "Phoenix",
      kraken: "Kraken",
      minotaur: "Minotaur",
      griffin: "Griffin",
      siren: "Siren",
      unicorn: "Unicorn",
      "great-pyramid-of-giza": "The Great Pyramid of Giza",
      "hanging-gardens-of-babylon": "The Hanging Gardens of Babylon",
      "colossus-of-rhodes": "The Colossus of Rhodes",
      "lighthouse-of-alexandria": "The Lighthouse of Alexandria",
      "temple-of-artemis": "The Temple of Artemis",
      "statue-of-zeus": "The Statue of Zeus at Olympia",
      "mausoleum-at-halicarnassus": "The Mausoleum at Halicarnassus",
      "tacos-al-pastor": "Tacos al pastor",
      pozole: "Pozole",
      "chiles-en-nogada": "Chiles en nogada",
      tamales: "Tamales",
      paella: "Paella",
      ramen: "Ramen",
      "neapolitan-pizza": "Neapolitan pizza",
      ceviche: "Ceviche",
      couscous: "Couscous",
      flan: "Flan",
      churros: "Churros",
      "rice-pudding": "Rice pudding",
      "tres-leches-cake": "Tres leches cake",
      baklava: "Baklava",
      tiramisu: "Tiramisu",
      "ice-cream": "Ice cream",
      c: "C",
      "c-plus-plus": "C++",
      lisp: "Lisp",
      fortran: "Fortran",
      cobol: "COBOL",
      assembly: "Assembly",
      ed: "ed",
      cvs: "CVS",
      "final-final-v2-folder": "The “final_final_v2” folder",
      tabs: "Tabs",
      "two-spaces": "Two spaces",
      "four-spaces": "Four spaces",
      "eight-spaces": "Eight spaces",
      "off-by-one": "The off-by-one error",
      "null-pointer": "The null pointer",
      "race-condition": "The race condition",
      "memory-leak": "The memory leak",
      heisenbug: "The heisenbug",
      "time-zones": "Time zones",
      "works-on-my-machine": "“It works on my machine”",
      "buffer-overflow": "The buffer overflow",
      "rubber-duck": "Explaining it to the rubber duck",
      "print-everywhere": "Print statements everywhere",
      debugger: "The debugger",
      "sleep-on-it": "Sleeping on it",
      "read-the-code": "Reading the code calmly",
      "ask-a-colleague": "Asking a colleague",
      "rewrite-everything": "Deleting it all and starting over",
      coffee: "Coffee",
      tea: "Tea",
      mate: "Mate",
      water: "Water",
      horchata: "Horchata",
      "hot-chocolate": "Hot chocolate",
      "energy-drink": "Energy drink",
      abacus: "The abacus",
      "jacquard-loom": "The Jacquard loom",
      "analytical-engine": "The Analytical Engine",
      "turing-machine": "The Turing machine",
      eniac: "ENIAC",
      transistor: "The transistor",
      "slide-rule": "The slide rule",
      "euclids-algorithm": "Euclid's algorithm",
      "sieve-of-eratosthenes": "The sieve of Eratosthenes",
      "binary-search": "Binary search",
      quicksort: "Quicksort",
      "dijkstras-algorithm": "Dijkstra's algorithm",
      "fast-fourier-transform": "The fast Fourier transform",
      "gradient-descent": "Gradient descent",
      array: "The array",
      "linked-list": "The linked list",
      "hash-table": "The hash table",
      "binary-tree": "The binary tree",
      graph: "The graph",
      stack: "The stack",
      heap: "The heap",
      "legacy-code": "“Legacy code”",
      "deploy-on-friday": "“I'll deploy on Friday”",
      "small-change": "“It's a small change”",
      "got-five-minutes": "“Got five minutes?”",
      "it-works-dont-touch-it": "“It works, don't touch it”",
      "we-will-migrate": "“We're going to migrate”",
      "hash-function": "The hash function",
      "digital-signature": "The digital signature",
      "merkle-tree": "The Merkle tree",
      "elliptic-curve": "The elliptic curve",
      "zero-knowledge-proof": "The zero-knowledge proof",
      multisignature: "Multisignature",
      "public-key-cryptography": "Public-key cryptography",
      "proof-of-work": "Proof of work",
      "proof-of-stake": "Proof of stake",
      "validator-list-consensus": "Validator-list consensus",
      "byzantine-fault-tolerance": "Byzantine fault tolerance",
      "proof-of-authority": "Proof of authority",
      "directed-acyclic-graph": "The directed acyclic graph",
      hodl: "HODL",
      gm: "gm",
      wagmi: "WAGMI",
      "not-your-keys": "“Not your keys, not your coins”",
      wen: "“wen”",
      "few-understand": "“Few understand”",
      "to-the-moon": "“To the moon”",
      "lost-recovery-phrase": "Losing the recovery phrase",
      "wrong-address": "Sending to the wrong address",
      "forgotten-destination-tag": "Forgetting the destination tag",
      "fake-site-signature": "Signing on a fake site",
      "paying-more-in-fees": "Paying more in fees than you sent",
      "key-in-a-screenshot": "Keeping your key in a screenshot",
    },
    imagenes: {
      titulo: "Our own artwork",
      nota: (n: number) =>
        `Original drawings from the project, like sheets of papel picado with a round window. These are the first ${n}.`,
    },
    emblemas: {
      titulo: "The emblems",
      nota:
        "Until a nominee has a drawing, it wears an emblem: the same sheet of paper with a cut-out rosette "
        + "that comes from its name. The same nominee always wears the same emblem.",
    },
  },

  permanencia: {
    /** `{nombre}` es el candidato del que se habla y `{rival}` el que tiene enfrente. */
    rivalidad: {
      lider: (ventaja: number) => `{nombre} is in the lead, ${votos(ventaja)} ahead of {rival}.`,
      empate: (puesto: number, otros: number) => (otros === 1
        ? `{nombre} is tied for ${lugar(puesto)} place with {rival}: one vote breaks the tie.`
        : `{nombre} is tied for ${lugar(puesto)} place with ${numero(otros)} others: one vote breaks the tie.`),
      persigue: (faltan: number, puesto: number) =>
        `{nombre} is ${votos(faltan)} away from catching {rival}, who is in ${lugar(puesto)} place.`,
      fila: {
        lider: (ventaja: number) => `Leading by ${votos(ventaja)}`,
        empate: "Tied: one vote decides it",
        persigue: (faltan: number, puesto: number) => `${votos(faltan)} from ${lugar(puesto)} place`,
      },
      carrera: (faltan: number, puesto: number) =>
        `The closest race: {persigue} is ${votos(faltan)} away from catching {lider} for ${lugar(puesto)} place.`,
      carreraEmpate: (puesto: number) => `A tie for ${lugar(puesto)} place between {a} and {b}: one vote breaks it.`,
    },
    siguiente: {
      titulo: "Keep voting",
      motivos: {
        tema: "Pick your favorite within this topic",
        dimension: "Another angle on the same ranking",
        region: "The same ranking in another region: you have another free vote there",
        tendencia: (recientes: number) => (recientes > 0
          ? `Trending: ${votos(recientes)} this week`
          : "Trending this week"),
      },
      misVotos: "See my votes",
      foro: "Talk about it in the Jury Room",
    },
    conversacion: {
      titulo: "Conversation",
      entrada: "What the community is saying about this ranking in the Jury Room.",
      vacia: "Nobody has started a conversation about this ranking yet. The first one can be yours.",
      ver: "See the conversation in the Jury Room",
      abrir: "Start a conversation",
      sobre: "Threads about {ranking}.",
      todo: "See the whole Jury Room",
      ligado: "Your thread will be linked to this ranking.",
    },
    misVotos: {
      sancionada: "This wallet was banned for pretending to be many people: its votes don't count.",
      titulo: "My votes",
      descripcion: "Where your votes are this season, how your favorites are doing, and what changed since your last visit.",
      entrada: "Your votes for this season in one place: how your favorites are doing and how many votes they need to move up.",
      enlace: "My votes",
      sinWallet: "Connect your wallet to see where your votes are. You don't need it to explore the rankings.",
      cargando: "Looking for your votes…",
      sinLector: "We couldn't read your votes right now. Try again in a little while.",
      vacio: "You haven't voted this season yet. Your first vote in each ranking is free.",
      irARankings: "See the rankings",
      resumen: (rankings: number, vigentes: number) =>
        `You have ${votos(vigentes)} across ${cuenta(rankings, "ranking", "rankings")}.`,
      temporada: (n: number) => `Season ${n}`,
      candidato: (puesto: number, total: number) => `${lugar(puesto)} place, with ${votos(total)}`,
      empatado: (puesto: number, total: number) => `Tied for ${lugar(puesto)} place, with ${votos(total)}`,
      votar: "Go vote",
      cambios: {
        titulo: (hace: string) => `Since your last visit (${hace})`,
        subio: (de: number, a: number) => `{nombre} climbed from ${lugar(de)} to ${lugar(a)} place.`,
        bajo: (de: number, a: number) => `{nombre} dropped from ${lugar(de)} to ${lugar(a)} place.`,
        sumo: (n: number, puesto: number) => `{nombre} gained ${votos(n)} and is still in ${lugar(puesto)} place.`,
        nada: (hace: string) => `Since your last visit (${hace}), nothing moved among your favorites.`,
      },
      practica: "Practice mode: these votes live only in this browser.",
      soloTuya: "Only you can see this list. Sign in with your wallet to open it.",
      soloTu:
        "Only you can see this list here. Your votes are still public on the XRP Ledger. What changed since your last visit is compared in this browser and isn't stored on any server.",
      privacidad:
        "This page gathers what is already public: your wallet's current votes in each ranking. "
        + "What changed since your last visit is compared in this browser and isn't stored on any server.",
    },
  },

  /** El botón Apoyar y su página (docs/APOYO.md). */
  apoyo: {
    boton: "Support",
    enlaceDelPie: "Support voteRanking",
    pagina: {
      titulo: "Support voteRanking",
      descripcion:
        "Support voteRanking with a voluntary payment on XRPL. For now on the Testnet, with test XRP "
        + "that isn't worth any money.",
      entrada:
        "voteRanking is free for everyone. If you like what you see, you can support the project with "
        + "whatever amount you want. It's voluntary and doesn't buy votes or perks.",
    },
    panel: {
      titulo: "Your support",
      elegir: "Choose how much",
      otroMonto: "Other amount",
      campo: (moneda: string) => `Other amount, in ${moneda}`,
      limites: (minimo: string, maximo: string) => `Between ${minimo} and ${maximo}.`,
      apoyar: (monto: string) => `Support with ${monto}`,
      conectar: "Connect Xaman",
      conectarPractica: "Use the practice wallet",
      conectando: "Connecting…",
      paraApoyar: "To support, connect your Xaman wallet on the Testnet.",
      deTestnet: "On the Testnet, you support with test XRP, which has no value.",
      dePractica: "There's no connection to Xaman yet, so this is a practice run: nothing is sent on-chain.",
      sinCuenta: "The project account isn't set up yet, so on-chain support isn't available for now.",
      sinForma: "This network doesn't have a way to support yet.",
      guia: "No wallet? Here's how to create a test one",
    },
    problemas: {
      vacio: "Enter an amount.",
      formato: "Enter the amount using numbers only, for example 2.5.",
      minimo: (minimo: string) => `The smallest amount is ${minimo}.`,
      maximo: (maximo: string) => `The largest amount is ${maximo}.`,
    },
    firma: {
      preparando: "Preparing the signature request…",
      conPractica: "Signing with the practice wallet…",
      enviada: "We sent the request to Xaman on your phone. You can also open it from here.",
      abre: "Open Xaman to review and sign your support.",
      abrir: "Open Xaman to sign",
      qr: "QR code for the signature request",
      qrPie: "On a computer: scan it with Xaman.",
      esperando: "Waiting for your signature",
      cancelada: "Signature canceled. Nothing was sent.",
      fallo: "The support payment couldn't be signed.",
      sinFirma: "This wallet can't sign a support payment yet.",
    },
    gracias: {
      titulo: "Thank you for your support!",
      sello: "Thank you",
      enviado: (monto: string) => `Your support of ${monto} was signed and sent to the project account.`,
      dePractica: (monto: string) => `That was a practice run for ${monto}: nothing was sent on-chain.`,
      ver: "See the transaction on the Testnet",
      otraVez: "Support again",
      volver: "See the rankings",
    },
    saber: {
      titulo: "What you should know",
      puntos: [
        {
          titulo: "It's voluntary",
          texto:
            "Supporting doesn't give you votes, places, or perks in any ranking. Your vote counts the same "
            + "whether you support or not.",
        },
        {
          titulo: "It's out in the open",
          texto: "Every support payment is public on XRPL and goes to the project account. Anyone can see it.",
        },
        {
          titulo: "Check before you sign",
          texto: "An on-chain payment can't be undone. Take a good look at the amount in your wallet.",
        },
        {
          titulo: "For now, it's a test",
          texto: "We're on the Testnet: the XRP here isn't worth any money, and nobody receives real money.",
        },
      ],
    },
    otras: {
      titulo: "Other ways to support",
      texto:
        "Today, support goes through XRP on the Testnet. Later we want to add other cryptocurrencies and "
        + "other payment methods.",
      sinPagar:
        "You can also support without paying a thing: vote, propose rankings in the Jury Room, and share your "
        + "favorites.",
      votar: "Go vote",
      foro: "Go to the Jury Room",
    },
  },

  /** El formulario de contacto y su bandeja (docs/CONTACTO.md). */
  medicion: {
    aviso: {
      region: "Your choice about measurement",
      titulo: "Help us improve the alpha?",
      texto: "If you say yes, we count which pages you open and when you vote or share. No IP address, no outside services, and we delete it after 90 days.",
      si: "Yes, count my visits",
      no: "No thanks",
      mas: "What we count",
    },
    eleccion: {
      titulo: "Your measurement choice",
      si: "You said yes. We count your visits with a random code that only this browser knows.",
      no: "You said no. We count nothing from this browser.",
      nada: "You haven't chosen yet. We count nothing until you say yes.",
      bloqueado: "Your browser asks sites not to track you, so we don't ask and we count nothing.",
      activar: "Count my visits",
      retirar: "Stop and delete my data",
      borrando: "Deleting…",
      borrado: "Done. We stopped counting and deleted what this browser sent.",
      sinBorrar: "We stopped counting, but couldn't delete what was already sent. Try again later, or write to us from Contact.",
    },
  },
  alpha: {
    titulo: "Welcome to the voteRanking alpha",
    descripcion: "You're invited to try voteRanking before it opens to everyone.",
    entrada: "Thanks for coming! You're one of a few fans trying voteRanking before anyone else. Everything runs on the XRPL Testnet: your votes are real records, but the XRP is test money with no value.",
    probarTitulo: "What to try",
    probar: [
      "Pick a ranking you care about and give your free vote. You can move it later.",
      "Get test XRP for your wallet and add a paid vote. Each one costs a bit more than the last.",
      "Leave a comment on a ranking, or start a topic in the Jury Room.",
      "Share a ranking you like with a friend.",
    ],
    avisarTitulo: "Tell us what breaks",
    avisar: "If something fails, confuses you or feels slow, write to us from {contacto:Contact} and choose “Something isn't working.” You'll get a reference number on screen.",
    medirTitulo: "Can we count your visits?",
    medir: "It shows us what works and what doesn't. You decide, and you can change your mind any time on the {privacidad:privacy page}.",
    empezar: "Go to the rankings",
    guia: "Set up a wallet first",
  },
  contacto: {
    pagina: {
      titulo: "Contact",
      descripcion:
        "Write to the voteRanking team about your data, taking content down, press, or a problem "
        + "with the site. When you send it, you get a reference number.",
      entrada: "For matters that need the team. A real person reads your message.",
      sinWallet: "No wallet or account needed.",
    },
    antes: {
      titulo: "Before you write",
      foro: "Ideas, opinions, and new rankings go in {enlace:the Jury Room}.",
      seguridad: "Security flaws are reported privately: {enlace:how to report one}.",
    },
    formulario: {
      titulo: "Write to us",
      motivo: "What are you writing about?",
      motivos: {
        privacy: "My data",
        takedown: "Take content down",
        press: "Press and partnerships",
        support: "Something isn't working",
        other: "Something else",
      },
      ayudas: {
        privacy: "To ask for access to, correction of, or deletion of the data about you that voteRanking keeps off-chain.",
        takedown: "To ask for something to be removed from the site: over copyright, a trademark, or privacy.",
        press: "For interviews, stories, and partnership proposals.",
        support: "To tell us about something that's broken on the site.",
        other: "For anything that doesn't fit the other topics.",
      },
      nombre: "Your name",
      correo: "Your email",
      correoAyuda: "Only to reply to you. It isn't published.",
      contenido: "Which content?",
      contenidoAyuda:
        "Its link, or the name of the ranking and the candidate. If you hold the rights, say in the message which work is yours.",
      mensaje: "Your message",
      faltan: (n: number) => `Tell us a little more: ${cuenta(n, "more character", "more characters")} to go.`,
      suficiente: "That's enough. You can add more detail if you like.",
      confirmo: "I confirm that what I'm writing is true and that this is a real matter.",
      trampa: "Leave this field empty",
      guardamos:
        "We keep what you write here and the date, so we can help you. No trackers and no third-party services.",
      enviar: "Send message",
      enviando: "Sending",
      cerrado: "The form opens once its server is up and running. Try again later.",
      bandeja: "Open the contact inbox",
    },
    recibo: {
      sello: "Received",
      titulo: "We got your message",
      folio: "Your reference number",
      copiar: "Copy number",
      copiado: "Number copied",
      recibidoEl: (fecha: string) => `Received on ${fecha}.`,
      guarda: "Keep this number: it identifies your message if you write to us again.",
      sigue:
        "A person on the team will read it. voteRanking is a small project: we reply as soon as we can, "
        + "with no guaranteed timeframe.",
      respuesta: (correo: string) => `If we need to reply, we'll write to ${correo}.`,
      otro: "Write another message",
      volver: "Back to the home page",
    },
    errores: {
      error: "The message couldn't be sent. Try again.",
      offline: "No connection. Check your internet and try again.",
      no_server: "The server isn't responding right now. Try again in a moment.",
      bad_data: "Check what you entered: something isn't in the expected format.",
      bad_origin: "The message can only be sent from voteRanking.",
      bridge_only: "The server didn't accept the message. Try again in a few minutes.",
      bad_ticket: "The form expired. We've renewed it: send it again.",
      too_fast: "That was quick. Check your message and send it in a few seconds.",
      trap: "We couldn't receive the message. Reload the page and try again.",
      bad_reason: "Choose what you're writing about.",
      bad_name: "Write your name, 2 to 80 characters.",
      bad_email: "That doesn't look like an email address. Check it.",
      bad_content: "Say which content you want taken down: its link, or the ranking and the candidate.",
      too_short: "Tell us a little more: the message needs more detail.",
      too_long: "The message is too long: the maximum is 4,000 characters.",
      not_confirmed: "Check the box to confirm that your message is true.",
      duplicate: "We already received that message. There's no need to send it again.",
      rate_limited: "You've reached the daily message limit. Come back tomorrow.",
      contact_full: "Too many messages arrived today. Try again tomorrow.",
      busy: "We couldn't give you a reference number. Try again in a moment.",
    },
    bandeja: {
      tituloDePagina: "Contact inbox",
      titulo: "Contact inbox",
      entrada: "The messages that arrive through the contact form. Only the admin sees them.",
      soloAdmin: "This inbox is only for the site's admin.",
      filtros: { new: "New", attended: "Handled", discarded: "Discarded", all: "All" },
      estados: { new: "New", attended: "Handled", discarded: "Discarded" },
      acciones: { attended: "Mark as handled", discarded: "Discard", new: "Back to new" },
      vacia: "There are no messages here.",
      contenido: "Content in question",
      idioma: "Page language",
      responder: "Reply by email",
      mas: "See older ones",
      fallo: "The inbox couldn't be loaded.",
    },
  },

  /** El reporte de un toque (docs/REPORTE_RAPIDO.md): el botón solo cambia de palabra. */
  reporte: {
    boton: "Report",
    enviado: "Sent",
    /** Para el lector de pantalla: qué se reporta, cuando no es un candidato con nombre. */
    esteRanking: "this ranking",
    /** El reporte del foro que pide un motivo, para que no se confunda con el de un toque. */
    conMotivo: "Report with a reason",
    contacto: "Need an answer? {contacto:Write to us}.",
  },

  /** Comments on each ranking (docs/COMENTARIOS.md). They live in the forum and are moderated the same way. */
  comentarios: {
    titulo: "Comments",
    entrada: "What fans are saying about this ranking. Be kind: the team moderates.",
    vacia: "No comments yet. The first one can be yours.",
    cuenta: (n: number) => `${numero(n)} ${n === 1 ? "comment" : "comments"}`,
    campo: "Your comment",
    /** Debajo del campo. */
    ayuda: (maximo: number) => `Up to ${numero(maximo)} characters. It goes live right away and anyone can read it.`,
    quedan: (n: number) => (n < 0 ? `${numero(Math.abs(n))} too many` : `${numero(n)} left`),
    publicar: "Comment",
    publicando: "Posting…",
    publicado: "Comment posted.",
    cerrados: "The team closed comments on this ranking for now. What's already here stays.",
    ocultos: "The team hid the comments on this ranking while they review them.",
    despedida: "This ranking said goodbye, so it doesn't take comments anymore.",
    anteriores: "See older comments",
    cargando: "Loading comments…",
    compartir: "Share",
    /** Para el lector de pantalla: el botón dice "Compartir" y esto dice qué. */
    compartirQue: "this comment",
    enlace: "Link to this comment",
    moderar: "Moderate the whole section",
    /** El texto que viaja con el enlace del comentario. */
    textoCompartido: (titulo: string) => `A comment on "${titulo}" on voteRanking.`,
    /** El encabezado de la hoja de compartir. */
    sobre: (titulo: string) => `Comment on ${titulo}`,
    /** La página propia de cada comentario y su imagen de 1200 × 630. */
    pagina: {
      tituloDeRespaldo: "Comment",
      titulo: (titulo: string) => `A comment on ${titulo}`,
      dijo: "A fan said",
      ver: "See the ranking and comment",
      imagen: "The image to share: {descargar:download it}.",
      alt: (titulo: string) => `Card with a comment on ${titulo}`,
      pie: "Comment and vote on voteRanking",
      noExiste: "Not found",
    },
  },
  historico: {
    titulo: "The Archive",
    enlace: "The Archive",
    descripcion: "How every season of every ranking ended: the final order, the votes, and the fans.",
    entrada: "How every season of every ranking ended, plus the rankings that already said goodbye.",
    vacio: {
      titulo: "No season has ended yet",
      cierra: (n: number) => `Season ${n} closes on {fecha}.`,
      guarda: "That day, each ranking leaves its final order here, with its votes and how many fans took part.",
      votar: "Meanwhile, {rankings:vote in the rankings}: what you pick counts toward that result.",
    },
    enCurso: (n: number, rankings: number, total: number) =>
      `Season ${n} in progress: ${cuenta(rankings, "ranking", "rankings")} and ${votos(total)} so far.`,
    temporadas: "Season",
    temporada: (n: number) => `Season ${n}`,
    tema: "Topic",
    todosLosTemas: "All topics",
    filtrar: "Filter",
    vida: "Every finished season of {ranking}.",
    verTodo: "See the whole Archive",
    cuantos: (n: number) => cuenta(n, "final result", "final results"),
    nada: "There are no finished seasons here.",
    primero: "First place",
    empate: "Tied for first place",
    sinVotos: "Nobody voted this season.",
    fans: (n: number) => cuenta(n, "fan", "fans"),
    orden: (n: number) => `Final order (${numero(n)})`,
    tabla: (titulo: string, n: number) => `Final order of ${titulo}, season ${n}`,
    verComoTermino: "See how it moved",
    susTemporadas: "All its seasons",
    huella: "Fingerprint",
    notaHuella: "When a season closes, its result is saved with a fingerprint anyone can recalculate by reading the chain.",
    guardado: "Result saved from before the test network restarted. Its votes are no longer on the chain, so the fingerprint can't be checked there.",
    paginas: "Result pages",
    siguientes: "Next",
    anteriores: "Previous",
    archivados: {
      titulo: "Archived rankings",
      entrada: "They don't take votes anymore, but their history stays open.",
      ninguno: "No ranking has said goodbye yet.",
      desde: "Said goodbye on {fecha}",
      lider: "All-time leader: {nombre}",
      sinVotos: "Said goodbye with no votes",
    },
    deEsteRanking: "This ranking in The Archive",
    yaNoSeVota: "This ranking said goodbye and doesn't take votes anymore. {pasadas:See how each season ended}.",
  },

  teatro: {
    ceja: "The closest contest of the week",
    cejaCalma: "How this week's contest stands",
    cejaEjemplo: "A sample contest to show the stage",
    notaEjemplo: "Example with made-up votes: the real contests of the week show up here once fans vote.",
    conSonido: "Play with sound",
    titulo: (a: string, b: string) => `${a} vs. ${b}`,
    donde: "in {r}",
    lidera: (a: string, n: number) => `${a} leads by ${votos(n)}.`,
    cambios: (n: number, d: number) => `They traded places ${n === 1 ? "once" : n === 2 ? "twice" : `${numero(n)} times`} in ${d === 7 ? "a week" : dias(d)}.`,
    sinCambios: (d: number) => `First place didn't change hands in ${d === 7 ? "a week" : dias(d)}.`,
    llamado: "Your vote can decide it.",
    calma: "It's a calm week: no party this time, but your vote can change that.",
    entreFrases: " ",
    votarPor: (x: string) => `Vote for ${x}`,
    verRanking: "See the full ranking",
    datoDiferencia: (n: number) => (n === 1 ? "vote apart" : "votes apart"),
    datoCambios: (n: number) => (n === 1 ? "lead change" : "lead changes"),
    datoVotos: (d: number) => `votes in ${dias(d)}`,
    saltar: "Skip",
    otra: "Watch again",
    verFuncion: "Watch the show",
    fiesta: "Adjust the party",
    calidades: { completa: "Full", ligera: "Light", quieta: "Still" },
    notas: {
      completa: "Full: the whole show, with lights, sparks and a resting scene that breathes.",
      ligera: "Light: half the time, few sparks, no spotlights or flash.",
      quieta: "Still: just the result, no motion. The show plays if you ask for it.",
    },
    menosMovimiento: "Your device asks for reduced motion.",
    enPausa: "The site's animations are paused.",
    lienzo: { hoy: "Today", hace: (d: number) => (d === 7 ? "A week ago" : `${dias(d)} ago`) },
  },
  /** Lo que se ve en cada dibujo propio, para quien no lo ve (lib/imagenes.ts). */
  teatroPrueba: {
    titulo: "The theater, as a test",
    entrada: "This is how the home page theater looks with a made-up contest, so you can see it before there are real votes. The names and votes are not real, and the buttons here don’t vote.",
    verComo: "View as",
    fiesta: "Close race",
    calma: "Calm week",
  },
  /** La página de prueba de las fiestas (/parties, components/Fiestas.tsx). */
  fiestasPrueba: {
    titulo: "The parties, as a test",
    entrada: "Every party on the site, so you can see each one before its moment comes. Nothing here votes, and the vote counts are examples.",
    pausa: "Animations are paused in this browser: the milestone parties show a still frame, and the others don’t play. The animations button is in the header.",
    sonido: "Sound is off. Turn it on with the button in the header.",
    voto: {
      titulo: "When you vote",
      entrada: "These play over the whole page. A tap or the Escape key ends them.",
      nombres: {
        firma: "Vote signed",
        gratis: "Free vote confirmed",
        pagado: "Paid vote confirmed",
        maximo: "The biggest paid vote",
        apoyo: "Thanks for your support",
        despedida: "A topic says goodbye",
        cierre: "The season closes",
      },
    },
    hitos: {
      titulo: "The seven milestone parties",
      entrada: "From the smallest to the biggest, for when a ranking gathers a lot of votes.",
      nombres: {
        primeraGuirnalda: "First garland",
        redoble: "Drumroll",
        farolesYCohetes: "Lanterns and rockets",
        saleLaMarimba: "Here comes the marimba",
        feria: "The fair",
        verbenaMayor: "The grand street party",
        granPinata: "The great piñata",
      },
      ver: "Play",
      detener: "Stop",
      ejemplo: (n: number) => `Example: ${votos(n)}`,
      /** El rótulo pintado en el cartel, bajo el número. */
      rotulo: "votes",
    },
    cuenta: {
      titulo: "The countdown",
      entrada: "This is how it changes as the close gets near. The dates here are made up; the real one is on the home page and in every ranking.",
      lejos: "69 days out",
      semana: "The last week",
      dia: "The last day",
      final: "See the last 15 seconds",
    },
    teatro: {
      titulo: "The theater piñata",
      texto: "The home page party has its own page: {teatro:the theater}.",
    },
  },
  /** La página de prueba de las animaciones (/animations, lib/escenas). */
  escenasPrueba: {
    titulo: "The animations, as a test",
    entrada: "Seven original scenes for the site’s big moments, drawn in the colors of the street fair. The candidates are sample trees and the votes are not real.",
    pausa: "Animations are paused in this browser, so each scene shows its final frame. Its button plays it once.",
    ver: "Play",
    verDeNuevo: "Play again",
    detener: "Stop",
    escenas: {
      telon: { titulo: "The show begins", texto: "The opening: spotlights and bunting, the logo grows column by column, the gems come out, the name drops in and fireworks burst." },
      voto: { titulo: "Vote counted", texto: "The ballot folds into a diamond, flies to its candidate’s column, the column grows and the stamp lands." },
      "voto-pagado": { titulo: "Power vote", texto: "The same with a paid vote: coins arrive and the column grows more." },
      relevo: { titulo: "New leader", texto: "Second place catches up and passes first, and the diamond jumps to the new top." },
      podio: { titulo: "On the podium", texto: "Third place drops off the podium and a new candidate climbs up in a burst of paper." },
      nuevo: { titulo: "New candidate", texto: "A paper lantern comes down, opens into segments and reveals the candidate’s card with zero votes." },
      carrera: { titulo: "The week’s race", texto: "A week of votes as bars that pass each other, ending with the podium and an invitation to vote." },
    },
    lienzo: {
      nuevoPrimero: "NEW No. 1!",
      entraPodio: "ON THE PODIUM!",
      votoListo: "Vote counted!",
      votoPagado: "Power vote!",
      votos: "votes",
      nuevoCandidato: "NEW CANDIDATE",
      llega: "joins the ranking",
      carrera: "Most majestic tree",
      carreraSub: "Fans set the order",
      vota: "Cast your vote",
      lema: SITIO.lema,
    },
    nombres: {
      ceiba: "Ceiba",
      baobab: "Baobab",
      sequoia: "Sequoia",
      jacaranda: "Jacaranda",
      "montezuma-cypress": "Ahuehuete",
      oak: "Oak",
      "weeping-willow": "Weeping willow",
      "olive-tree": "Olive tree",
    },
  },
  dibujos: {
    "mercury-planet": "Mercury, gray and covered in craters, among the stars.",
    venus: "Venus, golden, wrapped in bands of clouds.",
    earth: "Earth, blue with green continents and clouds, with the Moon beside it.",
    mars: "Mars, red, with its white ice cap and its two small moons.",
    jupiter: "Jupiter, striped in orange and cream, with its great pink spot.",
    saturn: "Saturn, golden, circled by its rings.",
    uranus: "Uranus, aqua green, with its thin ring standing almost upright.",
    neptune: "Neptune, deep blue, with a dark spot and wispy clouds.",
    pluto: "Pluto, sand-colored, with a pale heart-shaped region.",
    octopus: "A pink octopus with eight curly arms, among bubbles.",
    "monarch-butterfly": "A monarch butterfly with orange wings, dark veins, and a border of white dots.",
    axolotl: "A smiling pink axolotl, with feathery gills on each side.",
    "blue-whale": "A blue whale swimming over the waves and blowing its spout.",
    hummingbird: "A green hummingbird with a pink throat, its beak pointed at a yellow flower.",
    sunflower: "A sunflower with yellow petals and a brown center full of seeds.",
    dahlia: "A pink dahlia with many layers of petals.",
    "lotus-flower": "A pink lotus flower open on its leaf, on the water.",
    watermelon: "Half a watermelon with its seeds and a slice beside it.",
    strawberry: "A red strawberry with pale seeds and green leaves.",
    avocado: "Half an avocado with its pit.",
    tardigrade: "A plump lilac tardigrade with eight stubby legs and tiny claws, walking on a leaf of moss.",
    jaguar: "A jaguar's face seen from the front, golden with dark rosettes and green eyes, among jungle leaves.",
    raven: "A raven perched on a branch against a full moon, with a twig in its beak.",
    elephant: "An elephant and her calf walking across the savanna at sunset.",
    "golden-eagle": "A golden eagle with its wings spread wide over snowy mountains.",
    rose: "An open red rose with its stem, leaves and thorns.",
    orchid: "A lilac orchid with a pink and yellow lip, clinging to a branch.",
    poinsettia: "A poinsettia with red star-shaped leaves and tiny yellow flowers in the center.",
    mango: "A whole mango blushing red and another cut into yellow cubes.",
    banana: "A whole banana and another one half peeled.",
    pineapple: "A whole pineapple with its green crown and two golden rings.",
    guava: "A whole green guava and another split open, pink inside with seeds.",
    pitaya: "A whole pink pitaya with green scales and another split open, red inside with black seeds.",
    "montezuma-cypress": "A Montezuma cypress with an enormous trunk and a dense crown, under the moon.",
    sequoia: "A towering sequoia with a red trunk beside much smaller trees.",
    baobab: "A thick-trunked baobab with short branches against the setting sun.",
    jacaranda: "A jacaranda in bloom, with lilac petals on the ground.",
    oak: "A broad-crowned oak with acorns, against a turquoise sky.",
    "weeping-willow": "A weeping willow with long branches hanging over the water, under the moon.",
    "olive-tree": "An old olive tree with a twisted trunk and silvery leaves.",
    orion: "A star map of Orion: a reddish star at one shoulder, a bluish star at one foot and three stars in a row for his belt.",
    "big-dipper": "A star map of the Big Dipper: seven stars joined in the shape of a ladle.",
    cassiopeia: "A star map of Cassiopeia: five bright stars joined in the shape of a W.",
    scorpius: "A star map of Scorpius: claws at the top, a big red star at its heart and a long tail curling into a stinger.",
    "southern-cross": "A star map of the Southern Cross: four bright stars in the shape of a cross and a fainter fifth one.",
    pleiades: "The Pleiades: a tight cluster of blue-white stars wrapped in a soft blue haze.",
    "milky-way": "The bright band of the Milky Way crossing the night sky above a dark hill with a cactus.",
    hydrogen: "The hydrogen square of the periodic table, marked H, beside a shining star.",
    helium: "The helium square of the periodic table, marked He, beside a pink balloon floating up.",
    carbon: "The carbon square of the periodic table, marked C, with a pencil and a cut diamond.",
    oxygen: "The oxygen square of the periodic table, marked O, with a flame and air bubbles.",
    iron: "The iron square of the periodic table, marked Fe, with an anvil, a hammer and sparks.",
    gold: "The gold square of the periodic table, marked Au, with a shining gold nugget.",
    silver: "The silver square of the periodic table, marked Ag, with an old hand mirror.",
    "mercury-element": "The mercury square of the periodic table, marked Hg, with round drops of liquid metal.",
    silicon: "The silicon square of the periodic table, marked Si, with a pile of sand and a chip.",
    uranium: "The uranium square of the periodic table, marked U, with a rock that glows faintly green.",
    blue: "A splash of bright blue paint on cream paper, with a paintbrush dipped in blue.",
    red: "A splash of red paint on cream paper, with a paintbrush dipped in red.",
    green: "A splash of green paint on cream paper, with a paintbrush dipped in green.",
    yellow: "A splash of yellow paint on cream paper, with a paintbrush dipped in yellow.",
    purple: "A splash of purple paint on cream paper, with a paintbrush dipped in purple.",
    orange: "A splash of orange paint on cream paper, with a paintbrush dipped in orange.",
    "mexican-pink": "A splash of Mexican pink paint on cream paper, with a paintbrush dipped in Mexican pink.",
    black: "A splash of black paint on cream paper, with a paintbrush dipped in black.",
    circle: "A circle drawn with a clean turquoise line on graph paper, with its center and radius marked.",
    triangle: "An equilateral triangle drawn with clean golden lines on graph paper.",
    square: "A square drawn with clean pink lines on graph paper, with its right angle marked.",
    hexagon: "A golden hexagon outlined in white at the center of a honeycomb.",
    spiral: "A spiral drawn with one clean lilac line on graph paper.",
    sphere: "A sky-blue sphere with a soft highlight, clean outline and shadow on graph paper.",
    fractal: "A green fern-shaped fractal whose branches repeat in smaller and smaller branches.",
    zero: "A large golden 0 beside an empty woven basket.",
    pi: "A large π beside a circle with its diameter marked.",
    "number-e": "A large letter e beside a curve that rises faster and faster.",
    "golden-ratio": "A large φ beside a golden rectangle divided into squares with a spiral running through them.",
    seven: "A large 7 beside a rainbow of seven bands resting on two clouds.",
    infinity: "A large ∞ above a road that disappears into the horizon at sunset.",
    "imaginary-unit": "A large letter i beside a plane where an arrow turns a quarter turn.",
    one: "A large 1 beside a single smooth stone.",
    "rain-on-the-roof": "A little house in the rain, with sound waves rising from its roof.",
    "ocean-waves": "A wave curling and breaking on the shore, with sound waves drawn beside it.",
    "babys-laugh": "A baby laughing with closed happy eyes and rosy cheeks, with sound waves on both sides.",
    "crackling-fire": "A campfire at night with sparks flying up and sound waves on both sides.",
    "birds-at-dawn": "Two little birds singing on a branch in front of the rising sun, with sound waves.",
    silence: "A calm lake at dawn with the sun's reflection and a single flat sound wave.",
    "wind-in-the-trees": "Two trees bending in the wind, with swirling gusts and sound waves among the leaves.",
    "distant-bells": "A small bell tower far away in a green valley, with sound waves arriving gently.",
    spring: "A field of freshly opened flowers under a tree covered in pink blossoms.",
    summer: "A beach with a high bright sun, a red and white umbrella and a ball on the sand.",
    autumn: "A path between orange and red trees, covered in golden and reddish leaves.",
    winter: "A snowy night landscape with a little house whose window glows warm yellow.",
    "rainy-season": "A very green field under dark clouds and steady rain, with puddles.",
    monday: "A calendar page with the first day of the week marked, beside a red alarm clock.",
    tuesday: "A calendar page with the second day of the week marked, beside a to-do list half crossed out.",
    wednesday: "A calendar page with the middle day of the week marked, beside a hill with a flag at the top.",
    thursday: "A calendar page with the fourth day of the week marked, beside a steaming cup and a clock.",
    friday: "A calendar page with the fifth day of the week marked, beside colorful streamers and confetti.",
    saturday: "A calendar page with the sixth day of the week marked, beside a ball and a bicycle.",
    sunday: "A calendar page with the last day of the week marked, beside a table set for breakfast.",
    dragon: "A red dragon with its wings open, standing on a hill under the moon.",
    phoenix: "A bird of fire with flaming wings spread wide, rising from a nest of ashes.",
    kraken: "Huge purple tentacles rising from the sea around a small sailing ship.",
    minotaur: "A small figure with a human body and a bull's head at the center of a round labyrinth.",
    griffin: "A griffin in profile, with a lion's body and an eagle's head and raised wings.",
    siren: "A siren with a turquoise fish tail sitting on a rock at sunset, with a ship in the distance.",
    unicorn: "A white unicorn with a golden horn and lilac mane in a forest clearing full of flowers.",
    "great-pyramid-of-giza": "The Great Pyramid at sunset, with two smaller pyramids behind it and a small caravan crossing the sand.",
    "hanging-gardens-of-babylon": "Stone terraces stacked like a staircase, covered in hanging vines and flowers, with palm trees on top and a waterfall at the side.",
    "colossus-of-rhodes": "A giant bronze figure standing with legs apart over a harbor entrance while a small ship sails beneath it.",
    "lighthouse-of-alexandria": "A tall three-level stone lighthouse with a fire on top sending beams of light over the night sea.",
    "temple-of-artemis": "A white marble Greek temple with a row of columns and a triangular pediment, between two cypress trees.",
    "statue-of-zeus": "A huge seated figure of gold and ivory on a throne, holding a scepter, inside a temple.",
    "mausoleum-at-halicarnassus": "A tall tomb with a stone base, a ring of columns and a stepped roof crowned by a bronze chariot.",
    mole: "A plate of dark mole with sesame seeds and red rice, seen from above.",
    "tacos-al-pastor": "Three tacos al pastor with pineapple, onion and cilantro, with lime halves, seen from above.",
    pozole: "A clay bowl of red pozole with hominy, lettuce, radish and oregano, seen from above.",
    "chiles-en-nogada": "A green chile covered in white walnut sauce with red pomegranate seeds and parsley, seen from above.",
    tamales: "Three tamales opened on their corn husks, with red and green fillings, seen from above.",
    paella: "A paella in its wide pan with shrimp, mussels, peas and lemon, seen from above.",
    ramen: "A bowl of ramen with noodles, halved eggs, sliced pork, scallions and seaweed, with chopsticks, seen from above.",
    "neapolitan-pizza": "A Neapolitan pizza with a puffy charred crust, tomato, mozzarella and basil on a checkered cloth, seen from above.",
    ceviche: "A plate of ceviche with white fish, red onion, tomato and cilantro, with lime halves, seen from above.",
    couscous: "A large clay plate of couscous with carrot, zucchini and chickpeas arranged like a star, seen from above.",
    flan: "A golden flan with caramel dripping down its sides onto the plate.",
    churros: "Sugar-dusted churros on a plate beside a steaming cup of hot chocolate.",
    "rice-pudding": "A bowl of rice pudding sprinkled with cinnamon, with a cinnamon stick and raisins.",
    "tres-leches-cake": "A moist slice of tres leches cake with whipped cream and a strawberry, in a little pool of milk.",
    baklava: "Diamond-shaped pieces of golden layered baklava topped with green pistachio.",
    tiramisu: "A square serving of tiramisu with coffee and cream layers dusted with cocoa, with a spoon.",
    "ice-cream": "Three scoops of pink, mint and chocolate ice cream in a glass cup with a wafer and a cherry.",
    c: "A steel chisel resting on a half-carved block of granite with clean steps at the top.",
    "c-plus-plus": "A Gothic cathedral with towers from different eras, scaffolding on one tower and a crane still building.",
    lisp: "Five nesting dolls standing in a row from largest to smallest.",
    fortran: "A stack of punched cards beside a ruler and a weather map with isobars and a front.",
    cobol: "An old ledger open on a desk beside an office stamp and an ink pad.",
    assembly: "A circuit board seen through a magnifying glass while tweezers place a tiny chip.",
    ed: "An almost empty terminal window showing only a question mark and a cursor.",
    cvs: "An old wooden card catalog with one drawer pulled out, full of yellowed cards.",
    "final-final-v2-folder": "A computer screen crowded with folders that all look almost the same.",
    tabs: "Rows of colored code blocks whose indentation is marked by a single arrow per level.",
    "two-spaces": "Rows of colored code blocks with short indentation, two small dots per level.",
    "four-spaces": "Rows of colored code blocks with medium indentation, four small dots per level.",
    "eight-spaces": "Rows of colored code blocks with very wide indentation, eight small dots per level.",
    "off-by-one": "A little green monster counting with a raised hand of six fingers, under a row of five slots holding six balls, the last one rolling away.",
    "null-pointer": "A pale, almost see-through little monster pointing at an empty black hole in the floor.",
    "race-condition": "Two identical little monsters stuck side by side in the same narrow doorway.",
    "memory-leak": "A little monster shaped like a bucket with holes, dripping into a puddle.",
    heisenbug: "A blurry little monster fading into several faint copies under a magnifying glass.",
    "time-zones": "A little orange monster loaded with five clocks showing different times, half under a day sky and half under night.",
    "works-on-my-machine": "A smiling pink little monster hugging a single computer whose screen shows a green check mark.",
    "buffer-overflow": "A big lime little monster overflowing from a glass that is far too small.",
    "rubber-duck": "A person pointing at their screen while explaining it to a yellow rubber duck on the desk.",
    "print-everywhere": "A dark code screen crossed by a winding trail of small bright messages, like breadcrumbs.",
    debugger: "A person with a flashlight lighting up a paused program, where a small bug hides in one block.",
    "sleep-on-it": "A person asleep at night beside a switched-off computer, with a glowing light bulb above their head.",
    "read-the-code": "A gray-haired person calmly reading printed code, with a steaming mug beside them.",
    "ask-a-colleague": "Two people seen from behind looking at the same screen while one points at a highlighted line.",
    "rewrite-everything": "A huge blank page on a desk beside a wastebasket overflowing with crumpled paper.",
    coffee: "A steaming cup of coffee on a saucer beside a keyboard.",
    tea: "A cup of tea with the string and tag of its tea bag and a lemon slice, beside a keyboard.",
    mate: "A gourd of mate with its metal straw and a tall thermos beside a keyboard.",
    water: "A clear glass of water beside a keyboard.",
    horchata: "A tall glass of horchata with ice, ground cinnamon and a cinnamon stick, beside a keyboard.",
    "hot-chocolate": "A red mug of hot chocolate with thick froth, steaming beside a keyboard.",
    "energy-drink": "A plain open can with no brand on a desk at night, lit by a screen, beside a keyboard.",
    abacus: "An engraving-style wooden abacus with colored beads on five rods.",
    "jacquard-loom": "An engraving-style loom with a zigzag chain of punched cards and a patterned cloth coming out.",
    "analytical-engine": "An engraving-style machine of brass gears stacked in columns.",
    "turing-machine": "An engraving-style endless tape of cells with dots, and a red head reading one cell.",
    eniac: "An engraving-style room of panels full of glowing vacuum tubes, knobs and hanging cables.",
    transistor: "An engraving-style close-up of a small transistor with its three legs.",
    "slide-rule": "An engraving-style slide rule with its middle slide pulled out and a glass cursor with a red line.",
    "euclids-algorithm": "Two bars, one long and one short, where the long one is trimmed again and again until both are equal.",
    "sieve-of-eratosthenes": "A grid of squares where most are crossed out and the prime ones glow in color.",
    "binary-search": "A sorted row of dots split in half again and again until a single glowing dot remains.",
    quicksort: "Bars of different heights split around a golden pivot: short blue ones to the left, tall pink ones to the right.",
    "dijkstras-algorithm": "A map of dots and paths where the shortest route from green to pink lights up in gold.",
    "fast-fourier-transform": "A complex white wave splitting into three simple colored waves.",
    "gradient-descent": "A golden ball rolling step by step down a slope to the bottom of a valley.",
    array: "A row of colored boxes side by side, each with its place marked below.",
    "linked-list": "Separate colored boxes joined by arrows, each pointing to the next, the last one pointing to nothing.",
    "hash-table": "A key goes through a funnel with a gear and drops straight into one lit slot of a column.",
    "binary-tree": "A tree of boxes where each box branches into two.",
    graph: "Colored dots joined by lines in every direction.",
    stack: "Stacked colored boxes, with arrows showing that you go in and out only at the top.",
    heap: "A tree of boxes whose fill bars show values, with the fullest box at the top.",
    "legacy-code": "A speech bubble under a storm cloud holding a dusty old chest covered in cobwebs.",
    "deploy-on-friday": "A speech bubble under a storm cloud holding a calendar with the fifth day crossed out and a rocket taking off.",
    "small-change": "A speech bubble under a storm cloud where a tiny domino starts a row of ever bigger dominoes falling.",
    "got-five-minutes": "A speech bubble under a storm cloud holding a clock with a thin slice marked, wrapped in many extra spiraling laps.",
    "it-works-dont-touch-it": "A speech bubble under a storm cloud holding a wobbly stack of balanced stones and a do-not-touch hand sign.",
    "we-will-migrate": "A speech bubble under a storm cloud holding a pile of moving boxes and an arrow toward a new house.",
    "hash-function": "Long colored lines of text pour into a funnel and come out as a small golden fingerprint.",
    "digital-signature": "A message sealed with red wax by one key and checked with a green check mark by another.",
    "merkle-tree": "Eight small boxes at the bottom join two by two, level after level, into one shining root box at the top.",
    "elliptic-curve": "A smooth curve on a grid where a line through two pink points finds a third golden point.",
    "zero-knowledge-proof": "A ring-shaped cave with a secret door at the back; one person comes out on the side the watcher asked for.",
    multisignature: "A heavy wooden door with three colored locks and three matching keys.",
    "public-key-cryptography": "An open padlock travels to another person while its key stays in a safe at home.",
    "proof-of-work": "Four groups of puzzle pieces; the first one to finish proposes a golden block.",
    "proof-of-stake": "Four nodes drop coins into a glass urn under a golden block.",
    "validator-list-consensus": "Four nodes, each holding a checked list, all agreeing on one golden check mark in the center.",
    "byzantine-fault-tolerance": "Colored tents around a walled city send each other messages; two gray ones lie, and the rest still agree.",
    "proof-of-authority": "Three figures with name plates stand in a row and sign in turns, one pen passing to the next.",
    "directed-acyclic-graph": "A net of dots joined by arrows that always move forward and never turn back.",
    hodl: "A neon sign on a brick wall of two hands tightly gripping a coin.",
    gm: "A neon sign on a brick wall of a rising sun and a steaming cup.",
    wagmi: "A neon sign on a brick wall of five people holding hands.",
    "not-your-keys": "A neon sign on a brick wall of a key joined to a coin.",
    wen: "A neon sign on a brick wall of an hourglass beside a huge question mark.",
    "few-understand": "A single glowing neon figure among many dark, unlit figures on a brick wall.",
    "to-the-moon": "A neon sign on a brick wall of a rocket flying toward the moon.",
    "lost-recovery-phrase": "A person searching a chest of drawers pulled wide open, with loose papers all over the floor.",
    "wrong-address": "A parcel flying past a green mailbox straight toward the wrong red one.",
    "forgotten-destination-tag": "A parcel with a blank label in front of a building with many identical doors.",
    "fake-site-signature": "Two identical doors; a mask peeks out from behind the second one.",
    "paying-more-in-fees": "A huge truck carrying a single tiny coin.",
    "key-in-a-screenshot": "A phone gallery of everyday photos where one picture, outlined in red, shows a key.",
  },
};
