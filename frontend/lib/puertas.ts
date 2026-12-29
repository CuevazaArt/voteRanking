/**
 * Lo que un ancla (#my-ribbon) encuentra detrás de una puerta: la puerta misma o
 * algo que está adentro. null si vive en otra parte o no existe (docs/PUERTAS.md).
 */
export function laPuertaDe(ancla: string, seccion: HTMLElement | null): HTMLElement | null {
  let id = ancla.replace(/^#/, "");
  try { id = decodeURIComponent(id); } catch { /* un ancla mal escrita se busca tal cual */ }
  if (!id || !seccion) return null;
  const destino = seccion.ownerDocument.getElementById(id);
  return destino && seccion.contains(destino) ? destino : null;
}
