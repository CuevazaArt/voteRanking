type Consulta = Record<string, string | string[] | undefined>;

/**
 * Los filtros de un enlace compartido antes de las palabras del glosario
 * (`?community=…&ranking=…`, y antes `?comunidad=…`) siguen abriendo lo mismo.
 */
export const conPalabrasDeHoy = (p: Consulta): Consulta => ({
  ...p, galaxy: p.galaxy ?? p.community ?? p.comunidad, topic: p.topic ?? p.ranking,
});
