import { notFound } from "next/navigation";
import { EscenaDeMana } from "@/components/DibujosDeCleanCount";
import { Enlace } from "@/components/Idioma";
import { ConFechas } from "@/components/PiezasDeCleanCount";
import { fetchCleanCount } from "@/lib/api";
import { CLEAN_COUNT, MANAS, rutaDelCaso } from "@/lib/cleanCount";
import { alternativas, textos } from "@/lib/i18n";
import { rutaDelTema } from "@/lib/rutas";

// Se pregunta en cada visita: un "no existe" guardado taparía la página al encenderla.
export const dynamic = "force-dynamic";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).limpio;
  // Los casos se retiran al cerrar la temporada: los buscadores no guardan copia.
  return { title: t.nombre, description: t.descripcion, alternates: { languages: alternativas(CLEAN_COUNT) }, robots: { index: false } };
}

// Clean Count (docs/CLEAN_COUNT.md): los totales, la galería de mañas, los casos
// comprobados y las correcciones. Con el servidor apagado, esta página no existe.
export default async function CleanCountPage({ params }: { params: Params }) {
  const { lang } = await params;
  const todos = textos(lang);
  const t = todos.limpio;
  const n = todos.comun.numero;
  const tablero = await fetchCleanCount(lang);
  // Sin respuesta tampoco se enseña: nadie sabe si está encendido.
  if (!tablero || tablero === "apagado") notFound();
  return (
    <>
      <h1>{t.nombre}</h1>
      <p className="lead">{t.entrada}</p>

      <section className="card clean-cifras" aria-label={t.temporada(tablero.season.number)}>
        <p className="my-meta">{t.temporada(tablero.season.number)}</p>
        <dl>
          {([["cuentan", tablero.counted], ["fuera", tablero.removed], ["devueltos", tablero.given_back]] as const).map(([k, v]) => (
            <div key={k}><dt>{t.cifras[k]}</dt><dd>{n(v)}</dd></div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="manas-titulo">
        <h2 id="manas-titulo">{t.manas.titulo}</h2>
        <p>{t.manas.entrada}</p>
        <ul className="manas">
          {MANAS.map((m) => (
            <li key={m} className="card mana" data-mana={m}>
              <EscenaDeMana mana={m} nombre={t.manas[m].dibujo} />
              <h3>{t.manas[m].nombre}</h3>
              <p>{t.manas[m].que}</p>
              <p className="mana-fin"><strong>{t.manas.acaba}</strong> {t.manas[m].fin}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="casos-titulo">
        <h2 id="casos-titulo">{t.casos.titulo}</h2>
        <p>{t.casos.entrada}</p>
        {tablero.cases.length === 0 ? (
          <p className="card"><strong>{t.casos.vacio}</strong> {t.casos.vacioNota}</p>
        ) : (
          <ul className="clean-casos">
            {tablero.cases.map((c) => (
              <li key={c.id} className="card">
                <p className="my-meta">{t.manas[c.trick].nombre}</p>
                <h3>{t.casos.grupo(c.wallets)}</h3>
                <p><strong>{t.casos.fuera(c.votes)}</strong></p>
                <ul className="clean-temas">
                  {c.topics.map((r) => (
                    <li key={r.topic}>
                      <Enlace href={rutaDelTema(r.topic)}>{r.title}</Enlace>
                      <span>{r.candidates.map((x) => `${x.name} (${n(x.votes)})`).join(", ")}</span>
                    </li>
                  ))}
                </ul>
                <p className="note">{t.inocente}</p>
                <p className="my-actions">
                  <Enlace href={rutaDelCaso(c.id)} className="button-link secondary">
                    {t.casos.ver}<span className="sr-only"> ({t.casos.grupo(c.wallets)})</span>
                  </Enlace>
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="note">{t.promesa}</p>
      </section>

      {tablero.corrections.length > 0 && (
        <section aria-labelledby="correcciones-titulo">
          <h2 id="correcciones-titulo">{t.correcciones.titulo}</h2>
          <ul className="clean-casos">
            {tablero.corrections.map((k, i) => (
              <li key={`${k.id}-${i}`} className="card clean-error">
                <p><strong>{t.correcciones.linea(k.wallets, k.votes)}</strong></p>
                <p className="note"><ConFechas frase={t.correcciones.cuando} fecha={k.at} /></p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
