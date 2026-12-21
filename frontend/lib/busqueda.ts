// El buscador (docs/BUSQUEDA.md): encuentra temas y personajes por su nombre
// en cualquiera de los seis idiomas, a medio escribir y con errores de dedo.
//
// Lógica pura, sin red ni React: la misma corre en el navegador (sugerencias
// al escribir) y en el servidor (la página de resultados). Trabaja sobre una
// lista ligera de nombres (lib/nombres.ts), no sobre la base.
import { CODIGOS } from "./i18n/idiomas.ts";

/** Algo que se puede encontrar: un ranking o un nodo de la red. */
export type Entrada = {
  /** El de la red: "node:12" o "ranking:3". */
  id: string;
  /** "ranking", o la clase del nodo ("comunidad", "candidato"…). */
  kind: string;
  slug: string;
  /** El nombre en cada idioma, en el orden de CODIGOS. "" = igual que en inglés. */
  nombres: string[];
  /** Solo en rankings: el slug de su comunidad. */
  comunidad?: string;
  /** Solo en rankings: ids de su comunidad, dimensión y región; también se buscan por ellas. */
  contexto?: string[];
  /** Solo en nodos: los rankings donde compite, o los que cuelgan de él. */
  rankings?: string[];
};

export type Hallazgo = {
  entrada: Entrada;
  puntos: number;
  /** El nombre que coincidió, si no es el que se muestra en el idioma de la página. */
  tambien?: string;
};

export type Resultado = {
  hallazgos: Hallazgo[];
  /** true si nada coincidió tal cual y esto es solo lo más parecido. */
  aproximado: boolean;
};

// ---- Plegar texto ----

const INICIALES = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
// Las vocales compuestas van en dos letras, como se teclean: 고 es el principio de 과.
const VOCALES = "ㅏ ㅐ ㅑ ㅒ ㅓ ㅔ ㅕ ㅖ ㅗ ㅗㅏ ㅗㅐ ㅗㅣ ㅛ ㅜ ㅜㅓ ㅜㅔ ㅜㅣ ㅠ ㅡ ㅡㅣ ㅣ".split(" ");
const FINALES = ["", ..."ㄱ ㄲ ㄱㅅ ㄴ ㄴㅈ ㄴㅎ ㄷ ㄹ ㄹㄱ ㄹㅁ ㄹㅂ ㄹㅅ ㄹㅌ ㄹㅍ ㄹㅎ ㅁ ㅂ ㅂㅅ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ".split(" ")];
const COMPUESTAS: Record<string, string> = {
  ㅘ: "ㅗㅏ", ㅙ: "ㅗㅐ", ㅚ: "ㅗㅣ", ㅝ: "ㅜㅓ", ㅞ: "ㅜㅔ", ㅟ: "ㅜㅣ", ㅢ: "ㅡㅣ",
  ㄳ: "ㄱㅅ", ㄵ: "ㄴㅈ", ㄶ: "ㄴㅎ", ㄺ: "ㄹㄱ", ㄻ: "ㄹㅁ", ㄼ: "ㄹㅂ", ㄽ: "ㄹㅅ", ㄾ: "ㄹㅌ", ㄿ: "ㄹㅍ", ㅀ: "ㄹㅎ", ㅄ: "ㅂㅅ",
};

/** Una sílaba coreana en letras sueltas, para que "고야" encuentre "고양이". */
function letras(texto: string): string {
  return texto.replace(/[가-힣]/g, (s) => {
    const n = s.charCodeAt(0) - 0xac00;
    return INICIALES[Math.floor(n / 588)] + VOCALES[Math.floor((n % 588) / 28)] + FINALES[n % 28];
  }).replace(/[ㅘ-ㅚㅝ-ㅟㅢㄳㄵㄶㄺ-ㅀㅄ]/g, (c) => COMPUESTAS[c] ?? c);
}

const SUELTAS: Record<string, string> = { ß: "ss", æ: "ae", œ: "oe", ø: "o", ł: "l", đ: "d", ı: "i" };

/**
 * El texto como se compara: sin mayúsculas, acentos ni signos; las letras
 * anchas como las normales; katakana e hiragana iguales; el coreano, letra
 * por letra.
 */
