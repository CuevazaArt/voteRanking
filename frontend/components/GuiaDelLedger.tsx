"use client";
import { useSyncExternalStore } from "react";
import { HABLA_DEL_EXPLORADOR, lenguaDelExplorador, type LenguaDelExplorador } from "@/lib/explorador";
import { rellenar } from "@/lib/i18n/rico";
import { useIdioma, useTextos } from "./Idioma";
import Rico from "./Rico";

// Dónde está el número de ledger en la página del explorador (docs/MISIONES.md,
// "La guía dibujada"). El dibujo es nuestro: sin su logotipo ni una captura. Los
// renglones van en el orden y del lado en que él los pone, que cambia a los 900 px
// de ancho (su SimpleTab.tsx), y con los nombres que él usa en el idioma del
// navegador de la persona, que puede no ser el del sitio. El número es inventado
// y se dice: la guía enseña el lugar, nunca la respuesta.

const NUMERO_DE_EJEMPLO = "123456";
const nada = () => () => {};

/** Los nombres que verá esta persona allá. En el servidor, los del idioma de la página. */
function useHabla(): LenguaDelExplorador {
  const idioma = useIdioma();
  return useSyncExternalStore(
    nada,
    () => lenguaDelExplorador(navigator.languages?.length ? navigator.languages : [navigator.language]),
    () => lenguaDelExplorador([idioma]),
  );
}

const Renglon = ({ nombre, largo }: { nombre: string; largo: number }) => (
  <div className="gled-renglon"><span>{nombre}</span><i style={{ width: `${largo}%` }} /></div>
);

export default function GuiaDelLedger() {
  const t = useTextos().misiones.lectura.guia;
  const lang = useHabla();
  const n = HABLA_DEL_EXPLORADOR[lang];
  const enSuLengua = (nombre: string) => <strong lang={lang}>{nombre}</strong>;
  return (
    <div className="gled">
      <p>
        <Rico frase={t.donde} con={{ nombre: enSuLengua(n.ledger) }} />
        {lang !== "en-US" && <> <Rico frase={t.enIngles} con={{ ingles: <span lang="en">{HABLA_DEL_EXPLORADOR["en-US"].ledger}</span> }} /></>}
      </p>
      <div className="gled-pagina" role="img" aria-label={rellenar(t.dibujo, { nombre: n.ledger })}>
        <div className="gled-ventana"><i /><i /><i /></div>
        <div className="gled-cabeza">
          <b>Payment</b>
          <svg viewBox="0 0 28 18" aria-hidden="true" focusable="false"><rect width="28" height="18" rx="9" /><path d="M9 9.5l3.5 3.5 6.500-7" /></svg>
        </div>
        <div className="gled-pestanas"><i /><i /><i /></div>
        <div className="gled-datos" lang={lang}>
          <div>
            <Renglon nombre={n.envio} largo={26} />
            <Renglon nombre={n.destino} largo={40} />
          </div>
          <div>
            <Renglon nombre={n.fecha} largo={38} />
            <div className="gled-renglon gled-este">
              <span>{n.ledger}</span>
              <b>
                {NUMERO_DE_EJEMPLO}
                <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                  <path d="M58 3C28 1 4 8 3 20c0 12 22 18 48 17 27 0 46-8 46-19C97 8 76 2 44 4" />
                </svg>
              </b>
            </div>
            <Renglon nombre={n.cuenta} largo={40} />
            <Renglon nombre={n.secuencia} largo={20} />
          </div>
        </div>
      </div>
      <p className="note">{t.inventado}</p>
      <p className="note"><Rico frase={t.ojo} con={{ parecido: enSuLengua(n.secuencia) }} /></p>
    </div>
  );
}
