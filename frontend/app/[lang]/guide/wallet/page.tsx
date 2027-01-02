import { EleccionEnEspera } from "@/components/BienvenidaViva";
import ConIndice from "@/components/ConIndice";
import { DiagramaDeWallet, IconoDePalabra } from "@/components/Diagramas";
import EnlaceAfuera from "@/components/EnlaceAfuera";
import { Enlace } from "@/components/Idioma";
import { AnuncioDePractica } from "@/components/Practica";
import MasWallets from "@/components/MasWallets";
import Rico from "@/components/Rico";
import { DEFAULT_CHAIN } from "@/lib/chains";
import { explorador, FUERA } from "@/lib/explorador";
import { alternativas, textos } from "@/lib/i18n";
import { AYUDA_DEL_LEDGER } from "@/lib/rutas";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).guia;
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas("/guide/wallet") } };
}

/** El grifo oficial de XRP de prueba (revisado el 16 de diciembre de 2026). */
const GRIFO = "https://xrpl.org/resources/dev-tools/xrp-faucets";

/** La portada del explorador de la red de hoy. */
const EXPLORADOR = explorador(DEFAULT_CHAIN);

// Las piezas de las frases de la guía: lo que va en negritas y los enlaces. Los
// que salen del sitio abren en otra pestaña (components/EnlaceAfuera.tsx).
const PIEZAS = {
  b: (texto: string) => <strong>{texto}</strong>,
  grifo: (texto: string) => <EnlaceAfuera href={GRIFO}>{texto}</EnlaceAfuera>,
  xaman: (texto: string) => <EnlaceAfuera href={FUERA.xaman}>{texto}</EnlaceAfuera>,
  cuenta: (texto: string) => <EnlaceAfuera href={FUERA.cuentaDeXaman}>{texto}</EnlaceAfuera>,
  glosario: (texto: string) => <EnlaceAfuera href={FUERA.glosario}>{texto}</EnlaceAfuera>,
  curso: (texto: string) => <EnlaceAfuera href={FUERA.curso}>{texto}</EnlaceAfuera>,
  explorador: (texto: string) => (EXPLORADOR ? <EnlaceAfuera href={EXPLORADOR}>{texto}</EnlaceAfuera> : texto),
  leer: (texto: string) => <Enlace href={AYUDA_DEL_LEDGER}>{texto}</Enlace>,
  ayuda: (texto: string) => <EnlaceAfuera href="https://help.xaman.app">{texto}</EnlaceAfuera>,
};

// Guía para quien nunca ha usado una wallet ni sabe qué es una blockchain:
// primero las palabras, luego la wallet, luego el primer voto y al final
// cómo cuidarse. Los pasos de Xaman son los de su ayuda oficial (revisados el
// 16 de diciembre de 2026); si la app cambia, manda la ayuda oficial. Los
// nombres de los menús de Xaman se dejan en inglés en todos los idiomas,
// porque así salen en la app.
export default async function WalletGuide({ params }: { params: Params }) {
  const { lang } = await params;
  const todos = textos(lang);
  const t = todos.guia;
  const secciones = [
    { id: "diagrama-titulo", titulo: t.diagrama.tituloA.replace(/[.。]$/, "") },
    { id: "palabras-titulo", titulo: t.palabras.titulo }, { id: "pasos-titulo", titulo: t.pasos.titulo },
    { id: "primer-voto-titulo", titulo: t.voto.titulo }, { id: "cuidado-titulo", titulo: t.cuidado.titulo },
    { id: "dudas-titulo", titulo: t.dudas.titulo },
  ];
  const yaTiene = (
    <section className="card" aria-labelledby="ya-titulo">
      <h2 id="ya-titulo">{t.indice.yaXaman}</h2>
      <p>{t.indice.salta}</p>
      <Enlace href="/#topics" className="button-link">{todos.portada.bienvenida.elegir}</Enlace>
    </section>
  );
  return (
    <ConIndice secciones={secciones} caja={yaTiene}>
    <article className="guide">
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      {/* Quien eligió a su favorito sin wallet lo encuentra aquí esperando (lib/eleccion.ts). */}
      <EleccionEnEspera />

      {/* La idea entera en un dibujo, antes de las palabras (docs/BIENVENIDA.md). */}
      <section className="card diagrama" aria-labelledby="diagrama-titulo">
        <h2 id="diagrama-titulo"><span>{t.diagrama.tituloA}</span> <span>{t.diagrama.tituloB}</span></h2>
        <DiagramaDeWallet t={t.diagrama} nombres={todos.identidad.nombres} />
        <p className="diagrama-trampa">{t.diagrama.trampa}</p>
      </section>

      <section className="card" aria-labelledby="palabras-titulo">
        <h2 id="palabras-titulo">{t.palabras.titulo}</h2>
        <p>{t.palabras.entrada}</p>
        <dl className="palabras">
          {t.palabras.lista.map((p, i) => (
            <div key={i}>
              <dt><IconoDePalabra i={i} />{p.palabra}</dt>
              <dd><Rico frase={p.explicacion} con={PIEZAS} /></dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card" aria-labelledby="pasos-titulo">
        <h2 id="pasos-titulo">{t.pasos.titulo}</h2>
        {/* De lado y breve: para qué más sirve una wallet. */}
        <aside className="guide-aside" aria-labelledby="mas-titulo">
          <h3 id="mas-titulo">{t.mas.titulo}</h3>
          <p>{t.mas.texto}</p>
        </aside>
        <ol>
          {t.pasos.lista.map((paso, i) => (
            <li key={i}><Rico frase={paso} con={PIEZAS} /></li>
          ))}
        </ol>
        <p className="note"><Rico frase={t.pasos.nota} con={PIEZAS} /></p>
        {/* Con cuáles más se puede: solo si hay alguna abierta a todos (docs/OTHER_WALLETS.md). */}
        <MasWallets donde="guia" />
      </section>

      <section className="card" aria-labelledby="primer-voto-titulo">
        <h2 id="primer-voto-titulo">{t.voto.titulo}</h2>
        <ol>
          {t.voto.lista.map((paso, i) => (
            <li key={i}><Rico frase={paso} con={PIEZAS} /></li>
          ))}
        </ol>
        <AnuncioDePractica />
        <p className="note">{t.voto.pagado}</p>
      </section>

      <section className="card" aria-labelledby="cuidado-titulo">
        <h2 id="cuidado-titulo">{t.cuidado.titulo}</h2>
        <ul>
          {t.cuidado.lista.map((regla, i) => <li key={i}>{regla}</li>)}
        </ul>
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

      <section className="card" aria-labelledby="aprender-titulo">
        <h2 id="aprender-titulo">{t.aprender.titulo}</h2>
        <p><Rico frase={t.aprender.texto} con={PIEZAS} /></p>
      </section>

      <p><Enlace href="/#topics" className="button-link">{t.verTemas}</Enlace></p>
    </article>
    </ConIndice>
  );
}
