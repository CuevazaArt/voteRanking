// El foro y el ciclo de vida de los temas en la web: tipos, textos y
// cuentas pequeñas que no dependen de React (se prueban en forum.test.ts).
//
// El foro vive en el servidor del lector. La web lo llama por su propio
// puente (/api/forum/...), que guarda la sesión en una cookie del sitio.

import { fechaOficial } from "./fechas.ts";
import type { ImagenDeFan, MiFoto } from "./fotos.ts";
import type { Escritura } from "./escritura.ts";

export type Role = "fan" | "moderator" | "admin";

/** Advertencia o expulsión por fingir ser muchos (docs/SANCIONES.md). */
export type Sanction = {
  status: "warned" | "banned"; since: string | null; reason?: string;
  /** Solo con Clean Count: hasta cuándo vale la invitación, a cuántas wallets llegó y si el grupo ya cuenta como una persona. */
  until?: string; wallets?: number; one_vote?: boolean;
};

export type Member = {
  address: string; role: Role; muted_until: string | null; practice?: boolean;
  /** Solo en /me: su advertencia o expulsión por fingir ser muchos. */
  sanction?: Sanction | null;
  /** Solo en /me: la escalera de alcance (2ª falta: revisión previa; 3ª: fuera del foro). */
  review_required?: boolean;
  forum_banned?: boolean;
  /** Solo la propia persona: su apodo, si lo escribió ella, y su rango de edad
   * (null: no ha contestado). Un lector anterior no los manda (docs/CUENTA.md). */
  nickname?: string | null;
  nickname_custom?: boolean;
  age?: "teen" | "adult" | null;
  /** La contestó en otra temporada: se pregunta antes de su próximo voto (docs/CUENTA.md, sección 6). */
  age_due?: boolean;
  /** Solo la propia persona: si el sitio calla de quién son sus votos (docs/VOTO_OCULTO.md). */
  votes_hidden?: boolean;
  /** Solo la propia persona: si quiso salir en el ranking de fans (docs/RANKING_DE_FANS.md). */
  fan_ranking?: boolean;
  /** Solo la propia persona: su foto de avatar (docs/IMAGENES.md). */
  photo?: MiFoto | null;
  /** Solo la propia persona: los temas que eligió. Nadie más los ve ni se deducen de sus votos. */
  tastes?: string[];
  /** El idioma que guarda su cuenta; null: no lo guarda. */
  language?: string | null;
};

/** Las reacciones a un mensaje, en el orden en que se ofrecen. Ninguna es negativa. */
export const REACCIONES = ["applause", "good_point", "convinced", "fun"] as const;
export type Reaccion = (typeof REACCIONES)[number];

/** "comments": el hilo de comentarios de un tema (docs/COMENTARIOS.md). */
export type ThreadKind = "discussion" | "proposal" | "topic_proposal" | "comments";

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
  /** Idioma en que se escribió el título (docs/TRADUCCION.md). Sin él, inglés, el idioma base. */
  lang?: string;
  topic: { galaxy: string; galaxy_name?: string; slug: string; title: string; i18n?: Record<string, string> } | null;
  proposal: { id: number; status: ProposalStatus } | null;
  // Solo en la lista, para ver de un vistazo de qué va cada hilo. Un lector
  // anterior a la migración 0020 no los manda.
  /** Cómo empieza su primer mensaje; vacío si ya no se puede leer. */
  excerpt?: string;
  /** Cuántas wallets conversan. */
  people?: number;
  /** Mensajes de las últimas 24 horas. */
  posts_today?: number;
  /** Cuánta gente apoyó algo de lo que se dice en él. */
  support?: number;
  /** El candidato que va arriba hoy en su tema: su dibujo representa al hilo. */
  face?: string | null;
  /** ¿Espera que otra persona le conteste por primera vez? */
  waiting?: boolean;
  /** Si son los comentarios de un tema, el que enseña su tarjeta. */
  comment?: number | null;
};

