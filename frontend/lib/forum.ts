// El foro y el ciclo de vida de los rankings en la web: tipos, textos y
// cuentas pequeñas que no dependen de React (se prueban en forum.test.ts).
//
// El foro vive en el servidor del lector. La web lo llama por su propio
// puente (/api/foro/...), que guarda la sesión en una cookie del sitio.

export type Role = "fan" | "moderator" | "admin";

export type Member = { address: string; role: Role; muted_until: string | null; practice?: boolean };

export type ThreadKind = "discussion" | "nomination" | "ranking_proposal";

export type ThreadSummary = {
  id: number;
  kind: ThreadKind;
  title: string;
  author: string;
  author_role: Role;
  created_at: string;
  last_post_at: string;
  post_count: number;
  hidden: boolean;
  locked: boolean;
  hidden_reason?: string | null;
  ranking: { community: string; slug: string; title: string } | null;
  nomination: { id: number; status: NominationStatus } | null;
};

export type Post = {
  id: number;
  author: string;
  author_role: Role;
  created_at: string;
  edited_at: string | null;
  hidden: boolean;
  deleted: boolean;
  body: string;
  mine: boolean;
  open_reports?: number;
  hidden_reason?: string | null;
};

export type Thread = ThreadSummary & { posts: Post[] };

export type NominationStatus = "pending" | "approved" | "merged" | "rejected" | "withdrawn";

export type Nomination = {
  id: number;
  name: string;
  slug: string | null;
  status: NominationStatus;
  thread_id: number;
  created_at: string;
  nominated_by: string;
  supports: number;
  supported: boolean;
  reason: string | null;
  merged_into: number | null;
};

export type Phase = "nomination" | "curation" | "closed" | "upcoming";
export type Stage = "nomination" | "curation" | "voting" | "consolidated" | "archived";

export type Round = {
  number: number;
  kind: "founding" | "new_members";
  phase: Phase;
  opens_at: string | null;
  nominations_close_at: string | null;
  closes_at: string | null;
  list_closed_at: string | null;
  list_hash: string | null;
  list_text: string | null;
  list_tx_hash: string | null;
  list_verified: boolean;
  list_memo: XrplMemo | null;
};

export type Cycle = {
  ranking: { community: string; slug: string; title: string; stage: Stage };
  rounds: Round[];
  current_round: Round | null;
  nominations: Nomination[];
  next_new_member_round_at: string | null;
  rules: { nomination_days: number; curation_days: number; provisional: boolean };
};

export type QueueItem = {
  target_kind: "post" | "thread";
  target_id: number;
  reports: number;
  reasons: string[];
  notes: string[];
  first_at: string;
  hidden: boolean;
  thread_id: number;
  thread_title: string;
  author: string;
  excerpt: string;
};

export type LogEntry = {
  id: number;
  at: string;
  action: string;
  target_kind: string;
  target_id: number | null;
  reason: string;
  details: Record<string, unknown>;
  actor: string | null;
  actor_role: Role | null;
};

/** La respuesta del puente cuando algo no se pudo. */
export type ForumFailure = { error: string; detail: string };

export const LIMITS = { title: [3, 140], body: [1, 5000], name: [1, 80], why: [10, 2000], reason: [3, 500] } as const;

export const REPORT_REASONS: { value: string; label: string }[] = [
  { value: "spam", label: "Es spam o publicidad" },
  { value: "abuse", label: "Ataca o acosa a alguien" },
  { value: "off_topic", label: "No tiene que ver con el tema" },
  { value: "illegal", label: "Puede ser ilegal" },
  { value: "rights", label: "Usa algo sin permiso de su dueño" },
  { value: "other", label: "Otro motivo" },
];

export const ROLE_LABEL: Record<Role, string> = { fan: "Fan", moderator: "Moderación", admin: "Admin" };

export const KIND_LABEL: Record<ThreadKind, string> = {
  discussion: "Conversación",
  nomination: "Postulación",
  ranking_proposal: "Propuesta de ranking",
};

