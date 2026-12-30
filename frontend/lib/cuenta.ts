// La cuenta del fan (docs/CUENTA.md): lo que no depende de React. Se prueba en
// cuenta.test.ts.
//
// Decidido por el fundador (21 de diciembre de 2026): una sola firma conecta la
// wallet y abre la cuenta; se muestra apodo y avatar en lugar de la dirección;
// 13 años para tener cuenta y 18 para pagar. Mirar no pide nada.
import type { Member } from "./forum.ts";
import type { OfertaDeImagenes } from "./fotos.ts";
import { esIdioma, type Idioma } from "./i18n/idiomas.ts";

/** Lo que el lector dice de sus cuentas en /me. Uno anterior no lo manda. */
export type ReglasDeCuenta = {
  single_signature: boolean; pay_permit: boolean;
  /** Le pide las firmas a Xaman él mismo: conectar no abre ninguna ventana (docs/CUENTA.md). */
  server_requests?: boolean;
  /** Quien no ha entrado puede votar y entrar con una sola firma (docs/CUENTA.md). */
  vote_sign_in?: boolean;
  /** La lista de votos de cada quien solo la ve su dueño (docs/VOTO_OCULTO.md). */
  owner_votes?: boolean;
  /** Guarda la cinta de cada fan (docs/CINTA.md). */
  ribbons?: boolean;
  /** Tiene el ranking de fans (docs/RANKING_DE_FANS.md). */
  fan_ranking?: boolean;
  /** Qué imágenes se pueden subir; null, están apagadas (docs/IMAGENES.md). */
  images?: OfertaDeImagenes | null;
  /** Los votos de esta cuenta llevan arte: Trove ofrece verlo (docs/ARTE_DEL_VOTO.md). */
  vote_art?: boolean;
  /** Guarda cómo dice alguien que escribió, y acepta el motivo de reporte de los asistentes (docs/AGENTES.md). */
  written?: boolean;
  /** Cuántos gustos caben. Un lector anterior no lo manda y no se ofrecen. */
  max_tastes?: number;
};

/** De dónde se leen los votos de la wallet de esta persona: con su sesión, de la
 * ruta pública (un lector anterior, que no tiene otra) o de ningún lado hasta
 * que entre. */
export function deDondeLeer(
  rules: ReglasDeCuenta | null, member: Pick<Member, "address" | "practice"> | null, wallet: string | null,
): "sesion" | "publica" | "falta_entrar" {
  if (!rules?.owner_votes) return "publica";
  return member && !member.practice && member.address === wallet ? "sesion" : "falta_entrar";
}

export type EstadoDeCuenta =
  /** Sin wallet ni sesión. */
  | "fuera"
  /** Wallet conectada y sesión abierta. */
  | "dentro"
  /** Wallet conectada, sin sesión: un lector anterior, o uno que no respondió. */
  | "solo_wallet"
  /** Sesión abierta, pero Xaman ya no recuerda la firma (dura 24 horas): se lee
   * y se escribe, y para votar hay que firmar otra vez. */
  | "vencida";

export function estadoDeCuenta(wallet: string | null, member: Pick<Member, "address"> | null): EstadoDeCuenta {
  if (wallet) return member ? "dentro" : "solo_wallet";
  return member ? "vencida" : "fuera";
}

/** Lo de los temas elegidos va primero; lo demás conserva su orden. */
export function gustosPrimero<T>(lista: readonly T[], tema: (cosa: T) => string, gustos: readonly string[]): T[] {
  if (!gustos.length) return [...lista];
  const elegido = (cosa: T) => gustos.includes(tema(cosa));
  return [...lista.filter(elegido), ...lista.filter((cosa) => !elegido(cosa))];
}

/** Al tocar un tema: se quita si estaba, y no entra si ya no cabe. */
export function alternarGusto(gustos: readonly string[], tema: string, tope: number): string[] {
  if (gustos.includes(tema)) return gustos.filter((g) => g !== tema);
  return gustos.length < tope ? [...gustos, tema] : [...gustos];
}

/** A qué idioma llevar a quien entró en un navegador donde nunca eligió uno: el
 * de su cuenta. Lo elegido con el botón de este navegador siempre manda. */
export function idiomaDeLaCuenta(
  member: Pick<Member, "language"> | null, actual: Idioma, elegidoAqui: boolean,
): Idioma | null {
  const suyo = member?.language;
  return !elegidoAqui && esIdioma(suyo) && suyo !== actual ? suyo : null;
}

/** ¿Falta preguntar la edad? Un lector anterior no manda `age` y no se pregunta;
 * la entrada de práctica solo existe en desarrollo. */
