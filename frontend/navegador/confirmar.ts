// La hoja que pregunta antes de borrar (components/HojaDeConfirmar.tsx, docs/ACCESIBILIDAD.md): cómo
// la contestan las pruebas. Antes el sitio preguntaba con el aviso del navegador y las pruebas lo
// aceptaban con pagina.on("dialog"); desde el 28 de diciembre de 2026 pregunta con su propia hoja.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";

/** La hoja de confirmar, abierta. */
export const hojaDeConfirmar = (pagina: Page): Locator => pagina.locator("dialog.confirm-sheet[open]");

/**
 * Espera la pregunta y la devuelve. De paso revisa lo que toda pregunta cumple: es un diálogo de
 * aviso con nombre y descripción, el foco llega al botón que no hace nada y el botón que sí lo
 * hace dice qué hace. Con `accion`, además, que ese botón diga justo eso.
 */
export async function laPregunta(pagina: Page, accion?: string): Promise<Locator> {
  const hoja = hojaDeConfirmar(pagina);
  await hoja.waitFor();
  const dicho = await hoja.evaluate((h) => {
    const texto = (id: string | null) => (id ? document.getElementById(id)?.textContent ?? "" : "").trim();
    return {
      papel: h.getAttribute("role"),
      modal: h.matches(":modal"),
      nombre: texto(h.getAttribute("aria-labelledby")),
      descripcion: texto(h.getAttribute("aria-describedby")),
      si: h.querySelector("button.danger")?.textContent?.trim() ?? "",
      no: h.querySelector("button.secondary")?.textContent?.trim() ?? "",
      focoEnElNo: document.activeElement === h.querySelector("button.secondary"),
    };
  });
  assert.equal(dicho.papel, "alertdialog");
  assert.ok(dicho.modal, "la hoja de confirmar no es modal");
  assert.ok(dicho.nombre, "la hoja de confirmar no tiene nombre");
  assert.ok(dicho.descripcion, "la hoja de confirmar no dice qué pasa");
  assert.ok(dicho.si && dicho.no && dicho.si !== dicho.no, `los botones no se distinguen: ${dicho.si} / ${dicho.no}`);
  assert.ok(dicho.focoEnElNo, "el foco no llegó al botón que no hace nada");
  if (accion !== undefined) assert.equal(dicho.si, accion);
  return hoja;
}

/** La hoja ya se cerró y ya contestó: quien preguntó ya sabe la respuesta (lo que haga con ella puede tardar). */
export async function contestada(pagina: Page) {
  await hojaDeConfirmar(pagina).waitFor({ state: "hidden" });
  await pagina.waitForFunction(() => !document.querySelector("dialog.confirm-sheet .sheet-body"));
}

/** Dice que sí: toca el botón que lo hace y espera a que la hoja se cierre. */
export async function decirQueSi(pagina: Page, accion?: string) {
  const hoja = await laPregunta(pagina, accion);
  await hoja.locator("button.danger").click();
  await contestada(pagina);
}

/** Dice que no, con el botón que no hace nada, y espera a que la hoja se cierre. */
export async function decirQueNo(pagina: Page, accion?: string) {
  const hoja = await laPregunta(pagina, accion);
  await hoja.locator("button.secondary").click();
  await contestada(pagina);
}
