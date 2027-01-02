// Xyra: una wallet que vive en su página web, en la computadora y en el celular. No se instala nada
// ni aquí ni en el aparato de la persona. Las direcciones y los mensajes son los de la pieza que
// publican sus autores (@xyrawallet/sdk 0.3.2, MIT) y los de su manual (xyra.now/developers), leídos
// el 1 de enero de 2027.
import { logoDe } from "./logos.ts";
import { NoFirmo, type Firmante, type Transaccion } from "./tipos.ts";
import { pedirEnVentana, soltarVentana } from "./ventanaWeb.ts";

const PAGINA = "https://wallet.xyra.now";
/** La red de prueba de XRPL, como la nombra Xyra. Va escrita en cada solicitud: la wallet no guarda una. */
const TESTNET = "xrpl-testnet";

const texto = (x: unknown) => (typeof x === "string" ? x : "");

/** Abre su página con un número al azar. Su página lo repite al cargar y nosotros lo contestamos: así
 * sabe qué sitio pregunta aunque el navegador no se lo diga, y no le enseña a la persona un aviso de
 * sitio desconocido. */
function pedir(ruta: string, datos: string, leer: (dicho: Record<string, unknown>) => string | undefined): Promise<string> {
  const hs = [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, "0")).join("");
  return pedirEnVentana({
    url: `${PAGINA}/${ruta}?${datos}network=${TESTNET}&hs=${hs}`,
    saludo: ({ type, nonce }) => (type !== "XYRA_WALLET_READY" || (nonce !== undefined && nonce !== hs) ? undefined
      : { type: "XYRA_SITE_HELLO", ...(nonce === undefined ? {} : { nonce }) }),
    leer,
  });
}

export const xyra: Firmante = {
  id: "xyra",
  label: "Xyra",
  conseguir: "https://www.xyra.now",
  donde: "ventana",

  logo: () => logoDe("xyra"),
  esta: () => typeof window !== "undefined" && typeof window.open === "function",

  conectar: () => pedir("connect", "", (dicho) => {
    if (dicho.type !== "CONNECT_RESPONSE") return undefined;
    // Su botón de rechazar contesta lo mismo, con los campos vacíos.
    if (!texto(dicho.address)) throw new NoFirmo("cancelada");
    if (dicho.network !== TESTNET) throw new NoFirmo("otra_red");
    return texto(dicho.address);
  }),

  async enTestnet() {
    return true;
  },

  firmar: (tx: Transaccion) => pedir("sign", `tx=${encodeURIComponent(btoa(JSON.stringify(tx)))}&`, (dicho) => {
    if (dicho.type !== "SIGN_RESPONSE") return undefined;
    if (!texto(dicho.tx_blob)) throw new NoFirmo("cancelada");
    return texto(dicho.tx_blob);
  }),

  soltar: soltarVentana,
};
