import type { ReactNode } from "react";
import type { Textos } from "@/lib/i18n/es";
import PostuladoImagen from "./PostuladoImagen";
import SimboloDeXrpl from "./SimboloDeXrpl";

// Los dos dibujos explicativos para quien no es técnico (docs/BIENVENIDA.md):
//   - EscenaDelVoto: qué pasa cuando alguien vota (portada).
//   - DiagramaDeWallet: tu wallet escribe y la blockchain recuerda (guía).
// Las palabras son texto de verdad, del diccionario de cada idioma; las formas
// son HTML y SVG propios, con los colores de la hoja de estilos. Cada dibujo
// se presenta como una sola imagen con su descripción (role="img"): un lector
// de pantalla oye la descripción y no las etiquetas sueltas. Lo que importa
// saber está, además, escrito fuera del dibujo.

/** Los tres candidatos de ejemplo: dibujos propios del proyecto (lib/imagenes.ts). */
export const EJEMPLO = { favorito: "axolotl", lider: "octopus", tercero: "jaguar" } as const;

type Nombres = Record<string, string>;

const Cara = () => (
  <svg className="dibujo-cara" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
    <circle cx="20" cy="20" r="19" />
    <circle cx="13.5" cy="16" r="2.4" className="tinta" />
    <circle cx="26.5" cy="16" r="2.4" className="tinta" />
    <path d="M12 23.5q8 8 16 0" className="trazo" />
  </svg>
);

/** El camino punteado que lleva el voto de un lado a otro. */
const Camino = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 100 60" aria-hidden="true" focusable="false" preserveAspectRatio="none">
    <path d="M4 54Q46 50 94 8" />
  </svg>
);

