// El sorteo de piezas únicas: Lucky Draw y sus Treasures (docs/SORTEO.md).
//
// Aquí vive la cuenta que cualquiera puede repetir, igual que la hace el lector
// (indexer/voteranking_indexer/draws.py): la huella de la lista publicada, el
// boleto que señala la huella del ledger de la suerte y la pieza que sale de
// esa misma huella. Si aquí y allá no dieran lo mismo, lo dicen las pruebas
// (sorteo.test.ts usa los mismos ejemplos que tests/test_sorteo.py).

/** La página del sorteo. "Lucky Draw" es un nombre propio: no se traduce. */
export const RUTA_DEL_SORTEO = "/lucky-draw";
export const rutaDelSorteo = (id: string) => `${RUTA_DEL_SORTEO}/${encodeURIComponent(id)}`;
/** Dónde empieza, dentro de /terms, la parte del sorteo (solo sale con el sorteo encendido). */
export const ANCLA_DEL_SORTEO = "lucky-draw";
/** Los términos del sorteo, sin el idioma delante. */
export const TERMINOS_DEL_SORTEO = `/terms#${ANCLA_DEL_SORTEO}`;

/** Con esto empiezan el texto de la lista y la cuenta del ganador. */
export const PREFIJO = "voteRanking/draw/v1";

export type TipoDeSorteo = "weekly" | "topic" | "crown";
/** Por qué una entrada firmada no entró a la lista. */
export type Motivo = "no_ticket" | "too_new" | "not_in_topic" | "banned" | "same_person" | "not_from_site";
/** Por qué un fan todavía no puede entrar desde el sitio. */
export type PorQueNo = Motivo | "adults_only" | "age_required";

export type ReglasDelSorteo = {
  weeks_per_ticket: number; min_people: number; first_vote_days: number; wait_ledgers: number; site_entries_only: boolean;
};

export type Pieza = { hash: string; name: string; kind: TipoDeSorteo; season: number | null; candidate: { slug: string; name: string | null } | null };

export type Sorteo = {
  id: string;
  kind: TipoDeSorteo;
  state: "open" | "closed" | "drawn" | "void";
  void_reason: "not_enough_people" | "ledger_unavailable" | "network_reset" | null;
  opens_at: string;
  closes_at: string;
  season: number | null;
  topic: { slug: string; title: string } | null;
  rules: ReglasDelSorteo;
  /** Abierto: cuántas wallets han firmado. Cerrado: cuántas entradas se revisaron. */
  entries: number | null;
  people: number | null;
  tickets: number | null;
  list_hash: string | null;
  /** La huella de la llave de los sellos del sorteo: se publica desde que se anuncia. */
  seal_commit: string;
  /** La llave de los sellos: se publica al cerrar la lista. Antes, null. */
  seal_key: string | null;
  closing_ledger: number | null;
  lucky_ledger: number | null;
  ledger_hash: string | null;
  drawn_at: string | null;
  winner: { wallet: string; ticket: string; position: number; attempt: number; withdrawn: boolean } | null;
  treasure: Pieza | null;
};

export type Acta = {
  closes_at: string; text: string; hash: string; account: string | null; tx: string | null; ledger: number | null; validated_at: string | null;
  /** La nota del acta como va en la red: sus datos y, debajo, la imagen que celebra el cierre. */
  note: string;
};

export type Sorteos = {
  enabled: boolean;
  chain: string;
  project_account: string;
  rules: ReglasDelSorteo & { season_close_days: number; adults_only: boolean };
  entry_drops: number;
  record_account: string | null;
  open: Sorteo[];
  waiting: Sorteo[];
  recent: Sorteo[];
  records: Acta[];
};

export type Entrante = {
  wallet: string; tx: string; at: string; weeks: number | null; tickets: number | null; left_out: Motivo | null;
  /** El sello que traía su entrada en la red; vacío si el pago se mandó directo. null mientras la lista sigue abierta. */
  seal: string | null;
};

export type DetalleDelSorteo = Sorteo & {
  entrants: Entrante[];
  /** Los boletos de la lista publicada, uno por renglón y en orden. */
  list: string[];
  list_text: string | null;
  /** El texto cuya huella señaló al ganador. */
  seed: string | null;
  record: Acta | null;
};

