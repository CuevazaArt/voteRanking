import { redirect } from "next/navigation";
import BotonCompartir from "@/components/Compartir";
import DemoNotice from "@/components/DemoNotice";
import { Enlace } from "@/components/Idioma";
import MarcaDeTipo from "@/components/MarcaDeTipo";
import NetworkGraph from "@/components/NetworkGraph";
import Rico from "@/components/Rico";
import SearchBox from "@/components/SearchBox";
import Tocado from "@/components/Tocado";
import { buscador, mapaDe } from "@/lib/buscador";
import { buscar } from "@/lib/busqueda";
import { parseQuery } from "@/lib/explorer";
import { alternativas, textos } from "@/lib/i18n";
import { alAzar, caminoA, direccion, dondeSeVota, leerDireccion, tipoDe, verRed, type NodoDeVista } from "@/lib/mapa";
import { enLaRed } from "@/lib/nombres";
import { rutaDelTema } from "@/lib/rutas";

type Params = Promise<{ lang: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { lang } = await params;
  const { centro } = leerDireccion(await searchParams);
  const { titulo, entrada } = textos(lang).red;
  const nombre = centro && (await mapaDe(lang)).red.fichas.get(centro)?.nombre;
  return { title: nombre ? `${nombre} · ${titulo}` : titulo, description: entrada, alternates: { languages: alternativas("/galaxy") } };
}

