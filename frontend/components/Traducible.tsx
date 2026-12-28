"use client";
import { useState } from "react";
import { forumApi } from "@/components/ForumSession";
import { useDecir, useIdioma, useTextos } from "@/components/Idioma";
import { IDIOMAS } from "@/lib/i18n/idiomas";
import { IDIOMA_BASE, otroIdioma, type Traduccion } from "@/lib/traduccion";

// Un texto del foro escrito en otro idioma que el de la página: dice en cuál
// se escribió y ofrece traducirlo (docs/TRADUCCION.md). La traducción se pide
// solo al tocar el botón; el original queda a un toque.

const nombreDe = (codigo: string) => IDIOMAS.find((i) => i.codigo === codigo)?.nombre ?? codigo;

export function useTraducible(kind: "post" | "thread", id: number, idiomaDelTexto: string | undefined) {
  const idioma = useIdioma();
  const t = useTextos().foro.hilo.traduccion;
  const decir = useDecir();
  const [traduccion, setTraduccion] = useState<Traduccion | null>(null);
  const [viendo, setViendo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [nota, setNota] = useState("");
  const origen = idiomaDelTexto || IDIOMA_BASE;
  const distinto = otroIdioma(origen, idioma);

  async function alternar() {
    if (viendo) return setViendo(false);
    if (traduccion) return setViendo(true);
    setBusy(true);
    setNota("");
    try {
      setTraduccion(await forumApi<Traduccion>("translate", {
        method: "POST", body: { target_kind: kind, target_id: id, lang: idioma },
      }));
      setViendo(true);
    } catch (err) {
      setNota(decir(err));
    } finally {
      setBusy(false);
    }
  }

  const texto = viendo && traduccion ? traduccion.text : null;
  const controles = distinto ? (
    <span className="traducible">
      <span className="traducible-idioma" lang={origen}>{t.escritoEn} {nombreDe(origen)}</span>
      {/* El texto del botón ya dice qué hará: marcarlo además como pulsado se leía "Ver el original, pulsado". */}
      <button type="button" className="link-button" onClick={alternar} disabled={busy}>
        {busy ? t.traduciendo : viendo ? t.verOriginal : t.traducir}
      </button>
      {viendo && traduccion?.auto && <span className="traducible-auto">{t.automatica}</span>}
      {nota && <span role="status" className="note">{nota}</span>}
    </span>
  ) : null;
  // El atributo lang le dice al lector de pantalla cómo pronunciar el texto.
  return { texto, controles, lang: texto ? idioma : origen };
}