export function faltaLaEdad(member: Member | null): boolean {
  return Boolean(member) && !member!.practice && member!.age === null;
}

/** ¿Toca la pregunta de esta temporada? La respuesta va con la wallet: el servidor sabe cuándo la dio. */
export function tocaLaEdad(member: Pick<Member, "age" | "age_due" | "practice"> | null): boolean {
  return Boolean(member?.age && member.age_due) && !member!.practice;
}

// ---- ¿Aquí ya se conectó una wallet? ----

/** Se queda al salir: así, quien vuelve encuentra primero "ya voté aquí" (components/PrimeraVez.tsx).
 * No dice qué wallet era. */
export const CLAVE_DE_QUE_CONECTO = "vr-ya-conecto";
export function anotarQueConecto(si = true): void {
  try {
    if (si) localStorage.setItem(CLAVE_DE_QUE_CONECTO, "1");
    else localStorage.removeItem(CLAVE_DE_QUE_CONECTO);
  } catch {
    // Sin almacenamiento, la pregunta sale en el orden de quien llega por primera vez.
  }
}
export function yaSeConecto(): boolean {
  try {
    return localStorage.getItem(CLAVE_DE_QUE_CONECTO) === "1";
  } catch {
    return false;
  }
}

export type Edad = { ok: true; anos: number } | { ok: false };

/** Lee la edad que escribió la persona: un número entero, sin adivinar nada más.
 * Acepta los dígitos japoneses de ancho completo. */
export function leerEdad(texto: string): Edad {
  const limpio = texto.normalize("NFKC").trim();
  if (!/^\d{1,3}$/.test(limpio)) return { ok: false };
  const anos = Number(limpio);
  return anos >= 1 && anos <= 120 ? { ok: true, anos } : { ok: false };
}

/** La sesión de otra wallet no se mezcla con la que está conectada. */
export function esDeOtraWallet(wallet: string | null, member: Pick<Member, "address" | "practice"> | null): boolean {
  return Boolean(wallet && member && !member.practice && member.address !== wallet);
}

// ---- El comprobante que Xaman deja en el navegador ----

/** Dónde lo guarda la librería de Xaman (xumm-oauth2-pkce). */
export const CLAVE_DEL_COMPROBANTE = "XummPkceJwt";

/** De qué cuenta es el comprobante guardado y si todavía sirve. Solo para saber
 * qué mostrar: quien decide es el lector, que revisa su firma. */
export function cuentaDelComprobante(guardado: string | null, ahora: number): string | null {
  try {
    const { jwt } = JSON.parse(guardado ?? "") as { jwt?: string };
    const cuerpo = (jwt ?? "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { sub, exp } = JSON.parse(atob(cuerpo)) as { sub?: unknown; exp?: unknown };
    // Un minuto de margen: que no venza entre tocar "Votar" y firmar.
    if (typeof sub !== "string" || typeof exp !== "number" || exp * 1000 <= ahora + 60_000) return null;
    return /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(sub) ? sub : null;
  } catch {
    return null;
  }
}

/** La solicitud de Xaman, con nuestro reto, la red de prueba y la página a la que vuelve. */
export function conRetoYRed(direccion: string, reto: string, red: string, vuelta: string): string {
  const url = new URL(direccion);
  url.searchParams.set("state", reto);
  url.searchParams.set("force_network", red);
  url.searchParams.set("redirect_uri", vuelta);
  return url.toString();
}

/** En el celular, Xaman puede volver recargando la página con la respuesta en
 * la dirección. ¿Es la respuesta a la firma que pidió este navegador? Sin un
 * reto pendiente no se le hace caso: un enlace ajeno con el comprobante de otra
 * persona no debe meter a nadie en una cuenta que no es la suya. */
export function vuelveDeXaman(consulta: string, pendiente: Reto | null, ahora: number): "si" | "ajena" | "no" {
  const q = new URLSearchParams(consulta);
  if (!["access_token", "authorization_code", "error_description"].some((k) => q.has(k))) return "no";
  if (!pendiente || pendiente.vence <= ahora) return "ajena";
  const estado = q.get("state");
  return estado && estado !== pendiente.nonce ? "ajena" : "si";
}

/** Un reto pedido al lector, con la hora (en milisegundos) en que deja de servir. */
export type Reto = { nonce: string; vence: number };

/** ¿Todavía da tiempo de firmar con este reto? Se pide otro con menos de 3 minutos. */
export const alcanza = (reto: Reto | null, ahora: number): reto is Reto =>
  reto !== null && reto.vence - ahora > 3 * 60_000;
