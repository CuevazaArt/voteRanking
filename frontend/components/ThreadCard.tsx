"use client";
import type { CSSProperties } from "react";
import { Enlace, useTextos } from "@/components/Idioma";
import PostuladoImagen from "@/components/PostuladoImagen";
import { extracto } from "@/lib/comentarios";
import { direccionDelHilo } from "@/lib/conversacion";
import { HOJA } from "@/lib/emblema";
import { ago, type ThreadKind, type ThreadSummary } from "@/lib/forum";
import { colorFor } from "@/lib/palette";
import { VERBENA } from "@/lib/verbena";

// Cada tema del foro como una hoja de papel picado: el color es el de su
// galaxia y el dibujo, el de quien va arriba hoy en su tema. Un hilo sin
// tema lleva el color y el dibujo de su tipo.

const COLOR_DEL_TIPO: Record<ThreadKind, string> = {
  discussion: VERBENA.turquesa, proposal: VERBENA.lima, topic_proposal: VERBENA.cempasuchil, comments: VERBENA.rosa,
};
// Los recortes de la hoja, sobre la caja de 240 × 240 de lib/emblema.ts.
const RECORTES: Record<ThreadKind, string> = {
  // Dos globos de diálogo.
  discussion: "M52 58H148A14 14 0 0 1 162 72V112A14 14 0 0 1 148 126H98L74 148V126H52A14 14 0 0 1 38 112V72A14 14 0 0 1 52 58Z M174 92H190A14 14 0 0 1 204 106V146A14 14 0 0 1 190 160H180V180L158 160H122A14 14 0 0 1 108 146V138H150A24 24 0 0 0 174 114Z",
  // Una estrella que se propone.
  proposal: "M120 46L138.500 89.500L185.600 93.700L149.900 124.700L160.500 170.800L120 146.400L79.500 170.800L90.100 124.700L54.400 93.700L101.500 89.500Z",
  // Un podio con un lugar por llenar.
  topic_proposal: "M46 170V118H92V170Z M97 170V84H143V170Z M148 170V136H194V170Z M120 40L132 52L120 64L108 52Z",
  comments: "M52 58H188A14 14 0 0 1 202 72V132A14 14 0 0 1 188 146H128L98 174V146H52A14 14 0 0 1 38 132V72A14 14 0 0 1 52 58Z",
};

// El emblema de la sala: tres personas del jurado en su estrado.
const JURADO = "M100 70A20 20 0 1 0 140 70A20 20 0 1 0 100 70Z M42 88A16 16 0 1 0 74 88A16 16 0 1 0 42 88Z M166 88A16 16 0 1 0 198 88A16 16 0 1 0 166 88Z "
  + "M86 136C86 88 154 88 154 136Z M34 136C34 100 80 100 80 136Z M160 136C160 100 206 100 206 136Z M30 144H210V164H30Z";

export function EmblemaDelJurado({ size }: { size: number }) {
  return (
    <svg className="pimg" viewBox="0 0 240 240" width={size} height={size} aria-hidden="true" focusable="false">
      <path fill={VERBENA.cempasuchil} fillRule="evenodd" d={HOJA + JURADO} />
    </svg>
  );
}

type Que = Pick<ThreadSummary, "kind" | "topic" | "face">;

export const colorDelHilo = (h: Que) => (h.topic ? colorFor(h.topic.galaxy) : COLOR_DEL_TIPO[h.kind]);

export function DibujoDelHilo({ hilo, size }: { hilo: Que; size: number }) {
  if (hilo.topic) return <PostuladoImagen slug={hilo.face ?? hilo.topic.slug} size={size} />;
  return (
    <svg className="pimg" viewBox="0 0 240 240" width={size} height={size} aria-hidden="true" focusable="false">
      <path fill={COLOR_DEL_TIPO[hilo.kind]} fillRule="evenodd" d={HOJA + RECORTES[hilo.kind]} />
    </svg>
  );
}

export default function ThreadCard({ hilo: h, now, zona, nuevos, porInicio = false }: {
  hilo: ThreadSummary; now: number; zona: string | null; nuevos: number;
  /** La lista va de la más nueva a la más vieja. */
  porInicio?: boolean;
}) {
  const todos = useTextos();
  const t = todos.foro;
  const deTema = h.kind === "comments" && h.topic !== null;
  return (
    <li className={h.hidden ? "thread-card is-hidden" : "thread-card"} style={{ "--accent": colorDelHilo(h) } as CSSProperties}>
      <span className="thread-face"><DibujoDelHilo hilo={h} size={72} /></span>
      <div className="thread-what">
        <p className="thread-tags">
          <span className={`kind kind-${h.kind}`}>{t.tipos[h.kind]}</span>
          {h.waiting && !deTema && <span className="thread-waiting">{t.lista.sinRespuesta}</span>}
          {nuevos > 0 && <span className="thread-new">{t.lista.nuevos(nuevos)}</span>}
          {h.locked && <span>{t.fila.cerrado}</span>}
          {h.hidden && <span>{t.fila.oculto}</span>}
        </p>
        {/* La tarjeta de los comentarios de un tema lleva su pregunta, ya en el idioma de la página. */}
        <h2 className="thread-title" lang={deTema ? undefined : h.lang}>
          <Enlace href={direccionDelHilo(h)} className="stretched">{deTema ? h.topic!.title : h.title}</Enlace>
        </h2>
        {h.topic && !deTema && <p className="thread-where">{t.fila.en(h.topic.title)}</p>}
        {h.excerpt && <p className="thread-excerpt" lang={h.lang}>{extracto(h.excerpt, 150)}</p>}
        {/* Pegado al comentario: lo que espera es él, no el tema entero. */}
        {h.waiting && deTema && <p className="thread-waiting">{t.lista.comentarioEspera}</p>}
        <p className="thread-meta">
          <span className="thread-count">{t.fila.mensajes(h.post_count)}</span>
          {(h.people ?? 0) > 1 && <span>{t.lista.personas(h.people!)}</span>}
          {(h.posts_today ?? 0) > 0 && <span className="thread-today">{t.lista.hoy(h.posts_today!)}</span>}
          {(h.support ?? 0) > 0 && <span className="thread-support">{t.lista.apoyo(h.support!)}</span>}
          {/* Ordenada por lo más nuevo, la tarjeta dice cuándo empezó: si no, el orden no se entiende. */}
          <span>{porInicio ? t.fila.empezo(ago(h.created_at, now, todos, zona)) : t.fila.ultimo(ago(h.last_post_at, now, todos, zona))}</span>
        </p>
      </div>
    </li>
  );
}