/** Lo público de un hilo, para el título y la imagen de su enlace. */
export type HiloCompartido = Pick<ThreadSummary, "id" | "kind" | "lang" | "title" | "author" | "topic" | "face"> & { body: string };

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
  /** Idioma en que se escribió (docs/TRADUCCION.md). Sin él, inglés, el idioma base. */
  lang?: string;
  /** El autor fue expulsado por fingir ser muchos (marca pública). */
  author_sanctioned?: boolean;
  /** Escalera de alcance: plegado por una falta, en espera de aprobación o retirado por el equipo. */
  folded?: boolean;
  pending?: boolean;
  removed?: boolean;
  /** A qué mensaje contesta, o null si a ninguno. Un lector anterior a la migración 0020 no lo manda. */
  reply_to?: number | null;
  /** El mensaje que abrió su rama (lib/conversacion.ts). */
  branch?: number | null;
  /** Su fan art, si lleva (docs/IMAGENES.md). En espera, solo le llega a su autor y a quien revisa. */
  image?: ImagenDeFan;
  // Un lector anterior a la migración 0022 no manda lo que sigue.
  /** El favorito que quien escribe eligió defender (lib/reacciones.ts), o null. */
  backs?: string | null;
  /** Cuánta gente puso cada reacción; solo las que alguien usó. */
  reactions?: Partial<Record<Reaccion, number>>;
  /** Las que puso quien mira. */
  reacted?: Reaccion[];
  /** Cómo dice que lo escribió, si quiso decirlo (lib/escritura.ts). Un lector anterior a la migración 0045 no lo manda. */
  written?: Escritura | null;
  /** Cuánta gente reaccionó, de cualquier forma. */
  support?: number;
};

/** Un candidato que se puede elegir como favorito. `retired`: ya no, pero alguien lo defendió antes. */
export type Candidato = { candidate: string; name?: string; retired?: boolean; i18n?: Record<string, string> };

export type Thread = ThreadSummary & { posts: Post[]; candidates?: Candidato[]; duel?: Duelo };

/** El duelo de la semana (docs/FORO_Y_CICLO.md, sección 12). Solo totales: nunca dice quién votó. */
export type Duelo = {
  id: number;
  title: string;
  lang: string;
  phase: "planned" | "open" | "closed";
  thread_id: number | null;
  opens_at: string;
  closes_at: string;
  topic: { galaxy: string; slug: string; title: string };
  sides: { candidate: string; name?: string; votes: number }[];
  /** Cuánta gente conversó. */
  people: number;
  /** Quién va arriba, o quién ganó si ya cerró; null si van iguales. */
  ahead: string | null;
  /** Solo para quien los prepara: ya no puede abrir. */
  gone?: boolean;
};

/** Algo que otra persona le contestó a quien mira. */
export type Respuesta = {
  id: number;
  thread_id: number;
  kind: ThreadKind;
  title: string;
  lang: string;
  created_at: string;
  author: string;
  excerpt: string;
  /** Contestó un mensaje suyo, o en el hilo que abrió. */
  to: "post" | "thread";
  topic: { galaxy: string; slug: string; title: string } | null;
};

export type ProposalStatus = "pending" | "approved" | "merged" | "rejected" | "withdrawn";

export type Proposal = {
  id: number;
  name: string;
  slug: string | null;
  status: ProposalStatus;
  thread_id: number;
  created_at: string;
  proposed_by: string;
  supports: number;
  supported: boolean;
  reason: string | null;
  merged_into: number | null;
  /** Su hilo está oculto por moderación: al público le llega sin nombre. */
  hidden?: boolean;
};

export type Phase = "proposal" | "curation" | "closed" | "upcoming";
export type Stage = "proposal" | "curation" | "voting" | "consolidated" | "archived";

export type Round = {
  number: number;
  kind: "founding" | "new_members";
  phase: Phase;
  opens_at: string | null;
  proposals_close_at: string | null;
  closes_at: string | null;
  list_closed_at: string | null;
  list_hash: string | null;
  list_text: string | null;
  list_tx_hash: string | null;
  list_verified: boolean;
  list_memo: XrplMemo | null;
};

