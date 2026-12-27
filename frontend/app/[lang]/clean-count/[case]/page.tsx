import { notFound } from "next/navigation";
import { MascarasCaidas } from "@/components/DibujosDeCleanCount";
import { Enlace } from "@/components/Idioma";
import { ConFechas } from "@/components/PiezasDeCleanCount";
import { fetchCaso } from "@/lib/api";
import { CLEAN_COUNT, type Correccion } from "@/lib/cleanCount";
import { textos } from "@/lib/i18n";
import { rutaDelTema } from "@/lib/rutas";

type Params = Promise<{ lang: string; case: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).limpio;
  // Ni los buscadores ni la vista previa de un enlace dicen de qué caso se trata.
  return { title: t.caso.titulo, description: t.descripcion, robots: { index: false, follow: false, noarchive: true } };
}

// Unmasked (docs/CLEAN_COUNT.md): un caso comprobado, con las wallets expulsadas.
// Sin comentarios, reacciones ni compartir, a propósito. Si fue un error, la misma
// dirección enseña la corrección. Al cerrar la temporada, deja de existir.
export default async function CasoPage({ params }: { params: Params }) {
  const { lang, case: id } = await params;
  if (!/^\d{1,12}$/.test(id)) notFound();
  const todos = textos(lang);
  const t = todos.limpio;
  const n = todos.comun.numero;
  const caso = await fetchCaso(id, lang);
  if (caso === "no existe") notFound();
  const volver = <p><Enlace href={CLEAN_COUNT}>{t.caso.volver}</Enlace></p>;
  if (!caso) return <><h1>{t.caso.titulo}</h1><p className="card" role="status">{t.sinLector}</p>{volver}</>;

  const errores = caso.corrections.map((k, i) => <Corregido key={i} k={k} lang={lang} />);
  if (caso.wallets === 0) return <><h1>{t.error.titulo}</h1>{errores}{volver}</>;

  return (
    <article className="unmasked">
      <h1>{t.caso.titulo}</h1>
      <MascarasCaidas wallets={caso.wallets} nombre={t.caso.dibujo} />
      <p className="unmasked-gran"><strong>{t.caso.gran(caso.wallets)}</strong> {t.casos.fuera(caso.votes)}</p>
      <p className="unmasked-inocente"><strong>{t.inocente}</strong></p>
      <section className="card" aria-labelledby="donde-titulo">
        <h2 id="donde-titulo">{t.caso.donde}</h2>
        <ul className="clean-temas">
          {caso.topics.map((r) => (
            <li key={r.topic}>
              <Enlace href={rutaDelTema(r.topic)}>{r.title}</Enlace>
              <span>{r.candidates.map((x) => `${x.name} (${n(x.votes)})`).join(", ")}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="card" aria-labelledby="wallets-titulo">
        <h2 id="wallets-titulo">{t.caso.wallets}</h2>
        {caso.shown.length > 0 && <ul className="unmasked-wallets">{caso.shown.map((w) => <li key={w}><code>{w}</code></li>)}</ul>}
        {caso.some_not_shown && <p className="note">{t.caso.algunas}</p>}
      </section>
      {errores}
      {caso.invited_at && caso.closed_at && <p><ConFechas frase={t.caso.historia} invitado={caso.invited_at} cerrado={caso.closed_at} /></p>}
      <p className="note">
        {t.caso.sinEco} {caso.comes_down_at && <ConFechas frase={t.casos.hasta} fecha={caso.comes_down_at} />}
      </p>
      {volver}
    </article>
  );
}

function Corregido({ k, lang }: { k: Correccion; lang: string }) {
  const t = textos(lang).limpio;
  return (
    <div className="card clean-error">
      <p><strong>{t.correcciones.linea(k.wallets, k.votes)}</strong></p>
      <p>{t.error.antes(k.wallets, k.days)}</p>
      <p>{t.error.copias}</p>
      <p className="note"><ConFechas frase={t.correcciones.cuando} fecha={k.at} /></p>
    </div>
  );
}
