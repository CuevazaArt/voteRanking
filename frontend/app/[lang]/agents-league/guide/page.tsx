import { notFound } from "next/navigation";
import ConIndice from "@/components/ConIndice";
import EnlaceAfuera from "@/components/EnlaceAfuera";
import { Enlace } from "@/components/Idioma";
import ReglasVigentes from "@/components/ReglasVigentes";
import Rico from "@/components/Rico";
import { fetchBoleta } from "@/lib/api";
import { alternativas, textos } from "@/lib/i18n";
import { LectorCaido } from "@/lib/lectorCaido";
import { GUIA_DE_LIGA, HERRAMIENTA, LIGA, MI_AGENTE } from "@/lib/liga";
import { VERSION_DE_LAS_REGLAS } from "@/lib/manual";

/** Se arma en cada visita: encenderla o apagarla se nota al momento (como app/[lang]/piece-draw). */
export const dynamic = "force-dynamic";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).liga;
  return { title: `${t.guia.titulo} · ${t.nombre}`, description: t.guia.descripcion, alternates: { languages: alternativas(GUIA_DE_LIGA) }, robots: { index: false } };
}

// La guía de la liga (docs/LIGA_DE_AGENTES.md), para el dueño y para su agente. Todo
// está en el HTML, sin JavaScript: muchos agentes leen la página sin abrir un navegador.
export default async function LeagueGuidePage({ params }: { params: Params }) {
  const { lang } = await params;
  const todos = textos(lang);
  const t = todos.liga;
  const g = t.guia;
  const boleta = await fetchBoleta(lang);
  if (boleta === "apagado") notFound();
  // Sin respuesta nadie sabe si está encendida: se dice que la página no cargó, sin contar qué hay aquí.
  if (!boleta) throw new LectorCaido("/league/ballot");
  const validan = boleta.edition?.votes_to_validate ?? boleta.votes_to_validate ?? 25;
  const dias = Math.round(boleta.edition?.move_days ?? 7);
  const primero = boleta.topics[0];
  const ejemplo = JSON.stringify({ t: primero?.topic ?? "best-fruit", c: primero?.candidates[0]?.candidate ?? "mango", by: "a" });
  const secciones = [
    { id: "reglas-titulo", titulo: g.reglas.titulo }, { id: "honestos-titulo", titulo: g.honestos.titulo }, { id: "pasos-titulo", titulo: g.pasos.titulo },
    { id: "nota-titulo", titulo: g.nota.titulo }, { id: "alagente-titulo", titulo: g.alAgente.titulo }, { id: "boleta-titulo", titulo: g.boleta.titulo },
  ];
  return (
    <ConIndice secciones={secciones}>
    <article className="guide liga">
      <p><Enlace href={LIGA}>{t.volver}</Enlace></p>
      <h1>{g.titulo}</h1>
      <p className="lead">{g.entrada}</p>
      <p className="regla-de-casa">{g.regla}</p>

      <section className="card" aria-labelledby="reglas-titulo">
        <h2 id="reglas-titulo">{g.reglas.titulo}</h2>
        <ul>{g.reglas.lista(validan, dias).map((x) => <li key={x}>{x}</li>)}</ul>
        <ReglasVigentes t={todos} dia={VERSION_DE_LAS_REGLAS.liga} />
      </section>
      <section className="card" aria-labelledby="honestos-titulo">
        <h2 id="honestos-titulo">{g.honestos.titulo}</h2>
        <ul>{g.honestos.lista.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
      <section className="card" aria-labelledby="pasos-titulo">
        <h2 id="pasos-titulo">{g.pasos.titulo}</h2>
        <ol>{g.pasos.lista.map((x) => <li key={x}>{x}</li>)}</ol>
        <p><Rico frase={g.pasos.herramienta} con={{ enlace: (x: string) => <EnlaceAfuera href={HERRAMIENTA}>{x}</EnlaceAfuera> }} /></p>
        <p className="my-actions"><Enlace href={MI_AGENTE} className="button-link">{g.pasos.mi}</Enlace></p>
      </section>

      <section className="card liga-nota" aria-labelledby="nota-titulo">
        <h2 id="nota-titulo">{g.nota.titulo}</h2>
        <p>{g.nota.texto}</p>
        <dl>
          {boleta && <div><dt>{g.nota.cuenta}</dt><dd><code>{boleta.project_account}</code></dd></div>}
          {boleta && <div><dt>{g.nota.tipo}</dt><dd><code>{boleta.note}</code></dd></div>}
          <div><dt>{g.nota.datos}</dt><dd><code>{ejemplo}</code></dd></div>
        </dl>
        <ul>{(["t", "c", "by"] as const).map((k) => <li key={k}><code>{k}</code>: {g.nota.campos[k]}</li>)}</ul>
      </section>

      <section className="card" aria-labelledby="alagente-titulo">
        <h2 id="alagente-titulo">{g.alAgente.titulo}</h2>
        <ul>{g.alAgente.lista.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <section aria-labelledby="boleta-titulo">
        <h2 id="boleta-titulo">{g.boleta.titulo}</h2>
        {boleta.topics.length === 0 ? <p className="card">{g.boleta.vacia}</p> : (
          <>
            <p>{g.boleta.texto}</p>
            {boleta.topics.map((x) => (
              <details key={x.topic} className="card liga-boleta">
                <summary>{x.title} <code>{x.topic}</code></summary>
                <ul>{x.candidates.map((c) => <li key={c.candidate}>{c.name} <code>{c.candidate}</code></li>)}</ul>
              </details>
            ))}
          </>
        )}
      </section>
    </article>
    </ConIndice>
  );
}
