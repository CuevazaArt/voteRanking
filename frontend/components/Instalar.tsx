"use client";
import { useEffect, useId, useState } from "react";
import { useGuia } from "@/lib/guiaDelVoto";
import { useHojaDeLaBarra } from "@/lib/hojaDeLaBarra";
import {
  abrirAjustes, alCambiarInstalar, apuntarVoto, formaDeAhora, guardarInvitacion, invitacionGuardada, ponerIcono, tocaInvitar,
  type Forma, type Invitacion, type Resultado,
} from "@/lib/instalar";
import { cue } from "@/lib/sound";
import { useVotoEnCurso } from "@/lib/votoEnCurso";
import { useTextos } from "./Idioma";

// voteRanking como ícono en el teléfono (docs/EN_EL_CELULAR.md): lo que va con
// todas las páginas. La pieza con los pasos dibujados vive en la hoja de Ajustes
// y llega solo al abrirla (components/PonerElIcono.tsx).

/** De qué forma puede este aparato poner el ícono. null: todavía no se sabe (en el servidor y en el primer cuadro). */
export function useFormaDeInstalar(): Forma | null {
  const [forma, setForma] = useState<Forma | null>(null);
  useEffect(() => {
    const leer = () => setForma(formaDeAhora());
    leer();
    return alCambiarInstalar(leer);
  }, []);
  return forma;
}

/** Lo que se espera a que todo esté en calma antes de invitar: que no salga pegada a lo que se acaba de cerrar. */
const CALMA = 1_600;
/** Lo que se queda a la vista lo que contestó el teléfono, antes de irse. */
const RATO_DE_LA_RESPUESTA = 7_000;

/**
 * La invitación a poner el ícono. Sale una sola vez, en el celular, cuando un
 * voto de la persona ya cuenta y nada más le está pidiendo algo: ni una hoja,
 * ni una firma, ni el paso que señala la guía de después de votar. Juan, 28 de
 * diciembre de 2026: "la cantidad de interacciones posibles ya abruma". Por eso
 * no vuelve: lo mismo queda siempre en Ajustes, el engranaje de la cabecera.
 *
 * No es una hoja: no tapa la página ni se lleva el foco. Va encima de la barra
 * de acceso rápido, y un lector de pantalla la oye llegar.
 */
export default function InvitacionAInstalar() {
  const t = useTextos().ajustes;
  const id = useId();
  const forma = useFormaDeInstalar();
  const guia = useGuia();
  const { voto, hojaAbierta } = useVotoEnCurso();
  const hojaDeLaBarra = useHojaDeLaBarra();
  const [invitacion, setInvitacion] = useState<Invitacion>(null);
  const [celular, setCelular] = useState(false);
  const [visible, setVisible] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);

  useEffect(() => {
    const leer = () => setInvitacion(invitacionGuardada());
    leer();
    setCelular(Boolean(window.matchMedia?.("(pointer: coarse)").matches));
    return alCambiarInstalar(leer);
  }, []);

  // La guía de después de votar solo nace cuando un voto ya cuenta (components/VoteSheet.tsx).
  useEffect(() => { if (guia) apuntarVoto(); }, [guia]);

  const ocupada = Boolean(guia || voto || hojaAbierta || hojaDeLaBarra);
  const toca = forma !== null && tocaInvitar({ invitacion, forma, celular, ocupada });
  useEffect(() => {
    if (!toca) return;
    let reloj: ReturnType<typeof setTimeout>;
    const intentar = () => {
      // Con otra hoja abierta (la cuenta, Ajustes) se espera: no saldría a la vista.
      if (document.querySelector("dialog[open]")) { reloj = setTimeout(intentar, CALMA); return; }
      setVisible(true);
      guardarInvitacion("vista"); // una sola vez: desde aquí ya no vuelve
    };
    reloj = setTimeout(intentar, CALMA);
    return () => clearTimeout(reloj);
  }, [toca]);

  // Lo que contestó el teléfono se dice un rato y la invitación se va.
  useEffect(() => {
    if (!resultado) return;
    const reloj = setTimeout(() => setVisible(false), RATO_DE_LA_RESPUESTA);
    return () => clearTimeout(reloj);
  }, [resultado]);

  async function poner() {
    cue("tap");
    const r = await ponerIcono();
    if (r === "sin_aviso") {
      // El navegador ya no deja hacerlo con un toque: en Ajustes está cómo.
      setVisible(false);
      abrirAjustes();
      return;
    }
    setResultado(r);
  }

  return (
    <>
      <p role="status" className="sr-only">{visible && !resultado ? t.invitacion.titulo : ""}</p>
      {visible && (
        <aside className="invitacion-icono" aria-labelledby={id}>
          {/* El ícono de la app, tal como va a quedar en su pantalla. */}
          <img src="/icons/icon-192.png" alt="" width={48} height={48} />
          <div className="invitacion-texto">
            <h2 id={id}>{t.invitacion.titulo}</h2>
            <p role={resultado ? "status" : undefined}>
              {resultado === "puesta" ? t.icono.puesta : resultado === "cancelada" ? t.icono.cancelada : t.invitacion.que}
            </p>
          </div>
          {!resultado && (
            <div className="invitacion-botones">
              <button type="button" onClick={() => void poner()}>{t.icono.boton}</button>
              <button type="button" className="secondary" onClick={() => setVisible(false)}>{t.invitacion.no}</button>
            </div>
          )}
        </aside>
      )}
    </>
  );
}
