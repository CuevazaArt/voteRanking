"use client";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { favoritoVigente, idiomaDelBorrador, PieDePublicar, useBorrador, useEntrada } from "@/components/Borrador";
import { forumApi } from "@/components/ForumSession";
import { ElegirFavorito } from "@/components/Favorito";
import { useNombre } from "@/components/Identidad";
import { useDecir, useIdioma, useTextos } from "@/components/Idioma";
import { medir } from "@/components/Medicion";
import Rico from "@/components/Rico";
import { confirmar } from "@/lib/confirmar";
import { aLaVista, type Rama } from "@/lib/conversacion";
import { checkLength, type Candidato, type Post } from "@/lib/forum";
import { cue, say } from "@/lib/sound";

// Las piezas para seguir una conversación (docs/FORO_Y_CICLO.md, sección 8).
// Las usan los hilos del foro y los comentarios de cada tema.

/** Qué ramas están plegadas y a qué mensaje hay que llevar a la persona. */
export function useRecorrido(prefijo: string) {
  const [plegadas, setPlegadas] = useState<ReadonlySet<number>>(new Set());
  const [forzadas, setForzadas] = useState<ReadonlySet<number>>(new Set());
  // `vez` cambia aunque el mensaje sea el mismo: pedirlo dos veces lleva dos veces.
  const [destino, setDestino] = useState<{ id: number; vez: number } | null>(null);

  const irA = useCallback((post: Pick<Post, "id" | "branch">) => {
    // El mensaje puede estar plegado, o entre los que una rama larga esconde.
    setPlegadas((actual) => {
      if (post.branch == null || !actual.has(post.branch)) return actual;
      const otras = new Set(actual);
      otras.delete(post.branch);
      return otras;
    });
    setForzadas((actual) => (actual.has(post.id) ? actual : new Set(actual).add(post.id)));
    setDestino((actual) => ({ id: post.id, vez: (actual?.vez ?? 0) + 1 }));
  }, []);

  // Después de pintar, cuando el mensaje ya está a la vista.
  useEffect(() => {
    if (!destino) return;
    const li = document.getElementById(`${prefijo}${destino.id}`);
    if (!li) return;
    li.focus({ preventScroll: true });
    li.scrollIntoView({ block: "start" });
  }, [destino, prefijo]);

  const alternar = useCallback((rama: number) => {
    cue("tap");
    setPlegadas((actual) => {
      const otras = new Set(actual);
      if (!otras.delete(rama)) otras.add(rama);
      return otras;
    });
  }, []);

  return { plegadas, setPlegadas, forzadas, irA, alternar, destino: destino?.id ?? null };
}
export type Recorrido = ReturnType<typeof useRecorrido>;

/** Las respuestas de una rama, con un solo nivel de sangría. Se pliegan, y si
 * son muchas se ven las primeras. */
export function Respuestas<T extends Post>({ rama, recorrido, children }: {
  rama: Rama<T>; recorrido: Recorrido; children: (post: T) => ReactNode;
}) {
  const t = useTextos().foro.conversacion;
  const id = useId();
  const [todas, setTodas] = useState(false);
  const total = rama.respuestas.length;
  if (!total) return null;
  const plegada = recorrido.plegadas.has(rama.raiz.id);
  const visibles = aLaVista(rama.respuestas, todas, recorrido.forzadas);
  const faltan = total - visibles.length;
  return (
    <div className="branch">
      <button type="button" className="link-button branch-fold" aria-expanded={!plegada} aria-controls={id}
              onClick={() => recorrido.alternar(rama.raiz.id)}>
        <Flecha /> {plegada ? t.ver(total) : t.plegar(total)}
      </button>
      <div id={id} hidden={plegada}>
        <ol className="branch-replies">{visibles.map(children)}</ol>
        {faltan > 0 && (
          <button type="button" className="link-button branch-more" onClick={() => setTodas(true)}>{t.verMas(faltan)}</button>
        )}
      </div>
    </div>
  );
}

function Flecha() {
  return (
    <svg className="branch-arrow" viewBox="0 0 16 16" width={14} height={14} aria-hidden="true" focusable="false">
      <path fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" d="M3 5.5 8 10.5 13 5.5" />
    </svg>
  );
}

