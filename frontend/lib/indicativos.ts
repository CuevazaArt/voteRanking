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

import type { Textos } from "./i18n/es.ts";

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

/** Un dibujo propio de voteRanking, de papel picado, con unas letras. No es el logotipo de nadie. */
export type EmblemaDeIndicativo = {
  letras: string;
  /** true: está en lugar de un símbolo oficial que todavía no se pudo incluir. */
  provisional: boolean;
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
  /** Un dibujo propio, cuando no hay archivo oficial que mostrar, y lo que oye de él quien usa lector de pantalla. */
  emblema?: EmblemaDeIndicativo & { alt: string };
};

/**
 * PROVISIONAL (pedido de Juan, 15 de diciembre de 2026): un emblema propio
 * con las letras XRP, en el papel picado de la identidad Verbena. Está en
 * lugar del símbolo de XRP, cuyo kit no se pudo descargar al preparar este
 * cambio. No copia ni imita el trazo del símbolo: son solo las letras.
 * Cuando esté el archivo oficial, se quita este emblema y XRP Ledger pasa a
 * llevar `logo`, como XRPL EVM (ver docs/INDICATIVOS.md).
 */
export const EMBLEMA_XRP: EmblemaDeIndicativo = {
  letras: "XRP",
  provisional: true,
};

/**
 * El símbolo de XRPL EVM Sidechain, versión blanca, tal como viene en su kit
 * de marca (`logo_vector_mini.svg`, descargado el 15 de diciembre de 2026).
 * La guía de marca solo admite blanco o negro y pide no crear variaciones.
 */
export const LOGO_XRPL_EVM: LogoDeIndicativo = {
  archivo: "/marcas/xrpl-evm-simbolo.svg",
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
      emblema: { ...EMBLEMA_XRP, alt: t.emblemaXrp.alt },
    },
    {
      id: "xaman",
      frase: xamanConectado ? t.xamanActivo : t.xamanPendiente,
      nombre: NOMBRES.xaman,
      estado: xamanConectado ? "activo" : "proximamente",
      etiqueta: xamanConectado ? t.estados.prueba : t.estados.proximamente,
      href: "https://xaman.app",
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

/** El aviso de la franja: de quién son los nombres y, si hay un emblema provisional, que es un dibujo propio. */
export function avisoDeIndicativos(lista: Indicativo[], t: TextosDeIndicativos): string {
  return lista.some((i) => i.emblema?.provisional) ? `${t.aviso} ${t.emblemaXrp.nota}` : t.aviso;
}
