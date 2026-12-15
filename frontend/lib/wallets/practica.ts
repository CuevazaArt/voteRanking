import type { WalletConnector } from "./types";

// Modo práctica: una wallet de mentira para probar el voto sin instalar nada
// y sin tocar ninguna cadena. Sus votos solo viven en este navegador
// (lib/practice.ts) y la página lo dice siempre. Es lo que se usa mientras no
// hay clave de Xaman configurada.
const KEY = "vr-practice-wallet";
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const random = (length: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => (b % 36).toString(36)).join("");

function stored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export const practica: WalletConnector = {
  id: "practica",
  label: "Práctica", // el nombre visible sale del diccionario (wallet.practica)
  practice: true,

  async connect() {
    const address = stored() ?? `práctica-${random(6)}`;
    try {
      localStorage.setItem(KEY, address);
    } catch {
      // Sin almacenamiento: la wallet de práctica dura lo que dure la página.
    }
    return address;
  },

  async restore() {
    return stored();
  },

  async disconnect() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      // Nada que borrar.
    }
  },

  // No hay nada que firmar: se deja una pausa corta para que se sienta el
  // paso de la firma, y se inventa un identificador para el voto.
  async signVote() {
    await pause(900);
    return { signed: true, txid: `PRACTICA-${random(10).toUpperCase()}` };
  },
};
