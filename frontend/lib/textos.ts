// Los textos y títulos de la portada, en un solo lugar.
// Definitivos para la alpha (14 de diciembre de 2026), a revisión de Juan.
// Sin React y sin dependencias: se prueban con `npm test` (textos.test.ts).
//
// La voz: de fiesta y de tú, con frases cortas y palabras de todos los días.
// Cada texto dice una sola cosa. Un botón dice lo que pasa al tocarlo.
// Ningún texto propio usa una marca registrada de otros (ver MARCAS_AJENAS).

const numero = (n: number) => n.toLocaleString("es-MX");
const votos = (n: number) => `${numero(n)} ${n === 1 ? "voto" : "votos"}`;

/** Marcas de otros que los textos propios del sitio no usan. La prueba lo vigila. */
export const MARCAS_AJENAS = ["Óscar", "Oscar", "Oscars", "Grammy", "Emmy", "Nobel"];

/** Lo que el sitio dice de sí mismo: pestaña del navegador, buscadores y redes. */
export const SITIO = {
  nombre: "voteRanking",
  lema: "La premiación que nunca termina",
  descripcion:
    "Rankings votados por sus fans: públicos, abiertos y para siempre. "
    + "Elige el orden de lo que amas; cada voto queda escrito en XRPL.",
};

/** La cabecera: enlaces principales, en el orden en que se muestran. */
export const NAVEGACION = [
  { href: "/#tendencias", texto: "Tendencias" },
  { href: "/#rankings", texto: "Rankings" },
  { href: "/red", texto: "La red" },
  { href: "/buscar", texto: "Buscar" },
  { href: "/foro", texto: "Foro" },
  { href: "/guia/wallet", texto: "Guía de wallet" },
];

/**
 * El aviso de temporada. `dias` son los días que faltan para el cierre
 * (0 = cierra hoy) y `cierre` es el último día, ya escrito ("28 feb 2027").
 */
export function avisoDeTemporada(temporada: number, cierre: string, dias: number): string {
  if (dias <= 0) return `La temporada ${temporada} cierra hoy. Es el último día para votar.`;
  const falta = dias === 1 ? "Queda 1 día" : `Quedan ${numero(dias)} días`;
  return `Temporada ${temporada} en marcha, hasta el ${cierre}. ${falta} para votar.`;
}

