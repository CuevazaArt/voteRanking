// Los indicativos del pie: sobre qué cadena y con qué wallet funciona
// voteRanking (docs/INDICATIVOS.md). Sin React y sin dependencias: se prueban
// con `npm test` (indicativos.test.ts).
//
// Tres reglas, que la prueba vigila:
// 1. Un indicativo no dice más de lo que es cierto. Hoy todo ocurre en la red
//    de prueba, y sin clave de Xaman la web vota en modo práctica.
// 2. El estado va escrito ("Próximamente"), nunca solo en el color.
// 3. Son indicativos, no patrocinios: los nombres y logotipos son de sus
//    proyectos. Un logotipo solo entra si su kit de marca lo permite, y entra
//    con el archivo oficial sin tocar (sin recolorear, recortar ni atenuar).
// Las demás wallets, cuando están abiertas, las suma MasWallets (docs/OTHER_WALLETS.md).

import type { Textos } from "./i18n/es.ts";
import { LOGO_XAMAN } from "./wallets/logos.ts";

/** Los textos de los indicativos en un idioma: `textos(lang).indicativos` (docs/IDIOMAS.md). */
export type TextosDeIndicativos = Textos["indicativos"];

/** Los nombres de los proyectos son nombres propios: no se traducen. */
export const NOMBRES = { xrpl: "XRP Ledger", xaman: "Xaman", evm: "XRPL EVM Sidechain" } as const;

export type EstadoDeIndicativo = "activo" | "proximamente";

export type LogoDeIndicativo = {
  /** Ruta dentro de `public/`. */
  archivo: string;
  /** Medidas del archivo (su viewBox): incluyen el espacio libre que pide la marca. */
  ancho: number;
  alto: number;
  /** Huella SHA-256 del archivo oficial: la prueba avisa si alguien lo cambia. */
  sha256: string;
};

export type Indicativo = {
  id: "xrpl" | "xaman" | "xrpl-evm";
  /** La frase del idioma, con la marca {nombre} donde va el nombre ("Funciona sobre {nombre}"). */
  frase: string;
  nombre: string;
  estado: EstadoDeIndicativo;
  /** El estado, escrito. */
  etiqueta: string;
  /** El sitio del proyecto al que pertenece el nombre. */
  href: string;
  /** El archivo oficial de la marca, sin tocar. */
  logo?: LogoDeIndicativo;
};

/**
 * El símbolo de XRP Ledger, versión blanca, tal como viene en su kit de marca
 * ("XRP Ledger - Symbol - White.svg", del XRPL Brand Kit que enlaza el pie de
 * xrpl.org, descargado el 30 de diciembre de 2026). Según su guía es el mismo
 * signo para la red y para XRP. Se usa blanco sobre fondo oscuro y no se
 * modifica ni se vuelve a dibujar.
 */
export const LOGO_XRPL: LogoDeIndicativo = {
  archivo: "/brands/xrpl-symbol-white.svg",
  ancho: 211,
  alto: 180,
  sha256: "22b041ad0b656398916a62f720673964a58071c55b9281f8fe6a3727732d6b89",
};

/**
 * Los tres lugares del símbolo de XRP Ledger (decisión del 30 de diciembre de
 * 2026) y su alto en cada uno. La guía pide 20 px de alto o más, y a cada lado un
 * espacio libre de un cuarto de ese alto. No va en Apoyar: junto a un pago
 * parecería un respaldo.
 */
export const LUGARES_DE_XRPL = {
  pie: { alto: 28 },
  guia: { alto: 30 },
  voto: { alto: 20 },
} as const;

/**
 * El símbolo de XRPL EVM Sidechain, versión blanca, tal como viene en su kit
 * de marca (`logo_vector_mini.svg`, descargado el 15 de diciembre de 2026).
 * La guía de marca solo admite blanco o negro y pide no crear variaciones.
 */
export const LOGO_XRPL_EVM: LogoDeIndicativo = {
  archivo: "/brands/xrpl-evm-simbolo.svg",
  ancho: 273,
  alto: 294,
  sha256: "51971436e52c5800530280d248987dbc2e5ab52edce9fdfd2d196e0e12534b3a",
};

/**
 * Los indicativos, en el orden en que se muestran, con los textos de un idioma.
 * `xamanConectado` dice si la web tiene clave de Xaman (lo mismo que
 * `XAMAN_READY` en lib/wallets/xaman.ts): sin ella se vota en modo práctica y
 * Xaman se anuncia como "Próximamente".
 */
export function indicativos(xamanConectado: boolean, t: TextosDeIndicativos): Indicativo[] {
  return [
    {
      id: "xrpl",
      frase: t.xrpl,
      nombre: NOMBRES.xrpl,
      estado: "activo",
      etiqueta: t.estados.prueba,
      href: "https://xrpl.org",
      logo: LOGO_XRPL,
    },
    {
      id: "xaman",
      frase: xamanConectado ? t.xamanActivo : t.xamanPendiente,
      nombre: NOMBRES.xaman,
      estado: xamanConectado ? "activo" : "proximamente",
      etiqueta: xamanConectado ? t.estados.prueba : t.estados.proximamente,
      href: "https://xaman.app",
      logo: { archivo: LOGO_XAMAN.archivo, ancho: 96, alto: 96, sha256: LOGO_XAMAN.sha256 },
    },
    {
      id: "xrpl-evm",
      // El nombre va solo, igual en todos los idiomas.
      frase: "{nombre}",
      nombre: NOMBRES.evm,
      estado: "proximamente",
      etiqueta: t.estados.proximamente,
      href: "https://www.xrplevm.org",
      logo: LOGO_XRPL_EVM,
    },
  ];
}
