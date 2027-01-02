"use client";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { logoDeXaman } from "@/lib/wallets/logos";
import { Enlace, useTextos } from "./Idioma";
import LogoDeWallet from "./LogoDeWallet";
import Rico from "./Rico";
import { useWallet } from "./WalletProvider";

// Conectar desde una computadora (docs/FIRMA_EN_XAMAN.md): la firma ocurre en otro
// aparato, así que lo que hace falta es un código grande y saber qué hacer con él. Sale en
// cuanto hay código, sin importar desde qué botón se conectó, y es el único aviso a la vista.
// En el celular no existe: Xaman está ahí mismo y basta su botón (EsperaDeXaman.tsx).

const COMPUTADORA = "(min-width: 720px) and (pointer: fine)";
const alCambiar = (avisa: () => void) => {
  const m = window.matchMedia(COMPUTADORA);
  m.addEventListener("change", avisa);
  return () => m.removeEventListener("change", avisa);
};
const useEnComputadora = () => useSyncExternalStore(alCambiar, () => window.matchMedia(COMPUTADORA).matches, () => false);

export default function HojaDeConexion() {
  const { busy, step, prompt, connector, cancelConnect } = useWallet();
  const todos = useTextos().wallet;
  const t = todos.hoja;
  const enComputadora = useEnComputadora();
  const id = useId();
  const hoja = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  /** El botón con que se empezó: al cancelar, el foco vuelve ahí. */
  const origen = useRef<HTMLElement | null>(null);
  const [sinCodigo, setSinCodigo] = useState(false);
  const qr = prompt?.qr;
  const toca = busy && !connector.practice && enComputadora && Boolean(qr);

  useEffect(() => { setSinCodigo(false); }, [qr]);
  // Mientras se pide la solicitud el botón queda apagado y suelta el foco: se apunta antes.
  useEffect(() => {
    if (busy && !hoja.current?.open) origen.current = document.activeElement as HTMLElement | null;
  }, [busy]);
  useEffect(() => {
    const d = hoja.current;
    if (!d) return;
    // Con otra hoja abierta (la del voto, la de la cuenta), esa ya enseña el código.
    if (toca && !d.open && !document.querySelector("dialog[open]")) {
      d.showModal();
      titulo.current?.focus();
    }
    if (!toca && d.open) d.close();
  }, [toca]);

  const cancelar = () => {
    cancelConnect();
    setTimeout(() => {
      const boton = origen.current?.isConnected && origen.current !== document.body ? origen.current : document.querySelector<HTMLElement>(".wallet-slot button");
      if (!document.querySelector("dialog[open]")) boton?.focus();
    }, 50);
  };

  return (
    <dialog ref={hoja} className="sheet conexion-sheet" aria-labelledby={`${id}-titulo`}
            onCancel={(e) => { e.preventDefault(); cancelar(); }}>
      {toca && prompt && (
        <div className="sheet-body">
          <button type="button" className="sheet-close" onClick={cancelar}>
            <span aria-hidden="true">✕</span><span className="sr-only">{todos.cancelar}</span>
          </button>
          <h2 id={`${id}-titulo`} ref={titulo} tabIndex={-1}><LogoDeWallet de={logoDeXaman} tam={40} />{t.titulo}</h2>
          <div className="conexion-codigo">
            {sinCodigo ? (
              <div className="conexion-sin-codigo" role="alert">
                <p><strong>{t.sinCodigo}</strong></p>
                <p>{t.sinCodigoQue}</p>
                <a className="button-link" href={prompt.link} target="_blank" rel="noopener noreferrer">{t.abrirMejor}</a>
              </div>
            ) : (
              <>
                <img src={qr} width={300} height={300} alt={todos.qrAlt} onError={() => setSinCodigo(true)} />
                <p className="note">{t.pie}</p>
              </>
            )}
          </div>
          <div className="conexion-que">
            <ol role="list">
              {t.pasos.map((paso, i) => (
                <li key={paso.titulo}>
                  <span className="conexion-numero" aria-hidden="true">{i + 1}</span>
                  <strong>{paso.titulo}</strong>
                  <span>{paso.texto}</span>
                </li>
              ))}
            </ol>
            <p role="status" className="recorrido" data-estado={step === "wallet" ? "te_toca" : "conectando"}>
              <span className="recorrido-texto">{step === "wallet" ? t.esperando : todos.pasos[step ?? "preparando"]}</span>
            </p>
            <p className="conexion-salidas">
              <button type="button" className="secondary" onClick={cancelar}>{todos.cancelar}</button>
              {!sinCodigo && <a href={prompt.link} target="_blank" rel="noopener noreferrer">{t.abrirMejor}</a>}
            </p>
            <p className="note">
              <Rico frase={t.sinWallet} con={{ guia: (texto) => <Enlace href="/guide/wallet" onClick={cancelConnect}>{texto}</Enlace> }} />
            </p>
          </div>
        </div>
      )}
    </dialog>
  );
}
