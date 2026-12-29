// Los votos de práctica por wallet (docs/PRACTICA.md): se guardan en el servidor, uno por tema y
// temporada, y siguen a la wallet entre aparatos. No son votos: no se firman, no cuestan y no
// cuentan. No es lib/practice.ts, los votos que un sitio sin clave de Xaman deja en el navegador.

/** Un voto de práctica como lo manda el lector (practice.py). */
export type VotoDePractica = {
  galaxy: string; galaxy_name: string | null; topic: string; title: string;
  season: number; season_ends_at: string | null; candidate: string; name: string | null;
  /** Qué textos quedaron en su idioma original. */
  lang_of?: Record<string, string>;
};
/** Lo que contestan las tres rutas: siempre la lista entera, la más reciente primero. */
export type Practicas = { votes: VotoDePractica[] };

type Estado = { de: string; votos: VotoDePractica[] | null };
type Pedir = (camino: string, opciones?: { method: string; body?: unknown }) => Promise<Practicas>;

/** Lo leído vale este rato. Después, al abrir otra página, se pide otra vez: pudo practicar en otro aparato. */
export const VALE_MS = 30_000;

/** Las prácticas de una sola persona a la vez, para toda la página: la mesa, la hoja y Trove
 * enseñan lo mismo. `de` dice de quién son y en qué idioma; vacío, de nadie. */
export function crearPracticas(pedir: Pedir, reloj: () => number = Date.now) {
  let estado: Estado = { de: "", votos: null };
  let turno = 0; // una respuesta vieja no pisa a una más nueva, ni a la de otra wallet
  let leido = 0; // cuándo se pidieron por última vez
  const oyentes = new Set<() => void>();
  const poner = (nuevo: Estado) => { estado = nuevo; for (const avisar of oyentes) avisar(); };
  async function mandar(camino: string, opciones?: { method: string; body?: unknown }) {
    const este = ++turno;
    const { de } = estado;
    const { votes } = await pedir(camino, opciones);
    if (este === turno) poner({ de, votos: votes });
  }
  return {
    ahora: () => estado,
    oir(avisar: () => void) { oyentes.add(avisar); return () => { oyentes.delete(avisar); }; },
    leer(de: string, lang: string) {
      if (estado.de === de && (!de || reloj() - leido < VALE_MS)) return;
      if (estado.de !== de) {
        turno += 1; // lo que venía en camino era de otra persona
        poner({ de, votos: null });
      }
      if (!de) return;
      leido = reloj();
      // Es una ayuda: si no se puede leer, la página sigue igual sin ella y la siguiente vez se vuelve a pedir.
      mandar(`account/practice?lang=${lang}`).catch(() => { if (estado.de === de) leido = 0; });
    },
    guardar: (topic: string, candidate: string, lang: string) => (
      mandar(`account/practice?lang=${lang}`, { method: "POST", body: { topic, candidate } })),
    quitar: (topic: string, lang: string) => (
      mandar(`account/practice/${encodeURIComponent(topic)}?lang=${lang}`, { method: "DELETE" })),
  };
}
