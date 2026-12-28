import GuiaDelLedger from "@/components/GuiaDelLedger";
import PaginaLegal, { conIds, Frase, Seccion } from "@/components/PaginaLegal";
import { alternativas } from "@/lib/i18n";
import { RUTAS_LEGALES, textosLegales } from "@/lib/legales";
import { ANCLA_DEL_LEDGER } from "@/lib/rutas";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textosLegales(lang).soporte;
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas(RUTAS_LEGALES.soporte) } };
}

// La página de ayuda (docs/LEGALES.md): cómo conectar Xaman y votar en la Testnet,
// y a dónde escribir. La "Support URL" de la app de Xaman lleva aquí. Los apartados
// conservan su ancla de antes (#support-2): los enlaces viejos siguen cayendo en su lugar.
// El del ledger lleva la suya y va antes de "Escríbenos", sin correr las demás.
export default async function Soporte({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textosLegales(lang).soporte;
  const apartados = conIds("support", t.secciones);
  const [antes, escribenos] = [apartados.slice(0, -1), apartados.slice(-1)];
  const l = { ...t.ledger, id: ANCLA_DEL_LEDGER };
  return (
    <PaginaLegal
      lang={lang} cual="soporte" titulo={t.titulo} entrada={t.entrada} dibujo={t.dibujo}
      provisional={false} indice={[{ apartados: [...antes, l, ...escribenos] }]}
    >
      {antes.map((a) => <Seccion key={a.id} apartado={a} lang={lang} />)}
      <section className="card legal-seccion" aria-labelledby={l.id} id={`${l.id}-section`}>
        <h2 id={l.id}>{l.titulo}</h2>
        <p><Frase frase={l.entrada} lang={lang} /></p>
        <h3>{l.como.titulo}</h3>
        <ol>
          {l.como.pasos.map((paso, i) => (
            <li key={paso}><Frase frase={paso} lang={lang} />{i === 1 && <GuiaDelLedger />}</li>
          ))}
        </ol>
        <h3>{l.para.titulo}</h3>
        <ul>{l.para.puntos.map((p) => <li key={p}><Frase frase={p} lang={lang} /></li>)}</ul>
        <p><Frase frase={l.otros} lang={lang} /></p>
        <p><Frase frase={l.cuidado} lang={lang} /></p>
      </section>
      {escribenos.map((a) => <Seccion key={a.id} apartado={a} lang={lang} />)}
      <p className="legal-relacionadas"><Frase frase={t.relacionadas} lang={lang} /></p>
    </PaginaLegal>
  );
}
