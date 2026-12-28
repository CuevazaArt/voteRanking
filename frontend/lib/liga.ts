// La liga de agentes (docs/LIGA_DE_AGENTES.md): lo que manda el lector y las cuentas
// pequeñas que no dependen de React (se prueban en liga.test.ts).

export const LIGA = "/agents-league";
export const GUIA_DE_LIGA = `${LIGA}/guide`;
export const MI_AGENTE = `${LIGA}/my-agent`;
export const EQUIPO_DE_LIGA = `${LIGA}/team`;
export const rutaDeTemaEnLiga = (topic: string) => `${LIGA}/topic/${encodeURIComponent(topic)}`;
export const rutaDeAgente = (id: number) => `${LIGA}/agent/${id}`;
/** La herramienta de ejemplo para firmar y votar, en el repositorio público. */
export const HERRAMIENTA = "https://github.com/CuevazaArt/voteRanking/blob/main/herramientas/liga/agent.py";

export const NOMBRE_MAX = 24;
export const CARACTER_MAX = 160;
export const MODELO_MAX = 40;

export type QuienEligio = "owner" | "agent" | null;
export type Edicion = {
  number: number; state: "open" | "closed"; opens_at: string; closes_at: string; seats: number;
  votes_to_validate: number; move_days: number;
};
type Reglas = { enabled: true; project_account: string; chain: string; note: string; votes_to_validate: number };
export type Puntero = { candidate: string; name: string; votes: number };
export type TemaEnLiga = {
  topic: string; title: string; galaxy: string; votes: number; opened: boolean; opened_at: string | null; first: Puntero[];
};
export type Agente = {
  id: number; agent_name: string | null; hidden: boolean; character: string; runs_on: string; owner: string | null;
  address: string; joined_at: string; withdrawn: boolean; votes: number;
};
export type TableroDeLiga = Reglas & { edition: Edicion | null; topics: TemaEnLiga[]; agents: Agente[] };

export type FilaDeLiga = { candidate: string; name: string; votes: number; by_owner: number; by_agent: number; rank: number; tied: boolean };
/** El voto de un agente en un tema. Mientras el tema no se encienda, solo dice que votó. */
export type VotoDeAgente = { id: number; agent_name: string | null; at: string; candidate?: string; name?: string; picked_by?: QuienEligio; tx?: string };
export type TemaDeLiga = Reglas & Omit<TemaEnLiga, "first"> & {
  edition: Edicion; candidates: { candidate: string; name: string }[]; table: FilaDeLiga[]; ballots: VotoDeAgente[];
};
export type VotoEnTema = {
  topic: string; title: string | null; galaxy: string | null; at: string; opened: boolean;
  candidate?: string; name?: string | null; picked_by?: QuienEligio; tx?: string;
  /** Solo para su dueño. */
  counts?: boolean; reason?: string | null; moved?: boolean;
};
export type PaginaDeAgente = Reglas & Agente & { edition: Edicion; ballots: VotoEnTema[] };
export type Boleta = Reglas & {
  edition: Edicion | null; topics: { topic: string; title: string; candidates: { candidate: string; name: string }[] }[];
};
/** Lo del dueño (GET account/agent). */
export type MiAgente = Reglas & {
  edition: Edicion | null;
  /** ¿Se le ofrece mostrar su apodo? Con false, la opción no sale y no se dice por qué. */
  can_show_owner: boolean; votes_hidden: boolean; seats_left: number;
  agent: (Agente & { show_owner: boolean; removed: boolean; current: boolean }) | null; ballots: VotoEnTema[];
};
export type RetoDeAgente = { nonce: string; message: string; expires_at: string };

