import type { ReactNode } from "react";
import { MarcaDeEscritura } from "@/components/ComoSeEscribio";
import ConIndice from "@/components/ConIndice";
import DibujoDelAsistente from "@/components/DibujoDelAsistente";
import { ReglaDeLaLiga } from "@/components/EnlaceALaLiga";
import { Enlace } from "@/components/Idioma";
import ReglasVigentes from "@/components/ReglasVigentes";
import Rico from "@/components/Rico";
import { DEFAULT_CHAIN } from "@/lib/chains";
import { ESCRITURAS } from "@/lib/escritura";
import { servidorPublico } from "@/lib/explorador";
import { alternativas, textos } from "@/lib/i18n";
import { ARCHIVO_DEL_MANUAL, ENLACES_DEL_MANUAL, peticion, RECORRIDO, VERSION_DE_LAS_REGLAS } from "@/lib/manual";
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

/** Las {marcas} del manual que son enlaces a otra página del sitio (lib/manual.ts). */
const ENLACES = Object.fromEntries(
  (["guia", "ayuda", "contacto"] as const).map((clave) => [clave, (texto: string) => <Enlace href={ENLACES_DEL_MANUAL[clave]}>{texto}</Enlace>]),
);

// La página de los asistentes de IA (docs/AGENTES.md). La leen dos: la persona
// que trae uno y el propio asistente. Todo está en el HTML, sin JavaScript:
// muchos asistentes leen la página sin abrirla en un navegador.
export default async function AgentsPage({ params }: { params: Params }) {
  const { lang } = await params;
  const todos = textos(lang);
  const t = todos.agentes;
  const m = todos.manual;
  const p = t.preparado;
  const sitio = sitioALaVista();
  const servidor = servidorPublico(DEFAULT_CHAIN);
  const secciones = [
    { id: "regla-titulo", titulo: t.regla.titulo }, { id: "puede-titulo", titulo: t.puede.titulo }, { id: "preparado-titulo", titulo: p.titulo },
    { id: "wallet-titulo", titulo: t.wallet.titulo }, { id: "jurado-titulo", titulo: t.jurado.titulo }, { id: "manual-titulo", titulo: m.titulo },
    { id: "asistente-titulo", titulo: t.asistente.titulo }, { id: "invitar-titulo", titulo: m.invitar.titulo }, { id: "cadena-titulo", titulo: m.cadena.titulo },
    { id: "cuidado-titulo", titulo: m.cuidado.titulo }, ...(servidor ? [{ id: "leer-titulo", titulo: t.leer.titulo }] : []),
  ];
  return (
    <ConIndice secciones={secciones}>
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

      {/* El manual del asistente invitado (docs/AGENTES.md, sección 8). Va todo a la vista: lo que
          espera detrás de una puerta cerrada no llega a quien lee solo el texto de la página. */}
      <section className="manual-entrada" aria-labelledby="manual-titulo">
        <h2 id="manual-titulo">{m.titulo}</h2>
        <p>{m.entrada}</p>
        <p><Rico frase={m.archivo} con={{ archivo: (x: string) => <a href={ARCHIVO_DEL_MANUAL}>{x}</a> }} /></p>
      </section>

      <Lista id="asistente-titulo" titulo={t.asistente.titulo} lista={t.asistente.lista}>
        <h3>{t.asistente.antes.titulo}</h3>
        <ul>{t.asistente.antes.lista.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="note">{t.asistente.antes.nota}</p>
      </Lista>

      <section className="card" aria-labelledby="invitar-titulo">
        <h2 id="invitar-titulo">{m.invitar.titulo}</h2>
        <p>{m.invitar.entrada}</p>
        <ul className="manual-recorrido">
          {RECORRIDO.map((x) => <li key={x.clave}><Enlace href={x.ruta}>{x.nombre(todos)}</Enlace> <span>{m.invitar.que[x.clave]}</span></li>)}
        </ul>
        <p className="note">{m.invitar.nota}</p>
      </section>

      <section className="card" aria-labelledby="cadena-titulo">
        <h2 id="cadena-titulo">{m.cadena.titulo}</h2>
        <p><Rico frase={m.cadena.entrada} con={ENLACES} /></p>
        <ul>{m.cadena.lista.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <section className="card" aria-labelledby="cuidado-titulo">
        <h2 id="cuidado-titulo">{m.cuidado.titulo}</h2>
        <p>{m.cuidado.entrada}</p>
        <ul>{m.cuidado.lista.map((x) => <li key={x}><Rico frase={x} con={ENLACES} /></li>)}</ul>
      </section>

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
      <ReglasVigentes t={todos} dia={VERSION_DE_LAS_REGLAS.agentes} />
    </article>
    </ConIndice>
  );
}
