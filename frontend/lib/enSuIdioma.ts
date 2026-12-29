// El título de un tema y el nombre de un candidato en el idioma de la página, para
// lo que el navegador guardó cuando se leía en otro (lib/ultimo.ts, lib/eleccion.ts).
import { fetchRanking, fetchTopicInfo } from "./api";
import { displayName } from "./explorer";

/** null: el lector no contestó, o el tema ya no está. Con datos de ejemplo, solo si se practica. */
export async function pedirNombres(
  topic: string, candidate: string | undefined, idioma: string, practica = false,
): Promise<{ title: string; name?: string } | null> {
  try {
    const [info, filas] = await Promise.all([
      fetchTopicInfo(topic, idioma), candidate ? fetchRanking(topic, "today", undefined, idioma) : null,
    ]);
    if (!info.data || (info.demo && !practica)) return null;
    const fila = filas?.data.find((r) => r.candidate === candidate);
    return { title: info.data.title, ...(fila && { name: displayName(fila) }) };
  } catch {
    return null;
  }
}
