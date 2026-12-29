"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ElegirEscritura } from "@/components/ComoSeEscribio";
import EsperaDeXaman from "@/components/EsperaDeXaman";
import { useForum } from "@/components/ForumSession";
import { useTextos } from "@/components/Idioma";
import { IdiomaDelTexto } from "@/components/IdiomaDelTexto";
import { useAlAcercarse } from "@/components/WalletProvider";
import {
  alBorrarBorradores, CLAVE_DE_BORRADORES, conBorrador, leerBorradores, respuestaPendiente, type Borrador, type Borradores,
} from "@/lib/borradores";
import { confirmar } from "@/lib/confirmar";
import type { Candidato } from "@/lib/forum";
import type { Idioma } from "@/lib/i18n/idiomas";
import { idiomaDelTexto } from "@/lib/idiomaDelTexto";

// Escribe primero, firma después (docs/FORO_Y_CICLO.md, sección 11). Los
// formularios de la Jury Room y de los comentarios se ven sin haber entrado; lo
// escrito espera en este navegador y solo sale cuando la persona, ya dentro,
// pulsa Publicar.

function guardados(): Borradores {
  try {
    return leerBorradores(localStorage.getItem(CLAVE_DE_BORRADORES), Date.now());
  } catch {
    return {}; // sin almacenamiento se escribe igual, solo que no se recuerda
  }
}

function anotar(clave: string, b: Borrador | null) {
  try {
    const todos = conBorrador(guardados(), clave, b, Date.now());
    if (Object.keys(todos).length) localStorage.setItem(CLAVE_DE_BORRADORES, JSON.stringify(todos));
    else localStorage.removeItem(CLAVE_DE_BORRADORES);
  } catch { /* igual */ }
}

const EN_BLANCO: Borrador = { texto: "" };

/** Los formularios que se están viendo de cada lugar: un tema puede tener el de su página y el de la barra. */
const abiertos = new Map<string, Set<(b: Borrador) => void>>();

/** Lo que se está escribiendo en un formulario, recordado en este navegador. */
export function useBorrador(clave: string) {
  const [valor, setValor] = useState<Borrador>(EN_BLANCO);
  const [recuperado, setRecuperado] = useState(false);
  useEffect(() => {
    const antes = guardados()[clave];
    setValor(antes ?? EN_BLANCO);
    setRecuperado(Boolean(antes));
    const grupo = abiertos.get(clave) ?? new Set();
    abiertos.set(clave, grupo);
    grupo.add(setValor);
    return () => { grupo.delete(setValor); };
  }, [clave]);
  /** Lo mismo en el otro formulario de este lugar, si lo hay. */
  const alOtro = useCallback((b: Borrador) => abiertos.get(clave)?.forEach((poner) => { if (poner !== setValor) poner(b); }), [clave]);
  const cambiar = useCallback((parte: Partial<Borrador>) => {
    const nuevo = { ...valor, ...parte };
    setValor(nuevo);
    alOtro(nuevo);
    anotar(clave, nuevo);
  }, [clave, valor, alOtro]);
  const vaciar = useCallback(() => {
    // Se queda en lo que estaba haciendo: conversación o propuesta de tema.
    setValor(({ tipo }) => (tipo ? { ...EN_BLANCO, tipo } : EN_BLANCO));
    setRecuperado(false);
  }, []);
  const limpiar = useCallback(() => {
    vaciar();
    alOtro(EN_BLANCO);
    anotar(clave, null);
  }, [clave, vaciar, alOtro]);
  // Al cerrar sesión, lo que está a la vista también se va.
  useEffect(() => alBorrarBorradores(vaciar), [vaciar]);
  return { valor, cambiar, limpiar, recuperado };
}

/** ¿Hay algo escrito aquí de una visita anterior? */
export const hayBorrador = (clave: string) => Boolean(guardados()[clave]);
/** A qué mensaje se le estaba contestando en un hilo o en un tema. */
export const respuestaGuardada = (donde: string) => respuestaPendiente(guardados(), donde);

/** El favorito del borrador, si sigue en el tema. */
export const favoritoVigente = (b: Borrador, candidatos: readonly Candidato[]) =>
  candidatos.some((c) => c.candidate === b.favorito && !c.retired) ? b.favorito! : "";

