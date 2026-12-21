// El índice del buscador en el servidor de la web. Se arma con la red en los
// seis idiomas y vive unos minutos en memoria: buscar no toca la base.
// Solo para el servidor: el navegador pide /api/names (components/SearchBox.tsx).
import { fetchNetwork, fetchTimeline, fetchTrends } from "./api";
import { indexar, type Indice } from "./busqueda";
import { CODIGOS } from "./i18n/idiomas";
import { prepararRed, type RedPreparada } from "./mapa";
import { apretar, entradasDeRedes, type ListaDeNombres } from "./nombres";

/** Cada cuánto se vuelve a pedir la lista: un tema nuevo tarda esto en poder buscarse. */
export const SEGUNDOS_DE_LA_LISTA = 300;

type Guardado = { hasta: number; indice: Indice; lista: ListaDeNombres; demo: boolean };
let guardado: Guardado | null = null;
let enCamino: Promise<Guardado> | null = null;

async function armar(): Promise<Guardado> {
  // El inglés es la base: si no responde, todo es de ejemplo. Un idioma que
  // falle se queda sin sus nombres y los demás siguen.
  const [base, ...resto] = await Promise.all(CODIGOS.map((c) => fetchNetwork(c, SEGUNDOS_DE_LA_LISTA)));
  const vacia = { nodes: [], rankings: [], edges: [] };
  const entradas = entradasDeRedes([base.data, ...resto.map((r) => (r.demo ? vacia : r.data))]);
  const completo = !base.demo && resto.every((r) => !r.demo);
  return {
    hasta: Date.now() + (completo ? SEGUNDOS_DE_LA_LISTA : 15) * 1000,
    indice: indexar(entradas), lista: apretar(entradas), demo: base.demo,
  };
}

export async function buscador(): Promise<Guardado> {
  if (guardado && guardado.hasta > Date.now()) return guardado;
  enCamino ??= armar().finally(() => { enCamino = null; });
  guardado = await enCamino;
  return guardado;
}

// ---- La red del mapa ----

/** Cada cuánto se refresca la red de cada idioma (y sus votos recientes). */
const SEGUNDOS_DEL_MAPA = 60;
type Mapa = { hasta: number; red: RedPreparada; actividad: Map<string, number>; brillo: Map<string, number>; demo: boolean };
const SEMANA = 7 * 86400;
const mapas = new Map<string, Mapa>();

/**
 * La red en un idioma, lista para recorrerla; qué rankings tuvieron votos en
 * los últimos 7 días, y qué candidatos brillan por los suyos (contando los mil
 * votos más nuevos: por eso su brillo se ve, pero no se dice en número). Se prepara una vez por minuto, no en cada visita: con
 * miles de nodos, leerla y ordenarla es lo caro.
 */
export async function mapaDe(idioma: string): Promise<Mapa> {
  const previo = mapas.get(idioma);
  if (previo && previo.hasta > Date.now()) return previo;
  const [red, tendencias, votos] = await Promise.all([
    fetchNetwork(idioma, SEGUNDOS_DEL_MAPA), fetchTrends(7, 24, idioma), fetchTimeline(undefined, 1000),
  ]);
  const idDe = new Map(red.data.rankings.map((r) => [`${r.community}/${r.slug}`, r.id]));
  const actividad = new Map<string, number>();
  for (const r of tendencias.data.rankings) {
    const id = idDe.get(`${r.community}/${r.ranking}`);
    if (id && r.recent_votes > 0) actividad.set(id, r.recent_votes);
  }
  const candidatos = new Map(red.data.nodes.map((n) => [n.slug, n.id]));
  const brillo = new Map<string, number>();
  for (const v of votos.data) {
    const id = candidatos.get(v.candidate);
    if (id && v.close_time > Date.now() / 1000 - SEMANA) brillo.set(id, (brillo.get(id) ?? 0) + 1);
  }
  const mapa = {
    hasta: Date.now() + (red.demo ? 5 : SEGUNDOS_DEL_MAPA) * 1000,
    red: prepararRed(red.data), actividad, brillo, demo: red.demo,
  };
  mapas.set(idioma, mapa);
  return mapa;
}
