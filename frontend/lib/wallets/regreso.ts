// Adónde lleva Xaman a la persona cuando termina, al conectar y al firmar
// (docs/FIRMA_EN_XAMAN.md, regla 5).

/** La página que la persona ve ahora, con su idioma. Se mira al pedir, no antes:
 * al cambiar de idioma o de tema la página no se recarga y la dirección ya es otra.
 * Sin la consulta ni el ancla: pueden traer algo que no es de esta página. */
export const paginaDeAhora = (): string => window.location.origin + window.location.pathname;

/** ¿El sitio está en el mismo teléfono que Xaman? */
export const enElCelular = (): boolean =>
  typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: coarse)").matches);

/** La página donde pidió la firma, para que Xaman la abra al terminar. Sin esto,
 * Xaman solo ofrece "Close" y la persona se queda ahí sin ver su voto.
 *
 * Solo en el celular, donde el sitio y Xaman están en el mismo aparato: quien firma
 * escaneando el código de su computadora tiene la página en la otra pantalla.
 *
 * `app` y `web` van iguales a propósito: así Xaman mueve la pestaña que abrió si sigue
 * viva, y si no abre esta dirección, pero nunca las dos cosas. */
export function regreso(): { app: string; web: string } | undefined {
  if (!enElCelular()) return undefined;
  const pagina = paginaDeAhora();
  return { app: pagina, web: pagina };
}
