// Solo para las pruebas: un oído. Con las notas que se le pidieron al audio de
// mentira (audio.ts) dice qué familia del lenguaje sonoro se oyó.
import { FAMILIAS, type Familia } from "../lenguaje.ts";
import { familyNotes, wakeOnTouch, type Note } from "../sound.ts";
import { audioDeMentira } from "./audio.ts";

const ms = (s: number) => Math.round(s * 1000);
/** A qué hora entra cada golpe, contada desde el primero: el ritmo distingue a cada familia. */
const ritmo = (horas: number[]) => [...new Set(horas.map((h) => ms(h - Math.min(...horas))))].sort((a, b) => a - b).join(" ");
const golpes = (n: Note) => (n.voice === "palma" ? [0, 0.012, 0.026] : [0]).map((d) => n.at + d);
const DE_CADA_UNA = new Map(FAMILIAS.map((f) => [ritmo(familyNotes(f).flatMap(golpes)), f]));
if (DE_CADA_UNA.size !== FAMILIAS.length) throw new Error("dos familias llevan el mismo ritmo");

type Nodo = { buffer?: unknown; va: Nodo | null };
/** La toma por la que sale una nota: el tono pasa por su volumen; el ruido, además, por su filtro. */
const toma = (n: Nodo) => (n.buffer ? n.va?.va?.va : n.va?.va) ?? n;

/** Las familias que se oyen en estas notas, en orden. Lo que no es de ninguna sale con su ritmo: un toque es "0". */
export function familiasEn(notas: readonly { cuando: number; sale: unknown }[]): (Familia | string)[] {
  const porToma = new Map<unknown, number[]>();
  for (const { cuando, sale } of notas) {
    const t = toma(sale as Nodo);
    porToma.set(t, [...(porToma.get(t) ?? []), cuando]);
  }
  return [...porToma.values()].map((horas) => DE_CADA_UNA.get(ritmo(horas)) ?? ritmo(horas));
}

/**
 * Le pone oído a la página de pagina.ts, ya con un primer toque. Los clics de la
 * prueba cuentan como de la persona: lo que solo oye a la persona, los oye.
 */
export function ponerOido(window: Window & typeof globalThis) {
  const { Contexto, contextos, notas } = audioDeMentira(() => performance.now());
  Object.assign(window, { AudioContext: Contexto });
  const agrega = window.addEventListener.bind(window);
  window.addEventListener = ((tipo: string, oye: (e: Event) => void, como?: AddEventListenerOptions) => agrega(tipo, (e) => oye(new Proxy(e, {
    get: (de, k) => (k === "isTrusted" ? true : typeof de[k as keyof Event] === "function" ? (de[k as keyof Event] as () => void).bind(de) : de[k as keyof Event]),
  })), como)) as typeof window.addEventListener;
  wakeOnTouch();
  window.dispatchEvent(new window.Event("click"));
  contextos[0].permite();
  let hasta = notas.length;
  return {
    /** Las familias que se oyeron desde la última vez que se preguntó. Los toques y la música no son de ninguna. */
    oyo(): Familia[] {
      const nuevas = notas.slice(hasta);
      hasta = notas.length;
      return familiasEn(nuevas).filter((f): f is Familia => (FAMILIAS as readonly string[]).includes(f));
    },
  };
}