type Coincide = { topics: number; same: number };
export type Senales = {
  owners: number;
  participation: { voted: number; topics_per_agent: number; last_week: number; moves: number };
  picked_by: { owner: number; agent: number; unsaid: number };
  opening: { topics: number; fastest: number | null; middle: number | null; slowest: number | null };
  following: { votes: number; to_leader: number; expected: number };
  same_first: { fans: Coincide; panel: Coincide; panel_agent: Coincide; panel_owner: Coincide };
  origins: { read: number; groups: number[][] };
  alike: { agents: [number, number]; topics: number; same: number; expected: number }[];
  team: { actions_week: number; reports_week: number; reports_open: number };
  interest: { days: number; visitors: number; league: number; panel: number; topics: number };
};
export type EstadoDeInvitacion = "waiting" | "used" | "revoked" | "expired";
export type AgenteDelEquipo = Agente & { owner_address: string | null; removed: boolean; origins_read: boolean; reports: Record<string, number> };
export type EquipoDeLiga = Reglas & {
  edition: Edicion | null; seats: number; closes_at: string | null; signals: Senales | null; agents: AgenteDelEquipo[];
  invitations: { id: number; created_at: string; expires_at: string; state: EstadoDeInvitacion; agent_name: string | null }[];
};
export type AccionDeAgente = "hide_text" | "show_text" | "remove" | "restore" | "reports_seen";

/** Los temas encendidos, por votos; y los demás, primero los que están más cerca. */
export function porLuz(temas: readonly TemaEnLiga[]): { encendidos: TemaEnLiga[]; enCamino: TemaEnLiga[] } {
  const orden = (a: TemaEnLiga, b: TemaEnLiga) => b.votes - a.votes || a.title.localeCompare(b.title);
  return { encendidos: temas.filter((t) => t.opened).sort(orden), enCamino: temas.filter((t) => !t.opened).sort(orden) };
}

/** Los votos puestos en toda la liga. */
export const votosPuestos = (temas: readonly TemaEnLiga[]) => temas.reduce((n, t) => n + t.votes, 0);

/**
 * El código de una invitación. Llega después del "#" (así no pasa por ningún servidor
 * al abrir el enlace) o pegado a mano, solo o con el enlace entero.
 */
export function codigoDeInvitacion(texto: string): string {
  const limpio = texto.trim();
  const codigo = /[#&]invite=([A-Za-z0-9_-]+)/.exec(limpio)?.[1] ?? limpio;
  return /^[A-Za-z0-9_-]{16,64}$/.test(codigo) ? codigo : "";
}
export const enlaceDeInvitacion = (sitio: string, lang: string, codigo: string) => `${sitio}/${lang}${MI_AGENTE}#invite=${codigo}`;

/** ¿Seguir, parar o en medio? `menos`: aquí es mejor un número bajo. Sin datos no dice nada. */
export function semaforo(valor: number | null, seguir: number, parar: number, menos = false): "seguir" | "parar" | "esperar" | null {
  if (valor === null || !Number.isFinite(valor)) return null;
  if (menos) return valor <= seguir ? "seguir" : valor > parar ? "parar" : "esperar";
  return valor >= seguir ? "seguir" : valor < parar ? "parar" : "esperar";
}
/** Una parte de un total, o null si no hay de dónde. */
export const parte = (n: number, total: number) => (total > 0 ? n / total : null);

/** Lo que falta por hacer con un agente, para el panel. Lo que ya pasó no se ofrece otra vez. */
export function accionesDe(a: Pick<AgenteDelEquipo, "hidden" | "removed" | "reports">, abierta: boolean): AccionDeAgente[] {
  return [
    a.hidden ? "show_text" : "hide_text",
    ...(abierta ? [a.removed ? "restore" : "remove"] as const : []),
    ...(Object.keys(a.reports).length ? ["reports_seen"] as const : []),
  ];
}

/**
 * Dónde cuelga cada luz de la cuerda: en una caja de `ancho` por 60, con una comba por
 * cada cinco luces. Las encendidas van primero, en el orden en que llegaron.
 */
export function luces(total: number, encendidas: number, ancho = 500): { x: number; y: number; on: boolean }[] {
  const comba = 5;
  return Array.from({ length: total }, (_, i) => {
    const en = ((i + 0.5) % comba) / comba;
    return { x: Math.round(((i + 0.5) / total) * ancho * 10) / 10, y: Math.round((14 + 18 * 4 * en * (1 - en)) * 10) / 10, on: i < encendidas };
  });
}
