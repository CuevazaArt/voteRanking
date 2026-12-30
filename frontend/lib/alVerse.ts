// Lo que quiere sonar o festejar con la página oculta espera a que la persona
// vuelva (docs/SONIDO_Y_ANIMACION.md). Quien firma en Xaman no está mirando
// esta página: el voto puede confirmarse mientras tanto, y la fiesta que
// empezaba ahí se perdía entera. La vibración ya esperaba (lib/tactoDelVoto.ts).

/** ¿Nadie está viendo la página? */
export const oculta = (): boolean => typeof document !== "undefined" && document.visibilityState === "hidden";

/** Hace algo ya, si la página se ve; si no, en cuanto se vuelva a ver. Devuelve cómo olvidarlo. */
export function alVerse(haz: () => void): () => void {
  if (!oculta()) {
    haz();
    return () => {};
  }
  const mira = () => {
    if (oculta()) return;
    olvida();
    haz();
  };
  const olvida = () => document.removeEventListener("visibilitychange", mira);
  document.addEventListener("visibilitychange", mira);
  return olvida;
}
