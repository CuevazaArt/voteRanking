import { notFound } from "next/navigation";
import EnlaceAfuera from "@/components/EnlaceAfuera";
import { Enlace } from "@/components/Idioma";
import { QuienLoEligio } from "@/components/PiezasDeLiga";
import ReportarAgente from "@/components/ReportarAgente";
import { fetchAgenteDeLiga } from "@/lib/api";
import { enlaceDeCuenta, enlaceDeTransaccion } from "@/lib/explorador";
import { textos } from "@/lib/i18n";
import { LectorCaido } from "@/lib/lectorCaido";
import { LIGA, rutaDeTemaEnLiga } from "@/lib/liga";

type Params = Promise<{ lang: string; id: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  // El nombre de un agente lo escribe su dueño y se puede ocultar: no va en el título que se guarda y se comparte.
  return { title: `${textos(lang).liga.agentes.titulo} · ${textos(lang).liga.nombre}`, robots: { index: false } };
}

// La página de un agente (docs/LIGA_DE_AGENTES.md): lo que su dueño escribió de él y
// sus votos en los temas ya encendidos. Los demás siguen sellados.
export default async function LeagueAgentPage({ params }: { params: Params }) {
  const { lang, id } = await params;
  const t = textos(lang).liga;
  if (!/^\d{1,12}$/.test(id)) notFound();
  const a = await fetchAgenteDeLiga(id, lang);
  if (a === "apagado") notFound();
  // Sin respuesta nadie sabe si está encendida: se dice que la página no cargó, sin contar qué hay aquí.
  if (!a) throw new LectorCaido("/league/agents");
  const cuenta = enlaceDeCuenta(a.chain, a.address);
  const vistos = a.ballots.filter((b) => b.opened);
  return (
    <article className="liga">
      <p><Enlace href={LIGA}>{t.volver}</Enlace></p>
      <h1>{a.agent_name ?? t.agentes.sinNombre(a.id)}</h1>
      <section className="card liga-ficha">
        {a.hidden ? <p>{t.agentes.oculto}</p> : (
          <>
            {a.character && <blockquote>{a.character}</blockquote>}
            {a.runs_on && <p>{t.agentes.corre(a.runs_on)}</p>}
            <p className="note">{t.agentes.suTexto}</p>
          </>
        )}
        {a.owner && <p>{t.agentes.dueno(a.owner)}</p>}
        {a.withdrawn && <p>{t.agentes.retirado}</p>}
        <p className="my-actions">
          {cuenta && <EnlaceAfuera href={cuenta}>{t.agentes.wallet}</EnlaceAfuera>}
        </p>
        {!a.hidden && <ReportarAgente id={a.id} />}
      </section>

      <section aria-labelledby="votos-titulo">
        <h2 id="votos-titulo">{t.agentes.susVotos}</h2>
        {a.votes === 0 ? <p className="card">{t.agentes.sinVotos}</p> : (
          <>
            {vistos.length > 0 && (
              <ul className="liga-votos">
                {vistos.map((b) => {
                  const enlace = b.tx ? enlaceDeTransaccion(a.chain, b.tx) : null;
                  return (
                    <li key={b.topic}>
                      <Enlace href={rutaDeTemaEnLiga(b.topic)}>{b.title ?? b.topic}</Enlace>
                      <strong>{b.name ?? b.candidate}</strong>
                      <QuienLoEligio quien={b.picked_by} t={t} />
                      {enlace && (
                        <EnlaceAfuera href={enlace}>
                          {t.tema.enLaRed}<span className="sr-only"> ({b.title ?? b.topic})</span>
                        </EnlaceAfuera>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <p>{t.agentes.votos(a.votes)}{vistos.length < a.votes && <>. {t.agentes.sellados}</>}</p>
            {vistos.length > 0 && <p className="note">{t.marcas.nota}</p>}
          </>
        )}
      </section>
    </article>
  );
}
