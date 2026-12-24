import Banderines from "@/components/Banderines";
import { Enlace } from "@/components/Idioma";
import SupportPanel from "@/components/SupportPanel";
import { fetchConfig } from "@/lib/api";
import { alternativas, textos } from "@/lib/i18n";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).apoyo.pagina;
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas("/contribute") } };
}

export const revalidate = 15;

// La página del botón Apoyar (docs/APOYO.md): un apoyo voluntario al
// proyecto. Se lee sin wallet; la wallet solo se usa para firmar el apoyo.
// La cuenta que lo recibe es la del proyecto, la misma que dice el lector.
export default async function SupportPage({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).apoyo;
  const config = await fetchConfig();
  return (
    <article className="guide">
      <Banderines />
      <h1>{t.pagina.titulo}</h1>
      <p className="lead">{t.pagina.entrada}</p>

      <SupportPanel projectAccount={config.data.project_account} />

      <section className="card" aria-labelledby="saber-titulo">
        <h2 id="saber-titulo">{t.saber.titulo}</h2>
        <dl className="support-facts">
          {t.saber.puntos.map((punto) => (
            <div key={punto.titulo}>
              <dt>{punto.titulo}</dt>
              <dd>{punto.texto}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card" aria-labelledby="otras-titulo">
        <h2 id="otras-titulo">{t.otras.titulo}</h2>
        <p>{t.otras.texto}</p>
        <p>{t.otras.sinPagar}</p>
        <p className="vote">
          <Enlace href="/#topics" className="button-link">{t.otras.votar}</Enlace>
          <Enlace href="/jury-room">{t.otras.foro}</Enlace>
        </p>
      </section>
    </article>
  );
}
