// Cliente de la API del lector. Si la API no responde, usa datos de ejemplo
// (lib/demo.ts) para que la interfaz se pueda ver mientras se desarrolla, y
// la página avisa que son de ejemplo. En el sitio publicado esos ejemplos no
// se enseñan: ahí la lectura falla (lib/lectorCaido.ts).
import {
  demoHistory,
  demoHome,
  demoInfo,
  demoNetwork,
  demoPastVotes,
  demoRadar,
  demoRanking,
  demoTopics,
  demoSearch,
  demoTimeline,
  demoTrends,
} from "./demo";
import type {
  Config,
  History,
  Home,
  Loaded,
  Network,
  PastVotes,
  Radar,
  TopicInfo,
  RankingRow,
  TopicSummary,
  TodosLosCandidatos,
  SearchResult,
  TimelineVote,
  Trends,
  View,
} from "./types";
import type { PaginaDelCaso, Tablero } from "./cleanCount";
import type { Boleta, PaginaDeAgente, TableroDeLiga, TemaDeLiga } from "./liga";
import type { ComentarioCompartido } from "./comentarios";
import type { HiloCompartido } from "./forum";
import type { Medida, Periodo, TablaDeFans } from "./fans";
import type { WalletVotes } from "./misVotos";
import { esCodigo, type Perfil, type Reto } from "./social";
import type { DetalleDelSorteo, Sorteos } from "./sorteo";
import { emptyStatus, SOLO_SU_DUENO, type VoteVerdict, type WalletStatus } from "./vote";
import type { Respuesta } from "./veredicto";
import { conIdioma } from "./traduccion";
import { traerAlDia } from "./alDia";
import { ejemplo, esDeEjemplo, LectorCaido, sinEjemplos } from "./lectorCaido";
import { esArteDelVoto } from "./arteDelVoto";
import { qrDelVoto, type QrDelVoto } from "./qrDelVoto";

export type * from "./types";
export { pretty } from "./explorer";

const BASE = process.env.NEXT_PUBLIC_INDEXER_URL ?? "http://localhost:8000";
/**
 * La dirección completa en el lector. `v=2` pide las palabras del glosario a un
 * lector del 24 de diciembre de 2026, que todavía entendía las de antes; el de
 * hoy no lo mira. Se quita cuando ese lector ya no esté publicado.
 */
const enElLector = (path: string) => `${BASE}${path}${path.includes("?") ? "&" : "?"}v=2`;

// Las páginas se guardan en la CDN y se refrescan cada pocos segundos
// (docs/PLAN_ALPHA.md, 2.1): así una visita no despierta la base de Neon.
const REVALIDATE_SECONDS = 15;
// Lo que ya venció no se enseña: lib/alDia.ts lo pide otra vez.

/**
 * En el servidor de la web, las lecturas llevan la llave del puente: el lector
 * no le pone límite de lecturas, porque lee por todos los visitantes
 * (revisión de ataques, hallazgo A3). En el navegador no hay llave: la
 * condición corta antes de mirar el entorno.
 */
function delServidor(init: RequestInit): RequestInit {
  const llave = typeof window === "undefined" ? process.env.VR_BRIDGE_KEY : undefined;
  return llave ? { ...init, headers: { "X-VR-Puente": llave } } : init;
}

/** Ninguna lectura espera para siempre. Un navegador viejo no sabe poner tope y se queda sin él. */
const tope = () => AbortSignal.timeout?.(10_000);

async function get<T>(path: string, fallback: () => T, revalidate = REVALIDATE_SECONDS): Promise<Loaded<T>> {
  try {
    const res = await traerAlDia(enElLector(path), delServidor({}), revalidate);
    if (!res.ok) throw new Error(String(res.status));
    return { data: (await res.json()) as T, demo: false };
  } catch {
    return { data: respaldo(path, fallback), demo: true };
  }
}

/**
 * Lo que se entrega cuando el lector no contesta. En el sitio publicado, un
 * respaldo de ejemplo no se entrega: la lectura falla y la página lo dice.
 */
function respaldo<T>(path: string, fallback: () => T): T {
  const publicado = typeof window === "undefined"
    && sinEjemplos({ VERCEL: process.env.VERCEL, NEXT_PHASE: process.env.NEXT_PHASE }, false);
  if (publicado && esDeEjemplo(fallback)) throw new LectorCaido(path);
  return fallback();
}

