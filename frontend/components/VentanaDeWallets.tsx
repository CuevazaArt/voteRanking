"use client";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { TextosDeWallets } from "@/lib/i18n/wallets/es";
import { seOfrece } from "@/lib/wallets/cualWallet";
import { FIRMANTES, textosDeWallets } from "@/lib/wallets/otras";
import { logoDeXaman } from "@/lib/wallets/logos";
import { enQueVa } from "@/lib/wallets/otras/conector";
import { faltaDesbloqueo } from "@/lib/wallets/otras/passkey";
import type { Donde, Firmante } from "@/lib/wallets/otras/tipos";
import { alPintar, elBotonDelMenu, enfocarElPrimero } from "@/lib/foco";
import Direccion from "./Direccion";
import EnlaceAfuera from "./EnlaceAfuera";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import LogoDeWallet from "./LogoDeWallet";
import Rico from "./Rico";
import { useWallet } from "./WalletProvider";
import "./ventanaDeWallets.css";

// La ventana para elegir wallet (docs/OTHER_WALLETS.md). Separa las wallets por lo que piden: las
// que no instalan nada, las de la computadora y la del celular. Con Xaman se cierra y sigue lo de siempre; con
// otra se queda abierta y dice en qué va, porque la firma ocurre en esta misma página.
//
// Se descarga solo al abrirse: quien conecta con Xaman desde su celular nunca la ve.

const EN_COMPUTADORA = "(min-width: 720px) and (pointer: fine)";
const alCambiar = (avisa: () => void) => {
  const m = window.matchMedia(EN_COMPUTADORA);
  m.addEventListener("change", avisa);
  return () => m.removeEventListener("change", avisa);
};
/** Dónde buscar si no aparece nada. */
const NO_SALE = { extension: "noSale", ventana: "noSaleVentana", usb: "noSaleAparato" } as const;
/** Una extensión puede ponerse en la página un momento después de que esta cargue. */
const MIRAR = { cada: 400, veces: 10 };

function Dibujo({ de }: { de: "celular" | Donde }) {
  return (
    <svg className="wallets-dibujo" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
      {de === "celular"
        ? <><rect x="9" y="3.5" width="14" height="25" rx="3.5" /><path d="M14 24h4" /></>
        : de === "usb" ? <><rect x="9" y="12" width="14" height="16.5" rx="3.5" /><path d="M12 12V4h8v8M14.5 7.5h.01M17.5 7.5h.01M13.5 18h5" /></>
          : de === "ventana" ? <><rect x="3.5" y="9" width="18" height="18" rx="3.5" /><path d="M10 9V7.5A3.5 3.5 0 0 1 13.5 4H25a3.5 3.5 0 0 1 3.5 3.5V19a3.5 3.5 0 0 1-3.5 3.5h-3.5M3.5 14.5h18" /></>
            : <><rect x="3.5" y="5.5" width="25" height="21" rx="3.5" /><path d="M3.5 11.5h25M8 8.5h.01M12 8.5h.01M18 17h6v5h-6z" /></>}
    </svg>
  );
}

