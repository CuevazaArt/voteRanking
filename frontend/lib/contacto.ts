// El formulario de contacto (docs/CONTACTO.md): lo que la página revisa
// antes de enviar, para que la persona vea qué falta sin esperar al servidor.
// Lógica pura, sin React, sin red y sin dependencias (solo lib/fechas.ts): se prueba con
// `npm test` (contacto.test.ts).
//
// Quien decide es el servidor (indexer/voteranking_indexer/contact.py): estas
// reglas son las mismas, copiadas aquí solo para avisar antes.

import { fechaOficial, type TextosDeFecha } from "./fechas.ts";

/** Los motivos de un mensaje. Deben coincidir con REASONS del servidor. */
export const MOTIVOS = ["privacy", "takedown", "press", "support", "other"] as const;
export type Motivo = (typeof MOTIVOS)[number];

/** Los estados de un mensaje en la bandeja. Deben coincidir con STATUSES del servidor. */
export const ESTADOS = ["new", "attended", "discarded"] as const;
export type Estado = (typeof ESTADOS)[number];

/** Los mismos límites que el servidor. */
export const LIMITES = {
  nombre: [2, 80],
  correo: 254,
  contenido: [5, 500],
  mensaje: 4000,
  /** Detalle mínimo del mensaje (ver `detalle`). */
  detalle: 40,
} as const;

/** Los códigos con que el servidor o el puente rechazan un mensaje. Cada idioma trae su frase. */
export const CONTACT_CODES = [
  "error", "offline", "no_server", "bad_data", "bad_origin", "bridge_only",
  "bad_ticket", "too_fast", "trap", "bad_reason", "bad_name", "bad_email", "bad_content",
  "too_short", "too_long", "not_confirmed", "duplicate", "rate_limited", "slow_down", "contact_full", "busy",
] as const;
export type ContactCode = (typeof CONTACT_CODES)[number];

export type Campo = "motivo" | "nombre" | "correo" | "contenido" | "mensaje" | "confirmo";

/** Lo que la persona escribió en el formulario. */
export type Borrador = {
  motivo: Motivo | "";
  nombre: string;
  correo: string;
  contenido: string;
  mensaje: string;
  confirmo: boolean;
};

export const BORRADOR_VACIO: Borrador = { motivo: "", nombre: "", correo: "", contenido: "", mensaje: "", confirmo: false };

/** Lo que responde el servidor al abrir el formulario. */
export type Boleto = { ticket: string; min_seconds: number; expires_at: string };

/** Lo que responde el servidor al recibir un mensaje. */
export type Recibo = { folio: string; reason: Motivo; received_at: string;
  /** Lo mandó quien administra: el servidor lo sabe por su sesión, el formulario no lo dice. */
  test?: boolean };

/** Un mensaje en la bandeja del admin. */
export type Mensaje = {
  id: number;
  folio: string;
  reason: Motivo;
  status: Estado;
  name: string;
  email: string;
  content_ref: string;
  body: string;
  lang: string;
  test?: boolean;
  created_at: string;
  status_at: string | null;
};

export type Bandeja = { messages: Mensaje[]; counts: Record<Estado, number> };

const CORREO = /^[^@\s]{1,64}@[^@\s.]+(\.[^@\s.]+)+$/u;
// Japonés, coreano y chino dicen lo mismo con menos caracteres.
const DENSO = /[぀-ヿ㐀-鿿가-힯]/gu;

const largo = (texto: string) => [...texto].length;

/** Sin espacios en los extremos ni caracteres de control (salvo saltos de línea). */
export function limpiar(valor: string): string {
  return [...(valor ?? "")].filter((ch) => ch === "\n" || ch === "\t" || ch >= " ").join("").trim();
}

/** Cuánto detalle trae un texto: sus caracteres, y los de escrituras densas valen más. */
export function detalle(texto: string): number {
  const junto = texto.replace(/\s+/gu, "");
  const densos = junto.match(DENSO)?.length ?? 0;
  return Math.floor(largo(junto) - densos + densos * 2.5);
}

/** Cuánto detalle le falta a un mensaje para poder enviarse (0 si ya basta). */
export function detalleQueFalta(mensaje: string): number {
  return Math.max(0, LIMITES.detalle - detalle(limpiar(mensaje)));
}

export const correoValido = (correo: string): boolean => {
  const limpio = limpiar(correo).toLowerCase();
  return largo(limpio) <= LIMITES.correo && CORREO.test(limpio);
};

/**
 * Lo primero que le falta al borrador, con el código que daría el servidor, o
 * null si se puede enviar. El orden es el del formulario, de arriba abajo.
 * `prueba`: lo escribe quien administra, y no se le pide confirmar que es real.
 */