/** Como `get`, pero un 404 de la API es "no existe" (null), no una falla. */
async function getOrMissing<T>(path: string, fallback: () => T | null): Promise<Loaded<T | null>> {
  try {
    const res = await traerAlDia(enElLector(path), delServidor({}), REVALIDATE_SECONDS);
    if (res.status === 404) return { data: null, demo: false };
    if (!res.ok) throw new Error(String(res.status));
    return { data: (await res.json()) as T, demo: false };
  } catch {
    return { data: respaldo(path, fallback), demo: true };
  }
}

const part = (s: string) => encodeURIComponent(s);
const topicPath = (topic: string) => `/topics/${part(topic)}`;

// `lang` pide los textos del catálogo traducidos (docs/TRADUCCION.md).
export const fetchTopics = (lang?: string) => get<TopicSummary[]>(conIdioma("/topics", lang), ejemplo(demoTopics));

/** Todos los candidatos con sus votos de hoy (docs/CINTA_DE_TODOS.md). null: el lector que responde es anterior a esta página, o no responde. */
export const fetchEveryone = async (lang?: string): Promise<TodosLosCandidatos | null> =>
  (await getOrMissing<TodosLosCandidatos>(conIdioma("/everyone", lang), () => null)).data;

export const fetchTrends = (days = 7, limit = 6, lang?: string) =>
  get<Trends>(conIdioma(`/trends?days=${days}&limit=${limit}`, lang), ejemplo(() => demoTrends(days, limit)));

// La portada: el Gran Ranking y el pulso para la fiesta.
export const fetchHome = (lang?: string) => get<Home>(conIdioma("/home", lang), ejemplo(demoHome));

// `ids` pide también la ficha de lo que ya encontró la web (lib/busqueda.ts):
// "node:12", "ranking:3". Un lector que no los conoce los ignora.
export const fetchSearch = (query: string, lang?: string, ids: string[] = []) =>
  get<SearchResult>(
    conIdioma(`/search?q=${part(query)}&limit=50${ids.length ? `&ids=${part(ids.join(","))}` : ""}`, lang),
    ejemplo(() => demoSearch(query)),
  );

export const fetchNetwork = (lang?: string, revalidate?: number) =>
  get<Network>(conIdioma("/network", lang), ejemplo(demoNetwork), revalidate);

// Las votaciones que ya terminaron (docs/HISTORICO.md). null: el lector que
// responde es anterior a esta página y todavía no las sabe contar.
export const fetchPastVotes = (query: string, lang?: string) =>
  getOrMissing<PastVotes>(conIdioma(`/past-votes${query}`, lang), ejemplo(() => demoPastVotes(query)));

// Solo los votos vigentes: un voto gratis que se movió ya no suma donde estaba.
// Los Boosts tampoco van: se cuentan aparte y el pulso dice "cada punto es un voto".
// La dirección de quien votó no se dibuja, así que tampoco viaja en la página.
export const fetchTimeline = async (lang?: string, limit?: number): Promise<Loaded<TimelineVote[]>> => {
  const loaded = await get<TimelineVote[]>(conIdioma(`/timeline${limit ? `?limit=${limit}` : ""}`, lang), ejemplo(demoTimeline));
  return { ...loaded, data: loaded.data.filter((v) => v.in_force !== false && v.kind !== "paid").map(({ wallet: _, ...voto }) => voto) };
};

export function fetchRanking(topic: string, view: View = "today", season?: number, lang?: string) {
  const query = view === "alltime" ? "?view=alltime" : season ? `?season=${season}` : "";
  return get<RankingRow[]>(conIdioma(`${topicPath(topic)}${query}`, lang), ejemplo(() => demoRanking(topic, view)));
}

/** La ficha de un tema. null: no existe. */
export const fetchTopicInfo = (topic: string, lang?: string) =>
  getOrMissing<TopicInfo>(conIdioma(`${topicPath(topic)}/info`, lang), ejemplo(() => demoInfo(topic)));

export const fetchHistory = (topic: string, season?: number, lang?: string) =>
  get<History>(
    conIdioma(`${topicPath(topic)}/history${season ? `?season=${season}` : ""}`, lang),
    ejemplo(() => demoHistory(topic)),
  );

export const fetchRadar = (topic: string, view: View = "today", lang?: string) =>
  getOrMissing<Radar>(
    conIdioma(`${topicPath(topic)}/radar${view === "alltime" ? "?view=alltime" : ""}`, lang),
    ejemplo(() => demoRadar(topic, view)),
  );

