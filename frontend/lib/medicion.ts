// Medición propia de la alpha, solo con permiso (docs/MEDICION.md).
//
// Decidido el 17 de diciembre de 2026 (se aceptaron las
// recomendaciones de docs/ALPHA_CERRADA.md): contar en casa, en Neon, sin
// servicios de terceros, sin dirección IP y borrando a los 90 días.
//
// Aquí vive lo que se puede probar sin navegador: qué eligió la persona, el
// identificador al azar, la ruta limpia y los lotes. El aviso y el envío
// están en components/Medicion.tsx.
//
// Las reglas:
// - Nada sale del navegador hasta que la persona dice que sí.
// - Si su navegador pide no ser rastreado (Global Privacy Control o Do Not
//   Track), no se pregunta y no se cuenta nada.
// - Al decir que sí, el navegador elige un identificador al azar. El lector
//   guarda solo una huella firmada de él (indexer/.../measure.py).
// - Al retirar el permiso se borra el identificador y se pide al lector que
//   borre lo que se envió con él.

/** Lo que se cuenta: una lista cerrada, la misma que acepta el lector. */
export const EVENTOS = [
  "page_view", "alpha_welcome", "wallet_connected",
  "vote_open", "vote_signed", "vote_failed", "vote_free", "vote_paid",
  "share", "comment_post", "forum_post", "contact_sent", "ai_panel_open",
] as const;
export type Evento = (typeof EVENTOS)[number];

/** Dónde se guarda la elección: "si:<identificador>" o "no". */
export const CLAVE_PERMISO = "vr_medicion";
/** Si la persona llegó por la invitación de la alpha. Solo se guarda con permiso. */
export const CLAVE_GRUPO = "vr_medicion_grupo";
/** Eventos por envío, como mucho (el lector acepta 25). */
export const POR_LOTE = 25;
/** Cada cuánto se envían los eventos acumulados, en milisegundos. */
export const CADA = 10_000;
/** La dirección del puente para medir, y para olvidar. */
export const RUTA_MEDIR = "/api/forum/measure";
export const RUTA_OLVIDAR = "/api/forum/measure/forget";

export type Permiso = "si" | "no" | "nada" | "bloqueado";
export type Grupo = "" | "alpha";
export type Estado = { permiso: Permiso; id: string | null; grupo: Grupo };
export type Almacen = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type Navegador = { doNotTrack?: string | null; globalPrivacyControl?: boolean };
export type Pendiente = { name: Evento; path: string; detail: string };

const ID = /^[0-9a-f]{32}$/;
const DETALLE = /^[a-z0-9_-]{0,32}$/;
const WALLET = /\br[1-9A-HJ-NP-Za-km-z]{24,34}\b/g;
const TX = /\b[0-9A-Fa-f]{64}\b/g;

/** Si el navegador pide no ser rastreado. */
export function pideNoRastrear(navegador: Navegador | undefined): boolean {
  if (!navegador) return false;
  return navegador.globalPrivacyControl === true || navegador.doNotTrack === "1";
}

function leer(almacen: Almacen | null, clave: string): string | null {
  try {
    return almacen?.getItem(clave) ?? null;
  } catch {
    return null;
  }
}

/** Lo que eligió la persona en este navegador. */
export function leerEstado(almacen: Almacen | null, navegador?: Navegador): Estado {
  if (pideNoRastrear(navegador)) return { permiso: "bloqueado", id: null, grupo: "" };
  const guardado = leer(almacen, CLAVE_PERMISO);
  if (guardado === "no") return { permiso: "no", id: null, grupo: "" };
  const id = guardado?.startsWith("si:") ? guardado.slice(3) : "";
  if (!ID.test(id)) return { permiso: "nada", id: null, grupo: "" };
  return { permiso: "si", id, grupo: leer(almacen, CLAVE_GRUPO) === "alpha" ? "alpha" : "" };
}

/** Guarda la elección. Si el navegador no deja, vale solo para esta visita: la persona ya contestó. */
function guardar(almacen: Almacen | null, cambio: (a: Almacen) => void) {
  try {
    if (almacen) cambio(almacen);
  } catch { /* sin lugar, o con los datos del sitio bloqueados */ }
}

/** Un identificador al azar de 32 cifras hexadecimales. */
export function nuevoId(llenar: (b: Uint8Array) => Uint8Array = (b) => crypto.getRandomValues(b)): string {
  return Array.from(llenar(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");
}

/** La persona dice que sí. Conserva su identificador si ya tenía uno. */
export function aceptar(almacen: Almacen | null, grupo: Grupo = "", llenar?: (b: Uint8Array) => Uint8Array): Estado {
  const antes = leerEstado(almacen);
  const id = antes.id ?? nuevoId(llenar);
  const nuevoGrupo: Grupo = grupo || antes.grupo;
  guardar(almacen, (a) => {
    a.setItem(CLAVE_PERMISO, `si:${id}`);
    if (nuevoGrupo) a.setItem(CLAVE_GRUPO, nuevoGrupo);
  });
  return { permiso: "si", id, grupo: nuevoGrupo };
}

/** La persona dice que no, o retira su permiso. Devuelve el identificador que tenía, para borrarlo. */
export function rechazar(almacen: Almacen | null): string | null {
  const antes = leerEstado(almacen);
  guardar(almacen, (a) => {
    a.setItem(CLAVE_PERMISO, "no");
    a.removeItem(CLAVE_GRUPO);
  });
  return antes.id;
}

/** Marca que la persona llegó por la invitación. Solo si ya dio permiso. */
export function marcarAlpha(almacen: Almacen): Estado {
  const estado = leerEstado(almacen);
  if (estado.permiso !== "si") return estado;
  almacen.setItem(CLAVE_GRUPO, "alpha");
  return { ...estado, grupo: "alpha" };
}

/** El código de un perfil o de un reto: diría a quién visitó cada quien (docs/RETOS_Y_PERFIL.md). */
const SOCIAL = /\/(fan|challenge)\/[^/]+/g;

/** La ruta de la página, sin "?…" ni "#…" y sin wallets, huellas de transacciones ni códigos de perfiles y retos. */
export function rutaLimpia(ruta: string): string {
  const sola = (ruta ?? "").split("?")[0].split("#")[0].trim();
  if (!sola.startsWith("/")) return "";
  return sola.replace(WALLET, ":wallet").replace(TX, ":tx").replace(SOCIAL, "/$1/:code").slice(0, 200);
}

/** Un evento listo para la cola, o null si no es de la lista. */
export function evento(nombre: string, ruta: string, detalle = ""): Pendiente | null {
  if (!(EVENTOS as readonly string[]).includes(nombre)) return null;
  const d = DETALLE.test(detalle) ? detalle : "";
  return { name: nombre as Evento, path: rutaLimpia(ruta), detail: d };
}

/** Parte la cola en lotes que el lector acepta. */
export function lotes<T>(cola: readonly T[], tam = POR_LOTE): T[][] {
  const salida: T[][] = [];
  for (let i = 0; i < cola.length; i += tam) salida.push(cola.slice(i, i + tam));
  return salida;
}

/** El cuerpo de un envío al puente. */
export function cuerpo(estado: Estado, eventos: Pendiente[], idioma: string) {
  return { visitor: estado.id ?? "", events: eventos, lang: idioma, cohort: estado.grupo };
}
