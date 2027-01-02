// ¿Este equipo tiene activada la huella, la cara o un PIN? Una wallet con passkey los necesita, y sin
// ellos la computadora pide una llave USB que casi nadie tiene (docs/OTHER_WALLETS.md, sección 1).

type Pregunta = { isUserVerifyingPlatformAuthenticatorAvailable?(): Promise<boolean> };

/** Solo dice que sí cuando el navegador contesta que no los hay; si no sabe, no se avisa de nada. Se
 * lo pregunta al navegador: la persona no ve nada, y la respuesta no sale de esta página. */
export async function faltaDesbloqueo(): Promise<boolean> {
  try {
    const navegador = (globalThis as { PublicKeyCredential?: Pregunta }).PublicKeyCredential;
    return (await navegador?.isUserVerifyingPlatformAuthenticatorAvailable?.()) === false;
  } catch {
    return false;
  }
}
