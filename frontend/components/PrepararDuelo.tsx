"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Fecha } from "@/components/Fecha";
import { forumApi } from "@/components/ForumSession";
import { Enlace, useDecir, useIdioma, useTextos } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { fetchRanking, fetchTopics } from "@/lib/api";
import { confirmar } from "@/lib/confirmar";
import { displayName } from "@/lib/explorer";
import { checkLength, LIMITS, type Duelo } from "@/lib/forum";
import type { TopicSummary } from "@/lib/types";
import { rutaDelHilo } from "@/lib/rutas";

type Opcion = { candidate: string; name?: string | null };
const clave = (r: Pick<TopicSummary, "galaxy" | "topic">) => `${r.galaxy}/${r.topic}`;

// El admin prepara el duelo de la semana y puede cancelar uno (duels.py en el lector).
export default function PrepararDuelo({ onChange }: { onChange: () => void }) {
  const todos = useTextos();
  const t = todos.moderacion.duelo;
  const decir = useDecir();
  const idioma = useIdioma();
  const [planeados, setPlaneados] = useState<Duelo[] | null>(null);
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  const [topic, setTopic] = useState("");
  const [candidatos, setCandidatos] = useState<Opcion[]>([]);
  const [uno, setUno] = useState("");
  const [otro, setOtro] = useState("");
  // Vacíos se llenan solos con la sugerencia; lo que el admin escribe manda.
  const [titulo, setTitulo] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [dia, setDia] = useState("");
  const [motivos, setMotivos] = useState<Record<number, string>>({});
  const [problema, setProblema] = useState("");
  const [listo, setListo] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setPlaneados(await forumApi<Duelo[]>(`moderation/duels?lang=${idioma}`));
    } catch {
      setPlaneados(null); // un lector anterior no sabe de duelos: no se ofrece
    }
  }, [idioma]);
  useEffect(() => { void cargar(); }, [cargar]);
  useEffect(() => {
    void fetchTopics(idioma).then(({ data }) => setTopics(
      (data ?? []).filter((r) => !r.is_group && (r.status === "voting" || r.status === "consolidated"))
        .sort((a, b) => (a.title ?? "").localeCompare(b.title ?? "", todos.localidad)),
    ));
  }, [idioma, todos.localidad]);
  useEffect(() => {
    setCandidatos([]);
    setUno("");
    setOtro("");
    const r = topics.find((x) => clave(x) === topic);
    if (!r) return;
    let vivo = true;
    void fetchRanking(r.topic, "today", undefined, idioma).then(({ data }) => { if (vivo) setCandidatos(data ?? []); });
    return () => { vivo = false; };
  }, [topic, topics, idioma]);

  if (planeados === null) return null;
  const nombre = (slug: string) => displayName(candidatos.find((c) => c.candidate === slug) ?? { candidate: slug });
  const elTitulo = titulo ?? (uno && otro ? t.tituloSugerido(nombre(uno), nombre(otro)) : "");
  const elMensaje = mensaje ?? t.mensajeSugerido;

  async function preparar(event: FormEvent) {
    event.preventDefault();
    setListo(false);
    const [galaxy, slug] = topic.split("/");
    const check = !topic || !uno || !otro ? todos.foro.errores.duel_same
      : checkLength(elTitulo, LIMITS.title, todos.foro.campos.titulo, todos.foro.largo)
        || checkLength(elMensaje, LIMITS.body, todos.foro.campos.mensaje, todos.foro.largo);
    setProblema(check);
    if (check) return;
    setOcupado(true);
    try {
      await forumApi("moderation/duels", { method: "POST", body: {
        galaxy, topic: slug, left: uno, right: otro, title: elTitulo, body: elMensaje, lang: idioma,
        opens_at: dia ? `${dia}T00:00:00Z` : null,
      } });
      setListo(true);
      setTitulo(null);
      setMensaje(null);
      setTopic("");
      setDia("");
      await cargar();
      onChange();
    } catch (err) {
      setProblema(decir(err));
    } finally {
      setOcupado(false);
    }
  }

  async function cancelar(d: Duelo) {
    const motivo = motivos[d.id] ?? "";
    const check = checkLength(motivo, LIMITS.reason, todos.foro.campos.motivo, todos.foro.largo);
    setProblema(check);
    if (check) return;
    // Un duelo cancelado no vuelve: con el motivo ya escrito, pregunta antes. La acción ya se
    // llama "cancelar": el botón que no hace nada dice otra cosa.
    if (!(await confirmar({ accion: t.cancelar, texto: todos.confirmar.duelo, quedarse: todos.confirmar.conservar }))) return;
    try {
      await forumApi(`moderation/duels/${d.id}/cancel`, { method: "POST", body: { reason: motivo } });
      await cargar();
      onChange();
    } catch (err) {
      setProblema(decir(err));
    }
  }

  const elegir = (id: string, etiqueta: string, valor: string, cambiar: (v: string) => void, menos: string) => (
    <>
      <label htmlFor={id}>{etiqueta}</label>
      <select id={id} value={valor} disabled={!candidatos.length} onChange={(e) => cambiar(e.target.value)}>
        <option value="">{t.elige}</option>
        {candidatos.filter((c) => c.candidate !== menos).map((c) => <option key={c.candidate} value={c.candidate}>{displayName({ ...c, name: c.name ?? undefined })}</option>)}
      </select>
    </>
  );

  return (
    <section className="card" aria-labelledby="preparar-duelo">
      <h2 id="preparar-duelo">{t.titulo}</h2>
      <p className="note">{t.nota}</p>
      <h3>{t.preparados}</h3>
      {planeados.length === 0 ? <p className="note">{t.ninguno}</p> : (
        <ol className="queue">
          {planeados.map((d) => (
            <li key={d.id} className="queue-item">
              <p>
                <strong lang={d.lang}>{d.thread_id ? <Enlace href={rutaDelHilo(d.thread_id)}>{d.title}</Enlace> : d.title}</strong>
                {" · "}{d.topic.title}
                <br />
                <Rico frase={t.cuando} con={{ desde: <Fecha iso={d.opens_at} hora={false} />, hasta: <Fecha iso={d.closes_at} hora={false} /> }} />
              </p>
              {d.gone && !d.thread_id && <p className="sheet-error">{t.noAbre}</p>}
              <form className="forum-form inline-form" onSubmit={(e) => { e.preventDefault(); void cancelar(d); }}>
                <label htmlFor={`duelo-motivo-${d.id}`}>{t.motivo}</label>
                <input id={`duelo-motivo-${d.id}`} maxLength={LIMITS.reason[1]} value={motivos[d.id] ?? ""}
                       onChange={(e) => setMotivos({ ...motivos, [d.id]: e.target.value })} />
                <button type="submit" className="secondary">{t.cancelar}<span className="sr-only"> ({d.title})</span></button>
              </form>
            </li>
          ))}
        </ol>
      )}
      <form className="forum-form" onSubmit={preparar} noValidate>
        <label htmlFor="duelo-ranking">{t.topic}</label>
        <select id="duelo-ranking" value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="">{t.elige}</option>
          {topics.map((r) => <option key={clave(r)} value={clave(r)}>{r.title ?? clave(r)}</option>)}
        </select>
        {elegir("duelo-uno", t.primero, uno, setUno, otro)}
        {elegir("duelo-otro", t.segundo, otro, setOtro, uno)}
        <label htmlFor="duelo-titulo">{todos.foro.nuevo.campoTitulo}</label>
        <input id="duelo-titulo" value={elTitulo} maxLength={LIMITS.title[1]} onChange={(e) => setTitulo(e.target.value)} />
        <label htmlFor="duelo-mensaje">{todos.foro.nuevo.campoMensaje}</label>
        <textarea id="duelo-mensaje" rows={3} value={elMensaje} maxLength={LIMITS.body[1]} onChange={(e) => setMensaje(e.target.value)} />
        <label htmlFor="duelo-dia">{t.abre}</label>
        <input id="duelo-dia" type="date" value={dia} aria-describedby="duelo-dia-nota" onChange={(e) => setDia(e.target.value)} />
        <p id="duelo-dia-nota" className="note">{t.abreNota}</p>
        {problema && <p className="sheet-error" role="alert">{problema}</p>}
        <p role="status" className="note">{listo ? t.preparado : ""}</p>
        <button type="submit" disabled={ocupado}>{t.preparar}</button>
      </form>
    </section>
  );
}