/**
 * El ranking de fans (docs/RANKING_DE_FANS.md). No se guarda en la CDN: quien se
 * sale u oculta sus votos desaparece en la siguiente visita. El lector ya lo
 * contesta de memoria. null si no responde o es uno anterior; nunca se
 * inventan fans de ejemplo.
 */
export async function fetchFans(por: Medida, periodo: Periodo): Promise<TablaDeFans | null> {
  try {
    const res = await fetch(enElLector(`/fans?by=${por}&period=${periodo}`), delServidor({ cache: "no-store", signal: tope() }));
    if (!res.ok) return null;
    const data = (await res.json()) as TablaDeFans;
    return Array.isArray(data.rows) ? data : null;
  } catch {
    return null;
  }
}

/**
 * Los sorteos de piezas únicas (docs/SORTEO.md). null si el lector no responde o es uno
 * anterior al sorteo. Con el sorteo apagado contesta `enabled: false`, y la página no existe.
 */
export async function fetchSorteos(lang?: string): Promise<Sorteos | null> {
  try {
    const res = await traerAlDia(enElLector(conIdioma("/draws", lang)), delServidor({}), REVALIDATE_SECONDS);
    if (!res.ok) return null;
    const data = (await res.json()) as Sorteos;
    return typeof data.enabled === "boolean" && Array.isArray(data.open) ? data : null;
  } catch {
    return null;
  }
}

/**
 * Si el sorteo está encendido, para las páginas que solo cambian con eso (los términos).
 * Se pregunta cada 5 minutos, no cada 15 segundos; si el lector no contesta, cuenta como apagado.
 */
export async function sorteoEncendido(): Promise<boolean> {
  try {
    const res = await traerAlDia(enElLector("/draws"), delServidor({}), 300);
    if (!res.ok) return false;
    return ((await res.json()) as { enabled?: unknown }).enabled === true;
  } catch {
    return false;
  }
}

/** Un sorteo con su lista, para repetir su cuenta. null si no existe o el lector no responde. */
export async function fetchSorteo(id: string, lang?: string): Promise<DetalleDelSorteo | null> {
  try {
    const res = await traerAlDia(enElLector(conIdioma(`/draws/${part(id)}`, lang)), delServidor({}), REVALIDATE_SECONDS);
    if (!res.ok) return null;
    const data = (await res.json()) as DetalleDelSorteo;
    return typeof data.id === "string" && Array.isArray(data.entrants) ? data : null;
  } catch {
    return null;
  }
}

/**
 * Clean Count (docs/CLEAN_COUNT.md). "apagado": el servidor lo tiene apagado, o
 * es uno anterior, y la página no existe. null: el lector no responde.
 */
export async function fetchCleanCount(lang?: string): Promise<Tablero | "apagado" | null> {
  const { data, demo } = await getOrMissing<Tablero | { enabled: false }>(conIdioma("/clean-count", lang), () => null);
  return demo ? null : data?.enabled ? data : "apagado";
}

/** Un caso publicado. Se pide cada vez: si se corrige o se retira, deja de verse en la siguiente visita. */
export async function fetchCaso(id: string, lang?: string): Promise<PaginaDelCaso | "no existe" | null> {
  try {
    const res = await fetch(enElLector(conIdioma(`/clean-count/${part(id)}`, lang)), delServidor({ cache: "no-store", signal: tope() }));
    if (res.status === 404) return "no existe";
    return res.ok ? ((await res.json()) as PaginaDelCaso) : null;
  } catch {
    return null;
  }
}

/** La liga de agentes (docs/LIGA_DE_AGENTES.md): "apagado" si el servidor la tiene apagada o es uno anterior; null si no responde. */
async function deLaLiga<T>(ruta: string, lang?: string): Promise<T | "apagado" | null> {
  const { data, demo } = await getOrMissing<(T & { enabled: true }) | { enabled: false }>(conIdioma(ruta, lang), () => null);
  return demo ? null : data?.enabled ? data : "apagado";
}
export const fetchLiga = (lang?: string) => deLaLiga<TableroDeLiga>("/league", lang);
export const fetchBoleta = (lang?: string) => deLaLiga<Boleta>("/league/ballot", lang);
/** Un tema o un agente que no existe se contesta igual que la liga apagada: esa página no existe. */
export const fetchTemaDeLiga = (topic: string, lang?: string) => deLaLiga<TemaDeLiga>(`/league/topics/${part(topic)}`, lang);
export const fetchAgenteDeLiga = (id: string, lang?: string) => deLaLiga<PaginaDeAgente>(`/league/agents/${part(id)}`, lang);

