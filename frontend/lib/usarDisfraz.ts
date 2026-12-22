"use client";
import { useSyncExternalStore } from "react";
import { alCambiarDisfraz, disfrazPuesto, type IdDeDisfraz } from "./disfraces";

const enElServidor = (): IdDeDisfraz => "base";

/**
 * El disfraz que lleva la página (docs/DISFRACES.md). En el servidor y en el
 * primer cuadro es la base; enseguida, el de la fecha o el que la persona se
 * probó. Lo puso en <html> el guion de lib/disfraces.ts antes de pintar.
 */
export function useDisfraz(): IdDeDisfraz {
  return useSyncExternalStore(alCambiarDisfraz, disfrazPuesto, enElServidor);
}
