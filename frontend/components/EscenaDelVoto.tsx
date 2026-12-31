"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import { ESTADOS, type Estado } from "@/lib/fases";
import type { Familia } from "@/lib/lenguaje";
import { sentir } from "@/lib/tactoDelVoto";
import { useTextos } from "./Idioma";

// El dibujo de en qué va el voto: una papeleta que viaja entre esta página,
// Xaman y la cadena (docs/FASES_DEL_VOTO.md, sección 5; los movimientos, en
// app/estados.css). Es la muestra aprobada el 24 de diciembre de 2026.
// Va siempre junto al texto del estado, que es el que dice las cosas: el lector
// de pantalla no lo oye.

const PAPEL = "M-13,-14a3,3 0 0 1 3,-3H6L13,-10V14a3,3 0 0 1 -3,3H-10a3,3 0 0 1 -3,-3Z";
const CONFETI = ["cempasuchil", "rosa", "turquesa", "jacaranda", "text", "cempasuchil", "turquesa", "rosa"];

const Punto = ({ de, x }: { de: string; x: number }) => (
  <g transform={`translate(${x} 50)`}><g className={`ev-pt ev-${de}`}><circle className="ev-pt-b" r="2.8" /><circle className="ev-pt-l" r="2.8" /></g></g>
);

/** Las que van delante en la fila. */
const Otra = ({ de, x }: { de: string; x: number }) => (
  <g transform={`translate(${x} 50) scale(0.55)`}>
    <g className={`ev-otra ev-${de}`}>
      <path className="ev-papel" d={PAPEL} />
      <rect className="ev-fila" x="-9" y="-3" width="18" height="3" rx="1.5" />
      <rect className="ev-fila" x="-9" y="3" width="18" height="3" rx="1.5" />
    </g>
  </g>
);