export const fetchConfig = () =>
  get<Config>("/config", () => ({
    project_account: "",
    cost_unit_drops: 1000,
    move_cooldown_seconds: 7 * 86400,
    chains: ["xrpl-testnet"],
    paradigm: {
      provisional: true, season_months: 3, first_season_starts_at: "2026-12-01T00:00:00Z",
      move_cooldown_seconds: 7 * 86400,
      new_member_round: { when: "season_start", proposal_days: 14, curation_days: 7 }, cost_formula: "quadratic",
      max_paid_votes: 10, candidate_price_scale: 50,
      trend: { half_life_hours: 24, fan_weight: 2, leader_bonus: 0.5, new_boost: 3, new_days: 7 },
    },
  }));

export { voteCostDrops } from "./vote";

/** Lo público de una cuenta. `profile` es el código de su página, si la tiene abierta (docs/RETOS_Y_PERFIL.md). */
type FichaDeFan = { nickname: string; photo?: string; profile?: string };

/** El apodo público de varias wallets (docs/CUENTA.md). Las que no tienen cuenta
 * no vienen. null si el lector no contesta o es anterior a los apodos. */
export async function fetchIdentities(wallets: string[]): Promise<Record<string, FichaDeFan> | null> {
  try {
    const res = await traerAlDia(enElLector(`/identities?wallets=${wallets.map(part).join(",")}`), delServidor({}), REVALIDATE_SECONDS);
    if (!res.ok) return null;
    return ((await res.json()) as { identities: Record<string, FichaDeFan> }).identities;
  } catch {
    return null;
  }
}

/**
 * La página de un fan o un reto, como los ve quien no ha entrado. null si no existe, si ya se
 * cerró o si esto está apagado. Se pide en cada visita: cerrar una página o cancelar un reto se nota
 * al instante, así que aquí nada se guarda.
 */
