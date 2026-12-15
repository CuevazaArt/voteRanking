// Compara un diccionario con el de origen (es.ts) y dice en qué se apartan.
// Lógica pura, sin dependencias: la usan las pruebas (diccionarios.test.ts)
// para vigilar que cada idioma tenga las mismas claves, las mismas {marcas}
// en cada frase y funciones que aceptan lo mismo.
import { marcas } from "./rico.ts";

// Con qué se prueba cada función del diccionario: números que tocan el
// singular y los plurales, un texto y una lista. A cada función se le pasa
// el mismo valor en todos sus parámetros; las combinaciones que no le sirven
// al diccionario de origen (pedirle `.join` a un número) se saltan.
const MUESTRAS: readonly unknown[] = [0, 1, 2, 5, 21, "x", ["a", "b"]];

/** Claves donde un idioma puede traer textos de más (los avisos del servidor que sí traduce). */
const ABIERTAS = ["foro.errores"];

function llamar(fn: (...args: unknown[]) => unknown, muestra: unknown): { valor: unknown } | null {
  try {
    return { valor: fn(...Array.from({ length: Math.max(fn.length, 1) }, () => muestra)) };
  } catch {
    return null;
  }
}

const mismasMarcas = (a: string, b: string) => marcas(a).join("|") === marcas(b).join("|");

/** La lista de diferencias de `otro` frente a `origen`; vacía si tienen la misma forma. */
export function diferencias(origen: unknown, otro: unknown, ruta = ""): string[] {
  const aqui = ruta || "(raíz)";
  if (typeof origen !== typeof otro || Array.isArray(origen) !== Array.isArray(otro) || (origen === null) !== (otro === null)) {
    return [`${aqui}: debería ser ${Array.isArray(origen) ? "una lista" : typeof origen}`];
  }
  if (typeof origen === "string") {
    const texto = otro as string;
    if (origen.trim() && !texto.trim()) return [`${aqui}: está vacío`];
    if (!mismasMarcas(origen, texto)) {
      return [`${aqui}: las marcas no coinciden (${marcas(origen).join(", ") || "ninguna"} / ${marcas(texto).join(", ") || "ninguna"})`];
    }
    return [];
  }
  if (typeof origen === "function") {
    const fa = origen as (...args: unknown[]) => unknown;
    const fb = otro as (...args: unknown[]) => unknown;
    if (fa.length !== fb.length) return [`${aqui}: recibe ${fb.length} datos y debería recibir ${fa.length}`];
    const fallas: string[] = [];
    let probadas = 0;
    for (const muestra of MUESTRAS) {
      const a = llamar(fa, muestra);
      if (!a) continue;
      probadas += 1;
      const b = llamar(fb, muestra);
      const con = `con ${JSON.stringify(muestra)}`;
      if (!b) fallas.push(`${aqui}: falla ${con}`);
      else fallas.push(...diferencias(a.valor, b.valor, `${aqui} ${con}`));
    }
    if (probadas === 0) fallas.push(`${aqui}: ninguna muestra sirvió para probarla`);
    return fallas;
  }
  if (Array.isArray(origen)) {
    const lista = otro as unknown[];
    if (origen.length !== lista.length) return [`${aqui}: tiene ${lista.length} elementos y debería tener ${origen.length}`];
    return origen.flatMap((valor, i) => diferencias(valor, lista[i], `${ruta}[${i}]`));
  }
  if (origen && typeof origen === "object") {
    const a = origen as Record<string, unknown>;
    const b = otro as Record<string, unknown>;
    const fallas: string[] = [];
    for (const clave of Object.keys(a)) {
      const donde = ruta ? `${ruta}.${clave}` : clave;
      if (!(clave in b)) fallas.push(`${donde}: falta`);
      else fallas.push(...diferencias(a[clave], b[clave], donde));
    }
    if (!ABIERTAS.includes(ruta)) {
      for (const clave of Object.keys(b)) {
        if (!(clave in a)) fallas.push(`${ruta ? `${ruta}.` : ""}${clave}: sobra`);
      }
    }
    return fallas;
  }
  return [];
}

/** Todos los textos fijos de un diccionario (sin las funciones), para revisarlos en bloque. */
export function textosFijos(valor: unknown): string[] {
  if (typeof valor === "string") return [valor];
  if (Array.isArray(valor)) return valor.flatMap(textosFijos);
  if (valor && typeof valor === "object") return Object.values(valor).flatMap(textosFijos);
  return [];
}

/** Lo que devuelven las funciones de un diccionario con las muestras, para revisarlo en bloque. */
export function textosDeFunciones(valor: unknown): string[] {
  if (typeof valor === "function") {
    const fn = valor as (...args: unknown[]) => unknown;
    return MUESTRAS.flatMap((muestra) => {
      const r = llamar(fn, muestra);
      return r && typeof r.valor === "string" ? [r.valor] : [];
    });
  }
  if (Array.isArray(valor)) return valor.flatMap(textosDeFunciones);
  if (valor && typeof valor === "object") return Object.values(valor).flatMap(textosDeFunciones);
  return [];
}
