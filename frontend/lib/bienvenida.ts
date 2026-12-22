// La bienvenida de la portada (docs/BIENVENIDA.md) se puede ocultar, y el
// navegador lo recuerda. La página llega siempre con la bienvenida abierta;
// este guion corre antes de pintar y, si la persona ya la ocultó, le pone a
// <html> la marca con la que la hoja de estilos (app/bienvenida.css) la
// pliega. Así quien vuelve no la ve abrirse y cerrarse.

/** Donde el navegador recuerda que la bienvenida se ocultó. */
export const CLAVE_DE_BIENVENIDA = "vr-bienvenida";
/** El atributo de <html>: "oculta" o nada. */
export const ATRIBUTO_DE_BIENVENIDA = "data-bienvenida";
export const OCULTA = "oculta";

export const GUION_DE_BIENVENIDA =
  `try{if(localStorage.getItem(${JSON.stringify(CLAVE_DE_BIENVENIDA)})===${JSON.stringify(OCULTA)})`
  + `document.documentElement.setAttribute(${JSON.stringify(ATRIBUTO_DE_BIENVENIDA)},${JSON.stringify(OCULTA)})}catch(e){}`;

/** ¿Está plegada ahora? */
export function bienvenidaOculta(): boolean {
  return document.documentElement.getAttribute(ATRIBUTO_DE_BIENVENIDA) === OCULTA;
}

/** Pliega o abre la bienvenida y lo recuerda en este navegador. */
export function ocultarBienvenida(oculta: boolean) {
  if (oculta) document.documentElement.setAttribute(ATRIBUTO_DE_BIENVENIDA, OCULTA);
  else document.documentElement.removeAttribute(ATRIBUTO_DE_BIENVENIDA);
  try {
    if (oculta) localStorage.setItem(CLAVE_DE_BIENVENIDA, OCULTA);
    else localStorage.removeItem(CLAVE_DE_BIENVENIDA);
  } catch {
    // Sin almacenamiento: dura lo que dure la página.
  }
}
