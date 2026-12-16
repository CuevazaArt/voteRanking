/** El título de la pestaña de una página: "Página · voteRanking", igual que
 * la plantilla del layout. Lo usan las páginas que no pueden declarar su
 * título al servidor, como la de "no existe". */
export const tituloDePagina = (pagina: string, sitio: string): string => `${pagina} · ${sitio}`;
