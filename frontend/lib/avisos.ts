// Lo que contesta la página a algo que la persona pidió y no salió: además de
// leerse, suena a lo que fue (lib/lenguaje.ts). Está en un solo lugar, como los
// toques (`answerTouches`), para que ningún aviso nuevo se quede mudo ni suene a
// otra cosa.
//
// Solo cuenta lo que contesta: un aviso que sale solo, porque algo no cargó, se
// lee y no suena. Por eso se miran nada más los avisos (`role="alert"`) que salen
// después de tocar un botón, y se deja de mirar con el primero.
import { familiaDeLaFrase, type Familia } from "./lenguaje.ts";
import { say } from "./sound.ts";

/** Lo que se toca para pedir algo. Un enlace no: lleva a otra página, y lo que ahí no cargue no contesta a nada. */
const PIDE = 'button, input, select, [role="button"], [role="switch"]';
/** Un servidor que no contesta tarda en rendirse; después de esto ya no viene a cuento. */
const RATO = 25_000;
/** Los del recorrido del voto ya los dice su dibujo (lib/tactoDelVoto.ts). */
const YA_DICHO = ".recorrido";

/** Con qué suena un aviso que acaba de salir en este cambio de la página, o null si no salió ninguno. */
export function avisoEn(cambios: readonly MutationRecord[]): Familia | null {
  for (const { target, addedNodes } of cambios) {
    const donde = target instanceof Element ? target : target.parentElement;
    for (const nodo of [donde?.closest('[role="alert"]'), ...addedNodes]) {
      if (!(nodo instanceof Element)) continue;
      const aviso = nodo.matches('[role="alert"]') ? nodo : nodo.querySelector('[role="alert"]');
      const texto = aviso?.textContent?.trim();
      if (!aviso || !texto || aviso.closest(YA_DICHO) || aviso.querySelector(YA_DICHO)) continue;
      // Lo que no trae código lo revisó la propia página: un texto corto, un dato que falta.
      // `data-suena`: un aviso fijo que dice que algo se cayó, como que no se pudo leer el ledger.
      return aviso.getAttribute("data-suena") === "error" ? "error" : familiaDeLaFrase(texto) ?? "fallo";
    }
  }
  return null;
}

/** Contesta con su sonido a lo que se pidió y no salió. Devuelve cómo dejar de hacerlo. */
export function answerAlerts(): () => void {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const mira = new MutationObserver((cambios) => {
    const familia = avisoEn(cambios);
    if (!familia) return;
    deja();
    say(familia);
  });
  const deja = () => { clearTimeout(reloj); mira.disconnect(); };
  const pide = (e: Event) => {
    if (!e.isTrusted || !(e.target instanceof Element)) return;
    if (e.target.closest("a[href]")) return deja();
    if (!e.target.closest(PIDE)) return;
    deja();
    mira.observe(document.body, { childList: true, subtree: true, characterData: true });
    reloj = setTimeout(deja, RATO);
  };
  window.addEventListener("click", pide, true);
  window.addEventListener("change", pide, true);
  return () => {
    deja();
    window.removeEventListener("click", pide, true);
    window.removeEventListener("change", pide, true);
  };
}
