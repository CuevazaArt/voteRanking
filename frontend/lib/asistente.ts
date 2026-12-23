// El asistente de propuestas, del lado de la web (docs/ASISTENTE.md): qué luz y
// qué botones ve el fan. Decide el lector (indexer/…/proposal_rules.py); aquí
// solo se elige cómo decirlo. La lista de motivos es la misma, y una prueba lee
// el archivo del lector para que no se separen.

export type Luz = "green" | "yellow" | "red";
export type Revision = null | "waiting" | "approved" | "declined";
export type TipoDePropuesta = "ranking" | "candidate";
export type Texto = { title: string; text: string };

export type Respuesta = { id: number; light: Luz; reason: string; suggestion: Texto | null; review: Revision };

/** Los motivos que llevan explicación. Los verdes no la necesitan. */
export const MOTIVOS = [
  "owned_work", "brand_name", "fan_work", "living_culture", "historical_person", "sensitive_topic", "off_topic", "unclear", "unsure",
  "copied_work", "fake_official", "living_person", "private_person", "investment", "party_politics", "living_religion",
  "people_group", "ongoing_tragedy", "health_advice", "self_harm", "prohibited",
] as const;
export type Motivo = (typeof MOTIVOS)[number];

/** Un motivo que la web todavía no conoce se explica como "no estamos seguros". */
export const motivoConocido = (motivo: string): Motivo =>
  (MOTIVOS as readonly string[]).includes(motivo) ? (motivo as Motivo) : "unsure";

/** La página pública de "qué se puede proponer". Mientras no se publique, el
 * enlace "¿Por qué?" no aparece. La decide el fundador. */
export const PAGINA_DE_REGLAS: string | null = null;

export type Boton = "usar" | "comoEsta" | "publicar" | "persona" | "cambiar";

/** Qué puede hacer el fan con esta respuesta. El primero es el principal. */
export function botones(r: Respuesta): Boton[] {
  if (r.light === "green") return [];
  if (r.light === "yellow") return r.suggestion ? ["usar", "comoEsta", "cambiar"] : ["publicar", "cambiar"];
  // En rojo siempre se puede pedir que lo vea una persona, una vez.
  const persona: Boton[] = r.review === null ? ["persona"] : [];
  return [...(r.suggestion ? ["usar" as const] : []), ...persona, "cambiar"];
}

/** El asistente nunca estorba: con estos fallos la propuesta se publica como siempre. */
const SIN_ASISTENTE = new Set(["assistant_off", "assistant_busy", "no_server"]);
export const siguePorElCaminoDeSiempre = (codigo: string | undefined) => SIN_ASISTENTE.has(codigo ?? "");

/** ¿La respuesta es sobre lo que está escrito ahora? Si el texto cambió, ya no vale. */
export const esLoMismo = (a: Texto, b: Texto) => a.title.trim() === b.title.trim() && a.text.trim() === b.text.trim();

/** Lo que el fan pidió que viera una persona. */
export type Peticion = {
  id: number; kind: TipoDePropuesta; title: string; review: Exclude<Revision, null>;
  reason: string | null; thread_id: number | null; asked_at: string | null;
};

/** Una propuesta como la ve el equipo. */
export type PropuestaDelEquipo = {
  id: number; kind: TipoDePropuesta; lang: string; author: string; title: string; text: string; original: Texto | null;
  light: Luz; reason: string; note: string; mark: string | null;
  ranking: { community: string; slug: string; title: string } | null; thread_id: number | null; at: string | null;
};
export type BandejaDelAsistente = {
  enabled: boolean; model: string | null; month_used: number; month_limit: number;
  waiting: PropuestaDelEquipo[]; notes: PropuestaDelEquipo[];
};
