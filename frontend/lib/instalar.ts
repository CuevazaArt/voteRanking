// voteRanking como ícono en la pantalla de inicio del teléfono (docs/EN_EL_CELULAR.md).
// Juan, 28 de diciembre de 2026: "podemos crear un popup que cree esto con un boton
// para el usuario y lo tenga como icono en su movil?".
//
// Aquí vive lo que se decide sin React: qué lee el teléfono para poner el ícono
// (el manifiesto), de qué forma puede ponerlo cada navegador y cuándo sale la
// invitación, que sale una sola vez. Se prueba en instalar.test.ts.
import type { MetadataRoute } from "next";
import { VERBENA } from "./verbena.ts";

// ---- El manifiesto ----

/** Dónde lo entrega Next (app/manifest.ts). Va sin idioma: middleware.ts y lib/i18n/idiomas.ts lo dejan pasar. */
export const RUTA_DEL_MANIFIESTO = "/manifest.webmanifest";

/** Los dos tamaños que pide Android, en sus dos cortes: el de siempre y el que el teléfono recorta. */
export const ICONOS_DE_LA_APP = [
  { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
  { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
] as const;

/**
 * Lo que el teléfono necesita para tratar al sitio como app: nombre, ícono y
 * que abra en su propia ventana. No hace falta nada más: ni caché ni código que
 * corra por detrás (un "service worker"), que sería una decisión aparte.
 *
 * Abre en "/", que manda al idioma de cada quien (middleware.ts), y todo el
 * sitio es suyo (`scope`): así el enlace con el que Xaman regresa después de
 * firmar abre en el ícono y no en el navegador, en Android.
 */
export function manifiesto(descripcion: string): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "voteRanking",
    short_name: "voteRanking",
    description: descripcion,
    lang: "en",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: VERBENA.noche,
    theme_color: VERBENA.noche,
    icons: ICONOS_DE_LA_APP.map((i) => ({ ...i })),
  };
}

// ---- De qué forma se pone ----

/**
 * - puesta: la página ya corre desde su ícono. No se ofrece nada.
 * - boton: el navegador deja ponerlo con un toque (Chrome, Edge y Samsung Internet).
 * - iphone: en iPhone y iPad ningún sitio puede hacerlo: se enseñan los dos pasos.
 * - menu: un celular cuyo navegador no avisa (Firefox): se dice dónde está en su menú.
 * - otroAparato: una computadora sin esa opción. Esto es para el teléfono.
 */
export type Forma = "puesta" | "boton" | "iphone" | "menu" | "otroAparato";

export function formaDeInstalar({ desdeElIcono, hayAviso, iphone, celular }: {
  /** La página corre en su propia ventana, abierta desde el ícono. */
  desdeElIcono: boolean;
  /** El navegador ya avisó que puede instalarla (`beforeinstallprompt`). */
  hayAviso: boolean;
  iphone: boolean;
  /** Se usa con el dedo. */
  celular: boolean;
}): Forma {
  if (desdeElIcono) return "puesta";
  if (hayAviso) return "boton";
  if (iphone) return "iphone";
  return celular ? "menu" : "otroAparato";
}

/** iPhone, iPod o iPad. El iPad se presenta como una Mac: se le reconoce por la pantalla táctil. */
export function esIphone(agente: string, puntosDeToque = 0): boolean {
  return /iPhone|iPad|iPod/.test(agente) || (/Macintosh/.test(agente) && puntosDeToque > 1);
}

// ---- La invitación ----

/** Lo que este navegador recuerda de la invitación. */
export const CLAVE_DE_LA_INVITACION = "vr-instalar";
/** null: todavía no vota aquí. toca: ya votó y falta invitarle. vista: ya se le invitó, o ya lo puso. */
export type Invitacion = "toca" | "vista" | null;

export function leerInvitacion(valor: unknown): Invitacion {
  return valor === "toca" || valor === "vista" ? valor : null;
}

/** Lo que queda apuntado cuando un voto suyo ya cuenta: se le invitará, si no se le invitó ya. */
export const trasUnVoto = (antes: Invitacion): "toca" | "vista" => antes ?? "toca";

/**
 * A quién le sale la invitación por su cuenta. Solo donde un toque basta y el
 * regreso desde Xaman se conoce. En iPhone los pasos están en Ajustes, pero no
 * se invita hasta probarlo con un iPhone de verdad (docs/EN_EL_CELULAR.md).
 */
export const FORMAS_QUE_INVITAN: readonly Forma[] = ["boton"];

/**
 * ¿Sale ahora? Una sola vez, en el celular, a quien ya votó, y nunca encima de
 * otra cosa que le esté pidiendo algo: una hoja abierta, una firma en camino o
 * el paso que señala la guía de después de votar.
 */
export function tocaInvitar({ invitacion, forma, celular, ocupada }: {
  invitacion: Invitacion; forma: Forma; celular: boolean; ocupada: boolean;
}): boolean {
  return invitacion === "toca" && celular && !ocupada && FORMAS_QUE_INVITAN.includes(forma);
}

// ---- En la página ----