export type Cycle = {
  topic: { galaxy: string; slug: string; title: string; stage: Stage };
  rounds: Round[];
  current_round: Round | null;
  proposals: Proposal[];
  next_new_member_round_at: string | null;
  rules: { proposal_days: number; curation_days: number; provisional: boolean };
};

export type QueueItem = {
  target_kind: "post" | "thread";
  target_id: number;
  reports: number;
  /** Los reportes que suman para ocultar (los de wallets nuevas no suman). */
  counting_reports?: number;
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

export const LIMITS = {
  title: [3, 140], body: [1, 5000], name: [1, 80], why: [10, 2000], reason: [3, 500], comment: [1, 1000],
} as const;

// Los nombres visibles de todo esto viven en el diccionario de cada idioma
// (lib/i18n): `foro.motivos`, `foro.roles`, `foro.tipos`, `ciclo.estados`,
// `ranking.estado` y `moderacion.registro`. Aquí solo quedan las claves.

/** Los motivos para reportar, en el orden en que se ofrecen. */
export const REPORT_REASONS = ["spam", "abuse", "off_topic", "illegal", "rights", "agent_orders", "other"] as const;

/** Las decisiones que aparecen en el registro público de moderación. */
export const LOG_ACTIONS = [
  "hide", "restore", "lock", "unlock", "auto_hide", "set_role", "mute", "unmute", "topic_created",
  "round_opened", "proposal_approved", "proposal_merged", "proposal_rejected", "round_closed", "list_anchored",
  "translation_saved", "fault", "remove", "approve", "warn_wallets", "ban_wallets", "lift_sanction", "unlist_funder",
  "nickname_reset", "image_removed", "check_approved", "check_declined", "duel_planned", "duel_cancelled",
  "publish_case", "one_vote_group",
  "open_league", "league_hide_text", "league_show_text", "league_remove", "league_restore",
] as const;

/** Por qué el equipo retira un mensaje al recibir el aviso (escalera de alcance). */
export const REMOVAL_CATEGORIES = ["threat", "personal_data", "child_abuse", "other_illegal"] as const;

/** ¿Se puede compartir este mensaje? Plegado, en espera o retirado, no tiene tarjeta. */
export const shareable = (p: Pick<Post, "hidden" | "deleted" | "folded" | "pending" | "removed">) =>
  !p.hidden && !p.deleted && !p.folded && !p.pending && !p.removed;

/** Los códigos con que el servidor del foro (y el puente de la web) dicen que
 * algo no se pudo. El servidor contesta en inglés, el idioma base; cada idioma
 * trae su frase para cada uno en `foro.errores`, y la prueba de los
 * diccionarios lo vigila. */
export const FORUM_CODES = [
  "bad_challenge", "bad_signature", "login_required", "master_disabled", "no_account", "forbidden", "muted", "admin_only",
  "practice_disabled", "signature_required", "not_found", "already_member", "bad_category", "bad_slug", "closed",
  "bad_galaxy", "other_galaxy", "galaxy_needed",
  "curating", "decided", "duplicate", "exists", "is_admin", "locked", "no_round", "not_closed", "not_taking_proposals",
  "not_open", "own_content", "pending", "round_open", "too_few", "bad_action", "bad_address", "bad_anchor",
  "bad_decision", "bad_kind", "bad_length", "bad_merge", "bad_reason", "bad_role", "bad_target", "bad_tx", "busy",
  "rate_limited", "slow_down", "chain_unavailable", "no_chain", "no_server", "bad_origin", "bridge_only", "too_big", "bad_server",
  "grouping_topic", "translation_off", "translation_limit", "translation_month", "translation_failed", "bad_lang",
  "archived", "comments_hidden", "agent_wallet", "banned", "forum_banned", "under_review",
  "single_off", "bad_receipt", "old_receipt", "receipt_unavailable", "xaman_unavailable", "no_request", "bad_amount", "wrong_network", "wrong_wallet",
  "bad_age", "age_set", "age_lower", "age_required", "pay_age",
  "too_many_tastes", "bad_taste",
  "nickname_length", "nickname_letters", "nickname_taken", "nickname_reserved", "nickname_soon",
  "ribbon_changed", "votes_hidden", "no_vote_here", "week_full", "social_age", "profile_closed", "no_vote", "own_challenge",
  "image_missing", "image_too_big", "image_too_large", "image_too_small", "image_bad", "image_not_declared", "image_alt",
  "image_exists", "image_decided", "images_off", "images_new", "images_day", "images_full", "images_blocked",
  "images_busy", "images_down",
  "bad_reply", "bad_favorite", "own_post", "bad_reaction",
  "assistant_off", "assistant_busy", "needs_person",
  "bad_duel_date", "duel_same", "duel_taken", "duel_not_voting", "duel_over",
  "signal_open", "signal_new", "signal_votes", "signal_limit", "not_warned", "season_over", "case_closed",
  "case_done", "not_banned", "no_votes", "bad_trick", "funder_listed",
] as const;

const RANK: Record<Role, number> = { fan: 0, moderator: 1, admin: 2 };

/** ¿Este miembro tiene al menos ese rol? */
export function can(member: Member | null | undefined, role: Role): boolean {
  return Boolean(member) && RANK[member!.role] >= RANK[role];
}

/** Los avisos de un campo mal llenado (`foro.largo` del diccionario). */
export type LengthTexts = {
  falta: (campo: string) => string;
  corto: (campo: string, minimo: number) => string;
  largo: (campo: string, maximo: number, lleva: number) => string;
};

/** Revisa un texto antes de mandarlo. Devuelve el problema, o "" si está bien.
 * `campo` es el nombre visible del campo (`foro.campos` del diccionario). */
export function checkLength(
  value: string, [low, high]: readonly [number, number], campo: string, t: LengthTexts,
): string {
  const n = value.trim().length;
  if (n < low) return low === 1 ? t.falta(campo) : t.corto(campo, low);
  if (n > high) return t.largo(campo, high, n);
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

/** Lo que estas cuentas necesitan del diccionario de un idioma (lib/i18n). */
export type ForumTexts = {
  localidad: string;
  tiempo: {
    dias: (n: number) => string;
    menosDeUnDia: string;
    haceUnMomento: string;
    haceMinutos: (n: number) => string;
    haceHoras: (n: number) => string;
    ayer: string;
    elDia: (fecha: string) => string;
    utc: (fecha: string, local: string | null) => string;
  };
  ciclo: {
    frase: {
      proxima: (fecha: string) => string;
      sinRonda: string;
      abre: (fecha: string) => string;
      postular: (falta: string) => string;
      porCerrar: string;
      curando: (falta: string) => string;
      cerrada: string;
    };
  };
};

/** "hace 5 minutos", "ayer", "el 3 de enero de 2027 (UTC)". `now` en
 * milisegundos; `zona`, la de quien visita (null en el servidor, lib/fechas.ts). */
export function ago(iso: string, now: number, t: ForumTexts, zona: string | null = null): string {
  const diff = now - Date.parse(iso);
  if (diff < 60_000) return t.tiempo.haceUnMomento;
  const minutes = Math.round(diff / 60_000);
  if (minutes < 60) return t.tiempo.haceMinutos(minutes);
  const hours = Math.round(diff / 3_600_000);
  if (hours < 24) return t.tiempo.haceHoras(hours);
  if (diff < 2 * DAY) return t.tiempo.ayer;
  return t.tiempo.elDia(fechaOficial(iso, t, { zona, hora: false }));
}

/** Cuántos días faltan (redondeado hacia arriba). 0 si ya pasó. */
export function daysUntil(iso: string | null, now: number): number {
  if (!iso) return 0;
  return Math.max(0, Math.ceil((Date.parse(iso) - now) / DAY));
}

export type TimelineSegment = { phase: "proposal" | "curation"; start: string; end: string; share: number };

/** Los dos tramos de una ronda (postular y curar), con su parte del ancho, y
 * cuánto lleva recorrido (0 a 1). Sirve para dibujar la cinta del ciclo. */
export function roundTimeline(round: Round, now: number): { segments: TimelineSegment[]; progress: number } | null {
  const { opens_at: open, proposals_close_at: mid, closes_at: close } = round;
  if (!open || !mid || !close) return null;
  const a = Date.parse(open), b = Date.parse(mid), c = Date.parse(close);
  const total = c - a;
  if (!(total > 0) || b < a || b > c) return null;
  const progress = round.list_closed_at ? 1 : Math.min(1, Math.max(0, (now - a) / total));
  return {
    segments: [
      { phase: "proposal", start: open, end: mid, share: (b - a) / total },
      { phase: "curation", start: mid, end: close, share: (c - b) / total },
    ],
    progress,
  };
}

/** Qué le dice la página a un fan sobre la ronda, en una frase. */
export function roundSentence(
  round: Round | null, now: number, nextRoundAt: string | null, t: ForumTexts, zona: string | null = null,
): string {
  const f = t.ciclo.frase;
  if (!round) return nextRoundAt ? f.proxima(fechaOficial(nextRoundAt, t, { zona })) : f.sinRonda;
  const left = (iso: string | null) => {
    const d = daysUntil(iso, now);
    return d <= 1 ? t.tiempo.menosDeUnDia : t.tiempo.dias(d);
  };
  switch (round.phase) {
    case "upcoming":
      return f.abre(fechaOficial(round.opens_at!, t, { zona }));
    case "proposal":
      return f.postular(left(round.proposals_close_at));
    case "curation":
      return round.closes_at && Date.parse(round.closes_at) <= now ? f.porCerrar : f.curando(left(round.closes_at));
    default:
      return f.cerrada;
  }
}

/** Postulaciones vigentes primero (aprobadas, luego por apoyos), después las decididas. */
export function sortProposals(list: Proposal[]): Proposal[] {
  const weight = (n: Proposal) => (n.status === "approved" ? 0 : n.status === "pending" ? 1 : 2);
  return [...list].sort((x, y) => weight(x) - weight(y) || y.supports - x.supports || x.id - y.id);
}

/** Las palabras del registro (`moderacion.registro` del diccionario). Cada
 * acción es una frase con `{que}` donde va aquello sobre lo que se decidió. */
export type LogTexts = {
  acciones: Record<string, string>;
  objetos: Record<string, string>;
  ronda: (n: number) => string;
  /** En lugar del nombre de una postulación cuyo hilo está oculto. */
  oculta: string;
  /** Una advertencia dice a cuántas wallets, nunca a cuáles. */
  wallets: (n: number) => string;
};

/** Una frase para cada entrada del registro público de moderación. */
export function describeLog(entry: LogEntry, t: LogTexts): string {
  const d = entry.details ?? {};
  const name = typeof d.name === "string" ? `“${d.name}”` : d.hidden === true ? t.oculta : "";
  const address = typeof d.address === "string" ? d.address : "";
  const topic = typeof d.slug === "string" && entry.target_kind === "topic" ? `${d.galaxy}/${d.slug}` : "";
  const round = typeof d.round === "number" ? t.ronda(d.round) : "";
  const known = Object.hasOwn(t.objetos, entry.target_kind) ? t.objetos[entry.target_kind] : entry.target_kind;
  const wallets = typeof d.wallets === "number" ? t.wallets(d.wallets) : "";
  const target = name || address || topic || round || wallets || known;
  const action = Object.hasOwn(t.acciones, entry.action) ? t.acciones[entry.action] : `${entry.action} {que}`;
  // Con función: un nombre que traiga "$&" se escribe tal cual, sin trucos de replace.
  return action.replace("{que}", () => target).trim();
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
