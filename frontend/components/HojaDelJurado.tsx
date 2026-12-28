"use client";
import { useState } from "react";
import { extracto, type PaginaDeComentarios } from "@/lib/comentarios";
import type { Voz } from "@/lib/barra";
import type { Escritura } from "@/lib/escritura";
import { contestable } from "@/lib/conversacion";
import { LIMITS, type Respuesta } from "@/lib/forum";
import { avanzarGuia } from "@/lib/guiaDelVoto";
import { direccionDeRespuesta } from "@/lib/respuestas";
import { rutaDelHilo, rutaDelTema, SALA } from "@/lib/rutas";
import { temaCorto, type Toque } from "@/lib/ultimo";
import { MarcaDeEscritura } from "./ComoSeEscribio";
import { CampoDeRespuesta } from "./Conversacion";
import { useForum } from "./ForumSession";
import Hoja from "./Hoja";
import Identidad from "./Identidad";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import Rico from "./Rico";
import { NuevoComentario } from "./TopicComments";
import { seComento } from "./Voces";

/** El mensaje que se enseña y, si se puede, cómo contestarle. */
type Mensaje = {
  id: number; author: string; texto: string; lang?: string; etiqueta: string; apoyos: number; escritura?: Escritura | null;
  /** Dónde se lee completo. */
  href: string;
  /** Con qué nombre se guarda lo que se le está contestando y a dónde se manda. Sin esto no se le contesta. */
  contestar?: { clave: string; ruta: string; limite: readonly [number, number]; medida: "forum_post" | "comment_post"; de: Toque | null };
};

/**
 * La hoja del Jury Room de la barra (docs/ACCESO_RAPIDO.md): el comentario que te
 * toca y el campo para escribir, sin salir de la página. Contestar y comentar son
 * los mismos formularios de la página del tema, con el mismo borrador.
 */