export const STATUS_LABEL: Record<NominationStatus, string> = {
  pending: "Por decidir",
  approved: "Aprobada",
  merged: "Juntada con otra",
  rejected: "Rechazada",
  withdrawn: "Retirada",
};

export const STAGE_LABEL: Record<Stage, string> = {
  nomination: "Recibe postulaciones",
  curation: "En curado",
  voting: "En votación",
  consolidated: "Consolidado",
  archived: "Archivado",
};

export const ACTION_LABEL: Record<string, string> = {
  hide: "Ocultó",
  restore: "Dejó visible",
  lock: "Cerró a respuestas",
  unlock: "Reabrió",
  auto_hide: "Se ocultó solo por reportes",
  set_role: "Cambió el rol de",
  mute: "Pausó a",
  unmute: "Quitó la pausa a",
  ranking_created: "Creó el ranking",
  round_opened: "Abrió una ronda en",
  nomination_approved: "Aprobó la postulación",
  nomination_merged: "Juntó la postulación",
  nomination_rejected: "Rechazó la postulación",
  round_closed: "Cerró la lista de",
  list_anchored: "Publicó en XRPL la huella de",
};

export const TARGET_LABEL: Record<string, string> = {
  post: "un mensaje", thread: "un hilo", member: "una wallet", ranking: "el ranking", nomination: "la postulación",
};

const RANK: Record<Role, number> = { fan: 0, moderator: 1, admin: 2 };

/** ¿Este miembro tiene al menos ese rol? */
export function can(member: Member | null | undefined, role: Role): boolean {
  return Boolean(member) && RANK[member!.role] >= RANK[role];
}

/** Revisa un texto antes de mandarlo. Devuelve el problema, o "" si está bien. */
export function checkLength(value: string, [low, high]: readonly [number, number], what: string): string {
  const n = value.trim().length;
  if (n < low) return low === 1 ? `Escribe ${what}.` : `${what} necesita al menos ${low} caracteres.`;
  if (n > high) return `${what} puede tener hasta ${high} caracteres (lleva ${n}).`;
  return "";
}

/** Nombre corto sugerido para un candidato: minúsculas, sin acentos, con guiones. */
export function suggestSlug(name: string): string {
  return name
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 64).replace(/-+$/, "");
}

export const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

const DAY = 86_400_000;

/** "hace 5 minutos", "ayer", "el 3 de enero". `now` en milisegundos. */
export function ago(iso: string, now: number): string {
  const diff = now - Date.parse(iso);
  if (diff < 60_000) return "hace un momento";
  const minutes = Math.round(diff / 60_000);
  if (minutes < 60) return `hace ${minutes} ${minutes === 1 ? "minuto" : "minutos"}`;
  const hours = Math.round(diff / 3_600_000);
  if (hours < 24) return `hace ${hours} ${hours === 1 ? "hora" : "horas"}`;
  if (diff < 2 * DAY) return "ayer";
  return `el ${longDay(iso)}`;
}

/** "3 de enero de 2027", en la hora de la Ciudad de México si no se indica otra. */
export function longDay(iso: string, timeZone = "America/Mexico_City"): string {
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone })
    .format(new Date(iso));
}

/** Cuántos días faltan (redondeado hacia arriba). 0 si ya pasó. */
export function daysUntil(iso: string | null, now: number): number {
  if (!iso) return 0;
  return Math.max(0, Math.ceil((Date.parse(iso) - now) / DAY));
}

export type TimelineSegment = { phase: "nomination" | "curation"; start: string; end: string; share: number };

/** Los dos tramos de una ronda (postular y curar), con su parte del ancho, y
 * cuánto lleva recorrido (0 a 1). Sirve para dibujar la cinta del ciclo. */