function Nombre({ de }: { de: string }) {
  return <>{useNombre(de)}</>;
}

/** "contesta a Violet Axolotl", con el enlace al mensaje. Solo cuando no es el que
 * abrió la rama: ese está justo arriba y ya se entiende. */
export function ContestaA({ post, posts, recorrido }: { post: Post; posts: readonly Post[]; recorrido: Recorrido }) {
  const t = useTextos().foro.conversacion;
  if (post.reply_to == null || post.reply_to === post.branch) return null;
  const padre = posts.find((p) => p.id === post.reply_to);
  if (!padre) return null;
  return (
    <span className="reply-to">
      <Rico frase={t.contestaA} con={{
        quien: <button type="button" className="link-button" onClick={() => recorrido.irA(padre)}><Nombre de={padre.author} /></button>,
      }} />
    </span>
  );
}

/** El campo para contestar a un mensaje, justo debajo de él. */
export function CampoDeRespuesta({ a, clave, enfocar = true, ruta, limite, medida, candidatos = [], onListo, onCancelar }: {
  a: Pick<Post, "id" | "author">;
  /** Con qué nombre se guarda lo escrito mientras no se publica (lib/borradores.ts). */
  clave: string;
  /** false si se abrió solo, al volver a la página: el foco se queda donde estaba. */
  enfocar?: boolean;
  /** A dónde se manda: "threads/7/posts" o "rankings/…/comments". */
  ruta: string;
  limite: readonly [number, number];
  medida: "forum_post" | "comment_post";
  /** De quiénes se puede ser favorito aquí. */
  candidatos?: readonly Candidato[];
  onListo: (id: number) => void;
  onCancelar: () => void;
}) {
  const todos = useTextos().foro;
  const t = todos.conversacion;
  const preguntas = useTextos().confirmar;
  const idioma = useIdioma();
  const decir = useDecir();
  const id = useId();
  const quien = useNombre(a.author);
  const campo = useRef<HTMLTextAreaElement>(null);
  const borrador = useBorrador(clave);
  const entrada = useEntrada();
  const { texto } = borrador.valor;
  const favorito = favoritoVigente(borrador.valor, candidatos);
  const [problema, setProblema] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (enfocar) campo.current?.focus(); }, [enfocar]);
  // Cancelar con algo escrito lo borra: pregunta antes. Sin nada escrito no hay qué preguntar.
  const cancelar = async () => {
    if (texto.trim() && !(await confirmar({ ...preguntas.borrador, quedarse: preguntas.conservar }))) return;
    borrador.limpiar();
    onCancelar();
  };

  async function mandar(event: FormEvent) {
    event.preventDefault();
    const revision = checkLength(texto, limite, todos.campos.respuesta, todos.largo);
    setProblema(revision);
    if (revision) return;
    if (!entrada.dentro) return entrada.entrar();
    setBusy(true);
    try {
      const nuevo = await forumApi<{ id: number }>(ruta, { method: "POST", body: { body: texto, lang: idiomaDelBorrador(borrador.valor, idioma), reply_to: a.id, ...(favorito && { backs: favorito }), ...(borrador.valor.escritura && { written: borrador.valor.escritura }) } });
      borrador.limpiar();
      medir(medida);
      say("chico");
      onListo(nuevo.id);
    } catch (err) {
      setProblema(decir(err));
      setBusy(false);
    }
  }

  return (
    <form className="forum-form reply-form" onSubmit={mandar} noValidate
          onKeyDown={(e) => { if (e.key === "Escape" && !texto.trim()) void cancelar(); }}>
      <label htmlFor={id}>{t.responderA(quien)}</label>
      <textarea id={id} ref={campo} rows={3} value={texto} maxLength={limite[1]} onChange={(e) => borrador.cambiar({ texto: e.target.value })} />
      <ElegirFavorito id={`${id}-favorito`} candidatos={candidatos} valor={favorito} onCambio={(favorito) => borrador.cambiar({ favorito })} />
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      <PieDePublicar entrada={entrada} borrador={borrador} ocupado={busy}
                     publicar={todos.hilo.responder.publicar} publicando={todos.hilo.responder.publicando}>
        <button type="button" className="secondary" onClick={() => void cancelar()}>{t.cancelar}</button>
      </PieDePublicar>
    </form>
  );
}
