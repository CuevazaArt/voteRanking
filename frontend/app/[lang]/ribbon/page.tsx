import BotonCompartir from "@/components/Compartir";
import CintaDeTodos from "@/components/CintaDeTodos";
import type { PiezaDelMapa } from "@/components/CintaMapa";
import { Enlace } from "@/components/Idioma";
import { fetchEveryone, fetchRanking, fetchRankings } from "@/lib/api";
import { displayName } from "@/lib/explorer";
import { alternativas, textos } from "@/lib/i18n";
import { colorFor } from "@/lib/palette";
import { enFila, hayVotos, MINIMO, MUESTRA, muestraGrande, pruebaDe, vestir, type Conocido } from "@/lib/todos";
import type { TodosLosCandidatos } from "@/lib/types";

type Params = Promise<{ lang: string }>;
type SearchParams = Promise<{ sample?: string | string[] }>;

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const t = textos((await params).lang).todos;
  return {
    title: t.titulo, description: t.entrada, alternates: { languages: alternativas("/ribbon") },
    // Con candidatos inventados es una prueba: no se ofrece a los buscadores.
    ...(pruebaDe((await searchParams).sample) ? { robots: { index: false, follow: false } } : {}),
  };
}

/**
 * La muestra, con los títulos y los nombres de verdad donde el ranking existe:
 * solo esos llevan enlace. Los votos son inventados.
 */
async function laMuestra(lang: string): Promise<{ rankings: TodosLosCandidatos["rankings"]; existen: Set<string> }> {
  const hoy = await fetchRankings(lang);
  if (hoy.demo) return { rankings: MUESTRA, existen: new Set() };
  const suyos = MUESTRA.flatMap((m) => hoy.data.filter((r) => r.community === m.community && r.ranking === m.ranking));
  const conocidos = await Promise.all(suyos.map(async (r): Promise<Conocido> => {
    const filas = await fetchRanking(r.community, r.ranking, "today", undefined, lang);
    return { community: r.community, ranking: r.ranking, title: r.title, nombres: filas.demo ? {} : Object.fromEntries(filas.data.map((f) => [f.candidate, displayName(f)])) };
  }));
  return { rankings: vestir(MUESTRA, conocidos), existen: new Set(suyos.map((r) => `${r.community}/${r.ranking}`)) };
}

// La cinta de todos los candidatos (docs/CINTA_DE_TODOS.md). PROVISIONAL y solo
// para mirar. Juan, 23 de diciembre de 2026: "eventualmente los 3 opciones pero
// primero solo "la de todos"".
export default async function RibbonPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { lang } = await params;
  const todos = textos(lang);
  const t = todos.todos;
  const prueba = pruebaDe((await searchParams).sample);
  const deHoy = prueba ? null : await fetchEveryone(lang);
  const deVerdad = Boolean(deHoy && hayVotos(deHoy.rankings));
  const { rankings, existen } = prueba ? { rankings: muestraGrande(prueba, t.candidatoDePrueba, t.rankingDePrueba), existen: new Set<string>() }
    : deVerdad ? { rankings: deHoy!.rankings, existen: null } : await laMuestra(lang);
  const fila = enFila(rankings);
  const piezas = fila.map((p): PiezaDelMapa => ({
    id: p.id, slug: p.candidate, nombre: p.nombre, lugar: p.lugar, espera: p.espera, color: colorFor(p.ranking),
    dato: t.parte(p.total ? p.votos / p.total : 0), detalle: t.detalle(p.votos, p.total, p.titulo),
    href: !existen || existen.has(`${p.community}/${p.ranking}`) ? `/r/${encodeURIComponent(p.community)}/${encodeURIComponent(p.ranking)}` : undefined,
  }));
  return (
    <>
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      {!deVerdad && <p className="demo" role="note">{prueba ? t.muestraGrande(prueba) : t.muestra}</p>}
      <section className="card todos" aria-labelledby="todos-resumen">
        <h2 id="todos-resumen">{t.resumen(fila.length, rankings.length, fila.reduce((n, p) => n + p.votos, 0))}</h2>
        <CintaDeTodos piezas={piezas} deVerdad={deVerdad} podioVacio={t.podioVacio(MINIMO)} />
        <p>{t.regla} {t.minimo(MINIMO)}</p>
        <p className="note">{t.noEsVoto}</p>
      </section>
      <div className="juntos">
        <BotonCompartir destino="/ribbon" imagen="/image" texto={t.compartir} sobre={t.titulo} />
        <Enlace href="/#rankings" className="button-link">{todos.portada.rankings.titulo}</Enlace>
      </div>
    </>
  );
}
