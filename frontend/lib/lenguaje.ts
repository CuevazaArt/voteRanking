// El lenguaje sonoro: qué familia de sonido le toca a cada cosa que vive un fan
// (docs/SONIDO_Y_ANIMACION.md). Las notas de cada familia viven en lib/sound.ts.
//
//  - toca: falta algo tuyo, como firmar en Xaman.
//  - camino y sigue: va, pero todavía no cuenta.
//  - chico: algo tuyo se guardó o se publicó.
//  - exito: tu voto cuenta. Solo cuando el ledger lo contó, nunca al firmar.
//  - vuelta: lo dejaste a propósito, y nada cambió.
//  - fallo: todo funcionaba, pero lo que intentaste no se logró, y hay un porqué.
//  - error: algo dejó de funcionar, aquí, en Xaman, en el ledger o en la conexión.
//
// Entre fallo y error decide una sola pregunta: ¿algo dejó de funcionar?
// Lógica pura, con prueba (lenguaje.test.ts).
import type { Estado } from "./fases.ts";

export const FAMILIAS = ["toca", "camino", "sigue", "chico", "exito", "vuelta", "fallo", "error"] as const;
export type Familia = (typeof FAMILIAS)[number];

/** El sonido de cada estado del voto. Mientras carga o se conecta no hay nada nuevo que decir. */
export const DEL_ESTADO: Record<Estado, Familia | null> = {
  cargando: null, conectando: null, te_toca: "toca", abierto: null, conectado: "chico",
  escribiendo: "camino", en_fila: "sigue", tarda: "sigue",
  exito: "exito", cancelado: "vuelta", no_entro: "fallo", no_conto: "fallo",
  // Trae su causa (`familiaDe`). Sin ella, se cayó algo: así llega quedarse sin internet.
  falla: "error",
};

/** Los códigos de algo que dejó de funcionar. Los demás que tienen frase son un fallo. */
const SE_CAYO = new Set([
  // De la wallet (lib/wallets/types.ts).
  "conectar", "sin_clave", "no_es_prueba", "no_lista", "sin_solicitud", "sin_cuenta", "sin_firma", "tarda_conectar", "tarda", "sin_revisar",
  // Del servidor (`foro.errores` de cada diccionario).
  "error", "offline", "no_server", "bad_server", "busy", "chain_unavailable", "no_chain", "xaman_unavailable", "receipt_unavailable", "bad_receipt",
  "single_off", "translation_failed", "images_down", "images_busy",
]);
/** Los que no terminaron: falta algo de la persona. */
const LE_TOCA = new Set(["sigue_abierta", "age_required"]);

/** La familia de un código de `foro.errores` o `wallet.errores`. */
export function familiaDelCodigo(codigo: string): Familia {
  if (codigo === "cancelada") return "vuelta";
  if (LE_TOCA.has(codigo)) return "toca";
  return SE_CAYO.has(codigo) ? "error" : "fallo";
}

/** La familia de lo que se lanzó. Lo que no trae código nadie lo esperaba: algo se rompió. */
export function familiaDe(err: unknown): Familia {
  const e = (typeof err === "object" && err !== null ? err : {}) as { name?: unknown; code?: unknown; origen?: unknown; familia?: unknown };
  if (e.name === "Cancelada") return "vuelta";
  // Lo que falló con una wallet que no es Xaman ya trae la suya (lib/wallets/otras/conector.ts).
  if (e.origen === "otra" && FAMILIAS.includes(e.familia as Familia)) return e.familia as Familia;
  return typeof e.code === "string" && (e.origen === "foro" || e.origen === "wallet") ? familiaDelCodigo(e.code) : "error";
}

/** De qué familia es cada frase que ya se dijo: el aviso en pantalla trae la frase, no el código. */
const dichas = new Map<string, Familia>();

/** Apunta con qué suena una frase, y la devuelve igual. Para las que no salen de un problema con código: "lo cancelaste", por ejemplo. */
export function dicha(frase: string, familia: Familia): string {
  dichas.set(frase, familia);
  return frase;
}

/** Apunta la familia de la frase con que se dice un problema, y la devuelve igual. */
export const anotarFrase = (frase: string, err: unknown): string => dicha(frase, familiaDe(err));

/** La familia de una frase, o null si no salió de un problema con código: la revisión de un campo, por ejemplo. */
export const familiaDeLaFrase = (frase: string): Familia | null => dichas.get(frase) ?? null;
