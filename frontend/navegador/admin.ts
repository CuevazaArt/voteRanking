// Las páginas de muestra (/animations, /parties y /theater) abren solo para el
// admin desde el 28 de diciembre de 2026 (components/SoloElAdmin.tsx). Las
// pruebas que necesitan verlas entran como entra la consola en las suyas: el
// puente del foro contesta desde aquí que quien mira es un admin.
import type { BrowserContext } from "playwright";

export const ADMIN = { address: "rAdminDePruebaXXXXXXXXXXXXXXXXXXXX", role: "admin", muted_until: null };

/** En este contexto, la sesión es la de un admin. Va antes de abrir la página. */
export async function entrarComoAdmin(contexto: BrowserContext) {
  await contexto.route("**/api/forum/me", (route) => route.fulfill({ json: { member: ADMIN } }));
}