export default function HojaDelJurado({ voz, respuestas, entendido, pagina, tema, candidato, nombre, guiada, onListo, onClose }: {
  voz: Voz;
  respuestas: Respuesta[];
  entendido(hasta: number): void;
  /** Los comentarios del tema cargado; null si no han llegado. */
  pagina: PaginaDeComentarios | null;
  /** El tema cargado en la barra, o null si todavía no toca ninguno. */
  tema: Toque | null;
  candidato: string | null;
  nombre: string;
  /** Llega de la guía: se le invita a decir por qué votó. */
  guiada: boolean;
  /** Ya publicó. */
  onListo(): void;
  onClose(): void;
}) {
  const todos = useTextos();
  const t = todos.acceso.jurado;
  const r = todos.foro.respuestas;
  const idioma = useIdioma();
  const { available } = useForum();
  // Con un mensaje a la vista se ofrece contestarle; quien prefiera, escribe el suyo.
  const [propio, setPropio] = useState(guiada);

  const base = tema && `topics/${encodeURIComponent(tema.topic)}/comments`;
  const abierta = Boolean(pagina && pagina.open && !pagina.locked && !pagina.hidden);
  const maximo = pagina?.max_length || LIMITS.comment[1];
  const enElTema = (id: number) => (abierta && pagina?.replies && base
    ? { clave: `topic:${tema.galaxy}/${tema.topic}:m${id}`, ruta: base, limite: [LIMITS.comment[0], maximo] as const, medida: "comment_post" as const, de: tema }
    : undefined);
  const mensaje = ((): Mensaje | null => {
    if (voz.que === "nadie") return null;
    if (voz.que === "respuesta") {
      const { respuesta: x } = voz;
      const de = x.topic && { galaxy: x.topic.galaxy, topic: x.topic.slug, title: x.topic.title, lang: idioma };
      return {
        id: x.id, author: x.author, texto: x.excerpt, lang: x.lang, etiqueta: r.titulo, apoyos: 0, href: direccionDeRespuesta(x),
        contestar: x.kind === "comments"
          ? x.topic ? { clave: `topic:${x.topic.galaxy}/${x.topic.slug}:m${x.id}`, ruta: `topics/${encodeURIComponent(x.topic.slug)}/comments`, limite: LIMITS.comment, medida: "comment_post", de } : undefined
          : { clave: `hilo:${x.thread_id}:m${x.id}`, ruta: `threads/${x.thread_id}/posts`, limite: LIMITS.body, medida: "forum_post", de },
      };
    }
    if (voz.que === "defensa") {
      const d = voz.defensa;
      const enComentarios = d.kind === "comments";
      return {
        id: d.id, author: d.author, texto: d.excerpt, lang: d.lang, etiqueta: todos.voces.defensa, apoyos: d.support, escritura: d.written,
        href: enComentarios && tema ? `${rutaDelTema(tema.topic)}#comment-${d.id}` : rutaDelHilo(d.thread_id, d.id),
        contestar: enComentarios ? enElTema(d.id)
          : { clave: `hilo:${d.thread_id}:m${d.id}`, ruta: `threads/${d.thread_id}/posts`, limite: LIMITS.body, medida: "forum_post", de: tema },
      };
    }
    const c = voz.comentario;
    return {
      id: c.id, author: c.author, texto: c.body, lang: c.lang, etiqueta: voz.que === "tuyo" ? t.tuDijiste : t.ultimo, apoyos: c.support ?? 0, escritura: c.written,
      href: tema ? `${rutaDelTema(tema.topic)}#comment-${c.id}` : SALA,
      contestar: voz.que === "ultimo" && contestable(c) ? enElTema(c.id) : undefined,
    };
  })();

  const contestar = !propio ? mensaje?.contestar : undefined;
  const cierre = !pagina || abierta ? "" : !pagina.open ? todos.comentarios.despedida : pagina.hidden ? todos.comentarios.ocultos : todos.comentarios.cerrados;
  const listo = (de: Toque | null) => {
    if (de) seComento(de);
    if (voz.que === "respuesta") entendido(voz.respuesta.id);
    onListo();
  };

  return (
    <Hoja titulo={todos.cabecera.navegacion.foro} bajo={voz.que === "respuesta" ? null : tema && temaCorto(tema.title)} onClose={onClose}>
      {!guiada && voz.que === "respuesta" && (
        <section aria-labelledby="te-contestaron" className="replied">
          <h3 id="te-contestaron">{r.titulo}</h3>
          <ul>
            {respuestas.map((x) => (
              <li key={x.id}>
                {/* Abrir la más nueva es haberlas visto; abrir otra solo quita esa y las de antes. */}
                <Enlace href={direccionDeRespuesta(x)} onClick={() => { entendido(x.id); onClose(); }}>
                  <span><Rico frase={x.to === "post" ? r.mensaje : r.hilo} con={{ quien: <Identidad address={x.author} size={22} /> }} /></span>
                </Enlace>
                <span className="replied-text" lang={x.lang}>{extracto(x.excerpt, 160)}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="secondary" onClick={() => { entendido(respuestas[0].id); onClose(); }}>{r.listo}</button>
        </section>
      )}
      {!guiada && mensaje && voz.que !== "respuesta" && (
        <article className="dicho">
          <p className="dicho-de"><Identidad address={mensaje.author} size={30} /> <span className="dicho-que">{mensaje.etiqueta}</span> <MarcaDeEscritura de={mensaje.escritura} /></p>
          <p lang={mensaje.lang}>{extracto(mensaje.texto, 280)}</p>
          {mensaje.apoyos > 0 && <p className="note">{todos.voces.apoyos(mensaje.apoyos)}</p>}
        </article>
      )}
      {!mensaje && available && pagina && !cierre && <p>{t.nadie}</p>}

      {!available ? <p className="note">{todos.foro.puerta.cerrado}</p>
        : contestar ? (
          <CampoDeRespuesta
            key={mensaje!.id} a={mensaje!} clave={contestar.clave} enfocar={false} ruta={contestar.ruta} limite={contestar.limite} medida={contestar.medida}
            onListo={() => listo(contestar.de)} onCancelar={onClose}
          />
        ) : tema && base && abierta ? (
          <NuevoComentario
            base={base} clave={`topic:${tema.galaxy}/${tema.topic}`} maximo={maximo} candidatos={pagina?.candidates ?? []}
            defiende={candidato} rotulo={guiada && nombre ? t.diPorQue(nombre) : undefined} onListo={() => listo(tema)}
          >
            {guiada && (
              <button type="button" className="link-button" onClick={() => { avanzarGuia("comentar"); onClose(); }}>{t.ahoraNo}</button>
            )}
          </NuevoComentario>
        ) : cierre ? <p className="note">{cierre}</p> : voz.que !== "respuesta" && (
          // Sin la clase `waiting`: el texto ya trae sus puntos suspensivos y salían dos veces.
          <p className="note" role="status">{todos.comentarios.cargando}</p>
        )}

      <p className="dicho-mas">
        {contestar && tema && abierta && voz.que !== "respuesta" && (
          <button type="button" className="link-button" onClick={() => setPropio(true)}>{t.escribeElTuyo}</button>
        )}
        <Enlace href={mensaje?.href ?? (tema ? `${rutaDelTema(tema.topic)}#comments` : SALA)} onClick={onClose}>{t.abrir}</Enlace>
      </p>
    </Hoja>
  );
}
