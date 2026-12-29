"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { abrirAjustes, ajustesAbiertos, ajustesGuardados, cerrarAjustes, oirAjustes } from "@/lib/instalar";
import { cue } from "@/lib/sound";
import { useTextos } from "./Idioma";

// El engranaje de la cabecera (docs/EN_EL_CELULAR.md). Pedido del 28 de diciembre
// de 2026: el ícono de engranaje que suele usarse para los ajustes, como enlace
// a esas configuraciones. Abre la hoja de Ajustes, donde vive poner voteRanking
// como ícono en el teléfono junto con lo que ya se podía ajustar: el idioma, el
// sonido, las animaciones y la cuenta.
//
// Aquí va el botón. La hoja no viaja con la página: llega al tocarlo, o un
// poco antes, al acercarse el dedo, como las de la barra de acceso rápido.

const traerHoja = () => import("./HojaDeAjustes");
const HojaDeAjustes = dynamic(traerHoja, { ssr: false });

/** Ocho dientes y su eje. Trazo propio, del mismo grueso que los demás dibujos de la cabecera. */
const DIENTES =
  "M10.45 5.07 10.68 2.69h2.64l.23 2.38 2.25.94 1.84-1.53 1.88 1.88-1.53 1.84.94 2.25 2.38.23v2.64l-2.38.23-.94 2.25"
  + " 1.53 1.84-1.88 1.88-1.84-1.53-2.25.94-.23 2.38h-2.64l-.23-2.38-2.25-.94-1.84 1.53-1.88-1.88 1.53-1.84-.94-2.25"
  + "-2.38-.23v-2.64l2.38-.23.94-2.25-1.53-1.84 1.88-1.88 1.84 1.53Z";

export function Engranaje({ size = 20 }: { size?: number }) {
  return (
    <svg className="engranaje" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width={size} height={size}
         fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d={DIENTES} />
      <circle cx="12" cy="12" r="3.1" />
    </svg>
  );
}

/** La palomita de «Guardar y salir»: un momento sobre el engranaje (lib/instalar.ts, `guardarYSalir`). */
export function Palomita() {
  const guardado = useSyncExternalStore(oirAjustes, ajustesGuardados, () => false);
  if (!guardado) return null;
  return (
    <svg className="ajustes-palomita" aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="16" height="16">
      <circle cx="8" cy="8" r="8" />
      <path d="m4.4 8.3 2.4 2.4 4.8-5.2" />
    </svg>
  );
}

/** Lo mismo, dicho en voz alta para quien no ve la palomita. Va una sola vez en la página. */
function DichoAlGuardar() {
  const t = useTextos().ajustes;
  const guardado = useSyncExternalStore(oirAjustes, ajustesGuardados, () => false);
  return <span className="sr-only" role="status">{guardado ? t.guardar.dicho : ""}</span>;
}

/** El engranaje. Va dos veces en la página y se ve una: en el celular fuera del menú, en la computadora junto al idioma (docs/PUERTAS.md). */
export function BotonDeAjustes({ className }: { className: string }) {
  const t = useTextos().ajustes;
  const alAcercarse = useMemo(() => {
    const ir = () => void traerHoja();
    return { onPointerEnter: ir, onTouchStart: ir, onFocus: ir };
  }, []);
  return (
    <button type="button" className={`ajustes-boton ${className}`} aria-haspopup="dialog" aria-label={t.abrir} title={t.abrir}
            {...alAcercarse} onClick={() => { cue("tap"); abrirAjustes(); }}>
      <Engranaje />
      <Palomita />
    </button>
  );
}

/** La hoja, una sola, cuando alguien toca el engranaje, y lo que se dice al guardar y salir. */
export default function Ajustes() {
  const abierta = useSyncExternalStore(oirAjustes, ajustesAbiertos, () => false);
  const pagina = usePathname();

  // Al irse a otra página, o a la misma en otro idioma, la hoja no se queda abierta encima.
  const estaba = useRef(pagina);
  useEffect(() => {
    if (estaba.current !== pagina) cerrarAjustes();
    estaba.current = pagina;
  }, [pagina]);

  return (
    <>
      <DichoAlGuardar />
      {abierta && <HojaDeAjustes onClose={cerrarAjustes} />}
    </>
  );
}
