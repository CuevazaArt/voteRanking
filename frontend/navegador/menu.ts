// En el celular los enlaces, el idioma y la cuenta viven en el menú de la cabecera (docs/PUERTAS.md).
import type { Page } from "playwright";

/** Abre el menú si la pantalla es de celular y está cerrado. En la computadora no hace nada. */
export async function abrirMenu(pagina: Page) {
  const boton = pagina.locator(".menu-boton");
  if (await boton.isVisible() && !await pagina.locator(".menu-hoja").isVisible()) await boton.click();
}