const Corte = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 0) rotate(20)`}><rect x="-1.4" y="-7.5" width="2.8" height="15" rx="1.4" /></g>
);

/** La wallet, sin logotipo. */
const Telefono = () => (
  <g transform="translate(160 50)"><g className="ev-tel"><g className="ev-tel-brinco">
    <rect className="ev-tel-cuerpo" x="-16" y="-27" width="32" height="54" rx="7" />
    <rect className="ev-tel-pantalla" x="-12" y="-21" width="24" height="40" rx="3" />
    <rect className="ev-tel-bocina" x="-4" y="-25" width="8" height="1.8" rx="0.9" />
    <g className="ev-aviso-tel">
      <rect className="ev-pastilla" x="-9" y="-16" width="18" height="7" rx="3.5" />
      <rect className="ev-raya" x="-9" y="-4" width="18" height="2.6" rx="1.3" />
      <rect className="ev-raya" x="-9" y="1.5" width="12" height="2.6" rx="1.3" />
    </g>
    <g className="ev-firma-tel">
      <rect className="ev-firma-linea" x="-9" y="14" width="18" height="1.8" rx="0.9" />
      <rect className="ev-cursor" x="-9" y="7" width="1.9" height="6" rx="0.9" />
    </g>
  </g></g></g>
);

/** Dos bloques ya cerrados y el nuevo, donde se escribe. */
const Cadena = () => (
  <g transform="translate(270 50)">
    <rect className="ev-eslabon" x="-17" y="-22" width="12" height="12" rx="3" />
    <rect className="ev-eslabon" x="5" y="-22" width="12" height="12" rx="3" />
    <rect className="ev-eslabon-union" x="-5" y="-17.5" width="10" height="3" rx="1.5" />
    <rect className="ev-eslabon-union" x="9.5" y="-10" width="3" height="4.5" rx="1.5" />
    <rect className="ev-bloque" x="-18" y="-6" width="36" height="27" rx="5" />
    <rect className="ev-bloque-ok" x="-18" y="-6" width="36" height="27" rx="5" />
    <g className="ev-renglones">
      <g transform="translate(-13 1.7)"><rect className="ev-r ev-r1" x="0" y="-1.7" width="26" height="3.4" rx="1.7" /></g>
      <g transform="translate(-13 8)"><rect className="ev-r ev-r2" x="0" y="-1.7" width="26" height="3.4" rx="1.7" /></g>
      <g transform="translate(-13 14.3)"><rect className="ev-r ev-r3" x="0" y="-1.7" width="17" height="3.4" rx="1.7" /></g>
    </g>
    <g className="ev-pago">
      <rect x="-13" y="0" width="26" height="3.4" rx="1.7" />
      <rect x="-13" y="6.3" width="26" height="3.4" rx="1.7" />
      <rect x="-13" y="12.6" width="17" height="3.4" rx="1.7" />
    </g>
    <g className="ev-lapiz-pos"><g transform="rotate(35)">
      <rect className="ev-lapiz-cuerpo" x="-1.8" y="-13.5" width="3.6" height="9.8" />
      <rect className="ev-lapiz-goma" x="-1.8" y="-15.6" width="3.6" height="2.4" rx="0.9" />
      <polygon className="ev-lapiz-madera" points="0,0 -1.8,-3.8 1.8,-3.8" />
      <polygon className="ev-lapiz-punta" points="0,0 -0.75,-1.6 0.75,-1.6" />
    </g></g>
  </g>
);

/** El voto del fan. Es la misma en los trece estados, con una marca que cambia. */
const Papeleta = () => (
  <g className="ev-pap-pos"><g className="ev-pap-bob">
    <g className="ev-pap">
      <path className="ev-papel" d={PAPEL} />
      <polygon className="ev-doblez" points="6,-17 6,-10 13,-10" />
      <rect className="ev-banda" x="-9" y="-11.5" width="11" height="4.5" rx="2.2" />
      <rect className="ev-fila" x="-9" y="-3" width="18" height="3" rx="1.5" />
      <rect className="ev-fila" x="-9" y="3" width="18" height="3" rx="1.5" />
      <rect className="ev-fila ev-fila3" x="-9" y="9" width="11" height="3" rx="1.5" />
      <path className="ev-firma" d="M-9,11.5q2,-4.5 4,0t4,0t4,0t4,0" />
      <path className="ev-gris" d={PAPEL} />
    </g>
    <g transform="translate(12 -16)">
      <g className="ev-marca ev-m-reloj">
        <circle className="ev-marca-borde" r="8.6" /><circle className="ev-cara-reloj" r="7" />
        <path className="ev-tarde" d="M0,0L0,-7A7,7 0 1 1 -6.06,3.5Z" />
        <rect className="ev-manecilla" x="-0.9" y="-0.9" width="4.6" height="1.8" rx="0.9" />
        <g className="ev-aguja"><rect x="-0.9" y="-5.4" width="1.8" height="6.2" rx="0.9" /></g>
        <circle className="ev-eje" r="1.4" />
      </g>
      <g className="ev-marca ev-m-vuelta">
        <circle className="ev-marca-borde" r="8.6" /><circle className="ev-cara-vuelta" r="7" />
        <path className="ev-trazo" d="M-2.6,1.8H1.4a2.3,2.3 0 0 0 0,-4.6H-0.8" />
        <polygon className="ev-lleno" points="-4.8,1.8 -1.8,-0.6 -1.8,4.2" />
      </g>
      <g className="ev-marca ev-m-otra">
        <circle className="ev-marca-borde" r="8.6" /><circle className="ev-cara-otra" r="7" />
        <g className="ev-gira">
          <path className="ev-trazo" d="M2.76,2.31A3.6,3.6 0 1 1 2.76,-2.31" />
          <polygon className="ev-lleno" points="4.5,-0.3 4.5,-3.9 1.1,-1.2" />
        </g>
      </g>
      <g className="ev-marca ev-m-aviso">
        <circle className="ev-marca-borde" r="8.6" /><circle className="ev-cara-aviso" r="7" />
        <rect className="ev-lleno" x="-1.1" y="-4.4" width="2.2" height="5.4" rx="1.1" />
        <circle className="ev-lleno" cy="3.3" r="1.3" />
      </g>
    </g>
  </g></g>
);

/** El del voto confirmado, con su onda y un puñado de confeti. */
const Sello = () => (
  <g transform="translate(288 44)">
    <g className="ev-onda"><circle r="12" /></g>
    {CONFETI.map((color, i) => (
      <g key={i} transform={`rotate(${i * 45 + 12})`}>
        <rect className="ev-pf" x="-2.6" y="-2.6" width="5.2" height="5.2" rx="1.2" style={{ fill: `var(--${color})` }} />
      </g>
    ))}
    <g className="ev-sello">
      <circle className="ev-sello-borde" r="12" /><circle className="ev-sello-cara" r="10.2" />
      <path className="ev-palomita" d="M-4.6,0.2L-1.4,3.5L4.8,-3.3" />
    </g>
  </g>
);

/**
 * `chica`: sin letreros, para los botones de conectar.
 * `conFiesta`: la hoja del voto ya vibra y suena al firmar y al confirmarse
 * (lib/celebrate.ts); aquí no se repite. `causa`: de qué familia es una falla (lib/lenguaje.ts).
 * `wallet`: el letrero de en medio, si la que firma no es Xaman.
 */
export default function EscenaDelVoto({ estado, chica = false, conFiesta = false, causa = null, wallet = "Xaman" }: {
  estado: Estado; chica?: boolean; conFiesta?: boolean; causa?: Familia | null; wallet?: string;
}) {
  const t = useTextos().voto.hoja.recorrido.lugares;
  const dibujo = useRef<SVGSVGElement>(null);
  const { n, desde } = ESTADOS[estado];
  // Al aparecer salta primero al estado de donde se suele venir, para que se vea el viaje.
  useLayoutEffect(() => {
    const svg = dibujo.current!;
    svg.dataset.e = String(desde);
    svg.getBoundingClientRect(); // sin esto el navegador se brinca el paso anterior
    svg.dataset.e = String(n);
    // Solo la primera vez: después, el estado anterior ya está pintado.
  }, []);
  useEffect(() => sentir(estado, conFiesta, causa), [estado, conFiesta, causa]);
  return (
    <svg ref={dibujo} className={chica ? "escena-voto chica" : "escena-voto"} viewBox={chica ? "0 12 320 76" : "0 0 320 110"} data-e={n}
         aria-hidden="true" focusable="false">
      <circle className="ev-disco" cx="44" cy="50" r="30" /><circle className="ev-disco" cx="160" cy="50" r="30" /><circle className="ev-disco" cx="270" cy="50" r="30" />
      <rect className="ev-asiento" x="31" y="33" width="26" height="34" rx="3" />
      <g className="ev-via ev-v1"><Punto de="p0" x={84} /><Punto de="p1" x={97} /><Punto de="p2" x={110} /><Punto de="p3" x={123} /></g>
      <g transform="translate(123 50)"><polygon className="ev-flecha" points="-5,-6.5 4.5,0 -5,6.5" /></g>
      <g transform="translate(103.5 50)"><g className="ev-corte"><Corte x={-4} /><Corte x={4} /></g></g>
      <g transform="translate(103.5 31)"><g className="ev-enlace-ok"><circle r="10" /><path className="ev-palomita" d="M-4.4,0.2L-1.3,3.3L4.6,-3.1" /></g></g>
      <g className="ev-via ev-v2"><Punto de="q0" x={199} /><Punto de="q1" x={212} /><Punto de="q2" x={225} /></g>
      <Telefono />
      <Cadena />
      <Otra de="o1" x={216} /><Otra de="o2" x={233} />
      <Papeleta />
      <Sello />
      {!chica && (
        <>
          <text className="ev-cap ev-c-casa" x="44" y="101">{t.pagina}</text>
          <text className="ev-cap ev-c-tel" x="160" y="101">{wallet}</text>
          <text className="ev-cap ev-c-cad" x="270" y="101">{t.cadena}</text>
        </>
      )}
    </svg>
  );
}
