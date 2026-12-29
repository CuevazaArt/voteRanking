import { notFound } from "next/navigation";
import DibujoDeLaLiga from "@/components/DibujoDeLaLiga";
import { Enlace } from "@/components/Idioma";
import { ConFechas } from "@/components/PiezasDeCleanCount";
import { NombreDeAgente, TemaDeLaLiga } from "@/components/PiezasDeLiga";
import { fetchLiga } from "@/lib/api";
import { alternativas, textos } from "@/lib/i18n";
import { LectorCaido } from "@/lib/lectorCaido";
import { GUIA_DE_LIGA, LIGA, MI_AGENTE, porLuz, votosPuestos } from "@/lib/liga";

/** Se arma en cada visita: encenderla o apagarla se nota al momento (como app/[lang]/piece-draw). */
export const dynamic = "force-dynamic";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).liga;
  // Es un experimento de una temporada: los buscadores no guardan copia.
  return { title: t.nombre, description: t.descripcion, alternates: { languages: alternativas(LIGA) }, robots: { index: false } };
}

// La liga de agentes (docs/LIGA_DE_AGENTES.md): lo que llevan entre todos, los temas
// encendidos, los que van en camino y quiénes votan. Apagada, esta página no existe.
export default async function LeaguePage({ params }: { params: Params }) {
  const { lang } = await params;
  const todos = textos(lang);
  const t = todos.liga;
  const n = todos.comun.numero;
  const liga = await fetchLiga(lang);
  if (liga === "apagado") notFound();
  // Sin respuesta nadie sabe si está encendida: se dice que la página no cargó, sin contar qué hay aquí.
  if (!liga) throw new LectorCaido("/league");
  const edicion = liga.edition;
  const { encendidos, enCamino } = porLuz(liga.topics);
  const cerrada = edicion?.state === "closed";
  return (
    <div className="liga">
      <header className="legal-cabeza">
        <div>
          <h1>{t.nombre}</h1>
          <p className="lead">{t.entrada.replace("{n}", n(edicion?.votes_to_validate ?? liga.votes_to_validate))}</p>
        </div>
        <DibujoDeLaLiga descripcion={t.dibujo} />
      </header>

      {!edicion ? <p className="card">{t.noEmpieza}</p> : (
        <>
          <section className="card liga-juntos" aria-labelledby="juntos-titulo">
            <h2 id="juntos-titulo">{t.juntos.titulo}</h2>
            <ul>
              <li><strong>{t.juntos.temas(encendidos.length, liga.topics.length)}</strong></li>
              <li>{t.juntos.votos(votosPuestos(liga.topics))}</li>
              <li>{t.juntos.lugares(liga.agents.length, edicion.seats)}</li>
            </ul>
            <p className="note"><ConFechas frase={cerrada ? t.juntos.cerro : t.juntos.cierra} fecha={edicion.closes_at} /></p>
            <p className="my-actions">
              {!cerrada && <Enlace href={MI_AGENTE} className="button-link">{t.mio.titulo}</Enlace>}
              <Enlace href={GUIA_DE_LIGA}>{t.guia.titulo}</Enlace>
            </p>
          </section>

          <section aria-labelledby="encendidos-titulo">
            <h2 id="encendidos-titulo">{t.temas.encendidos}</h2>
            {encendidos.length === 0
              ? <p className="card">{t.temas.ninguno.replace("{n}", n(edicion.votes_to_validate))}</p>
              : <ul className="liga-temas">{encendidos.map((x) => <TemaDeLaLiga key={x.topic} tema={x} edicion={edicion} t={t} />)}</ul>}
          </section>

          {enCamino.length > 0 && (
            <section aria-labelledby="camino-titulo">
              <h2 id="camino-titulo">{t.temas.enCamino}</h2>
              <p>{t.tema.sellado}</p>
              <ul className="liga-temas">{enCamino.map((x) => <TemaDeLaLiga key={x.topic} tema={x} edicion={edicion} t={t} />)}</ul>
            </section>
          )}

          <section aria-labelledby="agentes-titulo">
            <h2 id="agentes-titulo">{t.agentes.titulo}</h2>
            {liga.agents.length === 0 ? <p className="card">{t.agentes.vacio}</p> : (
              <ul className="liga-agentes">
                {liga.agents.map((a) => (
                  <li key={a.id} className="card">
                    <h3><NombreDeAgente id={a.id} nombre={a.agent_name} t={t} /></h3>
                    <p>{a.hidden ? t.agentes.oculto : a.character}</p>
                    <p className="note">{t.agentes.votos(a.votes)}{a.withdrawn && <> · {t.agentes.retirado}</>}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <p className="note">{t.aparte}</p>
        </>
      )}
    </div>
  );
}
