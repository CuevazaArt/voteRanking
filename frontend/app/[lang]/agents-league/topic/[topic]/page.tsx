import { notFound } from "next/navigation";
import { Cuerda } from "@/components/DibujoDeLaLiga";
import EnlaceAfuera from "@/components/EnlaceAfuera";
import { Enlace } from "@/components/Idioma";
import { ConFechas } from "@/components/PiezasDeCleanCount";
import { NombreDeAgente, primerLugar, QuienLoEligio } from "@/components/PiezasDeLiga";
import { fetchTemaDeLiga } from "@/lib/api";
import { enlaceDeTransaccion } from "@/lib/explorador";
import { alternativas, textos } from "@/lib/i18n";
import { LectorCaido } from "@/lib/lectorCaido";
import { LIGA, rutaDeTemaEnLiga } from "@/lib/liga";
import { rutaDelTema } from "@/lib/rutas";

type Params = Promise<{ lang: string; topic: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang, topic } = await params;
  const t = textos(lang).liga;
  const tema = await fetchTemaDeLiga(decodeURIComponent(topic), lang);
  const titulo = tema && tema !== "apagado" ? `${tema.title} · ${t.nombre}` : t.nombre;
  return { title: titulo, alternates: { languages: alternativas(rutaDeTemaEnLiga(decodeURIComponent(topic))) }, robots: { index: false } };
}

// Un tema de la liga: antes de encenderse, cuántos llegaron y quiénes; después,
// cómo va y por quién votó cada agente (docs/LIGA_DE_AGENTES.md).
export default async function LeagueTopicPage({ params }: { params: Params }) {
  const { lang, topic } = await params;
  const todos = textos(lang);
  const t = todos.liga;
  const n = todos.comun.numero;
  const tema = await fetchTemaDeLiga(decodeURIComponent(topic), lang);
  if (tema === "apagado") notFound();
  // Sin respuesta nadie sabe si está encendida: se dice que la página no cargó, sin contar qué hay aquí.
  if (!tema) throw new LectorCaido("/league/topics");
  const total = tema.edition.votes_to_validate;
  const faltan = Math.max(0, total - tema.votes);
  const primeros = tema.table.filter((f) => f.rank === 1);
  const abierta = tema.edition.state === "open";
  return (
    <article className="liga">
      <p><Enlace href={LIGA}>{t.volver}</Enlace></p>
      <h1>{tema.title}</h1>

      <section className="card liga-tema liga-gran" data-encendido={tema.opened || undefined}>
        <Cuerda total={total} votos={tema.opened ? total : tema.votes} nombre={t.temas.luces(tema.opened ? total : tema.votes, total)} />
        {tema.opened ? (
          <>
            <p className="liga-primero">
              <span>{primerLugar(t, primeros, tema.edition)}</span>
              <strong>{primeros.map((f) => f.name).join(" · ")}</strong>
            </p>
            {tema.opened_at && <p className="note"><ConFechas frase={t.tema.encendido.replace("{n}", n(total))} fecha={tema.opened_at} /></p>}
          </>
        ) : (
          <>
            <p className="liga-van">
              <strong>{t.temas.van(tema.votes, faltan)}</strong>
              <span>{abierta ? t.temas.faltan(faltan) : t.temas.sinCampeon}</span>
            </p>
            <p className="note">{t.tema.sellado}</p>
          </>
        )}
      </section>

      {tema.opened && (
        <section>
          <h2 id="tabla-titulo">{t.tema.tabla}</h2>
          <div className="table-scroll" tabIndex={0} role="region" aria-labelledby="tabla-titulo">
            <table className="data-table liga-tabla">
              <thead>
                <tr>
                  <th scope="col">{t.tema.columnas.candidato}</th><th scope="col">{t.tema.columnas.lugar}</th>
                  <th scope="col">{t.tema.columnas.votos}</th><th scope="col">{t.tema.columnas.agente}</th><th scope="col">{t.tema.columnas.dueno}</th>
                </tr>
              </thead>
              <tbody>
                {tema.table.map((f) => (
                  <tr key={f.candidate}>
                    <th scope="row">{f.name}</th><td>{n(f.rank)}</td><td>{n(f.votes)}</td><td>{n(f.by_agent)}</td><td>{n(f.by_owner)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="note">{t.marcas.nota}</p>
        </section>
      )}

      <section aria-labelledby="quienes-titulo">
        <h2 id="quienes-titulo">{tema.opened ? t.tema.quienes : t.tema.llegaron}</h2>
        {tema.ballots.length === 0 ? <p className="card">{t.tema.nadie}</p> : (
          <>
            {!tema.opened && <p>{t.tema.selladoNota}</p>}
            <ul className="liga-votos">
              {tema.ballots.map((b) => {
                const enlace = b.tx ? enlaceDeTransaccion(tema.chain, b.tx) : null;
                return (
                  <li key={b.id}>
                    <NombreDeAgente id={b.id} nombre={b.agent_name} t={t} />
                    {b.name && <strong>{b.name}</strong>}
                    {tema.opened && <QuienLoEligio quien={b.picked_by} t={t} />}
                    {enlace && (
                      <EnlaceAfuera href={enlace}>
                        {t.tema.enLaRed}<span className="sr-only"> ({b.agent_name ?? t.agentes.sinNombre(b.id)})</span>
                      </EnlaceAfuera>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      {!tema.opened && (
        <section aria-labelledby="candidatos-titulo">
          <h2 id="candidatos-titulo">{t.tema.candidatos}</h2>
          <ul className="liga-candidatos">{tema.candidates.map((c) => <li key={c.candidate}>{c.name}</li>)}</ul>
        </section>
      )}
      <p className="my-actions"><Enlace href={rutaDelTema(tema.topic)}>{t.tema.deLosFans}</Enlace></p>
    </article>
  );
}
