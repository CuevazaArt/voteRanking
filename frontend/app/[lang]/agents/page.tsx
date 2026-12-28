import type { ReactNode } from "react";
import { MarcaDeEscritura } from "@/components/ComoSeEscribio";
import DibujoDelAsistente from "@/components/DibujoDelAsistente";
import { ReglaDeLaLiga } from "@/components/EnlaceALaLiga";
import { Enlace } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { DEFAULT_CHAIN } from "@/lib/chains";
import { ESCRITURAS } from "@/lib/escritura";
import { servidorPublico } from "@/lib/explorador";
import { alternativas, textos } from "@/lib/i18n";
import { AGENTES, rutaDelTema, rutaDelVotoPreparado, SALA } from "@/lib/rutas";
import { sitioALaVista } from "@/lib/vistaPrevia";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).agentes;
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas(AGENTES) } };
}

function Lista({ id, titulo, lista, children }: { id: string; titulo: string; lista: readonly string[]; children?: ReactNode }) {
  return (
    <section className="card" aria-labelledby={id}>
      <h2 id={id}>{titulo}</h2>
      <ul>{lista.map((x) => <li key={x}>{x}</li>)}</ul>
      {children}
    </section>
  );
}

const CODIGO = { c: (texto: string) => <code>{texto}</code> };

/** La petición con que se lee un pago en un servidor público de la red, tal como se manda. */
const peticion = (servidor: string, id: string) => `POST ${servidor}
Content-Type: application/json

{"method": "tx", "params": [{"transaction": "${id}", "api_version": 2}]}`;

// La página de los asistentes de IA (docs/AGENTES.md). La leen dos: la persona
// que trae uno y el propio asistente. Todo está en el HTML, sin JavaScript:
// muchos asistentes leen la página sin abrirla en un navegador.
export default async function AgentsPage({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).agentes;
  const p = t.preparado;
  const sitio = sitioALaVista();
  const servidor = servidorPublico(DEFAULT_CHAIN);
  return (
    <article className="guide agentes">
      <header className="legal-cabeza">
        <div>
          <h1>{t.titulo}</h1>
          <p className="lead">{t.entrada}</p>
        </div>
        <DibujoDelAsistente descripcion={t.dibujo} />
      </header>

      <section className="regla-de-casa" aria-labelledby="regla-titulo">
        <h2 id="regla-titulo">{t.regla.titulo}</h2>
        <p>{t.regla.texto}</p>
        <ReglaDeLaLiga />
      </section>

      <div className="agentes-dos">
        <Lista id="puede-titulo" {...t.puede} />
        <Lista id="tuyo-titulo" {...t.tuyo} />
      </div>

      <section className="card" aria-labelledby="preparado-titulo">
        <h2 id="preparado-titulo">{p.titulo}</h2>
        <p>{p.texto}</p>
        <p className="direccion">
          <code>{sitio && `https://${sitio}`}{rutaDelTema("")}<b>{p.tema}</b>?vote=<b>{p.candidato}</b></code>
        </p>
        <p>
          <Enlace href={rutaDelVotoPreparado("most-fascinating-planet", "saturn")} className="button-link">{p.ejemplo}</Enlace>
        </p>
        <p className="note">{p.nota}</p>
      </section>

      <Lista id="wallet-titulo" {...t.wallet} />

      <section className="card" aria-labelledby="jurado-titulo">
        <h2 id="jurado-titulo">{t.jurado.titulo}</h2>
        <p>{t.jurado.texto}</p>
        <ul className="agentes-marcas">
          {ESCRITURAS.map((de) => <li key={de}><MarcaDeEscritura de={de} /> <span>{t.jurado.cuando[de]}</span></li>)}
        </ul>
        <p className="note">{t.jurado.nota}</p>
      </section>

      <Lista id="asistente-titulo" titulo={t.asistente.titulo} lista={t.asistente.lista}>
        <h3>{t.asistente.antes.titulo}</h3>
        <ul>{t.asistente.antes.lista.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="note">{t.asistente.antes.nota}</p>
      </Lista>

      {servidor && (
        <section className="card agentes-leer" aria-labelledby="leer-titulo">
          <h2 id="leer-titulo">{t.leer.titulo}</h2>
          <p>{t.leer.entrada}</p>
          <ol>
            {t.leer.pasos.map((paso, i) => (
              <li key={paso}>
                <Rico frase={paso} con={CODIGO} />
                {i === 1 && <pre><code>{peticion(servidor, t.leer.identificador)}</code></pre>}
              </li>
            ))}
          </ol>
          <h3>{t.leer.ojo.titulo}</h3>
          <ul>{t.leer.ojo.lista.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
      )}
      <p><Rico frase={t.reporta} con={{ sala: (x: string) => <Enlace href={SALA}>{x}</Enlace> }} /></p>
    </article>
  );
}