// The Galaxy, el mapa por niveles (docs/GALAXIA.md): la dirección dice qué se mira
// (?at=node:12&show=topic&page=2), así que cada vista se puede compartir, el
// botón Atrás funciona y sin JavaScript queda la lista con los mismos enlaces.
// Al navegador solo viaja el pedazo que se ve, no la red entera.
export default async function NetworkPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { lang } = await params;
  const todos = textos(lang);
  const t = todos.red;
  const punto = todos.comun.punto;
  const pedido = await searchParams;
  const { red, actividad, brillo, demo } = await mapaDe(lang);
  const { centro, sorpresa, tipos, soloActivos, pagina } = leerDireccion(pedido);
  if (sorpresa) redirect(`/${lang}${enLaRed(alAzar(red) ?? "")}`);
  // El buscador del mapa sin JavaScript: lo mejor que haya con ese nombre, al centro.
  const q = parseQuery(pedido.q);
  if (q) {
    const [primero] = buscar((await buscador()).indice, q, lang, 1).hallazgos;
    redirect(primero ? `/${lang}${enLaRed(primero.entrada.id)}` : `/${lang}/search?q=${encodeURIComponent(q)}`);
  }

  const vista = verRed(red, { centro, tipos, soloActivos, pagina, actividad, brillo });
  const quien = vista.centro ? vista.nodos[0] : null;
  const boletas = quien ? dondeSeVota(red, quien.id, actividad) : [];
  const camino = quien ? caminoA(red, quien.id) : [];
  const nombre = (id: string) => red.fichas.get(id)?.nombre ?? id;
  const clase = (kind: string) => t.tipos[tipoDe(kind)];
  // Cada relación es una frase del idioma ("{a} {r:pertenece a} {b}"); una
  // relación que el diccionario no conoce se muestra con su nombre tal cual.
  const frases: Record<string, string> = t.relaciones;
  const aqui = { centro: vista.centro, tipos, soloActivos };
  const cuantos = (vista.centro ? t.mapa.viendo : t.mapa.viendoTodo)(vista.desde, vista.hasta, vista.total);
  const enlaceA = (n: NodoDeVista) => (
    <>
      <MarcaDeTipo kind={n.kind} size={16} /> <Enlace href={enLaRed(n.id)} scroll={false}>{n.nombre}</Enlace>
      {n.votos ? <small className="con-votos">{punto}{t.mapa.votosRecientes(n.votos)}</small>
        : n.brillo ? <small className="con-votos">{punto}{t.mapa.activos}</small> : null}
    </>
  );

  return (
    <>
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      {/* Se comparte la vista que se está mirando. El mapa no tiene tarjeta propia: viaja con la de la portada. */}
      <BotonCompartir
        destino={direccion({ ...aqui, pagina: vista.pagina })} imagen="/image" texto={todos.compartir.textoMapa}
        sobre={quien ? quien.nombre : t.titulo}
      />
      <DemoNotice show={demo} />
      <section className="card mapa" aria-labelledby="grafo-titulo">
        <h2 id="grafo-titulo">{t.mapa.titulo}</h2>
        <p className="summary">{t.mapa.resumen(red.totales.nodos, red.totales.topics, red.totales.relaciones)}</p>
        <SearchBox mapa />
        {quien && (
          <nav aria-label={t.mapa.camino} className="breadcrumb">
            <ol>
              <li><Enlace href="/galaxy" scroll={false}>{t.mapa.todo}</Enlace></li>
              {camino.map((c) => (
                <li key={c.id}>
                  {c.id === quien.id
                    ? <span aria-current="page">{c.nombre}</span>
                    : <Enlace href={enLaRed(c.id)} scroll={false}>{c.nombre}</Enlace>}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {quien && (
          <div className="mapa-ficha">
            <MarcaDeTipo kind={quien.kind} size={28} />
            <p>
              <strong>{quien.nombre}</strong>
              <small>
                {clase(quien.kind)}{punto}{t.mapa.enlaces(quien.enlaces)}
                {quien.votos ? `${punto}${t.mapa.votosRecientes(quien.votos)}` : quien.brillo ? `${punto}${t.mapa.activos}` : ""}
              </small>
            </p>
            {quien.kind === "topic" && (boletas.length
              ? <Enlace href={`${rutaDelTema(quien.slug)}#votar-titulo`} className="button-link">{t.mapa.votarAqui}</Enlace>
              : <Enlace href={rutaDelTema(quien.slug)} className="button-link">{t.mapa.abrirTema}</Enlace>)}
            {quien.kind === "candidate" && (
              <Enlace href={`/search?q=${encodeURIComponent(quien.nombre)}`}>{t.mapa.verDondeCompite}</Enlace>
            )}
            {quien.kind !== "topic" && boletas.length > 0 && (
              <ul className="mapa-boletas">
                {boletas.map((b) => (
                  <li key={b.id}>
                    <Enlace href={`${rutaDelTema(b.slug)}#votar-titulo`} className="button-link">{t.mapa.votarEn(b.nombre)}</Enlace>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {quien && (quien.kind === "topic" || quien.kind === "candidate") && (
          <Tocado
            temas={boletas.map((b) => ({ galaxy: b.galaxia ?? "", topic: b.slug, title: b.nombre }))}
            {...(quien.kind === "candidate" ? { candidate: quien.slug, name: quien.nombre } : {})}
          />
        )}
        <NetworkGraph vista={vista} />
        <p role="status" className="summary mapa-cuenta">{vista.total ? cuantos : t.mapa.nada}</p>
        {vista.paginas > 1 && (
          <p className="mapa-paginas">
            {vista.pagina > 1 && (
              <Enlace href={direccion({ ...aqui, pagina: vista.pagina - 1 })} scroll={false} className="chip">← {t.mapa.anteriores}</Enlace>
            )}
            {vista.pagina < vista.paginas && (
              <Enlace href={direccion({ ...aqui, pagina: vista.pagina + 1 })} scroll={false} className="chip">{t.mapa.siguientes} →</Enlace>
            )}
          </p>
        )}
        <p className="note">{t.mapa.gestos}</p>
      </section>

      <section className="card" aria-labelledby="lista-titulo">
        <h2 id="lista-titulo">{t.lista.titulo}</h2>
        <p className="summary">{t.lista.resumen}</p>
        <h3>{quien ? t.lista.alrededor(quien.nombre) : t.lista.porGalaxia}</h3>
        {quien ? (
          <ul className="edges">
            {vista.nodos.filter((n) => n.padre === quien.id).map((n) => (
              <li key={n.id}>
                {enlaceA(n)}
                {vista.lineas.filter((e) => (e.source === n.id && e.target === quien.id) || (e.target === n.id && e.source === quien.id)).map((e) => (
                  <small key={`${e.type}${e.source}`} className="relacion">
                    <Rico
                      frase={frases[e.type] ?? "{a} {r} {b}"}
                      con={{ a: nombre(e.source), b: nombre(e.target), r: (texto) => <em>{texto || e.type}</em> }}
                    />
                  </small>
                ))}
              </li>
            ))}
          </ul>
        ) : (
          <ul className="edges">
            {vista.nodos.filter((n) => n.anillo === 0).map((c) => (
              <li key={c.id}>
                <strong>{enlaceA(c)}</strong>
                <ul>
                  {vista.nodos.filter((n) => n.padre === c.id).map((n) => <li key={n.id}>{enlaceA(n)}</li>)}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
