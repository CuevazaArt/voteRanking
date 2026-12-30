// Xaman regresa en el navegador principal del teléfono, que puede no ser donde se pidió la
// firma. Ahí no están la sesión ni el voto: la página salía sin conectar y se volvía a
// votar. Aquí se nota, para decirlo (docs/FIRMA_EN_XAMAN.md, regla 5).

/** Cuándo pidió este navegador su última firma. Solo la hora. */
export const CLAVE_DE_LO_PEDIDO = "vr-pidio";
/** Más de lo que vive una solicitud en Xaman (diez minutos, xaman.py). */
export const VALE = 15 * 60_000;

export function anotarQuePidio(ahora = Date.now()): void {
  try {
    localStorage.setItem(CLAVE_DE_LO_PEDIDO, String(ahora));
  } catch {
    // Sin almacenamiento no se puede saber: se dirá que es otro navegador, y ahí tampoco está la sesión.
  }
}

/** Si esta página la abrió Xaman al volver, quita la marca de la dirección y dice si la firma se pidió en otro navegador. */
export function llegaDeOtroNavegador(ahora = Date.now()): boolean {
  const url = new URL(window.location.href);
  if (url.searchParams.get("back") !== "xaman") return false;
  url.searchParams.delete("back");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  try {
    const cuando = Number(localStorage.getItem(CLAVE_DE_LO_PEDIDO) ?? 0);
    return !(cuando > ahora - VALE);
  } catch {
    return true;
  }
}
