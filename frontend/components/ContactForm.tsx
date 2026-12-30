"use client";
import EnlaceAfuera from "@/components/EnlaceAfuera";
import { useZonaLocal } from "@/components/Fecha";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { Enlace, useIdioma, useTextos } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { celebrateSent } from "@/lib/celebrate";
import { anotarFrase } from "@/lib/lenguaje";
import {
  AVISO_DE_SEGURIDAD, BORRADOR_VACIO, boletoVencido, campoDelCodigo, cuerpoDelEnvio, detalleQueFalta,
  esperaDelBoleto, fechaDelRecibo, LIMITES, MOTIVOS, revisar, type Boleto, type Borrador, type Campo, type Recibo,
} from "@/lib/contacto";
import { can } from "@/lib/forum";
import { medir } from "@/components/Medicion";

type Falla = { campo: Campo | null; texto: string };
type BoletoEnMano = Boleto & { pedidoEn: number };

const pausa = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// El formulario de contacto (docs/CONTACTO.md): un solo paso. Al enviar, el
// servidor guarda el mensaje y devuelve un folio que se muestra en pantalla.
// No se envía ningún correo. Los frenos al abuso viven en el servidor
// (indexer/voteranking_indexer/contact.py); aquí solo se avisa antes.
// Los textos salen del diccionario del idioma de la página (lib/i18n, `contacto`).
export default function ContactForm() {
  const todos = useTextos();
  const zona = useZonaLocal();
  const t = todos.contacto;
  const F = t.formulario;
  const idioma = useIdioma();
  const { member } = useForum();
  const id = useId();
  const titulo = useRef<HTMLHeadingElement>(null);
  const boleto = useRef<BoletoEnMano | null>(null);
  const vivo = useRef(true);
  const [borrador, setBorrador] = useState<Borrador>(BORRADOR_VACIO);
  const [trampa, setTrampa] = useState("");
  const [falla, setFalla] = useState<Falla | null>(null);
  const [cerrado, setCerrado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [recibo, setRecibo] = useState<(Recibo & { correo: string }) | null>(null);
  const [copiado, setCopiado] = useState(false);
  // Lo que manda quien administra es una prueba, sin casilla (docs/CONTACTO.md, sección 2). Lo decide
  // el servidor por la sesión: si para él ya venció, pide la casilla y aquí vuelve a salir.
  const [sinSesion, setSinSesion] = useState(false);
  const prueba = can(member, "admin") && !sinSesion;

  const decir = useCallback((err: unknown): string => {
    const errores: Record<string, string> = t.errores;
    const code = err instanceof ForumProblem ? err.code : "error";
    return anotarFrase(Object.hasOwn(errores, code) ? errores[code] : errores.error, err);
  }, [t]);

  // El boleto se pide al abrir el formulario: el servidor no lo acepta antes
  // de unos segundos, y nadie escribe un asunto serio tan rápido.
  const pedirBoleto = useCallback(async (): Promise<BoletoEnMano> => {
    const nuevo = await forumApi<Boleto>("contact/ticket");
    boleto.current = { ...nuevo, pedidoEn: Date.now() };
    return boleto.current;
  }, []);

  useEffect(() => {
    vivo.current = true;
    pedirBoleto().then(
      () => { if (vivo.current) setCerrado(false); },
      (err) => { if (vivo.current && err instanceof ForumProblem && err.code === "no_server") setCerrado(true); },
    );
    return () => { vivo.current = false; };
  }, [pedirBoleto]);

  // Al recibir el folio (o al volver al formulario) el foco va al título: el
  // lector de pantalla lo anuncia y el teclado no se queda en un botón que ya no existe.
  const primera = useRef(true);
  useEffect(() => {
    if (primera.current) { primera.current = false; return; }
    titulo.current?.focus();
  }, [recibo]);

  const cambiar = (cambio: Partial<Borrador>, campo: Campo) => {
    setBorrador((b) => ({ ...b, ...cambio }));
    setFalla((f) => (f && (f.campo === campo || f.campo === null) ? null : f));
  };

  const senalar = (campo: Campo | null, texto: string) => {
    setFalla({ campo, texto });
    if (campo) document.getElementById(`${id}-${campo}`)?.focus();
  };

  async function enviar(event: FormEvent) {
    event.preventDefault();
    if (enviando) return;
    const errores: Record<string, string> = t.errores;
    const falta = revisar(borrador, prueba);
    if (falta) { senalar(falta.campo, errores[falta.code]); return; }
    setFalla(null);
    setEnviando(true);
    try {
      let enMano = boleto.current;
      let dado: Recibo | null = null;
      // Si el boleto venció o se envió demasiado pronto, se renueva y se intenta una vez más.
      for (let intento = 0; intento < 2 && !dado; intento++) {
        if (!enMano || boletoVencido(enMano.expires_at, Date.now())) enMano = await pedirBoleto();
        await pausa(esperaDelBoleto(enMano.pedidoEn, enMano.min_seconds, Date.now()));
        try {
          dado = await forumApi<Recibo>("contact", {
            method: "POST", body: cuerpoDelEnvio(borrador, enMano.ticket, idioma, trampa),
          });
        } catch (err) {
          const code = err instanceof ForumProblem ? err.code : "";
          if (intento === 0 && (code === "bad_ticket" || code === "too_fast")) { enMano = null; continue; }
          throw err;
        }
      }
      if (!vivo.current || !dado) return;
      boleto.current = null; // cada boleto sirve una sola vez
      medir("contact_sent");
      setCerrado(false);
      setCopiado(false);
      setRecibo({ ...dado, correo: cuerpoDelEnvio(borrador, "", idioma).email });
      // La fiesta es un adorno: si el navegador no la deja sonar, el folio ya está en pantalla.
      try { celebrateSent(); } catch { /* sin fiesta */ }
    } catch (err) {
      if (!vivo.current) return;
      const code = err instanceof ForumProblem ? err.code : "";
      if (code === "not_confirmed") setSinSesion(true);
      senalar(campoDelCodigo(code), decir(err));
    } finally {
      if (vivo.current) setEnviando(false);
    }
  }

  async function copiar() {
    if (!recibo) return;
    try {
      await navigator.clipboard.writeText(recibo.folio);
      setCopiado(true);
    } catch {
      // Sin permiso para copiar: el folio sigue escrito en pantalla y se puede seleccionar.
    }
  }

  function otro() {
    setBorrador((b) => ({ ...BORRADOR_VACIO, nombre: b.nombre, correo: b.correo }));
    setFalla(null);
    setRecibo(null);
    void pedirBoleto().catch(() => {});
  }

  if (recibo) {
    const fecha = fechaDelRecibo(recibo.received_at, todos, zona);
    return (
      <section className="card contact contact-receipt" aria-labelledby={`${id}-titulo`}>
        <p className="stamp" aria-hidden="true">{t.recibo.sello}</p>
        <h2 id={`${id}-titulo`} ref={titulo} tabIndex={-1}>{t.recibo.titulo}</h2>
        <div className="folio">
          <span className="folio-label" id={`${id}-folio`}>{t.recibo.folio}</span>
          <strong className="folio-code" aria-labelledby={`${id}-folio`}>{recibo.folio}</strong>
          <button type="button" className="secondary" onClick={() => void copiar()}>{t.recibo.copiar}</button>
          <span role="status" aria-live="polite" className="note">{copiado ? t.recibo.copiado : ""}</span>
        </div>
        <p className="note">{t.recibo.recibidoEl(fecha)}</p>
        {recibo.test ? <p>{t.recibo.prueba}</p> : (
          <>
            <p>{t.recibo.guarda}</p>
            <p>{t.recibo.sigue}</p>
            <p>{t.recibo.respuesta(recibo.correo)}</p>
          </>
        )}
        <div className="sheet-actions">
          <button type="button" className="secondary" onClick={otro}>{t.recibo.otro}</button>
          <Enlace href="/" className="button-link">{t.recibo.volver}</Enlace>
        </div>
      </section>
    );
  }

  const faltan = detalleQueFalta(borrador.mensaje);
  const de = (campo: Campo) => (falla?.campo === campo ? falla.texto : "");
  const aviso = (campo: Campo) =>
    de(campo) && <span id={`${id}-${campo}-falla`} className="sheet-error" role="alert">{de(campo)}</span>;

  return (
    <section className="card contact" aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`} ref={titulo} tabIndex={-1}>{F.titulo}</h2>
      <form className="forum-form contact-form" onSubmit={(e) => void enviar(e)} noValidate>
        <fieldset className="amounts reasons" aria-describedby={`${id}-motivo-ayuda`}>
          <legend>{F.motivo}</legend>
          {MOTIVOS.map((motivo, i) => (
            <label key={motivo} className="amount">
              <input
                type="radio" name={`${id}-motivo`} value={motivo} id={i === 0 ? `${id}-motivo` : undefined}
                checked={borrador.motivo === motivo}
                onChange={() => cambiar({ motivo }, "motivo")}
              />
              <span>{F.motivos[motivo]}</span>
            </label>
          ))}
        </fieldset>
        <p id={`${id}-motivo-ayuda`} className="note reason-help">{borrador.motivo ? F.ayudas[borrador.motivo] : ""}</p>
        {aviso("motivo")}

        <label htmlFor={`${id}-nombre`}>{F.nombre}</label>
        <input
          id={`${id}-nombre`} type="text" autoComplete="name" maxLength={LIMITES.nombre[1]} required
          value={borrador.nombre} onChange={(e) => cambiar({ nombre: e.target.value }, "nombre")}
          aria-invalid={de("nombre") ? true : undefined}
          aria-describedby={de("nombre") ? `${id}-nombre-falla` : undefined}
        />
        {aviso("nombre")}

        <label htmlFor={`${id}-correo`}>{F.correo}</label>
        <input
          id={`${id}-correo`} type="email" inputMode="email" autoComplete="email" maxLength={LIMITES.correo} required
          value={borrador.correo} onChange={(e) => cambiar({ correo: e.target.value }, "correo")}
          aria-invalid={de("correo") ? true : undefined}
          aria-describedby={`${id}-correo-ayuda${de("correo") ? ` ${id}-correo-falla` : ""}`}
        />
        <span id={`${id}-correo-ayuda`} className="note">{F.correoAyuda}</span>
        {aviso("correo")}

        {borrador.motivo === "takedown" && (
          <>
            <label htmlFor={`${id}-contenido`}>{F.contenido}</label>
            <input
              id={`${id}-contenido`} type="text" autoComplete="off" maxLength={LIMITES.contenido[1]} required
              value={borrador.contenido} onChange={(e) => cambiar({ contenido: e.target.value }, "contenido")}
              aria-invalid={de("contenido") ? true : undefined}
              aria-describedby={`${id}-contenido-ayuda${de("contenido") ? ` ${id}-contenido-falla` : ""}`}
            />
            <span id={`${id}-contenido-ayuda`} className="note">{F.contenidoAyuda}</span>
            {aviso("contenido")}
          </>
        )}

        <label htmlFor={`${id}-mensaje`}>{F.mensaje}</label>
        <textarea
          id={`${id}-mensaje`} rows={7} maxLength={LIMITES.mensaje} required
          value={borrador.mensaje} onChange={(e) => cambiar({ mensaje: e.target.value }, "mensaje")}
          aria-invalid={de("mensaje") ? true : undefined}
          aria-describedby={`${id}-mensaje-ayuda${de("mensaje") ? ` ${id}-mensaje-falla` : ""}`}
        />
        <span id={`${id}-mensaje-ayuda`} className="note" data-ok={faltan === 0 ? "true" : undefined}>
          {faltan > 0 ? F.faltan(faltan) : F.suficiente}
        </span>
        {aviso("mensaje")}

        {/* El campo trampa: las personas no lo ven ni llegan a él con el teclado. */}
        <div className="contact-extra" aria-hidden="true">
          <label htmlFor={`${id}-website`}>{F.trampa}</label>
          <input
            id={`${id}-website`} type="text" name="website" tabIndex={-1} autoComplete="off"
            value={trampa} onChange={(e) => setTrampa(e.target.value)}
          />
        </div>

        {prueba ? <p className="contact-prueba">{F.prueba}</p> : (
          <label className="check contact-confirm">
            <input
              id={`${id}-confirmo`} type="checkbox" checked={borrador.confirmo} required
              onChange={(e) => cambiar({ confirmo: e.target.checked }, "confirmo")}
              aria-invalid={de("confirmo") ? true : undefined}
              aria-describedby={de("confirmo") ? `${id}-confirmo-falla` : undefined}
            />
            <span>{F.confirmo}</span>
          </label>
        )}
        {aviso("confirmo")}

        <p className="note">{F.guardamos}</p>
        {cerrado && <p className="note">{F.cerrado}</p>}
        <div className="sheet-actions">
          <button type="submit" disabled={enviando} aria-busy={enviando || undefined}>
            {enviando ? <span className="waiting">{F.enviando}</span> : F.enviar}
          </button>
        </div>
        <div role="alert" className="contact-problem">
          {falla && falla.campo === null && <p className="sheet-error">{falla.texto}</p>}
        </div>
      </form>

      <aside className="contact-before" aria-labelledby={`${id}-antes`}>
        <h3 id={`${id}-antes`}>{t.antes.titulo}</h3>
        <ul>
          <li><Rico frase={t.antes.foro} con={{ enlace: (texto) => <Enlace href="/jury-room">{texto}</Enlace> }} /></li>
          <li>
            <Rico
              frase={t.antes.seguridad}
              con={{ enlace: (texto) => <EnlaceAfuera href={AVISO_DE_SEGURIDAD}>{texto}</EnlaceAfuera> }}
            />
          </li>
        </ul>
      </aside>

      {can(member, "admin") && (
        <p className="note"><Enlace href="/contact/inbox">{F.bandeja}</Enlace></p>
      )}
    </section>
  );
}
