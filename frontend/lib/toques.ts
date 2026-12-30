// Con qué sonido contesta cada cosa que se toca (docs/SONIDO_Y_ANIMACION.md).
// Lo usa `answerTouches` (lib/sound.ts), que oye los toques de toda la página:
// así ningún botón nuevo se queda mudo por olvido.
//
//  - Algo que cambia y se queda así (una casilla, un interruptor, una pestaña,
//    un botón que queda puesto): dos teclas, "switch".
//  - Todo lo demás que se toca (botones, enlaces, menús): una tecla, "tap".
//
// Lógica pura: se prueba en toques.test.ts.

/** Lo que alguien puede tocar y espera respuesta. Los campos para escribir no: ahí ya se ve el cursor. */
export const SE_TOCA =
  'a[href], button, summary, select, input[type="checkbox"], input[type="radio"], input[type="submit"], input[type="file"], [role="button"], [role="switch"], [role="tab"], [role="option"]';
/** Lo que se queda puesto o quitado después de tocarlo. */
export const SE_QUEDA =
  'select, input[type="checkbox"], input[type="radio"], [role="switch"], [role="tab"], [aria-pressed], .tab:not([aria-current])';
/** Lo que se queda callado: el botón de sonido, que contesta él mismo, y lo que lo pida (lo que apaga el sonido). */
export const CALLADO = ".sound-toggle, [data-sin-sonido]";
const IMPEDIDO = ':disabled, [aria-disabled="true"]';

type Tocado = Pick<Element, "closest" | "matches">;

/** El sonido de este toque, o null si no lleva. `aviso`: el del navegador, `click` o `change`. */
export function cueOf(target: Tocado, aviso = "click"): "tap" | "switch" | null {
  const que = target.closest(SE_TOCA);
  if (!que || que.matches(IMPEDIDO) || que.closest(CALLADO)) return null;
  // Una lista suena al abrirla y otra vez al elegir; las casillas ya sonaron al tocarlas.
  if (que.matches("select")) return aviso === "change" ? "switch" : "tap";
  if (aviso !== "click") return null;
  return que.matches(SE_QUEDA) ? "switch" : "tap";
}
