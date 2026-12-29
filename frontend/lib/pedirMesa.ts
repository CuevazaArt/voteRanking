// Pide al lector lo que la hoja de la barra necesita para votar en un tema
// (lib/mesa.ts). Se guarda unos segundos: la barra lo adelanta al acercarse el
// dedo, y al soltar la hoja ya lo tiene.
import { fetchConfig, fetchRanking, fetchTopicInfo, fetchTrends } from "./api";
import { armarMesa, type Mesa } from "./mesa.ts";

const VIDA = 15_000;
const pedidas = new Map<string, { hasta: number; llega: Promise<MesaPedida> }>();

/** Aquí se acaba de votar: lo guardado trae la cuenta de antes, y la próxima vez se pide otra vez. */
export function olvidarMesa(topic: string) {
  for (const clave of pedidas.keys()) if (clave.endsWith(`/${topic}`)) pedidas.delete(clave);
}

/** "cerrado": ese tema no existe o ahora no se vota ahí. "falla": el lector no contestó. */
export type MesaPedida = Mesa | "cerrado" | "falla";

async function pedir(topic: string, lang: string, textos: Parameters<typeof armarMesa>[0]["textos"], practica: boolean): Promise<MesaPedida> {
  const [info, rows, config, tendencias] = await Promise.all([
    fetchTopicInfo(topic, lang), fetchRanking(topic, "today", undefined, lang), fetchConfig(), fetchTrends(7, 6, lang),
  ]);
  // Con datos de ejemplo solo se practica: un pago de verdad a un tema inventado se perdería.
  // Sin la configuración tampoco se vota: faltaría la cuenta a la que se paga.
  if ((info.demo || rows.demo || config.demo) && !practica) return "falla";
  if (!info.data) return "cerrado";
  return armarMesa({
    info: info.data, rows: rows.data, config: config.data, lang, textos, ahora: Date.now(),
    tendencias: tendencias.demo && !info.demo ? [] : tendencias.data.topics,
  }) ?? "cerrado";
}

export function pedirMesa(topic: string, lang: string, textos: Parameters<typeof armarMesa>[0]["textos"], practica: boolean): Promise<MesaPedida> {
  const clave = `${lang}/${topic}`;
  const antes = pedidas.get(clave);
  if (antes && antes.hasta > Date.now()) return antes.llega;
  const llega = pedir(topic, lang, textos, practica).catch((): MesaPedida => "falla");
  pedidas.set(clave, { hasta: Date.now() + VIDA, llega });
  void llega.then((m) => { if (m === "falla") pedidas.delete(clave); }); // lo que falló se vuelve a pedir
  return llega;
}