const todoLoEscrito = (b: Borrador) => `${b.titulo ?? ""}\n${b.texto}`;
/** Con qué idioma se publica: el que eligió, el que se reconoce o el de la página. */
export const idiomaDelBorrador = (b: Borrador, pagina: Idioma) => idiomaDelTexto(todoLoEscrito(b), b.idioma, pagina);

/** Si ya entró, y cómo entrar sin perder lo escrito. */
export function useEntrada() {
  const { member, ready, busy, error, signIn } = useForum();
  const boton = useRef<HTMLButtonElement>(null);
  const [pidio, setPidio] = useState(false);
  const [entro, setEntro] = useState(false);
  useEffect(() => {
    if (!member || !pidio) return;
    setPidio(false);
    setEntro(true);
    boton.current?.focus();
  }, [member, pidio]);
  return {
    dentro: Boolean(member), ready, busy, pidio, boton, entro, error: pidio ? error : "",
    entrar: () => { setPidio(true); void signIn(); },
    /** Ya no hay nada escrito que recordarle. */
    olvidar: useCallback(() => setEntro(false), []),
  };
}

/** Las reglas de la casa, para adentro de su puerta, con el aviso de que pueden cambiar. `corta`: en un renglón, junto a donde se escribe. */
export function Reglas({ corta = false }: { corta?: boolean }) {
  const t = useTextos().foro.reglas;
  const lista = <ul>{t.lista.map((regla) => <li key={regla}>{regla}</li>)}</ul>;
  if (corta) return <div className="house-rules is-short" role="group" aria-label={t.titulo}>{lista}</div>;
  return <div className="house-rules">{lista}<p className="note">{t.cambian}</p></div>;
}

/** El final de cada formulario: el idioma, cómo se escribió, las reglas, el botón (firmar o publicar) y qué pasa con lo escrito. */
export function PieDePublicar({ entrada, borrador, publicar, publicando, ocupado, children }: {
  entrada: ReturnType<typeof useEntrada>;
  borrador: ReturnType<typeof useBorrador>;
  publicar: string; publicando: string; ocupado: boolean;
  /** Otros botones, junto al de publicar. */
  children?: ReactNode;
}) {
  const t = useTextos().foro;
  const preguntas = useTextos().confirmar;
  const acercarse = useAlAcercarse();
  const { dentro, ready, busy, pidio, boton, entro, error } = entrada;
  const escrito = Boolean(borrador.valor.texto.trim() || borrador.valor.titulo?.trim());
  const { olvidar } = entrada;
  useEffect(() => { if (!escrito) olvidar(); }, [escrito, olvidar]);
  const dice = !dentro ? t.firmar.nota : !escrito ? "" : entro ? t.firmar.lista : borrador.recuperado ? t.firmar.guardado : "";
  return (
    <>
      {escrito && <IdiomaDelTexto texto={todoLoEscrito(borrador.valor)} valor={borrador.valor.idioma} onCambio={(idioma) => borrador.cambiar({ idioma })} />}
      {escrito && <ElegirEscritura valor={borrador.valor.escritura} onCambio={(escritura) => borrador.cambiar({ escritura })} />}
      <Reglas corta />
      {error && <p className="sheet-error" role="alert">{error}</p>}
      <p role="status" className={dentro && dice ? "note draft-kept" : "note"}>{ready ? dice : ""}</p>
      <div className="sheet-actions">
        <button type="submit" ref={boton} disabled={!ready || ocupado || (!dentro && busy)} {...(dentro ? {} : acercarse)}>
          {dentro || !ready ? (ocupado ? publicando : publicar) : busy ? t.puerta.entrando : t.firmar.boton}
        </button>
        {escrito && borrador.recuperado && (
          <button type="button" className="link-button" onClick={async () => {
            // Descartar borra lo escrito y no se recupera: pregunta antes.
            if (await confirmar({ ...preguntas.borrador, quedarse: preguntas.conservar })) borrador.limpiar();
          }}>{t.firmar.descartar}</button>
        )}
        {children}
      </div>
      {/* Conectar desde aquí es como desde cualquier otro botón: cómo abrir Xaman, en qué va y cómo salir. */}
      {!dentro && pidio && <EsperaDeXaman vuelve={boton} />}
    </>
  );
}
