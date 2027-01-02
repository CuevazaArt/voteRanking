// El ícono que una extensión le entrega a la página para que la enseñe en su lista
// (docs/INDICATIVOS.md, "Wallets"). No lo copiamos ni lo guardamos: sale de la wallet instalada y
// solo se ve en el navegador de quien la tiene.
//
// Es un dato de fuera. Se acepta nada más una imagen escrita en la propia respuesta, con un tope de
// tamaño, y se pinta siempre con <img>, donde un SVG no puede correr código ni pedir nada a la red.

/** Más que esto no es un ícono. */
export const TOPE_DEL_ICONO = 200_000;
const IMAGEN = /^data:image\/(?:png|jpeg|webp|gif|svg\+xml)[;,]/i;

/** El ícono, si de verdad lo es. */
export function iconoSeguro(dicho: unknown): string | undefined {
  if (typeof dicho !== "string") return undefined;
  const limpio = dicho.trim();
  return limpio.length <= TOPE_DEL_ICONO && IMAGEN.test(limpio) ? limpio : undefined;
}

/** El de una wallet que se presenta con el Wallet Standard. La página avisa que está lista y cada
 * extensión contesta ahí mismo con su nombre y su ícono. No abre nada ni pide permiso de nada. */
export function iconoDelEstandar(nombre: string): string | undefined {
  if (typeof window === "undefined") return undefined;
  let icono: string | undefined;
  const register = (...wallets: unknown[]) => {
    for (const w of wallets) {
      const { name, icon } = (typeof w === "object" && w !== null ? w : {}) as { name?: unknown; icon?: unknown };
      if (name === nombre) icono ??= iconoSeguro(icon);
    }
    return () => {};
  };
  window.dispatchEvent(new CustomEvent("wallet-standard:app-ready", { detail: { register } }));
  return icono;
}
