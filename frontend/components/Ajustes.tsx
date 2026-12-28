"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { abrirAjustes, ajustesAbiertos, cerrarAjustes, oirAjustes } from "@/lib/instalar";
import { cue } from "@/lib/sound";
import { useTextos } from "./Idioma";

// El engranaje de la cabecera (docs/EN_EL_CELULAR.md). Juan, 28 de diciembre de
// 2026: "crea el icono de engranaje comunmente usado en settings para enlazar a
// esas configuraciones". Abre la hoja de Ajustes, donde vive poner voteRanking
// como ícono en el teléfono junto con lo que ya se podía ajustar: el idioma, el
// sonido, las animaciones y la cuenta.
//
// Aquí va solo el botón. La hoja no viaja con la página: llega al tocarlo, o un
// poco antes, al acercarse el dedo, como las de la barra de acceso rápido.

const traerHoja = () => import("./HojaDeAjustes");
const HojaDeAjustes = dynamic(traerHoja, { ssr: false });

/** Lo que dura la palomita del engranaje después de «Guardar y salir». */
const RATO_DE_LA_PALOMITA = 2600;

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

export default function Ajustes() {
  const t = useTextos().ajustes;
  const abierta = useSyncExternalStore(oirAjustes, ajustesAbiertos, () => false);
  const pagina = usePathname();
  // Después de «Guardar y salir»: una palomita sobre el engranaje, y se dice en voz alta.
  const [guardado, setGuardado] = useState(false);
  useEffect(() => {
    if (!guardado) return;
    const reloj = setTimeout(() => setGuardado(false), RATO_DE_LA_PALOMITA);
    return () => clearTimeout(reloj);
  }, [guardado]);

  // Al irse a otra página, o a la misma en otro idioma, la hoja no se queda abierta encima.
  const estaba = useRef(pagina);
  useEffect(() => {
    if (estaba.current !== pagina) cerrarAjustes();
    estaba.current = pagina;
  }, [pagina]);

  const alAcercarse = useMemo(() => {
    const ir = () => void traerHoja();
    return { onPointerEnter: ir, onTouchStart: ir, onFocus: ir };
  }, []);

  return (
    <>
      <button type="button" className="ajustes-boton" aria-haspopup="dialog" aria-label={t.abrir} title={t.abrir}
              {...alAcercarse} onClick={() => { cue("tap"); setGuardado(false); abrirAjustes(); }}>
        <Engranaje />
        {guardado && (
          <svg className="ajustes-palomita" aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="16" height="16">
            <circle cx="8" cy="8" r="8" />
            <path d="m4.4 8.3 2.4 2.4 4.8-5.2" />
          </svg>
        )}
      </button>
      <span className="sr-only" role="status">{guardado ? t.guardar.dicho : ""}</span>
      {abierta && <HojaDeAjustes onClose={cerrarAjustes} alGuardar={() => { cue("switch"); setGuardado(true); cerrarAjustes(); }} />}
    </>
  );
}