export const PORTADA = {
  inicio: {
    titulo: SITIO.lema,
    entrada:
      "Aquí el jurado eres tú. Vota el orden de lo que amas: cada voto queda escrito en la cadena, "
      + "a la vista de todos. Para explorar no necesitas wallet; solo para votar.",
  },

  granRanking: {
    /** Solo si el lector no manda el título del ranking general. */
    tituloDeRespaldo: "El gran ranking",
    resumen:
      "Cada tema de esta lista es un ranking completo. Vota por el que más te importa: "
      + "el que termine arriba gana la temporada.",
    total: (n: number, temporada: number | null | undefined) =>
      temporada ? `${votos(n)} en la temporada ${temporada}` : votos(n),
    /** Antes del nombre del líder y del enlace al ranking del tema. */
    lider: { antes: "Va primero", en: "en" },
    sinVotos: "Aún sin votos en",
  },

  despedida: {
    titulo: "Despedidas",
    resumen: "Estos temas dejaron el gran ranking. Gracias por cada voto.",
    /** En la fila de un tema que se va: lo que falta, con las dos medidas más grandes. */
    cuentaAtras: (dias: number, horas: number, minutos: number, segundos: number) => {
      const partes = [
        [dias, "día", "días"], [horas, "hora", "horas"], [minutos, "minuto", "minutos"], [segundos, "segundo", "segundos"],
      ] as const;
      const desde = partes.findIndex(([n]) => n > 0);
      if (desde < 0) return "Se despide ahora";
      const dichas = partes.slice(desde, desde + 2).filter(([n]) => n > 0)
        .map(([n, uno, varios]) => `${numero(n)} ${n === 1 ? uno : varios}`);
      return `Se despide en ${dichas.join(" y ")}`;
    },
    /** Para quien llega a la fila: por qué tiene cuenta atrás. */
    porQue: "Todos sus rankings se archivaron. Todavía puedes votarlo.",
    adios: (nombre: string) => `Hasta pronto, ${nombre}`,
    cierre: (lugar: number | null, n: number) =>
      lugar ? `Se fue en el ${lugar}º lugar, con ${votos(n)}.` : `Se fue con ${votos(n)}.`,
    /** Lo que oye quien usa lector de pantalla cuando empieza la fiesta de despedida. */
    aviso: (nombres: string[]) =>
      nombres.length === 1
        ? `${nombres[0]} se despidió del gran ranking.`
        : `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)} se despidieron del gran ranking.`,
  },

  tendencias: {
    titulo: "Tendencias de la semana",
    resumen:
      "Los rankings con más movimiento. Pesan más los votos recientes y cuántos fans distintos votaron.",
    vacio: "Todavía no hay tendencias: nadie ha votado esta semana. Elige un ranking y da el primer voto.",
    podio: "Podio actual",
    carrusel: {
      anterior: "Tendencia anterior",
      siguiente: "Tendencia siguiente",
      pausar: "Pausar",
      reanudar: "Reanudar",
      pausarCarrusel: "Pausar el carrusel",
      reanudarCarrusel: "Reanudar el carrusel",
      elegir: "Elegir tendencia",
      notaQuieta:
        "Tu sistema pide reducir movimiento, así que el carrusel no avanza solo. Usa las flechas o los puntos.",
      notaEnMarcha: (segundos: number) =>
        `Las tendencias más fuertes se quedan más tiempo en pantalla: esta, unos ${segundos} segundos. `
        + "El carrusel se detiene mientras el puntero o el teclado estén encima.",
    },
    conVotos: (recientes: number, fans: number) =>
      `${votos(recientes)} esta semana, de ${numero(fans)} ${fans === 1 ? "fan" : "fans"}`,
    sinVotos: (enTemporada: number) => `Sin votos esta semana; ${votos(enTemporada)} en la temporada`,
    subio: (nombre: string, desde: number, hasta: number) => `${nombre} subió del ${desde}º al ${hasta}º`,
  },

  rankings: {
    titulo: "Todos los rankings",
    /** Los votos vigentes de la temporada en curso y, si se conocen, los de siempre. */
    votos: (enTemporada: number, enTotal?: number) =>
      enTotal === undefined
        ? `${votos(enTemporada)} esta temporada`
        : `${votos(enTemporada)} esta temporada, ${numero(enTotal)} en total`,
    dimensiones: (ranking: string) => `Dimensiones de ${ranking}`,
    red: "Explorar la red completa",
  },

  pulso: {
    titulo: "El pulso de los votos",
    resumen: "Cada punto es un voto que sigue vigente. Hay una fila por ranking y un color por candidato.",
  },

  fiesta: {
    titulo: "Prueba la fiesta",
    texto:
      "Así se ve y así suena un voto confirmado. El sonido se apaga con el botón de la cabecera y, "
      + "si tu sistema pide reducir movimiento, no cae papel picado.",
    celebrar: "Celebrar un voto",
    celebrarFuerte: "Celebrar un voto fuerte",
    sonidosDeInterfaz: "Sonidos de la interfaz",
  },

  ejemplo:
    "Estos son datos de ejemplo. El lector de la cadena todavía no está conectado, "
    + "así que los votos que ves son inventados.",
};

/** Todos los textos fijos de la portada, para revisarlos de una vez en las pruebas. */
export function textosFijos(): string[] {
  const out: string[] = [];
  const walk = (value: unknown) => {
    if (typeof value === "string") out.push(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") Object.values(value).forEach(walk);
  };
  walk({ SITIO, NAVEGACION: NAVEGACION.map((n) => n.texto), PORTADA });
  return out;
}