/** Lo de cada fan, con su sesión. */
export type MisSorteos = {
  weeks: number;
  weeks_per_ticket: number;
  tickets: number;
  first_vote_at: string | null;
  banned: boolean;
  votes_hidden: boolean;
  adults_only: boolean;
  draws: (Sorteo & { mine: { entered: boolean; tx: string | null; tickets: number; can_enter: boolean; why_not: PorQueNo | null } })[];
  treasures: Sorteo[];
};

// ================= La cuenta que cualquiera puede repetir =================

const HEX = /^[0-9a-fA-F]{64}$/;

/** La huella SHA-256 de un texto, en hexadecimal. La calcula el navegador. */
export async function sha256Hex(texto: string): Promise<string> {
  const huella = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(huella), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** "2027-01-04T00:00:00Z": así va escrita la hora en la lista. */
export const horaDeLista = (iso: string) => `${new Date(iso).toISOString().slice(0, 19)}Z`;

/** El texto de la lista: una primera línea que dice de qué sorteo es y cuántos
 * boletos tiene, y después un boleto por renglón, en orden. */
export function textoDeLaLista(id: string, cierra: string, boletos: readonly string[]): string {
  const enOrden = [...boletos].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return [`${PREFIJO}|${id}|${horaDeLista(cierra)}|${enOrden.length}`, ...enOrden].join("\n");
}

/** El texto del que sale el ganador: el sorteo, la huella de la lista, la del
 * ledger de la suerte y el número de intento. */
export const semilla = (id: string, huellaDeLaLista: string, huellaDelLedger: string, intento = 1) =>
  `${PREFIJO}|${id}|${huellaDeLaLista}|${huellaDelLedger.toUpperCase()}|${intento}`;

/** El lugar del boleto ganador (desde 0) y la huella que lo señaló: la huella
 * de la semilla, leída como un número, entre el número de boletos; el resto es el lugar. */
export async function elegir(id: string, huellaDeLaLista: string, huellaDelLedger: string, boletos: number, intento = 1): Promise<{ lugar: number; huella: string }> {
  if (!Number.isInteger(boletos) || boletos < 1) throw new Error("No hay boletos");
  const huella = await sha256Hex(semilla(id, huellaDeLaLista, huellaDelLedger, intento));
  return { lugar: Number(BigInt(`0x${huella}`) % BigInt(boletos)), huella };
}

/** El sello de una wallet en un sorteo, con la llave que se publica al cerrar la lista:
 * HMAC-SHA256 de la dirección con esa llave (sus bytes), y de eso los primeros 16 caracteres. */
export async function selloDe(llave: string, wallet: string): Promise<string> {
  if (!esHuella(llave)) throw new Error("No es una llave de sellos");
  const bytes = Uint8Array.from(llave.match(/../g)!, (par) => parseInt(par, 16));
  const clave = await globalThis.crypto.subtle.importKey("raw", bytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const firma = await globalThis.crypto.subtle.sign("HMAC", clave, new TextEncoder().encode(wallet));
  return Array.from(new Uint8Array(firma), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

/** Lo que resulta de repetir la cuenta de un sorteo con lo que publica el sitio. */
export type Comprobacion = {
  /** La lista publicada tiene la huella que se anunció al cerrar. */
  lista: boolean;
  /** La llave de los sellos es la que se anunció, y quedó fuera por su sello justo quien no
   * lo traía. null: la lista sigue abierta, o en ese sorteo valía cualquier entrada. */
  sellos: boolean | null;
  /** Cada wallet tiene en la lista los boletos que le dan sus semanas. null: la lista sigue abierta.
   * Cuántas semanas lleva cada una lo cuenta el sitio: no sale entero de la red. */
  boletos: boolean | null;
  /** La cuenta señala el mismo boleto que anunció el sitio. null: todavía no hay ganador. */
  ganador: boolean | null;
  /** La pieza sale de la misma huella que señaló al ganador. */
  pieza: boolean | null;
  huellaDeLaLista: string;
  lugar: number | null;
  boleto: string | null;
  huella: string | null;
};

/** Repite en este navegador la cuenta de un sorteo. No le pregunta nada a nadie:
 * la huella del ledger se puede leer en cualquier explorador de la red. */
export async function comprobar(
  d: Pick<DetalleDelSorteo, "id" | "kind" | "closes_at" | "list" | "list_hash" | "ledger_hash" | "winner" | "treasure" | "rules" | "seal_commit" | "seal_key" | "entrants">,
): Promise<Comprobacion> {
  const huellaDeLaLista = await sha256Hex(textoDeLaLista(d.id, d.closes_at, d.list));
  const lista = huellaDeLaLista === d.list_hash;
  const sellos = await sellosEnOrden(d);
  const boletos = boletosEnOrden(d);
  if (!d.winner || !d.ledger_hash || d.list.length === 0) {
    return { lista, sellos, boletos, ganador: null, pieza: null, huellaDeLaLista, lugar: null, boleto: null, huella: null };
  }
  const { lugar, huella } = await elegir(d.id, huellaDeLaLista, d.ledger_hash, d.list.length, d.winner.attempt);
  const boleto = [...d.list].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))[lugar];
  return {
    lista, sellos, boletos, ganador: lista && boleto === d.winner.ticket && lugar === d.winner.position,
    pieza: d.treasure ? d.treasure.hash === huella : null, huellaDeLaLista, lugar, boleto, huella,
  };
}

/** ¿Los boletos de cada wallet salen de las semanas que publica el sitio, y son los de la lista?
 * En la pieza de un tema va uno por persona. Quien quedó fuera no lleva ninguno. */
export function boletosEnOrden(d: Pick<DetalleDelSorteo, "kind" | "rules" | "entrants" | "list">): boolean | null {
  if (!d.entrants.length || d.entrants.every((e) => e.weeks === null)) return null;
  const enLaLista = new Map<string, number>();
  for (const boleto of d.list) enLaLista.set(boleto.split(":")[0], (enLaLista.get(boleto.split(":")[0]) ?? 0) + 1);
  return d.entrants.every((e) => {
    const ganados = Math.floor((e.weeks ?? 0) / d.rules.weeks_per_ticket);
    const van = e.left_out ? 0 : d.kind === "topic" ? Math.min(1, ganados) : ganados;
    const puestos = enLaLista.get(e.tx) ?? 0;
    return (e.tickets ?? 0) === van && puestos === van && (e.left_out !== null || van > 0);
  });
}

/** ¿La llave publicada es la anunciada, y quedó fuera por su sello justo quien no lo traía?
 * Una wallet expulsada queda fuera por eso, traiga o no el sello. */
async function sellosEnOrden(d: Pick<DetalleDelSorteo, "rules" | "seal_commit" | "seal_key" | "entrants">): Promise<boolean | null> {
  if (!d.rules.site_entries_only || !d.seal_key) return null;
  if ((await sha256Hex(d.seal_key)) !== d.seal_commit) return false;
  for (const e of d.entrants) {
    if (e.left_out === "banned") continue;
    const delSitio = e.seal === (await selloDe(d.seal_key, e.wallet));
    if (delSitio === (e.left_out === "not_from_site")) return false;
  }
  return true;
}

// ================= La pieza: sale de una huella =================

export const ADJETIVOS = ["Amber", "Velvet", "Lucky", "Midnight", "Golden", "Coral", "Electric", "Quiet", "Wild", "Silver",
  "Radiant", "Hidden", "Bright", "Wandering", "First", "Dancing"] as const;
export const COSAS = ["Comet", "Lantern", "Compass", "Feather", "Crown", "Tide", "Ember", "Kite", "Garden", "Orbit", "Mask",
  "Drum", "Harbor", "Prism", "Seed", "Bell"] as const;
const COLORES = ["#ffb52e", "#ff5fa8", "#2fd6c3", "#b794ff", "#bde84a"];

/** ¿Es una huella de la que puede salir una pieza? */
export const esHuella = (texto: unknown): texto is string => typeof texto === "string" && HEX.test(texto);

function bytesDe(huella: string): number[] {
  if (!esHuella(huella)) throw new Error("No es una huella");
  const b: number[] = [];
  for (let i = 0; i < 64; i += 2) b.push(parseInt(huella.slice(i, i + 2), 16));
  return b;
}

/** El nombre de una pieza: "Golden Lantern". Va en inglés en todos los idiomas. */
export function nombreDeLaPieza(huella: string): string {
  const b = bytesDe(huella);
  return `${ADJETIVOS[b[26] % 16]} ${COSAS[b[27] % 16]}`;
}

const limpia = (texto: string) => texto.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function petalo(tipo: number, dist: number, rx: number, ry: number): string {
  const cy = 100 - dist;
  if (tipo === 1) return `<polygon points="100,${cy - ry} ${100 + rx},${cy} 100,${cy + ry} ${100 - rx},${cy}"/>`;
  if (tipo === 2) {
    return `<path d="M100,${cy + ry} C${100 + rx * 1.7},${cy} ${100 + rx * 0.5},${cy - ry} 100,${cy - ry}` +
      ` C${100 - rx * 0.5},${cy - ry} ${100 - rx * 1.7},${cy} 100,${cy + ry} Z"/>`;
  }
  return `<ellipse cx="100" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
}

/** El dibujo de una pieza, como SVG. Es el mismo del diseño que eligió Juan: cada
 * número del dibujo sale de un byte de la huella, así que no hay dos iguales.
 * `uid` distingue su degradado cuando hay varias piezas en la misma página. */
export function dibujoDelTreasure(huella: string, uid: string, titulo: string): string {
  const b = bytesDe(huella);
  const pool = COLORES.slice();
  const c1 = pool.splice(b[0] % 5, 1)[0], c2 = pool.splice(b[1] % 4, 1)[0], c3 = pool.splice(b[2] % 3, 1)[0];
  const n = 5 + (b[3] % 5), paso = 360 / n;
  const id = uid.replace(/[^A-Za-z0-9_-]/g, "");
  let s = `<svg viewBox="0 0 200 200" role="img" aria-label="${limpia(titulo)}" xmlns="http://www.w3.org/2000/svg">`;
  s += `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#3a2d6e"/><stop offset="1" stop-color="#1a1430"/></radialGradient></defs>`;
  s += `<circle cx="100" cy="100" r="96" fill="url(#${id})" stroke="#ffb52e" stroke-width="4"/>`;
  s += `<circle cx="100" cy="100" r="88" fill="none" stroke="${c3}" stroke-width="1.5" stroke-dasharray="${2 + (b[4] % 5)} ${4 + (b[5] % 6)}" opacity="0.85"/>`;
  const dist = 46 + (b[6] % 9), rx = 9 + (b[7] % 7), ry = 20 + (b[8] % 9), tipo = b[18] % 3;
  s += `<g fill="${c1}" opacity="0.93">`;
  for (let k = 0; k < n; k++) s += `<g transform="rotate(${(k * paso).toFixed(2)} 100 100)">${petalo(tipo, dist, rx, ry)}</g>`;
  s += "</g>";
  const dist2 = 30 + (b[9] % 8), rx2 = 6 + (b[10] % 5), ry2 = 12 + (b[11] % 8), tipo2 = b[19] % 3;
  s += `<g fill="${c2}" opacity="0.92">`;
  for (let k = 0; k < n; k++) s += `<g transform="rotate(${((k + 0.5) * paso).toFixed(2)} 100 100)">${petalo(tipo2, dist2, rx2, ry2)}</g>`;
  s += "</g>";
  const R = 30 + (b[12] % 8), r = 14 + (b[13] % 8), giro = (b[14] % 2) * (paso / 2), pts: string[] = [];
  for (let k = 0; k < n * 2; k++) {
    const rad = k % 2 ? r : R, ang = ((giro + (k * paso) / 2 - 90) * Math.PI) / 180;
    pts.push(`${(100 + rad * Math.cos(ang)).toFixed(1)},${(100 + rad * Math.sin(ang)).toFixed(1)}`);
  }
  s += `<polygon points="${pts.join(" ")}" fill="#1a1430" stroke="${c3}" stroke-width="2" stroke-linejoin="round"/>`;
  s += '<g fill="#fff4e4">';
  for (let k = 0; k < n; k++) {
    const a2 = (((k + (b[16] % 2 ? 0.5 : 0)) * paso - 90) * Math.PI) / 180;
    s += `<circle cx="${(100 + 81 * Math.cos(a2)).toFixed(1)}" cy="${(100 + 81 * Math.sin(a2)).toFixed(1)}" r="2.3"/>`;
  }
  s += "</g>";
  const gema = 8 + (b[15] % 4);
  s += `<circle cx="100" cy="100" r="${gema}" fill="${c3}"/><circle cx="${100 - gema / 3}" cy="${100 - gema / 3}" r="${(gema / 4).toFixed(1)}" fill="#fff4e4" opacity="0.75"/>`;
  return `${s}</svg>`;
}

const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19];

/** La tonada de una pieza: nueve notas que salen de su huella, en hercios. */
export function tonadaDe(huella: string): number[] {
  const b = bytesDe(huella);
  return Array.from({ length: 9 }, (_, i) => 523.25 * 2 ** (ESCALA[b[i + 16] % 9] / 12));
}

/** Una wallet, corta, para una lista: "rFan1…XXXX". */
export const walletCorta = (wallet: string) => (wallet.length > 14 ? `${wallet.slice(0, 6)}…${wallet.slice(-4)}` : wallet);
