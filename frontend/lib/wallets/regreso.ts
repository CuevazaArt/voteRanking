// Adónde lleva Xaman a la persona cuando termina de firmar (docs/FIRMA_EN_XAMAN.md, regla 5).

/** La página donde pidió la firma, para que Xaman la abra al terminar. Sin esto,
 * Xaman solo ofrece "Close" y la persona se queda ahí sin ver su voto.
 *
 * Solo en el celular, donde el sitio y Xaman están en el mismo aparato: quien firma
 * escaneando el código de su computadora tiene la página en la otra pantalla.
 *
 * `app` y `web` van iguales a propósito: así Xaman mueve la pestaña que abrió si sigue
 * viva, y si no abre esta dirección, pero nunca las dos cosas. */
export function regreso(): { app: string; web: string } | undefined {
  if (typeof window === "undefined" || !window.matchMedia?.("(pointer: coarse)").matches) return undefined;
  // Sin la consulta ni el ancla: pueden traer algo que no es de esta página.
  const pagina = window.location.origin + window.location.pathname;
  return { app: pagina, web: pagina };
}