export function plegar(texto: string): string {
  const base = texto
    // Letra coreana suelta: NFKC la volvería otra; se aparta antes.
    .replace(/[^ㄱ-ㅣ]+/g, (t) => t.normalize("NFKC"))
    .toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "").normalize("NFC")
    .replace(/[ßæœøłđı]/g, (c) => SUELTAS[c])
    // Katakana -> hiragana, y sin la raya que alarga la vocal.
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/ー/g, "")
    .replace(/['’`´]/g, "")
    // C, C++ y C# son tres lenguajes: + y # se quedan.
    .replace(/[^\p{L}\p{N}\p{M}+#]+/gu, " ")
    .trim();
  return letras(base);
}

/** La otra forma de escribir el alemán sin sus letras: "Käse" también es "kaese". */
const conDigrafos = (texto: string) =>
  texto.toLowerCase().normalize("NFC").replace(/[äöü]/g, (c) => ({ ä: "ae", ö: "oe", ü: "ue" })[c]!);

/** ¿Escritura sin espacios (o donde los espacios se ponen al gusto)? */
const SIN_ESPACIOS = /[぀-ヿ㐀-鿿ㄱ-ㅣ]/;
const SOLO_INICIALES = /^[ㄱ-ㅎ]{2,}$/;

/** Las consonantes iniciales de un texto coreano: 해리 포터 -> ㅎㄹㅍㅌ. */
export function iniciales(texto: string): string {
  return [...texto.normalize("NFC")].map((s) => {
    const n = s.charCodeAt(0) - 0xac00;
    return n >= 0 && n < 11172 ? INICIALES[Math.floor(n / 588)] : "";
  }).join("");
}

// ---- El índice ----

type Clave = {
  /** Cuál de los nombres es (posición en CODIGOS); -1 si es el slug. */
  idioma: number;
  texto: string;
  pegado: string;
  palabras: string[];
  iniciales: string;
};
type Ficha = { entrada: Entrada; claves: Clave[]; contexto: string[] };
export type Indice = { fichas: Ficha[]; porId: Map<string, Entrada> };

const clave = (idioma: number, original: string, ini = ""): Clave => {
  const texto = plegar(original);
  return { idioma, texto, pegado: texto.replaceAll(" ", ""), palabras: texto.split(" ").filter(Boolean), iniciales: ini };
};

/** Las formas de buscar un nombre en todos los idiomas, sin repetir. */
function claves(e: Entrada): Clave[] {
  const vistas = new Set<string>();
  const salida: Clave[] = [];
  const sumar = (c: Clave) => {
    if (!c.texto || vistas.has(c.texto)) return;
    vistas.add(c.texto);
    salida.push(c);
  };
  e.nombres.forEach((nombre, i) => {
    if (!nombre) return;
    sumar(clave(i, nombre, /[가-힣]/.test(nombre) ? iniciales(nombre) : ""));
    if (CODIGOS[i] === "de" && /[äöü]/i.test(nombre)) sumar(clave(i, conDigrafos(nombre)));
  });
  sumar(clave(-1, e.slug.replaceAll("-", " ")));
  return salida;
}

export function indexar(entradas: Entrada[]): Indice {
  const porId = new Map(entradas.map((e) => [e.id, e]));
  const propias = new Map(entradas.map((e) => [e.id, claves(e)]));
  return {
    porId,
    fichas: entradas.map((entrada) => ({
      entrada,
      claves: propias.get(entrada.id)!,
      contexto: [...new Set((entrada.contexto ?? []).flatMap((id) => (propias.get(id) ?? []).flatMap((c) => c.palabras)))],
    })),
  };
}

/** El nombre en un idioma; si no hay traducción, el original en inglés. */
export function nombreEn(e: Entrada, idioma: string): string {
  return e.nombres[(CODIGOS as readonly string[]).indexOf(idioma)] || e.nombres[0] || e.slug;
}

// ---- Parecido ----

/**
 * Letras de diferencia entre `a` y el principio de `b` (o todo `b`, si
 * `entero`), contando el cambio de dos letras vecinas como un solo error.
 * Se rinde y devuelve tope + 1 en cuanto se pasa del tope.
 */
export function distancia(a: string, b: string, tope: number, entero = false): number {
  if (a.length - b.length > tope || (entero && b.length - a.length > tope)) return tope + 1;
  const n = Math.min(b.length, a.length + tope);
  let antes: number[] = [];
  let previa = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const fila = [i];
    let menor = i;
    for (let j = 1; j <= n; j++) {
      let v = Math.min(previa[j] + 1, fila[j - 1] + 1, previa[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, antes[j - 2] + 1);
      fila[j] = v;
      if (v < menor) menor = v;
    }
    if (menor > tope) return tope + 1;
    antes = previa;
    previa = fila;
  }
  return Math.min(tope + 1, entero ? previa[n] : Math.min(...previa));
}

/** Cuántos errores se perdonan: ninguno en palabras muy cortas. */
function perdon(palabra: string): number {
  // Un kana dice más que una letra latina, y una sílaba coreana son dos o tres letras.
  const largo = palabra.length + (/[぀-ヿ]/.test(palabra) ? 1 : /[ㄱ-ㅣ]/.test(palabra) ? -1 : 0);
  return largo < 4 ? 0 : largo < 8 ? 1 : 2;
}
/** En palabras de cuatro letras un error ya es mucho: se comparan enteras, no por su principio. */
const entera = (palabra: string) => palabra.length < 5 && !SIN_ESPACIOS.test(palabra);

// ---- Buscar ----

type Consulta = { texto: string; pegado: string; palabras: string[]; sinEspacios: boolean };

/** ¿Está esta palabra de la consulta en la clave? */
const tiene = (c: { palabras: string[]; pegado?: string }, p: string) =>
  c.palabras.some((w) => w.startsWith(p)) || (SIN_ESPACIOS.test(p) && Boolean(c.pegado?.includes(p)));

/** Qué tan bien coincide tal cual, de 0 (nada) a 100 (igual). */
function exacto(q: Consulta, ficha: Ficha): [number, Clave | null] {
  let mejor = 0;
  let cual: Clave | null = null;
  for (const c of ficha.claves) {
    let puntos = 0;
    if (c.texto === q.texto || c.pegado === q.pegado) puntos = 100;
    else if (c.texto.startsWith(q.texto) || c.pegado.startsWith(q.pegado)) puntos = 90;
    else if (c.texto.includes(` ${q.texto}`)) puntos = 82;
    else if (c.iniciales && SOLO_INICIALES.test(q.pegado) && c.iniciales.includes(q.pegado)) puntos = 76;
    else if (q.palabras.length > 1 && q.palabras.every((p) => tiene(c, p))) puntos = 74;
    // En medio: "berry" en "strawberry". Dentro de una sola palabra, salvo donde no hay espacios.
    else if (q.sinEspacios ? c.pegado.includes(q.pegado) : q.pegado.length >= 3 && c.palabras.some((w) => w.includes(q.pegado))) puntos = 66;
    else if (ficha.contexto.length && q.palabras.every((p) => tiene(c, p) || tiene({ palabras: ficha.contexto }, p))) puntos = 50;
    // Un nombre corto que coincide vale más que una pregunta larga que lo menciona.
    if (puntos) puntos -= Math.min(6, Math.max(0, c.pegado.length - q.pegado.length) / 8);
    if (puntos > mejor) { mejor = puntos; cual = c; }
  }
  return [mejor, cual];
}

/** Lo más parecido: perdona errores de dedo y, en frases, alguna palabra de más. */
function parecido(q: Consulta, ficha: Ficha): [number, Clave | null] {
  let mejor = 0;
  let cual: Clave | null = null;
  for (const c of ficha.claves) {
    let errores = 0;
    let aciertos = 0;
    let peso = 0;
    for (const p of q.palabras) {
      const tope = perdon(p);
      let d = tiene(c, p) ? 0 : tope + 1;
      if (d && tope) {
        for (const w of c.palabras) d = Math.min(d, distancia(p, w, tope, entera(p)));
        // Sin espacios no hay palabras: se compara con el principio del nombre entero.
        if (SIN_ESPACIOS.test(p) || q.palabras.length === 1) d = Math.min(d, distancia(p, c.pegado, tope, entera(p)));
      }
      if (d <= tope) { aciertos++; errores += d; peso += p.length; }
    }
    // Más de la mitad de lo escrito tiene que estar: "the" solo no cuenta como parecido.
    if (!aciertos || peso * 2 <= q.pegado.length) continue;
    const puntos = 45 * (aciertos / q.palabras.length) - 7 * errores
      - Math.min(4, Math.abs(c.pegado.length - q.pegado.length) / 6);
    if (puntos > mejor) { mejor = puntos; cual = c; }
  }
  return [mejor, cual];
}

/** Los rankings y las comunidades son por donde se entra: van antes si empatan. */
const ORDEN: Record<string, number> = { ranking: 0, comunidad: 1, candidato: 2 };

/**
 * Busca en todos los idiomas a la vez. Primero, lo que coincide tal cual; solo
 * si no hay nada, lo más parecido (`aproximado`).
 */
export function buscar(indice: Indice, consulta: string, idioma: string, limite = 8): Resultado {
  const texto = plegar(consulta.slice(0, 100));
  if (!texto) return { hallazgos: [], aproximado: false };
  const q: Consulta = {
    texto, pegado: texto.replaceAll(" ", ""), palabras: [...new Set(texto.split(" "))], sinEspacios: SIN_ESPACIOS.test(texto),
  };
  const suyo = (CODIGOS as readonly string[]).indexOf(idioma);
  const pasar = (medir: typeof exacto) => {
    const lista: Hallazgo[] = [];
    for (const ficha of indice.fichas) {
      const [puntos, c] = medir(q, ficha);
      if (!puntos || !c) continue;
      const { entrada } = ficha;
      const visto = nombreEn(entrada, idioma);
      const propio = c.idioma === suyo || plegar(visto) === c.texto;
      lista.push({
        entrada,
        puntos: puntos + (propio ? 3 : 0) + Math.min(2, Math.log10(1 + (entrada.rankings?.length ?? 0))),
        ...(propio || c.idioma < 0 ? {} : { tambien: entrada.nombres[c.idioma] }),
      });
    }
    return lista;
  };
  let hallazgos = pasar(exacto);
  const aproximado = !hallazgos.length;
  if (aproximado) {
    hallazgos = pasar(parecido);
    // Lo que queda muy por debajo del mejor parecido solo estorba.
    const tope = Math.max(0, ...hallazgos.map((h) => h.puntos));
    hallazgos = hallazgos.filter((h) => h.puntos >= tope - 10);
  }
  hallazgos.sort((a, b) =>
    b.puntos - a.puntos
    || (ORDEN[a.entrada.kind] ?? 3) - (ORDEN[b.entrada.kind] ?? 3)
    || (a.entrada.id < b.entrada.id ? -1 : 1));
  return { hallazgos: hallazgos.slice(0, limite), aproximado: aproximado && hallazgos.length > 0 };
}
