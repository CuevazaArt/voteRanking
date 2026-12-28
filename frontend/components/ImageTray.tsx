"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { confirmar } from "@/lib/confirmar";
import { forumApi } from "@/lib/forumApi";
import { enEspera, MOTIVOS_DE_IMAGEN, type Bandeja, type EnBandeja } from "@/lib/fotos";
import { ago, can } from "@/lib/forum";
import { useZonaLocal } from "./Fecha";
import Identidad from "./Identidad";
import { Enlace, useDecir, useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";
import { rutaDelHilo } from "@/lib/rutas";

// La bandeja de imágenes (docs/IMAGENES.md): lo que espera revisión y lo que ya
// está publicado. Cada imagen llega tapada: quien revisa decide cuándo verla, y
// primero lee de qué dice su autor que se trata.
export default function ImageTray({ onChange }: { onChange: () => void }) {
  const { member, rules } = useWallet();
  const oferta = rules?.images;
  // Con las imágenes apagadas la bandeja no existe.
  if (!oferta || !can(member, oferta.reviewer)) return null;
  return <Bandejas onChange={onChange} />;
}

function Bandejas({ onChange }: { onChange: () => void }) {
  const t = useTextos().imagenes.bandeja;
  const cargando = useTextos().comun.cargando;
  const decir = useDecir();
  const [cual, setCual] = useState<"waiting" | "published">("waiting");
  const [datos, setDatos] = useState<Bandeja | null>(null);
  const [aviso, setAviso] = useState("");
  const [problema, setProblema] = useState("");
  const titulo = useRef<HTMLHeadingElement>(null);

  const cargar = useCallback(async () => {
    try {
      setDatos(await forumApi<Bandeja>(`moderation/images?status=${cual}`));
      setProblema("");
    } catch (err) {
      setProblema(decir(err));
    }
  }, [cual, decir]);
  useEffect(() => { void cargar(); }, [cargar]);

  async function decidida(frase: string) {
    setAviso(frase);
    titulo.current?.focus(); // la tarjeta con el botón que tenía el foco se va
    await cargar();
    onChange();
  }

  return (
    <section className="card" aria-labelledby="imagenes-titulo">
      <h2 id="imagenes-titulo" ref={titulo} tabIndex={-1}>{t.titulo}</h2>
      <p className="note">{t.entrada}</p>
      <div className="sheet-actions" role="group" aria-label={t.cuales}>
        {(["waiting", "published"] as const).map((x) => (
          <button key={x} type="button" className={x === cual ? undefined : "secondary"} aria-pressed={x === cual}
                  onClick={() => { if (x !== cual) { setDatos(null); setCual(x); setAviso(""); } }}>
            {(x === "waiting" ? t.enEspera : t.publicadas)(datos?.counts[x] ?? 0)}
          </button>
        ))}
      </div>
      <p role="status">{aviso}</p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      {datos && datos.counts.sealed > 0 && <p className="note">{t.selladas(datos.counts.sealed)}</p>}
      {!datos ? !problema && <p className="note">{cargando}</p> : datos.images.length === 0 ? (
        <p className="note">{cual === "waiting" ? t.nadaEnEspera : t.nadaPublicado}</p>
      ) : (
        <ol className="image-tray">
          {datos.images.map((i) => <Tarjeta key={i.id} imagen={i} onLista={(frase) => void decidida(frase)} />)}
        </ol>
      )}
    </section>
  );
}

function Tarjeta({ imagen, onLista }: { imagen: EnBandeja; onLista: (frase: string) => void }) {
  const todos = useTextos();
  const t = todos.imagenes.bandeja;
  const motivos = todos.imagenes.motivos;
  const zona = useZonaLocal();
  const decir = useDecir();
  const id = useId();
  const [vista, setVista] = useState(false);
  const [rechaza, setRechaza] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState("");
  const espera = imagen.status === "waiting";
  const avatar = imagen.kind === "avatar";

  async function decidir(decision: "publish" | "reject" | "remove") {
    if (decision !== "publish" && !motivo) return setProblema(t.elige);
    // Rechazar o quitar borra el archivo: con el motivo ya elegido, pregunta antes. La que se
    // sella no se borra, y la pregunta dice lo que de verdad pasa con ella.
    if (decision !== "publish") {
      const p = todos.confirmar.imagen;
      const si = await confirmar({
        accion: decision === "reject" ? p.rechazar : p.retirar,
        texto: motivo === "child_abuse" ? t.sellar : decision === "reject" ? p.rechazarTexto : p.retirarTexto,
      });
      if (!si) return;
    }
    setOcupado(true); setProblema("");
    try {
      await forumApi(`moderation/images/${imagen.id}`, { method: "POST", body: { decision, reason: decision === "publish" ? "" : motivo } });
      onLista(decision === "publish" ? t.aprobada : motivo === "child_abuse" ? t.sellada : t.rechazada);
    } catch (err) {
      setProblema(decir(err));
      setOcupado(false);
    }
  }

  return (
    <li className="image-card">
      <div className={vista ? "image-card-view" : "image-card-view is-covered"}>
        {vista ? (
          <img src={imagen.url ?? enEspera(imagen.id)} alt={imagen.alt || t.fotoDe} width={imagen.width} height={imagen.height}
               className={avatar ? "is-round" : undefined} referrerPolicy="no-referrer" />
        ) : (
          <button type="button" className="secondary" onClick={() => setVista(true)}>
            {t.ver}<span className="sr-only"> ({avatar ? t.foto : imagen.alt})</span>
          </button>
        )}
      </div>
      <div className="image-card-body">
        <p className="post-meta">
          <span className="fan-art-tag">{avatar ? t.foto : todos.imagenes.arte.etiqueta}</span>
          {imagen.author && <Identidad address={imagen.author} conDireccion />}
          <span>{ago(imagen.created_at, Date.now(), todos, zona)}</span>
        </p>
        {imagen.alt && <p>{t.dice(imagen.alt)}</p>}
        {imagen.excerpt && <blockquote>{imagen.excerpt}</blockquote>}
        {imagen.thread_id !== null && (
          <p><Enlace href={rutaDelHilo(imagen.thread_id, imagen.post_id)}>{t.irAlMensaje}</Enlace></p>
        )}
        {rechaza ? (
          <form className="forum-form" onSubmit={(e) => { e.preventDefault(); void decidir(espera ? "reject" : "remove"); }}>
            <label htmlFor={`${id}-motivo`}>{t.motivo}</label>
            <select id={`${id}-motivo`} value={motivo} autoFocus onChange={(e) => { setMotivo(e.target.value); setProblema(""); }}>
              <option value="" />
              {MOTIVOS_DE_IMAGEN.map((m) => <option key={m} value={m}>{motivos[m]}</option>)}
            </select>
            {motivo === "child_abuse" && <p className="image-seal">{t.sellar}</p>}
            <div className="sheet-actions">
              <button type="submit" className="danger" disabled={ocupado}>{espera ? t.rechazar : t.retirar}</button>
              <button type="button" className="secondary" onClick={() => { setRechaza(false); setProblema(""); }}>{todos.imagenes.cancelar}</button>
            </div>
          </form>
        ) : (
          <div className="sheet-actions">
            {/* No se aprueba a ciegas: primero hay que verla. */}
            {espera && <button type="button" disabled={ocupado || !vista} onClick={() => void decidir("publish")}>{t.aprobar}</button>}
            <button type="button" className="secondary" disabled={ocupado} onClick={() => setRechaza(true)}>{espera ? t.rechazar : t.retirar}</button>
          </div>
        )}
        {problema && <p className="sheet-error" role="alert">{problema}</p>}
      </div>
    </li>
  );
}
