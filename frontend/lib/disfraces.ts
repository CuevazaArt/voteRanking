// Los disfraces del sitio (docs/DISFRACES.md). Decisión de Juan del 21 de
// diciembre de 2026, punto 17 de la revisión de la alpha: "Base neutra y
// temporadas". La base se queda todo el año (fondo de noche, colores vivos y
// confeti, sin símbolos de un país) y encima va un disfraz que cambia con la
// época. Verbena, la identidad de la alpha, pasó a ser un disfraz. El 22 de
// diciembre Juan fijó cuándo sale: "se puede usar durantes las fiestas patrias
// principales 5 de mayo y 16 de septiembre (el dia de muertos es otra fecha
// mexa pero no saturemos)".
//
// Un disfraz cambia solo adornos: la guirnalda, el dibujo del cielo, el listón
// del Ranking Ribbon y el marco de los dibujos. Nunca cambia un texto, un
// color de texto ni dónde están las cosas: el contraste y la lectura son los
// de la base (lib/verbena.test.ts).
//
// Lógica pura, sin React. Se prueba en disfraces.test.ts.

export const IDS_DE_DISFRAZ = [
  "base", "winter-lights", "carnival", "hanami", "verbena", "harvest-moon", "halloween",
] as const;
export type IdDeDisfraz = (typeof IDS_DE_DISFRAZ)[number];

/** [mes, día], con enero = 1. */
type Dia = readonly [number, number];

/**
 * El calendario: cada disfraz con su primer y su último día, los dos incluidos.
 * El resto del año va la base. Un disfraz puede salir más de una vez: Verbena
 * sale en torno al 5 de mayo y al 16 de septiembre (decisión de Juan). Cuántos
 * días dura cada vez no lo dijo: de tres días antes a un día después, de forma
 * PROVISIONAL, igual que las demás fechas. Cambiar una es cambiar un renglón
 * aquí y el mismo en GUION_DE_DISFRAZ (la prueba avisa si dejan de coincidir).
 */
export const TEMPORADAS: readonly { id: Exclude<IdDeDisfraz, "base">; desde: Dia; hasta: Dia }[] = [
  { id: "winter-lights", desde: [12, 1], hasta: [1, 6] },
  { id: "carnival", desde: [2, 1], hasta: [2, 29] },
  { id: "hanami", desde: [3, 15], hasta: [4, 20] },
  { id: "verbena", desde: [5, 2], hasta: [5, 6] },
  { id: "verbena", desde: [9, 13], hasta: [9, 17] },
  { id: "harvest-moon", desde: [10, 1], hasta: [10, 14] },
  { id: "halloween", desde: [10, 15], hasta: [10, 31] },
];

const numero = ([mes, dia]: Dia) => mes * 100 + dia;

/** El disfraz que toca un día del año. Fuera de temporada, la base. */
export function disfrazDelDia(mes: number, dia: number): IdDeDisfraz {
  const hoy = mes * 100 + dia;
  for (const { id, desde, hasta } of TEMPORADAS) {
    const [a, b] = [numero(desde), numero(hasta)];
    // Una temporada puede cruzar el año nuevo: de diciembre a enero.
    if (a <= b ? hoy >= a && hoy <= b : hoy >= a || hoy <= b) return id;
  }
  return "base";
}

/** El disfraz de una fecha, con el calendario de quien mira (su hora local). */
export const disfrazDe = (fecha: Date): IdDeDisfraz => disfrazDelDia(fecha.getMonth() + 1, fecha.getDate());

export function esDisfraz(valor: unknown): valor is IdDeDisfraz {
  return typeof valor === "string" && (IDS_DE_DISFRAZ as readonly string[]).includes(valor);
}

/** Donde el navegador guarda el disfraz que alguien se probó en /identity. Sin eso, manda la fecha. */
export const CLAVE_DE_DISFRAZ = "vr-disfraz";
export const ATRIBUTO_DE_DISFRAZ = "data-disfraz";

/**
 * El código mínimo que corre antes de pintar: le pone a <html> el disfraz de
 * hoy, o el que la persona se probó, para que la página no cambie de ropa a la
 * vista. Texto fijo, escrito de corrido como GUION_DE_ANIMACIONES (armado por
 * piezas, el compilador de Next lo entregaba roto). La prueba revisa, día por
 * día, que diga lo mismo que TEMPORADAS.
 */
export const GUION_DE_DISFRAZ =
  '(function(){try{var d="base",g=null;try{g=localStorage.getItem("vr-disfraz")}catch(e){}'
  + 'if(["base","winter-lights","carnival","hanami","verbena","harvest-moon","halloween"].indexOf(g)>=0)d=g;'
  + 'else{var n=new Date(),h=(n.getMonth()+1)*100+n.getDate();'
  + 'd=h>=1201||h<=106?"winter-lights":h>=201&&h<=229?"carnival":h>=315&&h<=420?"hanami":h>=502&&h<=506||h>=913&&h<=917?"verbena":h>=1001&&h<=1014?"harvest-moon":h>=1015&&h<=1031?"halloween":"base"}'
  + 'document.documentElement.setAttribute("data-disfraz",d)}catch(e){}})()';

// ---- Lo que sigue solo corre en el navegador ----

const AVISO = "vr-disfraz-cambio";

/** El disfraz que lleva la página ahora mismo. En el servidor, la base. */
export function disfrazPuesto(): IdDeDisfraz {
  if (typeof document === "undefined") return "base";
  const puesto = document.documentElement.getAttribute(ATRIBUTO_DE_DISFRAZ);
  return esDisfraz(puesto) ? puesto : "base";
}

/** El que alguien se probó y dejó guardado en este navegador, o null: manda la fecha. */
export function disfrazProbado(): IdDeDisfraz | null {
  try {
    const guardado = window.localStorage.getItem(CLAVE_DE_DISFRAZ);
    return esDisfraz(guardado) ? guardado : null;
  } catch {
    return null;
  }
}

/**
 * Se prueba un disfraz en este navegador, o con null vuelve al de la fecha.
 * No cambia nada para nadie más.
 */
export function probarDisfraz(id: IdDeDisfraz | null) {
  try {
    if (id) window.localStorage.setItem(CLAVE_DE_DISFRAZ, id);
    else window.localStorage.removeItem(CLAVE_DE_DISFRAZ);
  } catch {
    // Sin dónde guardar: se pone igual, y dura hasta cerrar la página.
  }
  document.documentElement.setAttribute(ATRIBUTO_DE_DISFRAZ, id ?? disfrazDe(new Date()));
  window.dispatchEvent(new Event(AVISO));
}

/** Avisa cada vez que la página cambia de disfraz. Devuelve cómo dejar de oír. */
export function alCambiarDisfraz(oyente: () => void): () => void {
  window.addEventListener(AVISO, oyente);
  return () => window.removeEventListener(AVISO, oyente);
}
