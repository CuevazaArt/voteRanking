"use client";
import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { confirmar } from "@/lib/confirmar";
import { ForumProblem, forumApi } from "@/lib/forumApi";
import {
  enEspera, LARGO_DE_DESCRIPCION, ofrece, revisarArchivo, type ImagenDeFan, type MiFoto, type OfertaDeImagenes,
} from "@/lib/fotos";
import type { Member, Post } from "@/lib/forum";
import { say } from "@/lib/sound";
import BotonDeReporte from "./BotonDeReporte";
import Identidad from "./Identidad";
import { useDecir, useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

// Las imágenes de los fans (docs/IMAGENES.md): la foto de avatar y el fan art de
// un mensaje. Con el servidor apagado (`rules.images` vacío) nada de esto se ve.

/** Lo que la persona va llenando antes de mandar una imagen. */
export type Borrador = { archivo: File | null; alt: string; mia: boolean };
export const SIN_IMAGEN: Borrador = { archivo: null, alt: "", mia: false };

/** El código de lo que falta para poder mandarla; "" si está completa. */
function falta(b: Borrador, tipo: "avatar" | "fan_art", oferta: OfertaDeImagenes): string {
  const [bajo, alto] = LARGO_DE_DESCRIPCION;
  const largo = b.alt.trim().length;
  return revisarArchivo(b.archivo, oferta)
    || (tipo === "fan_art" && (largo < bajo || largo > alto) ? "image_alt" : "")
    || (b.mia ? "" : "image_not_declared");
}

/** Manda la imagen. La casilla la marcó la persona: sin ella no se llega aquí. */
async function mandar<T>(ruta: string, b: Borrador, tipo: "avatar" | "fan_art", oferta: OfertaDeImagenes): Promise<T> {
  const codigo = falta(b, tipo, oferta);
  if (codigo) throw new ForumProblem(codigo);
  const datos = new URLSearchParams({ declared: "true" });
  if (tipo === "fan_art") datos.set("alt", b.alt.trim());
  return forumApi<T>(`${ruta}?${datos}`, { method: "POST", file: b.archivo! });
}

/** El archivo, su vista previa, la descripción y la casilla. */
function Campos({ tipo, oferta, valor, onCambio }: {
  tipo: "avatar" | "fan_art"; oferta: OfertaDeImagenes; valor: Borrador; onCambio: (b: Borrador) => void;
}) {
  const t = useTextos().imagenes;
  const id = useId();
  const [previa, setPrevia] = useState("");
  useEffect(() => {
    if (!valor.archivo || revisarArchivo(valor.archivo, oferta)) return setPrevia("");
    const url = URL.createObjectURL(valor.archivo);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [valor.archivo, oferta]);

  return (
    <div className="image-fields">
      <label htmlFor={`${id}-archivo`}>{tipo === "avatar" ? t.foto.elegir : t.arte.elegir}</label>
      <input id={`${id}-archivo`} type="file" accept={oferta.types.join(",")} aria-describedby={`${id}-reglas`}
             onChange={(e) => onCambio({ ...valor, archivo: e.target.files?.[0] ?? null })} />
      <p id={`${id}-reglas`} className="note">{t.reglas(Math.round(oferta.max_bytes / 1024 / 1024), oferta.per_day)}</p>
      {previa && (
        <img src={previa} alt={t.previa} className={tipo === "avatar" ? "image-preview is-round" : "image-preview"} />
      )}
      {tipo === "fan_art" && (
        <>
          <label htmlFor={`${id}-alt`}>{t.arte.describe}</label>
          <input id={`${id}-alt`} type="text" value={valor.alt} maxLength={LARGO_DE_DESCRIPCION[1]} autoComplete="off"
                 aria-describedby={`${id}-paraque`} onChange={(e) => onCambio({ ...valor, alt: e.target.value })} />
          <p id={`${id}-paraque`} className="note">{t.arte.paraQue}</p>
        </>
      )}
      <label className="check image-mine">
        <input type="checkbox" checked={valor.mia} onChange={(e) => onCambio({ ...valor, mia: e.target.checked })} />
        <span>{t.declaro}</span>
      </label>
      <p className="note">{oferta.all_reviewed ? t.revision : t.revisionAVeces} {t.datos}</p>
    </div>
  );
}

const motivo = (t: { motivos: Record<string, string> }, codigo?: string) =>
  codigo && Object.hasOwn(t.motivos, codigo) ? t.motivos[codigo] : t.motivos.other;

// ---- La foto de avatar, en la hoja de la cuenta ----

export function FotoDeCuenta({ member }: { member: Member }) {
  const { rules, setMember } = useWallet();
  const t = useTextos().imagenes;
  const decir = useDecir();
  const id = useId();
  const [abierta, setAbierta] = useState(false);
  const [borrador, setBorrador] = useState(SIN_IMAGEN);
  const [ocupado, setOcupado] = useState(false);
  const [nota, setNota] = useState("");
  const [problema, setProblema] = useState("");
  const oferta = rules?.images;
  if (!oferta || !ofrece(oferta, "avatar") || member.practice) return null;
  const foto = member.photo ?? { url: null, latest: null };
  const ultima = foto.latest;

  async function hacer(tarea: () => Promise<{ photo: MiFoto }>, listo: string) {
    setOcupado(true); setNota(""); setProblema("");
    try {
      const { photo } = await tarea();
      setMember({ ...member, photo });
      setNota(listo);
      say("chico");
      setAbierta(false);
      setBorrador(SIN_IMAGEN);
    } catch (err) {
      setProblema(decir(err, t.fallo));
    } finally {
      setOcupado(false);
    }
  }
  const quitar = async () => {
    if (await confirmar({ accion: t.foto.quitar, texto: t.foto.confirmar })) {
      void hacer(() => forumApi<{ photo: MiFoto }>("account/photo", { method: "DELETE" }), foto.url ? t.quitada : t.foto.quitadaEnEspera);
    }
  };

  return (
    <section className="account-photo" aria-labelledby={`${id}-titulo`}>
      <h3 id={`${id}-titulo`}>{t.foto.titulo}</h3>
      <p className="note">{t.foto.que}</p>
      {ultima?.status === "waiting" && (
        <p className="image-waiting">
          <img src={enEspera(ultima.id)} alt={t.previa} width={48} height={48} className="avatar avatar-photo" />
          <span>{t.foto.espera}</span>
        </p>
      )}
      {(ultima?.status === "rejected" || ultima?.status === "removed") && (
        <p>{(ultima.status === "removed" ? t.seQuito : t.noPaso)(motivo(t, ultima.reason))}</p>
      )}
      {abierta ? (
        <form className="forum-form" noValidate onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void hacer(() => mandar("account/photo", borrador, "avatar", oferta), t.enviada);
        }}>
          <Campos tipo="avatar" oferta={oferta} valor={borrador} onCambio={(b) => { setBorrador(b); setProblema(""); }} />
          <div className="sheet-actions">
            <button type="submit" disabled={ocupado}>{ocupado ? t.enviando : t.enviar}</button>
            <button type="button" className="secondary" disabled={ocupado} onClick={() => { setAbierta(false); setProblema(""); }}>{t.cancelar}</button>
          </div>
        </form>
      ) : oferta.blocked ? <p className="note">{decir(new ForumProblem(oferta.blocked))}</p> : null}
      {!abierta && (
        <p className="account-copy">
          {!oferta.blocked && (
            <button type="button" className="secondary" onClick={() => { setAbierta(true); setNota(""); }}>
              {foto.url || ultima?.status === "waiting" ? t.foto.cambiar : t.foto.poner}
            </button>
          )}
          {(foto.url || ultima?.status === "waiting") && (
            <button type="button" className="link-button" disabled={ocupado} onClick={quitar}>{t.foto.quitar}</button>
          )}
        </p>
      )}
      <p role="status" className="account-note">{nota}</p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </section>
  );
}

