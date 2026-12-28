"use client";
import { useId } from "react";
import { useIdioma, useTextos } from "@/components/Idioma";
import { esIdioma, IDIOMAS, type Idioma } from "@/lib/i18n/idiomas";
import { idiomaDelTexto } from "@/lib/idiomaDelTexto";

// En qué idioma va lo que se escribe (docs/TRADUCCION.md). Juan, 28 de diciembre de
// 2026: "Detectar el idioma". Se reconoce mientras se escribe y se dice antes de
// publicar. Si se equivocó y es el de la página, se corrige con un toque; para
// cualquier otro está la lista. Lo que elija la persona ya no cambia solo.

export function IdiomaDelTexto({ texto, valor, onCambio }: { texto: string; valor?: Idioma; onCambio: (idioma: Idioma) => void }) {
  const t = useTextos().foro.idiomaDelTexto;
  const pagina = useIdioma();
  const id = useId();
  const va = idiomaDelTexto(texto, valor, pagina);
  return (
    <p className="idioma-del-texto">
      <label htmlFor={id}>{t.campo}</label>
      <select id={id} value={va} onChange={(e) => { if (esIdioma(e.target.value)) onCambio(e.target.value); }}>
        {IDIOMAS.map(({ codigo, nombre }) => <option key={codigo} value={codigo} lang={codigo}>{nombre}</option>)}
      </select>
      {!valor && va !== pagina && (
        <button type="button" className="link-button" onClick={() => { onCambio(pagina); document.getElementById(id)?.focus(); }}>{t.no}</button>
      )}
    </p>
  );
}
