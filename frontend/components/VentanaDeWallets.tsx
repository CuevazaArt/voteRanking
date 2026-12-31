"use client";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { TextosDeWallets } from "@/lib/i18n/wallets/es";
import { FIRMANTES, textosDeWallets } from "@/lib/wallets/otras";
import { enQueVa } from "@/lib/wallets/otras/conector";
import { alPintar, elBotonDelMenu, enfocarElPrimero } from "@/lib/foco";
import EnlaceAfuera from "./EnlaceAfuera";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import Rico from "./Rico";
import { useWallet } from "./WalletProvider";
import "./ventanaDeWallets.css";

// La ventana para elegir wallet (docs/OTHER_WALLETS.md). Separa las wallets por el aparato
// donde se firma, con el de la persona primero. Con Xaman se cierra y sigue lo de siempre; con
// otra se queda abierta y dice en qué va, porque la firma ocurre en esta misma página.
//
// Se descarga solo al abrirse: quien conecta con Xaman desde su celular nunca la ve.

const EN_COMPUTADORA = "(min-width: 720px) and (pointer: fine)";
const alCambiar = (avisa: () => void) => {
  const m = window.matchMedia(EN_COMPUTADORA);
  m.addEventListener("change", avisa);
  return () => m.removeEventListener("change", avisa);
};
/** Una extensión puede ponerse en la página un momento después de que esta cargue. */
const MIRAR = { cada: 400, veces: 10 };

function Dibujo({ de }: { de: "celular" | "extension" }) {
  return (
    <svg className="wallets-dibujo" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
      {de === "celular"
        ? <><rect x="9" y="3.5" width="14" height="25" rx="3.5" /><path d="M14 24h4" /></>
        : <><rect x="3.5" y="5.5" width="25" height="21" rx="3.5" /><path d="M3.5 11.5h25M8 8.5h.01M12 8.5h.01M18 17h6v5h-6z" /></>}
    </svg>
  );
}