export function revisar(b: Borrador, prueba = false): { campo: Campo; code: ContactCode } | null {
  if (!(MOTIVOS as readonly string[]).includes(b.motivo)) return { campo: "motivo", code: "bad_reason" };
  const nombre = largo(limpiar(b.nombre));
  if (nombre < LIMITES.nombre[0] || nombre > LIMITES.nombre[1]) return { campo: "nombre", code: "bad_name" };
  if (!correoValido(b.correo)) return { campo: "correo", code: "bad_email" };
  if (b.motivo === "takedown") {
    const contenido = largo(limpiar(b.contenido));
    if (contenido < LIMITES.contenido[0] || contenido > LIMITES.contenido[1]) return { campo: "contenido", code: "bad_content" };
  }
  const mensaje = limpiar(b.mensaje);
  if (largo(mensaje) > LIMITES.mensaje) return { campo: "mensaje", code: "too_long" };
  if (detalle(mensaje) < LIMITES.detalle || new Set(mensaje.toLowerCase()).size < 8) return { campo: "mensaje", code: "too_short" };
  if (!b.confirmo && !prueba) return { campo: "confirmo", code: "not_confirmed" };
  return null;
}

/** A qué campo del formulario apunta un rechazo del servidor (ninguno si es del envío entero). */
export function campoDelCodigo(code: string): Campo | null {
  switch (code) {
    case "bad_reason": return "motivo";
    case "bad_name": return "nombre";
    case "bad_email": return "correo";
    case "bad_content": return "contenido";
    case "too_short": case "too_long": return "mensaje";
    case "not_confirmed": return "confirmo";
    default: return null;
  }
}

/** Lo que se manda al servidor. `website` es el campo trampa: las personas lo dejan vacío. */
export function cuerpoDelEnvio(b: Borrador, ticket: string, idioma: string, trampa = "") {
  return {
    ticket,
    reason: b.motivo,
    name: limpiar(b.nombre),
    email: limpiar(b.correo).toLowerCase(),
    content_ref: b.motivo === "takedown" ? limpiar(b.contenido) : "",
    body: limpiar(b.mensaje),
    confirmed: b.confirmo,
    lang: idioma,
    website: trampa,
  };
}

/**
 * Cuántos milisegundos faltan para que el servidor acepte el boleto: no vale
 * antes de `min_seconds` desde que se pidió. Se suma un margen por si los
 * relojes no coinciden.
 */
export function esperaDelBoleto(pedidoEn: number, minSeconds: number, ahora: number, margenMs = 1200): number {
  return Math.max(0, pedidoEn + minSeconds * 1000 + margenMs - ahora);
}

/** ¿Hay que pedir otro boleto? Vence a la hora que dice; se renueva un poco antes. */
export function boletoVencido(expiresAt: string, ahora: number, margenMs = 60_000): boolean {
  const vence = Date.parse(expiresAt);
  return !Number.isFinite(vence) || ahora >= vence - margenMs;
}

/** La forma de un folio: VR-XXXX-XXXX, sin I, L, O ni U. */
export const FOLIO = /^VR-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/;

/**
 * Desde dónde escribe la persona, para los límites por día. Lo lee el puente
 * (app/api/forum) de las cabeceras que pone el servidor de la web, y el lector
 * solo guarda de ello una huella que cambia cada día, nunca la dirección.
 */
export function visitante(cabeceras: { get(nombre: string): string | null }): string {
  const directa = cabeceras.get("x-real-ip")?.trim();
  const cadena = cabeceras.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (directa || cadena || "").slice(0, 64);
}

/** El enlace para responder un mensaje por correo, con el folio en el asunto. */
export function enlaceDeRespuesta(mensaje: Pick<Mensaje, "email" | "folio">): string {
  return `mailto:${encodeURIComponent(mensaje.email).replace(/%40/g, "@")}?subject=${encodeURIComponent(`voteRanking ${mensaje.folio}`)}`;
}

/** Dónde se avisa en privado de un fallo de seguridad (SECURITY.md del repositorio). */
export const AVISO_DE_SEGURIDAD = "https://github.com/CuevazaArt/voteRanking/security/policy";

/** La fecha y hora del recibo, en UTC (la hora oficial del sitio) y, si
    llega `zona`, también en la de quien escribió. Sin punto final: en
    español la hora puede acabar en "a.m." y la frase que la lleva ya pone
    el suyo. */
export function fechaDelRecibo(iso: string, t: TextosDeFecha, zona: string | null = null): string {
  return fechaOficial(iso, t, { zona, hora: true }).replace(/\.$/, "");
}
