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

/** Todos los textos de los indicativos, juntos para poder traducirlos. */
export const TEXTOS_INDICATIVOS = {
  titulo: "Dónde vive voteRanking",
  estados: {
    prueba: "En red de prueba (Testnet)",
    proximamente: "Próximamente",
  },
  xrpl: { antes: "Funciona sobre", nombre: "XRP Ledger" },
  xaman: {
    nombre: "Xaman",
    /** Con la firma conectada. */
    antesActivo: "Los votos se firman con",
    /** Sin clave de Xaman: la web vota en modo práctica. */
    antesPendiente: "Firma con",
  },
  evm: { nombre: "XRPL EVM Sidechain" },
  aviso:
    "Los nombres y logotipos son de sus respectivos proyectos y aparecen solo para decir "
    + "dónde funciona voteRanking. No hay patrocinio, alianza ni afiliación con ellos.",
};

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
  /** Palabras antes del nombre ("Funciona sobre"); vacío si el nombre va solo. */
  antes: string;
  nombre: string;
  estado: EstadoDeIndicativo;
  /** El estado, escrito. */
  etiqueta: string;
  /** El sitio del proyecto al que pertenece el nombre. */
  href: string;
  logo?: LogoDeIndicativo;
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
 * Los indicativos, en el orden en que se muestran. `xamanConectado` dice si la
 * web tiene clave de Xaman (lo mismo que `XAMAN_READY` en lib/wallets/xaman.ts):
 * sin ella se vota en modo práctica y Xaman se anuncia como "Próximamente".
 */
export function indicativos(xamanConectado: boolean): Indicativo[] {
  const t = TEXTOS_INDICATIVOS;
  return [
    {
      id: "xrpl",
      antes: t.xrpl.antes,
      nombre: t.xrpl.nombre,
      estado: "activo",
      etiqueta: t.estados.prueba,
      href: "https://xrpl.org",
    },
    {
      id: "xaman",
      antes: xamanConectado ? t.xaman.antesActivo : t.xaman.antesPendiente,
      nombre: t.xaman.nombre,
      estado: xamanConectado ? "activo" : "proximamente",
      etiqueta: xamanConectado ? t.estados.prueba : t.estados.proximamente,
      href: "https://xaman.app",
    },
    {
      id: "xrpl-evm",
      antes: "",
      nombre: t.evm.nombre,
      estado: "proximamente",
      etiqueta: t.estados.proximamente,
      href: "https://www.xrplevm.org",
      logo: LOGO_XRPL_EVM,
    },
  ];
}
