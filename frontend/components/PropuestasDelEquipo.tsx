"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { forumApi } from "@/components/ForumSession";
import Identidad from "@/components/Identidad";
import { Enlace, useDecir, useTextos } from "@/components/Idioma";
import Rico from "@/components/Rico";
import type { BandejaDelAsistente, PropuestaDelEquipo } from "@/lib/asistente";
import { checkLength, LIMITS } from "@/lib/forum";

// El asistente de propuestas, para el equipo (docs/ASISTENTE.md): lo rojo que un
// fan pidió que viera una persona, y las notas de lo amarillo ya publicado.
// Mientras esté apagado y no quede nada por ver, no ocupa lugar en la página.
export default function PropuestasDelEquipo({ onChange }: { onChange: () => void }) {
  const t = useTextos().asistente.equipo;
  const decir = useDecir();
  const [vista, setVista] = useState<BandejaDelAsistente | null>(null);
  const [problema, setProblema] = useState("");

  const cargar = useCallback(async () => {
    try {
      setVista(await forumApi<BandejaDelAsistente>("moderation/proposals"));
    } catch (err) {
      setProblema(decir(err));
    }
  }, [decir]);
  useEffect(() => { void cargar(); }, [cargar]);

  async function decidir(id: number, decision: "approve" | "decline" | "seen", reason = "") {
    setProblema("");
    try {
      await forumApi(`moderation/proposals/${id}`, { method: "POST", body: { decision, reason } });
      if (decision !== "seen") onChange();
    } catch (err) {
      setProblema(decir(err));
    }
    await cargar();
  }

  if (!problema && (!vista || (!vista.enabled && vista.waiting.length + vista.notes.length === 0))) return null;
  return (
    <section className="card" aria-labelledby="propuestas-titulo">
      <h2 id="propuestas-titulo">{t.titulo}</h2>
      <p className="note">{t.nota}</p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      {vista && (
        <>
          {vista.enabled ? <p className="note">{t.uso(vista.month_used, vista.month_limit)}</p> : <p><strong>{t.apagado}</strong></p>}
          <h3>{t.esperan}</h3>
          {vista.waiting.length === 0 ? <p className="note">{t.nadieEspera}</p> : (
            <ol className="queue">
              {vista.waiting.map((p) => <li key={p.id} className="queue-item"><Propuesta p={p} /><Decision p={p} onDecidir={decidir} /></li>)}
            </ol>
          )}
          <h3>{t.notas}</h3>
          {vista.notes.length === 0 ? <p className="note">{t.sinNotas}</p> : (
            <ol className="queue">
              {vista.notes.map((p) => (
                <li key={p.id} className="queue-item">
                  <Propuesta p={p} />
                  <button type="button" className="secondary" onClick={() => void decidir(p.id, "seen")}>
                    {t.visto}<span className="sr-only"> ({p.title})</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}

function Propuesta({ p }: { p: PropuestaDelEquipo }) {
  const todos = useTextos().asistente;
  const t = todos.equipo;
  const titulo = <strong lang={p.lang}>{p.thread_id ? <Enlace href={`/forum/thread/${p.thread_id}`}>{p.title}</Enlace> : p.title}</strong>;
  return (
    <>
      <p>
        <Rico frase={p.ranking ? t.candidato : t.ranking} con={{
          que: titulo,
          ranking: p.ranking && (
            <Enlace href={`/r/${encodeURIComponent(p.ranking.community)}/${encodeURIComponent(p.ranking.slug)}`}>{p.ranking.title}</Enlace>
          ),
        }} />
      </p>
      <blockquote lang={p.lang}>{p.text}</blockquote>
      <ul className="note signal-facts">
        <li><Rico frase={t.autor} con={{ autor: <Identidad address={p.author} conDireccion /> }} /></li>
        <li>{todos.luces[p.light]}</li>
        {p.original && <li>{t.antes(p.original.title)}</li>}
        {p.note && <li>{t.asistente(p.note)}</li>}
        {p.mark === "sensitive" && <li><strong>{t.marca}</strong></li>}
      </ul>
    </>
  );
}

function Decision({ p, onDecidir }: { p: PropuestaDelEquipo; onDecidir(id: number, d: "approve" | "decline", reason: string): Promise<void> }) {
  const todos = useTextos();
  const t = todos.asistente.equipo;
  const [motivo, setMotivo] = useState("");
  const [problema, setProblema] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const campo = `propuesta-motivo-${p.id}`;

  async function decidir(decision: "approve" | "decline") {
    const falta = checkLength(motivo, LIMITS.reason, todos.foro.campos.motivo, todos.foro.largo);
    setProblema(falta);
    if (falta) return;
    setOcupado(true);
    await onDecidir(p.id, decision, motivo.trim());
    setOcupado(false);
  }
  return (
    <form className="forum-form" noValidate onSubmit={(e: FormEvent) => e.preventDefault()}>
      <label htmlFor={campo}>{t.motivo}<span className="sr-only"> ({p.title})</span></label>
      <input id={campo} value={motivo} maxLength={LIMITS.reason[1]} onChange={(e) => setMotivo(e.target.value)} />
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      <div className="sheet-actions">
        <button type="button" disabled={ocupado} onClick={() => void decidir("approve")}>{t.dejar}<span className="sr-only"> ({p.title})</span></button>
        <button type="button" className="secondary" disabled={ocupado} onClick={() => void decidir("decline")}>{t.no}<span className="sr-only"> ({p.title})</span></button>
      </div>
    </form>
  );
}
