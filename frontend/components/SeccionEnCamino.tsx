import { useTextos } from "./Idioma";

/**
 * El lugar de una sección que se pide desde el navegador, mientras llega. Con su
 * título y su alto (`.en-camino` en app/globals.css), lo de abajo casi no se mueve.
 */
export default function SeccionEnCamino({ clase, titulo }: { clase: string; titulo: string }) {
  const { cargando } = useTextos().comun;
  return (
    <section className={`card ${clase} en-camino`} aria-busy="true" aria-label={titulo}>
      <h2>{titulo}</h2>
      <p className="note">{cargando}</p>
    </section>
  );
}