export function roundTimeline(round: Round, now: number): { segments: TimelineSegment[]; progress: number } | null {
  const { opens_at: open, nominations_close_at: mid, closes_at: close } = round;
  if (!open || !mid || !close) return null;
  const a = Date.parse(open), b = Date.parse(mid), c = Date.parse(close);
  const total = c - a;
  if (!(total > 0) || b < a || b > c) return null;
  const progress = round.list_closed_at ? 1 : Math.min(1, Math.max(0, (now - a) / total));
  return {
    segments: [
      { phase: "nomination", start: open, end: mid, share: (b - a) / total },
      { phase: "curation", start: mid, end: close, share: (c - b) / total },
    ],
    progress,
  };
}

/** Qué le dice la página a un fan sobre la ronda, en una frase. */
export function roundSentence(round: Round | null, now: number, nextRoundAt: string | null): string {
  if (!round) {
    return nextRoundAt
      ? `La próxima ronda para postular candidatos nuevos abre el ${longDay(nextRoundAt)}.`
      : "Por ahora no hay ronda para postular candidatos.";
  }
  const left = (iso: string | null) => {
    const d = daysUntil(iso, now);
    return d <= 1 ? "menos de un día" : `${d} días`;
  };
  switch (round.phase) {
    case "upcoming":
      return `La ronda abre el ${longDay(round.opens_at!)}.`;
    case "nomination":
      return `Puedes postular candidatos durante ${left(round.nominations_close_at)} más.`;
    case "curation":
      return round.closes_at && Date.parse(round.closes_at) <= now
        ? "El equipo está por cerrar la lista final."
        : `El equipo cura las postulaciones; la lista final se cierra en ${left(round.closes_at)}.`;
    default:
      return "La lista final de esta ronda ya está cerrada.";
  }
}

/** Postulaciones vigentes primero (aprobadas, luego por apoyos), después las decididas. */
export function sortNominations(list: Nomination[]): Nomination[] {
  const weight = (n: Nomination) => (n.status === "approved" ? 0 : n.status === "pending" ? 1 : 2);
  return [...list].sort((x, y) => weight(x) - weight(y) || y.supports - x.supports || x.id - y.id);
}

/** Una frase para cada entrada del registro público de moderación. */
export function describeLog(entry: LogEntry): string {
  const action = ACTION_LABEL[entry.action] ?? entry.action;
  const d = entry.details ?? {};
  const name = typeof d.name === "string" ? `“${d.name}”` : "";
  const address = typeof d.address === "string" ? d.address : "";
  const ranking = typeof d.slug === "string" && entry.target_kind === "ranking" ? `${d.community}/${d.slug}` : "";
  const round = typeof d.round === "number" ? `ronda ${d.round}` : "";
  const target = name || address || ranking || round || TARGET_LABEL[entry.target_kind] || entry.target_kind;
  return `${action} ${target}`.trim();
}

// ---- Firmas con la wallet (XRPL) ----

export type XrplMemo = { Memo: { MemoType: string; MemoData: string } };

/** La transacción que la wallet firma para entrar: un AccountSet sin cambios
 * con el reto en el memo. Se firma y NO se envía a la cadena. */
export function signInTransaction(account: string, memo: XrplMemo) {
  return { TransactionType: "AccountSet" as const, Account: account, Memos: [memo] };
}

/** La transacción que publica la huella de una lista final. Esta sí se envía:
 * la firma la cuenta del proyecto y cuesta solo la comisión de red. */
export function anchorTransaction(projectAccount: string, memo: XrplMemo) {
  return { TransactionType: "AccountSet" as const, Account: projectAccount, Memos: [memo] };
}

const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

/** Una dirección con forma de XRPL para la wallet de práctica, siempre la
 * misma para la misma wallet. Solo sirve en un servidor de desarrollo con la
 * entrada de práctica encendida; no existe en ninguna cadena. */
export function practiceForumAddress(practiceAccount: string): string {
  let h = 2166136261;
  let out = "rPractica";
  while (out.length < 30) {
    for (const ch of `${practiceAccount}${out.length}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    out += BASE58[h % BASE58.length];
  }
  return out;
}
