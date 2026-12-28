// Las direcciones de las páginas del sitio, sin idioma delante. Un solo lugar
// las arma: quien enlaza no escribe la dirección a mano.
//
// Un tema se nombra solo con su nombre corto, que es único en todo el sitio:
// la galaxia no va en la dirección, así que un tema puede mudarse de categoría
// o de galaxia sin romper ningún enlace (docs/GLOSARIO.md). Las direcciones
// de antes redirigen para siempre a estas (next.config.mjs).

const parte = (s: string) => encodeURIComponent(s);

/** La Sala del jurado. */
export const SALA = "/jury-room";
/** La página de los asistentes de IA (docs/AGENTES.md). */
export const AGENTES = "/agents";
/** El ancla del apartado de la ayuda sobre el ledger, y su dirección: para qué sirve saber leer un voto ahí. */
export const ANCLA_DEL_LEDGER = "read-the-ledger";
export const AYUDA_DEL_LEDGER = `/help#${ANCLA_DEL_LEDGER}-section`;
/** La cinta de todos los candidatos, The Grand Ribbon. */
export const GRAN_CINTA = "/grand-ribbon";

/** Trove, la página de cada quien, con sus cuatro pestañas: sus votos, sus misiones, sus trofeos y sus comentarios. */
export const TROVE = "/trove";
export const MISIONES = `${TROVE}/missions`;
export const TROFEOS = `${TROVE}/trophies`;
export const COMENTARIOS = `${TROVE}/comments`;

/** La página de un tema: "/topic/most-fascinating-planet". */
export const rutaDelTema = (topic: string) => `/topic/${parte(topic)}`;

/** El tema con la hoja de votar abierta y el candidato ya elegido (lib/votoPreparado.ts). No firma
 * nada: "/topic/most-fascinating-planet?vote=saturn". */
export const rutaDelVotoPreparado = (topic: string, candidate: string) => `${rutaDelTema(topic)}?vote=${parte(candidate)}`;

/** La página que se comparte después de votar: "/vote/most-fascinating-planet/saturn". */
export const rutaDelVoto = (topic: string, candidate: string) => `/vote/${parte(topic)}/${parte(candidate)}`;

/** La página propia de un comentario: "/topic/most-fascinating-planet/comment/12". */
export const rutaDeComentario = (topic: string, id: number) => `${rutaDelTema(topic)}/comment/${id}`;

/** Un hilo de la Sala del jurado y, si se dice cuál, uno de sus mensajes. */
export const rutaDelHilo = (id: number, mensaje?: number | null) =>
  `${SALA}/thread/${id}${mensaje ? `#m${mensaje}` : ""}`;

/** La página pública de un fan y la de un reto (docs/RETOS_Y_PERFIL.md). El código es al azar: ni
 * el apodo ni la wallet van en la dirección. Los nombres que se leen son otra cosa y pueden cambiar. */
export const rutaDelPerfil = (codigo: string) => `/fan/${parte(codigo)}`;
export const rutaDelReto = (codigo: string) => `/challenge/${parte(codigo)}`;
/** La lista de retos de cada quien, en su Trove. */
export const MIS_RETOS = `${TROVE}#challenges`;

/** La Sala del jurado, filtrada por un tema. */
export const rutaDeLaSala = (topic: string) => `${SALA}?topic=${parte(topic)}`;
