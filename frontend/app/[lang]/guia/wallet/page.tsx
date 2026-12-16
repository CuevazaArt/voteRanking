import { Enlace } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { alternativas, textos } from "@/lib/i18n";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).guia;
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas("/guia/wallet") } };
}

// Las piezas de las frases de la guía: lo que va en negritas y los dos enlaces.
const PIEZAS = {
  b: (texto: string) => <strong>{texto}</strong>,
  llave: (texto: string) => <a href="https://xrpl.org/resources/dev-tools/xrp-faucets" rel="noopener noreferrer">{texto}</a>,
  ayuda: (texto: string) => <a href="https://help.xaman.app" rel="noopener noreferrer">{texto}</a>,
};

// Guía corta para quien nunca ha usado una wallet. Los pasos son los de la
// ayuda oficial de Xaman (revisados el 14 de diciembre de 2026); si la app
// cambia, manda la ayuda oficial. Los nombres de los menús de Xaman se dejan
// en inglés en todos los idiomas, porque así salen en la app.
export default async function WalletGuide({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).guia;
  return (
    <article className="guide">
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>

      <section className="card" aria-labelledby="pasos-titulo">
        <h2 id="pasos-titulo">{t.pasos.titulo}</h2>
        <ol>
          {t.pasos.lista.map((paso, i) => (
            <li key={i}><Rico frase={paso} con={PIEZAS} /></li>
          ))}
        </ol>
        <p className="note"><Rico frase={t.pasos.nota} con={PIEZAS} /></p>
      </section>

      <section className="card" aria-labelledby="dudas-titulo">
        <h2 id="dudas-titulo">{t.dudas.titulo}</h2>
        {t.dudas.lista.map((duda, i) => (
          <div key={i}>
            <h3>{duda.pregunta}</h3>
            <p>{duda.respuesta}</p>
          </div>
        ))}
      </section>

      <p><Enlace href="/#rankings" className="button-link">{t.verRankings}</Enlace></p>
    </article>
  );
}
