"use client";
import { useState } from "react";
import { claveDe, cuerpoDelReporte, type Reportable } from "@/lib/reporte";
import { forumApi } from "@/lib/forumApi";
import { say } from "@/lib/sound";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import Rico from "./Rico";
import { useWallet } from "./WalletProvider";

// La bandera para avisar con un toque (docs/REPORTE_RAPIDO.md). No pide wallet
// ni motivo, y lo único que contesta es que la palabra cambia a "Sent". Si no
// se pudo mandar, vuelve a decir "Report": nunca dice "Sent" sin ser verdad.
// Solo aparece si el servidor la tiene encendida.

/** Lo que ya se mandó en esta visita: la lista se reordena y se vuelve a pintar. */
const mandados = new Set<string>();

export default function BotonDeReporte({ que, sobre, conNota = false }: {
  que: Reportable;
  /** El nombre de lo que se reporta, para el lector de pantalla. */
  sobre: string;
  /** Con el enlace a Contacto a su lado. En una lista va uno solo, al final (NotaDeReporte). */
  conNota?: boolean;
}) {
  const t = useTextos().reporte;
  const idioma = useIdioma();
  const { quickReport } = useWallet();
  const clave = claveDe(que);
  const [estado, setEstado] = useState<"listo" | "mandando" | "enviado">(mandados.has(clave) ? "enviado" : "listo");
  if (!quickReport) return null;

  async function reportar() {
    if (estado !== "listo") return;
    setEstado("mandando");
    try {
      await forumApi("quick-reports", { method: "POST", body: cuerpoDelReporte(que, location.pathname, idioma) });
      mandados.add(clave);
      setEstado("enviado");
      say("chico");
    } catch {
      setEstado("listo");
    }
  }

  const boton = (
    // aria-disabled y no disabled: apagado de verdad, el foco se perdería al tocarlo.
    <button type="button" className="link-button report-flag" onClick={() => void reportar()}
            aria-disabled={estado !== "listo" || undefined} data-enviado={estado === "enviado" ? "true" : undefined}>
      <Bandera />
      <span aria-live="polite">{estado === "enviado" ? t.enviado : t.boton}</span>
      <span className="sr-only"> ({sobre})</span>
    </button>
  );
  return conNota ? <div className="report-line">{boton}<NotaDeReporte /></div> : boton;
}

/** "Need an answer? Write to us.": el aviso formal, el que sí se contesta. */
export function NotaDeReporte() {
  const t = useTextos().reporte;
  const { quickReport } = useWallet();
  if (!quickReport) return null;
  return (
    <p className="note report-note">
      <Rico frase={t.contacto} con={{ contacto: (texto) => <Enlace href="/contact">{texto}</Enlace> }} />
    </p>
  );
}

function Bandera() {
  return (
    <svg viewBox="0 0 16 16" width={15} height={15} aria-hidden="true" focusable="false">
      <path fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" d="M3.5 14.5v-13" />
      <path className="bandera" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" d="M3.5 2.2h9l-2.4 3.2 2.4 3.2h-9z" />
    </svg>
  );
}