/** El aviso del navegador de que puede poner el ícono. Sirve una sola vez. */
export type AvisoDeInstalar = Event & {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
type Ventana = { vrInstalar?: AvisoDeInstalar | null };

const CAMBIO = "vr-instalar";

/**
 * Corre en <head>, antes que nada, como los otros guiones (lib/animaciones.ts):
 * el aviso del navegador puede llegar antes de que cargue el resto, y si nadie
 * lo guarda se pierde. Guardarlo también evita que el navegador enseñe su
 * propia tira cuando él quiera: aquí se invita una vez, después de votar. Al
 * quedar puesta, se apunta para no invitar más. Texto fijo, escrito de corrido.
 */
export const GUION_DE_INSTALAR =
  'try{addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.vrInstalar=e;dispatchEvent(new Event("vr-instalar"))});addEventListener("appinstalled",function(){window.vrInstalar=null;try{localStorage.setItem("vr-instalar","vista")}catch(e){}dispatchEvent(new Event("vr-instalar"))})}catch(e){}';

const ventana = (): Ventana => window as unknown as Ventana;

/** El aviso guardado, si el navegador ya lo dio y no se ha usado. */
export const avisoGuardado = (): AvisoDeInstalar | null => (typeof window === "undefined" ? null : ventana().vrInstalar ?? null);

/** Avisa cuando cambia algo de esto: llegó el aviso, se usó, quedó puesta o cambió la invitación. */
export function alCambiarInstalar(escucha: () => void): () => void {
  const otraPestana = (e: StorageEvent) => { if (e.key === CLAVE_DE_LA_INVITACION) escucha(); };
  const propia = window.matchMedia?.("(display-mode: standalone)");
  window.addEventListener(CAMBIO, escucha);
  window.addEventListener("storage", otraPestana);
  propia?.addEventListener?.("change", escucha);
  return () => {
    window.removeEventListener(CAMBIO, escucha);
    window.removeEventListener("storage", otraPestana);
    propia?.removeEventListener?.("change", escucha);
  };
}

/** ¿La página corre desde su ícono? iPhone lo dice a su manera. */
export function desdeElIcono(): boolean {
  return Boolean(window.matchMedia?.("(display-mode: standalone)").matches)
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/** La forma que toca en este aparato, ahora. */
export function formaDeAhora(): Forma {
  return formaDeInstalar({
    desdeElIcono: desdeElIcono(),
    hayAviso: Boolean(avisoGuardado()),
    iphone: esIphone(navigator.userAgent, navigator.maxTouchPoints),
    celular: Boolean(window.matchMedia?.("(pointer: coarse)").matches),
  });
}

export function invitacionGuardada(): Invitacion {
  try {
    return leerInvitacion(localStorage.getItem(CLAVE_DE_LA_INVITACION));
  } catch {
    return null; // sin almacenamiento no se invita: no habría cómo saber que ya se hizo
  }
}

export function guardarInvitacion(nueva: Exclude<Invitacion, null>) {
  try {
    if (invitacionGuardada() === nueva) return;
    localStorage.setItem(CLAVE_DE_LA_INVITACION, nueva);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CAMBIO));
}

/** Un voto de esta persona ya cuenta: queda apuntado que toca invitarle. */
export const apuntarVoto = () => guardarInvitacion(trasUnVoto(invitacionGuardada()));

export type Resultado = "puesta" | "cancelada" | "sin_aviso";

/** Le pide al navegador que ponga el ícono. Él pregunta, y la persona decide ahí. */
export async function ponerIcono(): Promise<Resultado> {
  const aviso = avisoGuardado();
  if (!aviso) return "sin_aviso";
  // El aviso sirve una vez: se suelta antes de preguntar.
  ventana().vrInstalar = null;
  window.dispatchEvent(new Event(CAMBIO));
  try {
    await aviso.prompt();
    const { outcome } = await aviso.userChoice;
    return outcome === "accepted" ? "puesta" : "cancelada";
  } catch {
    return "sin_aviso";
  }
}

// ---- La hoja de Ajustes ----
// La abre el engranaje de la cabecera (components/Ajustes.tsx) y también la
// invitación, en los aparatos donde hay que enseñar los pasos.

let abierta = false;
/** «Guardar y salir» acaba de tocarse: el engranaje lo confirma un momento. */
let guardado = false;
let reloj: ReturnType<typeof setTimeout> | undefined;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
const poner = (nueva: boolean) => { if (nueva !== abierta) { abierta = nueva; avisar(); } };
const olvidarGuardado = () => { clearTimeout(reloj); if (guardado) { guardado = false; avisar(); } };
export const abrirAjustes = () => { olvidarGuardado(); poner(true); };
export const cerrarAjustes = () => poner(false);
export const ajustesAbiertos = (): boolean => abierta;
export const oirAjustes = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

/** Lo que dura la palomita del engranaje después de «Guardar y salir». */
export const RATO_DE_LA_PALOMITA = 2600;
/**
 * El botón del pie de la hoja. No hay nada pendiente que guardar, porque cada
 * ajuste se guarda al tocarlo: cierra la hoja y deja dicho, un momento, que
 * todo quedó guardado. Vive aquí y no en el botón porque el engranaje y la hoja
 * son piezas aparte, y puede haber más de un engranaje en la página.
 */
export function guardarYSalir() {
  clearTimeout(reloj);
  guardado = true;
  abierta = false;
  reloj = setTimeout(olvidarGuardado, RATO_DE_LA_PALOMITA);
  avisar();
}
export const ajustesGuardados = (): boolean => guardado;
