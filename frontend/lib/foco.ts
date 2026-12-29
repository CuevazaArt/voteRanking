/**
 * Pone el foco en el primero que lo acepte. Un botón apagado, escondido en el menú cerrado
 * o que ya no está en la página lo rechaza sin avisar, y el teclado se quedaba en ninguna parte.
 */
export function enfocarElPrimero(...quienes: (HTMLElement | null | undefined)[]): boolean {
  return quienes.some((quien) => {
    if (!quien?.isConnected) return false;
    quien.focus({ preventScroll: true });
    return document.activeElement === quien;
  });
}

/** Después de que la página ya cambió: lo que se quitó no puede recibir el foco. */
export const alPintar = (hacer: () => void) => { setTimeout(hacer, 50); };

/** El botón del menú, donde vive la cuenta en el celular. */
export const elBotonDelMenu = () => document.querySelector<HTMLElement>(".menu-boton");