async function leerSocial<T>(ruta: string, lang?: string): Promise<T | null> {
  try {
    const res = await fetch(enElLector(conIdioma(ruta, lang)), { ...delServidor({}), cache: "no-store", signal: tope() });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}
export const fetchPerfil = (codigo: string, lang?: string) =>
  esCodigo(codigo) ? leerSocial<Perfil>(`/jury-room/profiles/${codigo}`, lang) : Promise.resolve(null);
export const fetchReto = (codigo: string, lang?: string) =>
  esCodigo(codigo) ? leerSocial<Reto>(`/jury-room/challenges/${codigo}`, lang) : Promise.resolve(null);

// Lo que solo ve su dueño pasa por el puente, que lleva la sesión (lib/forumApi.ts).
const PUENTE = "/api/forum";

// El estado de una wallet cambia con cada voto: nunca se guarda en caché.
// `null` si el lector no responde (la web lo dice en vez de inventar un estado).
// Con sesión, su dueño lo ve completo aunque oculte sus votos (docs/VOTO_OCULTO.md).
export async function fetchWalletStatus(
  topic: string, wallet: string, chain = "xrpl-testnet", conSesion = false,
): Promise<WalletStatus | null> {
  if (!BASE) return null;
  const path = conSesion
    ? `${PUENTE}/account/votes/${part(topic)}`
    : enElLector(`${topicPath(topic)}/wallet/${part(wallet)}?chain=${part(chain)}`);
  try {
    const res = await fetch(path, {
      cache: "no-store", signal: tope(), // sin tope, "revisando tu voto" no terminaba nunca
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<WalletStatus>;
    return { ...emptyStatus(), ...data };
  } catch {
    return null;
  }
}

// Los temas donde una wallet tiene votos vigentes esta temporada (la página
// Trove). Nunca se guarda en caché. `null` si el lector no responde.
// `conSesion`: la pide su dueño por el puente. La ruta pública solo existe en un
// lector anterior al voto oculto.
export async function fetchWalletVotes(
  wallet: string, chain = "xrpl-testnet", lang?: string, conSesion = false,
): Promise<WalletVotes | null> {
  if (!BASE) return null;
  const path = conSesion
    ? `${PUENTE}${conIdioma("/account/votes?limit=100", lang)}` // un lector anterior lo baja a 50
    : enElLector(conIdioma(`/wallets/${part(wallet)}/votes?chain=${part(chain)}`, lang));
  try {
    const res = await fetch(path, { cache: "no-store", signal: tope() });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<WalletVotes>;
    if (!Array.isArray(data.topics)) return null;
    return {
      wallet, chain,
      ...(Array.isArray(data.voted) && { voted: data.voted }),
      ...(Array.isArray(data.left_out_boosts) && { left_out_boosts: data.left_out_boosts }),
      ...(data.week && { week: data.week }),
      topics: data.topics.map((r) => ({ ...r, status: { ...emptyStatus(), ...r.status }, rows: r.rows ?? [] })),
      // La marca pública de una wallet expulsada por fingir ser muchos (docs/SANCIONES.md).
      sanction: data.sanction ?? null,
    };
  } catch {
    return null;
  }
}

/** Con Clean Count, si un voto contó lo lee solo su dueño: con su sesión, por el puente. */
async function deSuDueno(txHash: string): Promise<Respuesta> {
  const res = await fetch(`${PUENTE}/account/payments/${part(txHash)}`, { cache: "no-store", signal: tope() });
  // Sin sesión todavía (la misma firma la abre enseguida) o de otra wallet: el pago llegó, y no se dice más.
  const data = res.ok ? (await res.json()) as { found: boolean; private?: boolean } & Partial<VoteVerdict> : null;
  if (data && !data.private) return { veredicto: data.found ? data as VoteVerdict : null };
  return res.ok || res.status === 401 || res.status === 403 ? { veredicto: { ...SOLO_SU_DUENO } } : { veredicto: null };
}

// El veredicto de un pago de voto, o hasta dónde lleva leída la cadena el lector.
export async function fetchVoteVerdict(chain: string, txHash: string): Promise<Respuesta> {
  const nada: Respuesta = { veredicto: null };
  if (!BASE) return nada;
  try {
    const res = await fetch(enElLector(`/votes/${part(chain)}/${part(txHash)}`), {
      cache: "no-store", signal: tope(), // una pregunta colgada no detiene la espera
    });
    if (!res.ok) return nada;
    const data = (await res.json()) as { found: boolean; private?: boolean; read_until?: number } & Partial<VoteVerdict>;
    if (data.found && data.private) return await deSuDueno(txHash);
    return data.found ? { veredicto: data as VoteVerdict } : { veredicto: null, leido: data.read_until };
  } catch {
    return nada;
  }
}

/** El arte que lleva escrito un pago de voto (docs/ARTE_DEL_VOTO.md). Lo lee el lector de la
 * cadena: el navegador no le pregunta a la red. `sin`: ese voto viajó sin arte. `qr`: el QR hacia
 * la web que lleva además, en letras o en bits (docs/QR_DEL_VOTO.md). */
export async function fetchVoteArt(chain: string, txHash: string): Promise<{ estado: "arte"; texto: string; qr: QrDelVoto | null } | { estado: "sin" | "falla" }> {
  if (!BASE) return { estado: "falla" };
  try {
    const res = await fetch(enElLector(`/votes/${part(chain)}/${part(txHash)}/art`), { signal: AbortSignal.timeout?.(15_000) });
    if (!res.ok) return { estado: res.status === 404 ? "sin" : "falla" };
    const data = (await res.json()) as { found?: boolean; text?: unknown; qr?: unknown };
    if (!data.found) return { estado: "sin" };
    const enLetras = (data.qr as { form?: unknown } | undefined)?.form === "letters";
    if (!esArteDelVoto(data.text, enLetras)) return { estado: "sin" };
    const qr = qrDelVoto(data.qr, data.text);
    // El arte con el QR en letras no se pinta sin su QR: sus signos solo se entienden con él.
    return enLetras && !qr ? { estado: "sin" } : { estado: "arte", texto: data.text, qr };
  } catch {
    return { estado: "falla" };
  }
}

/** Un comentario público, para su página de compartir y su imagen (docs/COMENTARIOS.md). */
export const fetchComment = (id: number, lang?: string) =>
  getOrMissing<ComentarioCompartido>(conIdioma(`/jury-room/comments/${id}`, lang), () => null);

/** Lo público de un hilo, para el título y la imagen de su enlace. Con un lector anterior, null. */
export const fetchThreadCard = (id: number, lang?: string) =>
  getOrMissing<HiloCompartido>(conIdioma(`/jury-room/threads/${id}/card`, lang), () => null);
