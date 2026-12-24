import { conRetoYRed } from "../cuenta.ts";
import { paginaDeAhora } from "./regreso.ts";

/** El hilo de la librería de Xaman (xumm-oauth2-pkce) que abre la ventana para
 * firmar. Vive en `window._XummPkce`. */
export type Hilo = { authorizeUrl(): string; vrUrl?: () => string; vrReto?: { nonce: string; red: string } };

/** Pone nuestro reto, la red de prueba y la página de ahora en la solicitud que abre la
 * librería. Ella vuelve a la página donde nació: quien cambiaba a español antes de
 * conectar regresaba en inglés, y quien cambiaba de tema, al tema anterior.
 * La librería no tiene una opción para eso: se envuelve la función que arma la
 * dirección. hiloDeXaman.test.ts lo prueba con la librería de verdad, para que
 * una versión nueva que la cambie no pase sin que lo sepamos. */
export function atarReto(hilo: Hilo | undefined, nonce: string, red: string): void {
  if (!hilo || typeof hilo.authorizeUrl !== "function") return;
  if (!hilo.vrUrl) {
    hilo.vrUrl = hilo.authorizeUrl.bind(hilo);
    hilo.authorizeUrl = () =>
      hilo.vrReto ? conRetoYRed(hilo.vrUrl!(), hilo.vrReto.nonce, hilo.vrReto.red, paginaDeAhora()) : hilo.vrUrl!();
  }
  hilo.vrReto = { nonce, red };
}