// ---- El fan art de un mensaje ----

/**
 * Para agregar un dibujo mientras se escribe. El mensaje se publica primero y la
 * imagen se cuelga de él; si la imagen falla, el mensaje ya está a salvo.
 *
 *   const arte = useFanArt(() => setProblema(""));  // al corregir, el aviso viejo se va
 *   {arte.campo}                       // en el formulario
 *   arte.falta()                       // antes de publicar: qué falta, o ""
 *   await arte.subir(nuevo.id)         // después: la imagen, o qué pasó con ella
 */
export function useFanArt(alCambiar: () => void): {
  campo: ReactNode; falta(): string; subir(post: number): Promise<{ imagen?: ImagenDeFan; problema?: string }>;
} {
  const { rules, member } = useWallet();
  const t = useTextos().imagenes;
  const decir = useDecir();
  const [abierto, setAbierto] = useState(false);
  const [borrador, setBorrador] = useState(SIN_IMAGEN);
  const oferta = rules?.images;
  if (!oferta || !ofrece(oferta, "fan_art") || !member || member.practice) {
    return { campo: null, falta: () => "", subir: async () => ({}) };
  }
  const cerrar = () => { setAbierto(false); setBorrador(SIN_IMAGEN); };
  return {
    campo: !abierto ? (
      <p><button type="button" className="secondary image-add" onClick={() => setAbierto(true)}><IconoImagen />{t.arte.agregar}</button></p>
    ) : (
      <fieldset className="image-attach">
        <legend>{t.arte.etiqueta}</legend>
        {oferta.blocked ? <p className="note">{decir(new ForumProblem(oferta.blocked))}</p>
          : <Campos tipo="fan_art" oferta={oferta} valor={borrador} onCambio={(b) => { setBorrador(b); alCambiar(); }} />}
        <button type="button" className="link-button" onClick={() => { cerrar(); alCambiar(); }}>{t.arte.sinImagen}</button>
      </fieldset>
    ),
    falta: () => {
      const codigo = abierto && !oferta.blocked ? falta(borrador, "fan_art", oferta) : "";
      return codigo && decir(new ForumProblem(codigo));
    },
    subir: async (post) => {
      if (!abierto || oferta.blocked) return {};
      try {
        return { imagen: await mandar<ImagenDeFan>(`posts/${post}/image`, borrador, "fan_art", oferta) };
      } catch (err) {
        return { problema: t.arte.sinSubir(decir(err, t.fallo)) };
      } finally {
        cerrar();
      }
    },
  };
}

