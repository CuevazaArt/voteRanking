import Banderines from "@/components/Banderines";
import BienvenidaAlpha from "@/components/BienvenidaAlpha";
import { Enlace } from "@/components/Idioma";
import Rico from "@/components/Rico";
import Teatro from "@/components/Teatro";
import TeatroSinDatos from "@/components/TeatroSinDatos";
import { fetchEveryone, fetchTopics } from "@/lib/api";
import { alternativas, textos } from "@/lib/i18n";
import { RUTAS_LEGALES } from "@/lib/legales";
import { disputaParaEscenario } from "@/lib/teatro/escenarioDePortada";

export const revalidate = 15;

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).alpha;
  return {
    title: t.titulo,
    description: t.descripcion,
    robots: { index: false, follow: false },
    alternates: { languages: alternativas("/alpha") },
  };
}

// La bienvenida de la alpha cerrada (docs/ALPHA_CERRADA.md): la página a la
// que lleva el enlace de invitación. No cierra nada: cualquiera con el enlace
// entra, y el sitio entero sigue abierto. Da la bienvenida, dice en tres pasos
// cómo se vota, qué probar, y ofrece contar las visitas con permiso. Después de los
// pasos va el mismo teatro de la portada, para que la primera impresión de quien llega invitado sea la fiesta.
export default async function AlphaPage({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).alpha;
  const [topics, todos] = await Promise.all([fetchTopics(lang), fetchEveryone(lang)]);
  const disputa = await disputaParaEscenario(topics, todos, lang);
  return (
    <article className="guide guide-con-teatro">
      <Banderines />
      <h1>{t.titulo}</h1>
      <p className="lead">{t.gracias}</p>
      {/* Qué hacer, antes que nada: quien llega invitado no conoce el sitio ni tiene por qué tener wallet. */}
      <ol className="alpha-pasos" role="list">
        {t.pasos.map((paso, i) => (
          <li key={paso}>
            <span aria-hidden="true">{i + 1}</span> {i === 0 ? <Enlace href="/guide/wallet">{paso}</Enlace> : paso}
          </li>
        ))}
      </ol>
      {disputa ? <Teatro disputa={disputa} grande /> : <TeatroSinDatos />}
      <p className="lead">{t.entrada}</p>
      <p className="vote">
        <Enlace href="/#topics" className="button-link">{t.empezar}</Enlace>
        <Enlace href="/guide/wallet">{t.guia}</Enlace>
      </p>

      <section className="card" aria-labelledby="alpha-probar-titulo">
        <h2 id="alpha-probar-titulo">{t.probarTitulo}</h2>
        <ol>
          {t.probar.map((p) => <li key={p}>{p}</li>)}
        </ol>
      </section>

      <section className="card" aria-labelledby="alpha-avisar-titulo">
        <h2 id="alpha-avisar-titulo">{t.avisarTitulo}</h2>
        <p><Rico frase={t.avisar} con={{ contacto: (x: string) => <Enlace href="/contact">{x}</Enlace> }} /></p>
      </section>

      <p><Rico frase={t.medir} con={{ privacidad: (x: string) => <Enlace href={RUTAS_LEGALES.privacidad}>{x}</Enlace> }} /></p>
      <BienvenidaAlpha titulo={t.medirTitulo} />
    </article>
  );
}
