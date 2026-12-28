// El perfil público y los retos (docs/RETOS_Y_PERFIL.md): los datos que da el lector y lo que
// este navegador recuerda de ellos. Lógica pura, sin React. Se prueba en social.test.ts.
//
// El servidor nunca guarda qué reto abrió cada quien ni qué respuestas ya vio: eso vive aquí.
import type { IdDePieza } from "./misiones/index.ts";
import { rutaDelVoto } from "./rutas.ts";

/** Las partes del perfil, en el orden en que se ven. Deben coincidir con PARTS (profiles.py). */
export const PARTES = ["jury", "seasons", "shelf", "votes"] as const;
export type Parte = (typeof PARTES)[number];
/** Las que salen de los votos: con los votos ocultos no se pueden enseñar. */
export const DE_LOS_VOTOS: readonly Parte[] = ["seasons", "shelf", "votes"];

/** Lo que su dueño decide de su página. */
export type MiPerfil = { available: boolean; open: boolean; code: string | null; parts: Record<Parte, boolean>; votes_hidden: boolean };

/** La cara de alguien sin decir su wallet: `avatar` es el número del que sale su criatura (lib/avatar.ts). */
export type Persona = { nickname: string; avatar: number; photo?: string | null };

type Traducido = { lang_of?: Record<string, string> };
export type VotoDeAlguien = Traducido & { topic: string; title: string; candidate: string; name: string };
export type MensajeDelPerfil = {
  id: number; thread_id: number; kind: "discussion" | "topic_proposal" | "proposal" | "comments"; lang: string; created_at: string; excerpt: string; support: number;
  topic: (Traducido & { topic: string; title: string }) | null;
  backs: (Traducido & { candidate: string; name: string }) | null;
};
/** Una parte en null no se enseña; la página no dice por qué. */
export type Perfil = Persona & {
  code: string; mine: boolean;
  /** Solo la recibe el equipo, para atender un aviso. */
  wallet?: string;
  jury: MensajeDelPerfil[] | null;
  seasons: { season: number; closed: string; topics: number }[] | null;
  /** `stage` en null: quien mira todavía no llega a esa forma. */
  shelf: { piece: IdDePieza; stage: number | null }[] | null;
  votes: { total: number; rows: VotoDeAlguien[] } | null;
};

export type Reto = Persona & VotoDeAlguien & {
  code: string; created_at: string; expires_at: string; mine: boolean;
  answer: (Traducido & { candidate: string; name: string; together: boolean }) | null;
};
export type Respuesta = Persona & Traducido & { candidate: string; name: string; together: boolean; at: string };
export type MiReto = VotoDeAlguien & { code: string; created_at: string; expires_at: string; answers: Respuesta[] };
export type MisRetos = { available: boolean; challenges: MiReto[]; answers_at: string | null };

/** Cuántos días vive un reto. Debe coincidir con ChallengeRules.days (challenges.py). */
export const DIAS_DE_UN_RETO = 30;

/** El código al azar de un perfil o de un reto. Debe coincidir con LETTERS y CODE_SIZE (profiles.py). */
export const esCodigo = (s: string) => /^[2-9a-hjkmnp-z]{12}$/.test(s);

/** Cuál de las tres frases (`nombres.retos`) lleva un reto. */
export type Frase = 0 | 1 | 2;
/** Sale de su código, que ya es al azar: no se guarda nada, es la misma para todos y no cambia nunca. */
export const fraseDelReto = (code: string): Frase => ([...code].reduce((suma, c) => suma + c.charCodeAt(0), 0) % 3) as Frase;
/** La tarjeta del voto con la frase del reto. Lleva el número de la frase, no el código. */
export const imagenDelReto = (reto: { code: string; topic: string; candidate: string }) =>
  `${rutaDelVoto(reto.topic, reto.candidate)}/image?ask=${fraseDelReto(reto.code) + 1}`;
/** La frase que pide esa dirección; null si no pide ninguna. */
export const fraseDeLaImagen = (ask: string | null): Frase | null => (ask && /^[123]$/.test(ask) ? ((Number(ask) - 1) as Frase) : null);

const DIA = 24 * 60 * 60_000;
/** Los días que le quedan, contando el de hoy. */
export const diasQueQuedan = (vence: string, ahora: number) => Math.max(0, Math.ceil((Date.parse(vence) - ahora) / DIA));

// ---- El reto que alguien abrió y todavía no contesta ----

export const CLAVE_DE_PENDIENTES = "vr-reto-abierto";
const PENDIENTES_MAX = 10;
/** Lo justo para ofrecerle mandar su respuesta cuando su voto cuente, aunque Xaman lo regrese a otra pestaña. */
export type Pendiente = { code: string; topic: string; apodo: string; hasta: string };

const lista = (guardado: string | null | undefined): unknown[] => {
  try {
    const dato: unknown = JSON.parse(guardado ?? "[]");
    return Array.isArray(dato) ? dato : [];
  } catch {
    return [];
  }
};

/** Los que siguen vigentes, el más nuevo primero. */
export function leerPendientes(guardado: string | null | undefined, ahora: number): Pendiente[] {
  return lista(guardado).filter((p): p is Pendiente => {
    const x = p as Pendiente | null;
    return Boolean(x) && typeof x!.code === "string" && esCodigo(x!.code) && typeof x!.topic === "string"
      && typeof x!.apodo === "string" && x!.apodo.length <= 40 && Date.parse(x!.hasta) > ahora;
  }).slice(0, PENDIENTES_MAX);
}
export const conPendiente = (de: readonly Pendiente[], uno: Pendiente): Pendiente[] =>
  [uno, ...de.filter((p) => p.code !== uno.code)].slice(0, PENDIENTES_MAX);
export const sinPendiente = (de: readonly Pendiente[], code: string): Pendiente[] => de.filter((p) => p.code !== code);

// ---- Las respuestas que quien retó todavía no ve ----

export const CLAVE_DE_VISTOS = "vr-retos-vistos";
const WALLETS_MAX = 5;
/** Hasta qué momento vio sus respuestas cada wallet que ha entrado en este navegador. */
export type Vistos = Record<string, number>;

export function leerVistos(guardado: string | null | undefined): Vistos {
  try {
    const dato: unknown = JSON.parse(guardado ?? "{}");
    if (!dato || typeof dato !== "object" || Array.isArray(dato)) return {};
    return Object.fromEntries(Object.entries(dato).filter(([, n]) => Number.isFinite(n) && (n as number) > 0)) as Vistos;
  } catch {
    return {};
  }
}
/** Nunca retrocede. */
export function anotarVistos(vistos: Vistos, wallet: string, hasta: number): Vistos {
  const { [wallet]: antes = 0, ...resto } = vistos;
  return Object.fromEntries([[wallet, Math.max(antes, hasta)], ...Object.entries(resto)].slice(0, WALLETS_MAX));
}
/** Cuántas respuestas llegaron después de lo último que vio. */
export const sinVer = (retos: readonly MiReto[], hasta: number): number =>
  retos.reduce((n, r) => n + r.answers.filter((a) => Date.parse(a.at) > hasta).length, 0);
