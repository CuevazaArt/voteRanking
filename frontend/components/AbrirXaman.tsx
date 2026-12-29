"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { enElCelular } from "@/lib/wallets/regreso";
import { useTextos } from "./Idioma";

/** Lo que se espera al volver antes de ofrecer abrirla otra vez: en ese rato se le
 * pregunta a Xaman qué pasó, y casi siempre la respuesta es que ya se firmó. */
const RATO = 3_000;

/**
 * El botón que abre en Xaman la solicitud de firma, uno solo para todo el sitio.
 *
 * En Android, si el sistema había cerrado Xaman por su cuenta, la app abre, pide el código
 * y se queda en su inicio sin mostrar la solicitud (docs/FIRMA_EN_XAMAN.md, sección 6).
 * Tocar otra vez el mismo enlace la muestra. Por eso, a quien lo tocó en su celular y
 * vuelve sin haberla visto, el botón se lo dice. Es siempre la misma solicitud: abrirla
 * dos veces nunca pide dos pagos. Decisión del 29 de diciembre de 2026.
 *
 * `vista`: Xaman ya dijo que la persona la abrió; entonces no hay nada que ofrecer.
 */
export default function AbrirXaman({ link, texto, vista = false, enlace, alTocar }: {
  link: string; texto: string; vista?: boolean; enlace?: RefObject<HTMLAnchorElement | null>; alTocar?(): void;
}) {
  const t = useTextos().wallet;
  const [volvio, setVolvio] = useState(false);
  const tocado = useRef(false);
  useEffect(() => {
    tocado.current = false;
    setVolvio(false);
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const mira = () => {
      clearTimeout(reloj);
      if (document.visibilityState === "hidden" || !tocado.current) return;
      reloj = setTimeout(() => setVolvio(true), RATO);
    };
    document.addEventListener("visibilitychange", mira);
    return () => { document.removeEventListener("visibilitychange", mira); clearTimeout(reloj); };
  }, [link]);
  const otraVez = volvio && !vista;
  return (
    <>
      <a ref={enlace} className="button-link" href={link} target="_blank" rel="noopener noreferrer"
         onClick={() => { tocado.current = enElCelular(); alTocar?.(); }}>
        {otraVez ? t.otraVez : texto}
      </a>
      <span role="status" className="note abrir-otra-vez">{otraVez ? t.noSalio : ""}</span>
    </>
  );
}