export default function VentanaDeWallets({ alElegir }: { alElegir(id: string | null): void }) {
  const { busy, error, otra, cancelConnect } = useWallet();
  const general = useTextos();
  const idioma = useIdioma();
  const computadora = useSyncExternalStore(alCambiar, () => window.matchMedia(EN_COMPUTADORA).matches, () => false);
  const avance = useSyncExternalStore(enQueVa.seguir, enQueVa.leer, () => null);
  const id = useId();
  const hoja = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  /** El botón con que se abrió. */
  const origen = useRef<HTMLElement | null>(null);
  const [t, setT] = useState<TextosDeWallets | null>(null);
  const [estan, setEstan] = useState<ReadonlySet<string>>(new Set());

  const cerrar = useRef(alElegir);
  cerrar.current = alElegir;
  useEffect(() => {
    let vivo = true;
    textosDeWallets(idioma).then((x) => { if (vivo) setT(x); }, () => { if (vivo) cerrar.current(null); });
    return () => { vivo = false; };
  }, [idioma]);

  // Al abrir, y al volver de instalar una.
  useEffect(() => {
    const mira = () => setEstan((antes) => {
      const ahora = FIRMANTES.filter((f) => f.esta()).map((f) => f.id);
      return ahora.length === antes.size && ahora.every((x) => antes.has(x)) ? antes : new Set(ahora);
    });
    mira();
    let quedan = MIRAR.veces;
    const reloj = setInterval(() => { mira(); if (--quedan <= 0) clearInterval(reloj); }, MIRAR.cada);
    window.addEventListener("focus", mira);
    return () => { clearInterval(reloj); window.removeEventListener("focus", mira); };
  }, []);

  const conectando = busy && Boolean(otra);
  const lista = t !== null;
  useEffect(() => {
    if (!lista || !hoja.current) return;
    if (!hoja.current.open) {
      origen.current ??= document.activeElement as HTMLElement | null;
      hoja.current.showModal();
    }
    titulo.current?.focus(); // al abrir, y cuando cambia lo que se está viendo
  }, [lista, conectando]);

  // Se cierra antes de salir del documento (como en Hoja.tsx), y el foco vuelve a donde estaba. El
  // navegador no siempre puede: el botón que la abrió está apagado mientras se conecta.
  useLayoutEffect(() => {
    const d = hoja.current;
    return () => { if (d?.open) d.close(); };
  }, [lista]);
  useEffect(() => () => alPintar(() => {
    if (document.activeElement && document.activeElement !== document.body) return;
    enfocarElPrimero(origen.current, document.querySelector<HTMLElement>("dialog[open] h2"), document.querySelector<HTMLElement>(".wallet-chip"), elBotonDelMenu());
  }), []);

  const salir = useCallback(() => {
    if (conectando) cancelConnect();
    else alElegir(null);
  }, [conectando, cancelConnect, alElegir]);

  if (!t) return null;
  const v = t.ventana;

  const enCelular = (
    <Grupo key="celular" titulo={v.celular} id={`${id}-celular`}>
      <li>
        <button type="button" className="wallets-una" onClick={() => alElegir("xaman")}>
          <Dibujo de="celular" />
          <span className="wallets-nombre">Xaman</span>
          <span className="wallets-que">{computadora ? v.xaman.codigo : v.xaman.aqui}</span>
        </button>
      </li>
    </Grupo>
  );
  const enComputadora = (
    <Grupo key="computadora" titulo={v.computadora} id={`${id}-computadora`}>
      {FIRMANTES.map((f) => (
        <li key={f.id}>
          {estan.has(f.id) ? (
            <button type="button" className="wallets-una" onClick={() => alElegir(f.id)}>
              <Dibujo de="extension" />
              <span className="wallets-nombre">{f.label} <span className="wallets-lista">{v.lista}</span></span>
              <span className="wallets-que">{v.extension}</span>
            </button>
          ) : (
            <div className="wallets-una" data-falta>
              <Dibujo de="extension" />
              <span className="wallets-nombre">{f.label}</span>
              {computadora ? (
                <>
                  <span className="wallets-que">{v.extension}</span>
                  <span className="wallets-falta">
                    <EnlaceAfuera href={f.conseguir}>{v.conseguir(f.label)}</EnlaceAfuera>
                    <span className="note">
                      <Rico frase={v.recarga} con={{ recargar: (texto) => <button type="button" className="link-button" onClick={() => location.reload()}>{texto}</button> }} />
                    </span>
                  </span>
                </>
              ) : <span className="wallets-que">{v.soloComputadora(f.label)}</span>}
            </div>
          )}
        </li>
      ))}
    </Grupo>
  );

  return (
    <dialog ref={hoja} className="sheet wallets-sheet" aria-labelledby={`${id}-titulo`}
            onCancel={(e) => { e.preventDefault(); salir(); }}
            // Al segundo Escape seguido el navegador la cierra sin preguntar.
            onClose={(e) => { if (e.target === hoja.current) salir(); }}
            onClick={(e) => { if (e.target === hoja.current && !conectando) salir(); }}>
      <div className="sheet-body">
        <button type="button" className="sheet-close" onClick={salir}>
          <span aria-hidden="true">✕</span><span className="sr-only">{conectando ? v.cancelar : v.cerrar}</span>
        </button>
        <h2 id={`${id}-titulo`} ref={titulo} tabIndex={-1}>{conectando ? t.conectar.titulo(otra!.label) : v.titulo}</h2>
        {conectando ? (
          <>
            <p role="status" className="recorrido" data-estado={avance === "cuenta" || avance === "firma" ? "te_toca" : "conectando"}>
              <span className={avance === "cuenta" || avance === "firma" ? "recorrido-texto" : "recorrido-texto sigue"}>
                {avance === "cuenta" ? t.conectar.cuenta(otra!.label) : avance === "firma" ? t.conectar.firma
                  : avance === "abriendo" ? t.conectar.abriendo : t.conectar.preparando}
              </span>
            </p>
            <p className="note">{t.conectar.noSale(otra!.label)}</p>
            <button type="button" className="secondary" onClick={salir}>{v.cancelar}</button>
          </>
        ) : (
          <>
            <p>{v.que}</p>
            <div role="alert" className="sheet-status">
              {error && <p className="sheet-error">{error}</p>}
              {error === t.errores.no_test_xrp && (
                <Enlace href="/guide/wallet#pasos-titulo" className="button-link secondary" onClick={() => alElegir(null)}>
                  {general.voto.hoja.recorrido.conseguirXrp}
                </Enlace>
              )}
            </div>
            {computadora ? [enComputadora, enCelular] : [enCelular, enComputadora]}
            <p className="note">{v.prueba}</p>
          </>
        )}
      </div>
    </dialog>
  );
}

function Grupo({ titulo, id, children }: { titulo: string; id: string; children: ReactNode }) {
  return (
    <section className="wallets-grupo" aria-labelledby={id}>
      <h3 id={id}>{titulo}</h3>
      <ul>{children}</ul>
    </section>
  );
}