/** El fan art que ya lleva un mensaje, o el botón para ponérselo si es propio. */
export function FanArt({ post, onChange }: { post: Post; onChange: () => void }) {
  const { rules } = useWallet();
  const t = useTextos().imagenes;
  const decir = useDecir();
  const [abierto, setAbierto] = useState(false);
  const [borrador, setBorrador] = useState(SIN_IMAGEN);
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState("");
  const oferta = rules?.images;
  const imagen = post.image;
  const viva = imagen?.status === "waiting" || imagen?.status === "published";
  const puede = post.mine && !viva && ofrece(oferta, "fan_art") && !oferta?.blocked && !post.hidden && !post.folded && !post.pending;

  async function hacer(tarea: () => Promise<unknown>) {
    setOcupado(true); setProblema("");
    try {
      await tarea();
      say("chico");
      setAbierto(false);
      setBorrador(SIN_IMAGEN);
      onChange();
    } catch (err) {
      setProblema(decir(err, t.fallo));
    } finally {
      setOcupado(false);
    }
  }

  if (!imagen && !puede) return null;
  return (
    <div className="fan-art">
      {imagen && viva && <Lamina imagen={imagen} autor={post.author} propia={post.mine} />}
      {imagen && !viva && <p className="note">{(imagen.status === "removed" ? t.seQuito : t.noPaso)(motivo(t, imagen.reason))}</p>}
      {viva && post.mine && (
        <button type="button" className="link-button" disabled={ocupado} onClick={async () => {
          if (await confirmar({ accion: t.arte.quitar, texto: t.arte.confirmar })) void hacer(() => forumApi(`posts/${post.id}/image`, { method: "DELETE" }));
        }}>{t.arte.quitar}</button>
      )}
      {puede && !abierto && (
        <button type="button" className="link-button image-add" onClick={() => setAbierto(true)}><IconoImagen />{t.arte.agregar}</button>
      )}
      {puede && abierto && oferta && (
        <form className="forum-form" noValidate onSubmit={(e) => {
          e.preventDefault();
          void hacer(() => mandar(`posts/${post.id}/image`, borrador, "fan_art", oferta));
        }}>
          <Campos tipo="fan_art" oferta={oferta} valor={borrador} onCambio={(b) => { setBorrador(b); setProblema(""); }} />
          <div className="sheet-actions">
            <button type="submit" disabled={ocupado}>{ocupado ? t.enviando : t.enviar}</button>
            <button type="button" className="secondary" disabled={ocupado} onClick={() => { setAbierto(false); setProblema(""); }}>{t.cancelar}</button>
          </div>
        </form>
      )}
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </div>
  );
}

/** La imagen con su etiqueta y el nombre de quien la hizo. */
function Lamina({ imagen, autor, propia }: { imagen: ImagenDeFan; autor: string; propia: boolean }) {
  const t = useTextos().imagenes;
  const espera = imagen.status === "waiting";
  return (
    <figure className={espera ? "is-waiting" : undefined}>
      <img src={imagen.url ?? enEspera(imagen.id)} alt={imagen.alt ?? ""} width={imagen.width} height={imagen.height}
           loading="lazy" decoding="async" referrerPolicy="no-referrer" />
      <figcaption>
        <span className="fan-art-tag">{t.arte.etiqueta}</span> <Identidad address={autor} />
        {espera && <span className="note">{propia ? t.arte.espera : t.arte.esperaEquipo}</span>}
        {!espera && !propia && <BotonDeReporte que={{ kind: "image", id: imagen.id }} sobre={imagen.alt || t.arte.etiqueta} />}
      </figcaption>
    </figure>
  );
}

function IconoImagen() {
  return (
    <svg viewBox="0 0 20 20" width={18} height={18} aria-hidden="true" focusable="false">
      <path fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round"
            d="M3 4.5h14v11H3zM3 13l4-4 3.5 3.5L13 10l4 4M13.2 7.3h.1" />
    </svg>
  );
}
