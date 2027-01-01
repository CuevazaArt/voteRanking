// Xyra: una wallet que vive en su página web, en la computadora y en el celular. No se instala nada
// ni aquí ni en el aparato de la persona. Las direcciones y los mensajes son los de la pieza que
// publican sus autores (@xyrawallet/sdk 0.3.2, MIT, leída el 1 de enero de 2027).
import { NoFirmo, type Firmante, type Transaccion } from "./tipos.ts";
import { pedirEnVentana, soltarVentana } from "./ventanaWeb.ts";

const PAGINA = "https://wallet.xyra.now";
/** La red de prueba de XRPL, como la nombra Xyra. Va escrita en cada solicitud: la wallet no guarda una. */
const TESTNET = "xrpl-testnet";

const texto = (x: unknown) => (typeof x === "string" ? x : "");
const saludo = (dicho: Record<string, unknown>) => (dicho.type === "XYRA_WALLET_READY" ? { type: "XYRA_SITE_HELLO" } : undefined);

export const xyra: Firmante = {
  id: "xyra",
  label: "Xyra",
  conseguir: "https://www.xyra.now",
  donde: "ventana",

  esta: () => typeof window !== "undefined" && typeof window.open === "function",

  conectar: () => pedirEnVentana({
    url: `${PAGINA}/connect?network=${TESTNET}`,
    saludo,
    leer(dicho) {
      if (dicho.type !== "CONNECT_RESPONSE") return undefined;
      // Su botón de rechazar contesta lo mismo, con los campos vacíos.
      if (!texto(dicho.address)) throw new NoFirmo("cancelada");
      if (dicho.network !== TESTNET) throw new NoFirmo("otra_red");
      return texto(dicho.address);
    },
  }),

  async enTestnet() {
    return true;
  },

  firmar: (tx: Transaccion) => pedirEnVentana({
    url: `${PAGINA}/sign?tx=${encodeURIComponent(btoa(JSON.stringify(tx)))}&network=${TESTNET}`,
    saludo,
    leer(dicho) {
      if (dicho.type !== "SIGN_RESPONSE") return undefined;
      if (!texto(dicho.tx_blob)) throw new NoFirmo("cancelada");
      return texto(dicho.tx_blob);
    },
  }),

  soltar: soltarVentana,
};
