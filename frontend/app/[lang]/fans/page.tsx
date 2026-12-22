import { Enlace } from "@/components/Idioma";
import MarcaDeMedida from "@/components/MarcaDeMedida";
import MiLugarDeFan from "@/components/MiLugarDeFan";
import TablaDeFans from "@/components/TablaDeFans";
import { fetchFans } from "@/lib/api";
import { enlaceDeFans, leerConsulta, MEDIDAS, REGLAS_DE_FANS, RUTA_DE_FANS } from "@/lib/fans";
import { alternativas, textos } from "@/lib/i18n";

type Params = Promise<{ lang: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).fans;
  // Sale gente con su apodo: la página se comparte, pero los buscadores no la
  // guardan. Así quien se sale del ranking no se queda en sus resultados.
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas(RUTA_DE_FANS) }, robots: { index: false } };
}

// El ranking de fans (docs/RANKING_DE_FANS.md): quien sube es el fan. Las
// pestañas son enlaces: la tabla se lee completa sin JavaScript.
export default async function FansPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { lang } = await params;
  const todos = textos(lang);
  const t = todos.fans;
  const { por, periodo } = leerConsulta(await searchParams);
  const tabla = await fetchFans(por, periodo);
  const reglas = tabla?.rules ?? REGLAS_DE_FANS;
  return (
    <>
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      <MiLugarDeFan periodo={periodo} />
      <nav aria-label={t.medida} className="tabs fans-medidas">
        {MEDIDAS.map((m) => (
          <Enlace key={m} href={enlaceDeFans({ por: m, periodo })} className="tab" data-medida={m} scroll={false}
                  aria-current={m === por ? "page" : undefined}>
            <strong><MarcaDeMedida medida={m} /> {t.medidas[m].nombre}</strong>
            <small>{t.medidas[m].que}</small>
          </Enlace>
        ))}
      </nav>
      {tabla?.season && (
        <nav aria-label={t.periodo}>
          <ul className="chips fans-periodo">
            <li><Enlace className="chip" scroll={false} href={enlaceDeFans({ por, periodo: "season" })}
                        aria-current={periodo === "season" ? "page" : undefined}>{t.temporada(tabla.season.number)}</Enlace></li>
            <li><Enlace className="chip" scroll={false} href={enlaceDeFans({ por, periodo: "all" })}
                        aria-current={periodo === "all" ? "page" : undefined}>{t.siempre}</Enlace></li>
          </ul>
        </nav>
      )}
      {tabla ? <TablaDeFans tabla={tabla} /> : <p className="card" role="status">{t.sinLista}</p>}
      {tabla && tabla.total > 0 && (
        <p className="note">{tabla.total > tabla.rows.length ? t.primeros(tabla.rows.length, tabla.total) : t.cuantos(tabla.total)}</p>
      )}
      <section className="card fans-reglas" aria-labelledby="reglas-titulo">
        <h2 id="reglas-titulo">{t.reglas.titulo}</h2>
        <dl>
          {([["visionary", t.reglas.visionary(reglas.followers)], ["steady", t.reglas.steady],
            ["juror", t.reglas.juror(reglas.post_supporters, reglas.post_wait_hours, reglas.juror_per_day)]] as const).map(([m, regla]) => (
            <div key={m} data-medida={m}>
              <dt><MarcaDeMedida medida={m} size={28} /> {t.medidas[m].nombre}</dt>
              <dd>{regla}</dd>
            </div>
          ))}
        </dl>
        <ul>
          <li>{t.reglas.dinero}</li>
          <li>{t.reglas.peso}</li>
          <li>{t.reglas.libre}</li>
        </ul>
      </section>
    </>
  );
}