export default function VentanaDeWallets({ alElegir }: { alElegir(id: string | null): void }) {
  const { busy, error, rechazada, otra, ofrecidas, anunciadas, cancelConnect } = useWallet();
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
  /** La última que se tocó, y qué tan abajo iba la lista. Si no conecta, se vuelve justo ahí y el aviso sale junto a ella. */
  const [tocada, setTocada] = useState<string | null>(null);
  const bajada = useRef(0);
  const elegir = (cual: string) => {
    bajada.current = hoja.current?.scrollTop ?? 0;
    setTocada(cual);
    alElegir(cual);
  };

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

  // Lo mismo al volver de activar un PIN. En el celular no se pregunta: ahí el propio aparato ofrece
  // ponerle uno, y los navegadores de iPhone contestan que no aunque lo haya.
  const conPasskey = computadora && FIRMANTES.some((f) => f.passkey && seOfrece(ofrecidas, f.id));
  const [sinDesbloqueo, setSinDesbloqueo] = useState(false);
  useEffect(() => {
    if (!conPasskey) return;
    let vivo = true;
    const mira = () => void faltaDesbloqueo().then((falta) => { if (vivo) setSinDesbloqueo(falta); });
    mira();
    window.addEventListener("focus", mira);
    return () => { vivo = false; window.removeEventListener("focus", mira); };
  }, [conPasskey]);

  const conectando = busy && Boolean(otra);
  const lista = t !== null;
  const fallo = !conectando && Boolean(error);
  useEffect(() => {
    if (!lista || !hoja.current) return;
    if (!hoja.current.open) {
      origen.current ??= document.activeElement as HTMLElement | null;
      hoja.current.showModal();
    }
    // Al abrir, y cuando cambia lo que se está viendo: al título, o de vuelta a la que se tocó.
    const suya = conectando ? null : hoja.current.querySelector<HTMLElement>(`[data-wallet="${tocada}"]`);
    if (!suya) return titulo.current?.focus();
    hoja.current.scrollTop = bajada.current;
    suya.focus({ preventScroll: true });
    suya.closest("li")?.scrollIntoView({ block: "nearest" }); // con su aviso, que queda debajo del botón
  // `tocada` no cuenta: al tocar otra todavía no cambió nada de lo que se ve.
  }, [lista, conectando, fallo]);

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

  // El botón que abre la ventana de su wallet: aparece cuando ya se puede, y recibe el foco.
  const abridor = useRef<HTMLButtonElement>(null);
  const abrir = avance?.abrir;
  useEffect(() => { if (abrir) abridor.current?.focus(); }, [abrir]);

  const salir = useCallback(() => {
    if (conectando) cancelConnect();
    else alElegir(null);
  }, [conectando, cancelConnect, alElegir]);

  if (!t) return null;
  const v = t.ventana;
  const leToca = avance?.paso === "cuenta" || avance?.paso === "firma";

  const deQuien = FIRMANTES.find((f) => f.id === rechazada?.id);

  const suyas = FIRMANTES.filter((f) => seOfrece(ofrecidas, f.id));
  const juntas = (cuales: readonly Firmante[], type: "conjunction" | "disjunction" = "conjunction") =>
    new Intl.ListFormat(idioma, { type }).format(cuales.map((f) => f.label));
  // Se enseñan para que nadie las busque en vano. Lo detenido es nuestra conexión, y así se dice.
  const enPausa = FIRMANTES.filter((f) => !seOfrece(ofrecidas, f.id) && anunciadas?.paused.includes(f.id));
  const pausadas = (deVentana: boolean) => enPausa.filter((f) => (f.donde === "ventana") === deVentana).map((f) => (
    <li key={f.id} className="wallets-una en-pausa">
      <LogoDeWallet de={f.logo} tam={48}><Dibujo de={f.donde} /></LogoDeWallet>
      <span className="wallets-nombre">{f.label} <span className="wallets-lista">{v.mantenimiento}</span></span>
      <span className="wallets-que">{v.enPausa}</span>
    </li>
  ));
  const deVentana = suyas.filter((f) => f.donde === "ventana");
  const deComputadora = suyas.filter((f) => f.donde !== "ventana");
  const listas = deComputadora.filter((f) => estan.has(f.id));
  const faltan = deComputadora.filter((f) => !estan.has(f.id));
  const extensiones = faltan.filter((f) => f.donde === "extension");
  // La del complemento no tiene dónde cambiar de red: la pide el sitio al conectar.
  const conSuRed = extensiones.filter((f) => !f.complemento);
  const sinLector = faltan.filter((f) => f.donde === "usb");

  // Lo que falló, con la cuenta que llegó y a dónde ir por XRP de prueba.
  const aviso = (
    <>
      <div role="alert" className="sheet-status" id={`${id}-fallo`}>
        {error && <p className="sheet-error">{error}</p>}
        {deQuien && <p>{(deQuien.complemento ? t.conectar.suCuenta : t.conectar.compartio)(deQuien.label)}</p>}
      </div>
      {rechazada && <div><Direccion de={rechazada.address} /></div>}
      {error === t.errores.no_test_xrp && (
        <Enlace href="/guide/wallet#pasos-titulo" className="button-link secondary" onClick={() => alElegir(null)}>
          {general.voto.hoja.recorrido.conseguirXrp}
        </Enlace>
      )}
    </>
  );
  const juntoA = fallo && [...deVentana, ...(computadora ? listas : [])].find((f) => f.id === tocada)?.id;

  const quePide = (f: Firmante) => (f.passkey ? v.passkey : f.donde === "ventana" ? v.web : f.donde === "usb" ? v.usb : f.complemento ? v.complemento : v.extension);
  const una = (f: Firmante) => {
    const fallo = juntoA === f.id && `${id}-fallo`;
    // La del complemento se calla cuando su cuenta ya llegó: entonces ya lo agregó.
    const nota = f.passkey && conPasskey && sinDesbloqueo ? v.sinDesbloqueo(f.label) : f.complemento && rechazada?.id !== f.id ? v.avisoDelComplemento(f.label) : null;
    return (
      <li key={f.id}>
        <button type="button" className="wallets-una" data-wallet={f.id} onClick={() => elegir(f.id)}
                aria-describedby={[fallo, nota && `${id}-${f.id}-nota`].filter(Boolean).join(" ") || undefined}>
          <LogoDeWallet de={f.logo} tam={48}><Dibujo de={f.donde} /></LogoDeWallet>
          <span className="wallets-nombre">{f.label}{f.donde === "extension" && <> <span className="wallets-lista">{v.lista}</span></>}</span>
          <span className="wallets-que">{quePide(f)}</span>
        </button>
        {fallo && <div className="wallets-fallo">{aviso}</div>}
        {nota && <p id={`${id}-${f.id}-nota`} className="note wallets-aviso">{nota}</p>}
      </li>
    );
  };
  const enCelular = (
    <Grupo key="celular" titulo={v.celular} id={`${id}-celular`}>
      <ul>
        <li>
          <button type="button" className="wallets-una" onClick={() => alElegir("xaman")}>
            <LogoDeWallet de={logoDeXaman} tam={48}><Dibujo de="celular" /></LogoDeWallet>
            <span className="wallets-nombre">Xaman</span>
            <span className="wallets-que">{computadora ? v.xaman.codigo : v.xaman.aqui}</span>
          </button>
        </li>
      </ul>
    </Grupo>
  );
  const sinInstalar = (deVentana.length > 0 || enPausa.some((f) => f.donde === "ventana")) && (
    <Grupo key="ventana" titulo={v.sinInstalar} id={`${id}-ventana`}><ul>{deVentana.map(una)}{pausadas(true)}</ul></Grupo>
  );
  const enComputadora = (deComputadora.length > 0 || (computadora && enPausa.some((f) => f.donde !== "ventana"))) && (computadora ? (
    <Grupo key="computadora" titulo={v.computadora} id={`${id}-computadora`}>
      {(listas.length > 0 || enPausa.some((f) => f.donde !== "ventana")) && <ul>{listas.map(una)}{pausadas(false)}</ul>}
      {extensiones.length > 0 && (
        // Con pocas se ven de una vez. Con varias, sus nombres; y al abrirla, de dónde se bajan.
        <details className="wallets-faltan" open={extensiones.length < 3}>
          <summary>{v.conExtension(juntas(extensiones))}</summary>
          <ul>{extensiones.map((f) => <li key={f.id}><EnlaceAfuera href={f.conseguir}>{v.conseguir(f.label)}</EnlaceAfuera></li>)}</ul>
          {conSuRed.length > 0 && <p className="note">{v.enTestnet(juntas(conSuRed, "disjunction"))}</p>}
          <p className="note">
            <Rico frase={v.recarga} con={{ recargar: (texto) => <button type="button" className="link-button" onClick={() => location.reload()}>{texto}</button> }} />
          </p>
        </details>
      )}
      {sinLector.map((f) => <p key={f.id} className="note">{v.otroNavegador(f.label)}</p>)}
    </Grupo>
  ) : <p key="computadora" className="note">{v.soloComputadora(juntas(deComputadora))}</p>);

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
        <h2 id={`${id}-titulo`} ref={titulo} tabIndex={-1}>
          {conectando && <LogoDeWallet de={otra!.logo} tam={40} />}{conectando ? t.conectar.titulo(otra!.label) : v.titulo}
        </h2>
        {conectando ? (
          <>
            <p role="status" className="recorrido" data-estado={leToca ? "te_toca" : "conectando"}>
              <span className={leToca ? "recorrido-texto" : "recorrido-texto sigue"}>
                {avance?.paso === "cuenta" ? (otra!.donde === "usb" ? t.conectar.eligeAparato : t.conectar.cuenta)(otra!.label) : avance?.paso === "firma" ? t.conectar.firma
                  : avance?.paso === "abriendo" ? t.conectar.abriendo : t.conectar.preparando}
              </span>
            </p>
            {avance?.paso === "cuenta" && FIRMANTES.some((f) => f.complemento && f.id === otra!.id) && <p>{t.conectar.complemento(otra!.label)}</p>}
            {leToca && FIRMANTES.some((f) => f.passkey && f.id === otra!.id) && <p>{t.conectar.passkey(otra!.label)}</p>}
            {leToca && otra!.avisaDeRed && <p>{t.conectar.avisoDeRed(otra!.label)}</p>}
            {avance?.paso === "firma" && otra!.seQueda && <p>{t.voto.seQueda(otra!.label)}</p>}
            {abrir ? <button type="button" ref={abridor} onClick={abrir}>{t.conectar.abrir(otra!.label)}</button> : (
              <p className="note">{t.conectar[NO_SALE[otra!.donde]](otra!.label)}</p>
            )}
            <button type="button" className="secondary" onClick={salir}>{v.cancelar}</button>
          </>
        ) : (
          <>
            <p>{v.que}</p>
            {!juntoA && aviso}
            {computadora ? [sinInstalar, enComputadora, enCelular] : [enCelular, sinInstalar, enComputadora]}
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
      {children}
    </section>
  );
}