/** Alguien vota en su celular: la barra de su favorito crece y queda a un voto de la cima. */
export function EscenaDelVoto({ t, nombres }: { t: Textos["portada"]["bienvenida"]["escena"]; nombres: Nombres }) {
  const barras = [
    { slug: EJEMPLO.favorito, lugar: 2 },
    { slug: EJEMPLO.lider, lugar: 1 },
    { slug: EJEMPLO.tercero, lugar: 3 },
  ];
  return (
    <div className="bv-escena" role="img" aria-label={t.descripcion}>
      <div className="bv-telefono">
        <span className="bv-muesca" />
        <PostuladoImagen slug={EJEMPLO.favorito} size={84} />
        <strong>{nombres[EJEMPLO.favorito]}</strong>
        <span className="bv-boton">{t.votar}</span>
        <small>{t.tuVoto}</small>
        <Cara />
      </div>
      <Camino className="bv-camino" />
      <div className="bv-podio">
        <span className="bv-globo">{t.aUno}</span>
        {barras.map(({ slug, lugar }) => (
          <div key={slug} className="bv-barra" data-lugar={lugar}>
            <span className="bv-imagen">
              <PostuladoImagen slug={slug} size={72} />
              {slug === EJEMPLO.favorito && <span className="bv-mas">+1</span>}
            </span>
            <span className="bv-columna">
              <b>{lugar}</b>
              <span>{nombres[slug]}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const Monitor = () => (
  <svg viewBox="0 0 64 56" aria-hidden="true" focusable="false">
    <rect x="3" y="3" width="58" height="38" rx="7" className="marco" />
    <path d="M14 16h30M14 26h18" className="trazo" />
    <path d="M22 51h20" className="trazo" />
  </svg>
);

/** Tu wallet escribe y la blockchain recuerda; la clave secreta nunca viaja. */
export function DiagramaDeWallet({ t, nombres }: { t: Textos["guia"]["diagrama"]; nombres: Nombres }) {
  const favorito = nombres[EJEMPLO.favorito];
  const renglones = [EJEMPLO.lider, EJEMPLO.tercero, EJEMPLO.lider];
  return (
    <div className="dwallet" role="img" aria-label={t.descripcion}>
      <div className="dwallet-telefono">
        <span className="bv-muesca" />
        <small>{t.miWallet}</small>
        <svg className="dwallet-cartera" viewBox="0 0 96 60" aria-hidden="true" focusable="false">
          <rect x="2" y="2" width="84" height="56" rx="10" />
          <path d="M2 20h84" className="costura" />
          <rect x="64" y="24" width="30" height="20" rx="7" className="broche" />
          <circle cx="75" cy="34" r="3.6" className="tinta" />
        </svg>
        <strong>{t.yoVoto(favorito)}</strong>
        <span className="bv-boton">{t.firmar}</span>
        <small>{t.fuiYo}</small>
        <Cara />
      </div>
      <div className="dwallet-clave">
        <svg viewBox="0 0 70 30" aria-hidden="true" focusable="false">
          <circle cx="14" cy="15" r="10" />
          <path d="M24 15h40M52 15v9M62 15v9" />
        </svg>
        <strong>{t.clave}</strong>
        <span>{t.claveNota}</span>
      </div>
      <div className="dwallet-flecha">
        <span>{t.tuVoto}</span>
        <svg viewBox="0 0 100 20" aria-hidden="true" focusable="false" preserveAspectRatio="none">
          <path d="M2 10h90M82 3l12 7l-12 7" />
        </svg>
      </div>
      <div className="dwallet-cuaderno">
        <ul>
          {renglones.map((slug, i) => (
            <li key={i} data-slug={slug}><i />{nombres[slug]} +1</li>
          ))}
          <li className="nuevo" data-slug={EJEMPLO.favorito}><i />{favorito} +1</li>
        </ul>
        <em>{t.noSeBorra}</em>
        <strong>{t.cuaderno}</strong>
      </div>
      <div className="dwallet-copias">
        <span className="dwallet-monitores"><Monitor /><Monitor /><Monitor /></span>
        <strong>{t.computadoras}</strong>
        <span>{t.computadorasNota}</span>
      </div>
    </div>
  );
}

// Un dibujo pequeño para cada una de las ocho palabras de la guía, en el orden
// de `guia.palabras.lista`: blockchain, XRPL, Testnet, wallet, dirección,
// clave secreta, firmar y grifo.
const ICONOS_DE_PALABRAS: ReactNode[] = [
  <path key="0" d="M5 13h9v8H5zM18 13h9v8h-9zM14 17h4" />,
  null, // XRPL: su símbolo oficial, que es una imagen (SimboloDeXrpl)
  <path key="2" d="M13 6h6M14 6v7l-6 11a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3l-6-11V6M11 21h10" />,
  <path key="3" d="M5 10h20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5zM5 15h22M21 19.5h2" />,
  <path key="4" d="M16 15a4.5 4.5 0 1 0 0-9a4.5 4.5 0 0 0 0 9zM7 26a9 9 0 0 1 18 0z" />,
  <path key="5" d="M11 21a5 5 0 1 1 4.6-7H27v4h-3v3h-4v-3h-4.4A5 5 0 0 1 11 21z" />,
  <path key="6" d="M8 17l5 5l11-12" />,
  <path key="7" d="M6 12h12a5 5 0 0 1 5 5v2M12 12V7M8 7h8M23 23v2" />,
];

/** El dibujo de la palabra número `i` de la guía; decorativo. El de XRPL es su símbolo oficial (docs/INDICATIVOS.md). */
export function IconoDePalabra({ i }: { i: number }) {
  if (i === 1) return <SimboloDeXrpl lugar="guia" />;
  return (
    <svg className="palabra-icono" viewBox="0 0 32 32" aria-hidden="true" focusable="false" data-color={i % 5}>
      <circle cx="16" cy="16" r="16" className="fondo" />
      {ICONOS_DE_PALABRAS[i % ICONOS_DE_PALABRAS.length]}
    </svg>
  );
}
