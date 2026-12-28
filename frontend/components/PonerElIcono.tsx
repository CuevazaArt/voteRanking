"use client";
import { useState } from "react";
import { guardarInvitacion, ponerIcono, type Resultado } from "@/lib/instalar";
import { cue } from "@/lib/sound";
import { useTextos } from "./Idioma";
import { useFormaDeInstalar } from "./Instalar";

// Poner voteRanking como ícono en la pantalla de inicio (docs/EN_EL_CELULAR.md),
// dentro de la hoja de Ajustes. Cada aparato ve lo suyo (lib/instalar.ts): un
// botón donde el navegador deja hacerlo con un toque, los dos pasos dibujados en
// iPhone y iPad, y una frase donde solo queda el menú del navegador.

/** Paso 1 en iPhone: el botón de compartir, en la orilla de la pantalla. */
function DibujoDeCompartir() {
  return (
    <svg className="paso-dibujo" viewBox="0 0 120 72" width="120" height="72" aria-hidden="true" focusable="false">
      <rect className="paso-pantalla" x="5" y="7" width="110" height="58" rx="12" />
      <path className="paso-tenue" d="M17 20h52M17 30h34" />
      <path className="paso-orilla" d="M5 43h110" />
      <path className="paso-tenue" d="m25 50-4 4 4 4m15-8 4 4-4 4" />
      <circle className="paso-aro" cx="60" cy="54" r="10.5" />
      <path className="paso-fuerte" d="M60 47.6v8.6m-3.1-5.5 3.1-3.1 3.1 3.1M55.2 54.2v5.6h9.6v-5.6" />
      <path className="paso-puntos" d="M89 54h.01M95 54h.01M101 54h.01" />
    </svg>
  );
}

/** Paso 2 en iPhone: el renglón del menú que pone el ícono. */
function DibujoDeAgregar() {
  return (
    <svg className="paso-dibujo" viewBox="0 0 120 72" width="120" height="72" aria-hidden="true" focusable="false">
      <rect className="paso-pantalla" x="5" y="7" width="110" height="58" rx="12" />
      <path className="paso-tenue" d="M17 19h40M17 55h34" />
      <rect className="paso-aro" x="11" y="26" width="98" height="21" rx="8" />
      <path className="paso-fuerte" d="M21 36.5h44" />
      <rect className="paso-fuerte" x="86" y="29.5" width="14" height="14" rx="4" />
      <path className="paso-fuerte" d="M93 33v7m-3.5-3.5h7" />
    </svg>
  );
}

export default function PonerElIcono() {
  const t = useTextos().ajustes.icono;
  const forma = useFormaDeInstalar();
  const [resultado, setResultado] = useState<Resultado | null>(null);

  async function poner() {
    cue("tap");
    const r = await ponerIcono();
    setResultado(r);
    if (r === "puesta") guardarInvitacion("vista"); // ya lo puso: no hace falta invitarle
  }

  if (forma === "puesta") return <p className="ajustes-listo">{t.yaPuesta}</p>;
  const puesta = resultado === "puesta";
  return (
    <>
      <p className="note">{t.que}</p>
      {forma === "boton" && (
        <p><button type="button" onClick={() => void poner()}>{t.boton}</button></p>
      )}
      {forma === "iphone" && (
        <>
          <h4>{t.iphone.titulo}</h4>
          <ol className="pasos-del-icono">
            <li><DibujoDeCompartir /><span>{t.iphone.compartir}</span></li>
            <li><DibujoDeAgregar /><span>{t.iphone.agregar}</span></li>
          </ol>
          <p className="note">{t.iphone.nota}</p>
        </>
      )}
      {/* El aviso del navegador sirve una vez: después de usarlo queda el camino del menú. */}
      {forma === "menu" && !puesta && <p>{t.menu}</p>}
      {forma === "otroAparato" && !puesta && <p>{t.otroAparato}</p>}
      <p role="status" className="ajustes-listo">{puesta ? t.puesta : resultado === "cancelada" ? t.cancelada : ""}</p>
    </>
  );
}
