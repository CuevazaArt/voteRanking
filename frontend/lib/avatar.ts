// El avatar que nace con cada wallet (docs/CUENTA.md): una criatura dibujada
// aquí mismo, con formas propias, que sale de la dirección. La misma wallet
// lleva siempre la misma, sin guardar nada en ningún servidor ni en XRPL.
//
// El dibujo no muestra la dirección ni permite reconstruirla: de ella solo
// salen unas cuantas elecciones (hay algo más de 100 mil criaturas para
// millones de wallets). Tampoco es un disfraz: quien ya tiene la dirección puede calcular
// el dibujo. Por eso va siempre junto al apodo y nunca como prueba de nada.
//
// Sin React ni navegador: sirve igual en la página (components/Avatar.tsx) y en
// las imágenes para compartir.
import { PALETTE } from "./palette.ts";

/** Un trazo del dibujo, en una caja de 64 × 64. */
export type Trazo = { d: string; fill?: string; stroke?: string; width?: number };

export const TINTA = "#1a1430";
export const CREMA = "#fff4e4";

const CABEZAS = ["redonda", "huevo", "cuadrada", "pera"] as const;
const OREJAS = ["gato", "oso", "conejo", "cuernos", "antenas", "aletas", "hojas"] as const;
const OJOS = ["puntos", "grandes", "felices", "guino"] as const;
const BOCAS = ["sonrisa", "pico", "dientes", "sorpresa"] as const;
const DETALLES = ["pecas", "chapas", "mancha", "copete", "lentes"] as const;

export type Criatura = {
  fondo: string;
  piel: string;
  cabeza: (typeof CABEZAS)[number];
  orejas: (typeof OREJAS)[number];
  ojos: (typeof OJOS)[number];
  boca: (typeof BOCAS)[number];
  detalle: (typeof DETALLES)[number];
};

/** Quién es, para dibujarlo: su dirección o, donde la dirección no se enseña, su número. */
export type DeQuien = string | number;

/** El número del que sale la criatura de una dirección (FNV-1a). El lector lo calcula igual
 * (avatar_seed, profiles.py) para que un perfil o un reto la dibujen sin mandar la dirección. */
export function numeroDe(direccion: string): number {
  let h = 2166136261;
  const texto = `avatar:${direccion}`;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619) >>> 0;
  return h >>> 0;
}

/** Números repartidos parejo a partir de otro (un mezclado final). */
function dados(numero: number): () => number {
  let h = numero >>> 0;
  return () => {
    h = (h + 0x9e3779b9) >>> 0;
    let x = h;
    x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return (x ^ (x >>> 16)) >>> 0;
  };
}

/** Qué tan distintos se ven dos colores "#rrggbb" (de 0 a unos 765). */
export function distancia(a: string, b: string): number {
  const canal = (hex: string, i: number) => Number.parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
  const [r, v, z] = [0, 1, 2].map((i) => canal(a, i) - canal(b, i));
  const medio = (canal(a, 0) + canal(b, 0)) / 2;
  return Math.sqrt((2 + medio / 256) * r * r + 4 * v * v + (2 + (255 - medio) / 256) * z * z);
}
export const DISTANCIA_MINIMA = 200;

/** La criatura que le toca a una dirección. */
export function criatura(de: DeQuien): Criatura {
  const tirar = dados(typeof de === "number" ? de : numeroDe(de));
  const uno = <T,>(lista: readonly T[]): T => lista[tirar() % lista.length];
  const fondo = uno(PALETTE);
  return {
    // La piel se distingue del fondo también en chico: nunca un color parecido.
    fondo, piel: uno(PALETTE.filter((color) => distancia(color, fondo) > DISTANCIA_MINIMA)),
    cabeza: uno(CABEZAS), orejas: uno(OREJAS), ojos: uno(OJOS), boca: uno(BOCAS), detalle: uno(DETALLES),
  };
}

const circulo = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const CABEZA: Record<Criatura["cabeza"], string> = {
  redonda: circulo(32, 37, 19),
  huevo: "M32 17C43 17 50 29 50 40C50 51 42 57 32 57C22 57 14 51 14 40C14 29 21 17 32 17Z",
  cuadrada: "M24 19H40C47 19 51 23 51 30V45C51 52 47 56 40 56H24C17 56 13 52 13 45V30C13 23 17 19 24 19Z",
  pera: "M32 18C40 18 44 24 45 31C46 36 52 39 52 46C52 54 43 57 32 57C21 57 12 54 12 46C12 39 18 36 19 31C20 24 24 18 32 18Z",
};

/** Lo que va detrás de la cabeza. `adentro` es el color de contraste. */
function orejas(c: Criatura): Trazo[] {
  const { piel, fondo } = c;
  switch (c.orejas) {
    case "gato":
      return [{ d: "M14 32L15 9L32 21ZM50 32L49 9L32 21Z", fill: piel }, { d: "M18 24L18 15L25 20ZM46 24L46 15L39 20Z", fill: TINTA }];
    case "oso":
      return [{ d: circulo(17, 20, 8) + circulo(47, 20, 8), fill: piel }, { d: circulo(17, 20, 4) + circulo(47, 20, 4), fill: TINTA }];
    case "conejo":
      return [
        { d: "M20 26C13 16 14 3 20 3C27 3 28 15 27 24ZM44 26C51 16 50 3 44 3C37 3 36 15 37 24Z", fill: piel },
        { d: "M21 20C18 14 18 7 20.5 7C23 7 24 14 23.5 20ZM43 20C46 14 46 7 43.5 7C41 7 40 14 40.5 20Z", fill: TINTA },
      ];
    case "cuernos":
      return [{ d: "M18 27C10 24 7 15 10 7C13 14 19 16 25 19ZM46 27C54 24 57 15 54 7C51 14 45 16 39 19Z", fill: CREMA }];
    case "antenas":
      return [
        { d: "M25 22C24 14 21 11 17 10M39 22C40 14 43 11 47 10", stroke: TINTA, width: 2.5 },
        { d: circulo(16, 9, 4) + circulo(48, 9, 4), fill: piel },
      ];
    case "aletas":
      return [{ d: "M17 30L4 22L8 36L3 47L17 45ZM47 30L60 22L56 36L61 47L47 45Z", fill: piel }, { d: "M32 20L25 7L32 11L39 7Z", fill: piel }];
    case "hojas":
      return [
        { d: "M32 21C24 20 18 14 19 5C28 6 33 11 32 21Z", fill: piel },
        { d: "M32 21C40 20 46 14 45 5C36 6 31 11 32 21Z", fill: fondo === CREMA ? TINTA : CREMA },
      ];
  }
}

function detalle(c: Criatura): Trazo[] {
  switch (c.detalle) {
    case "pecas":
      return [{ d: circulo(19, 43, 1.3) + circulo(23, 45, 1.3) + circulo(20, 47, 1.3) + circulo(45, 43, 1.3) + circulo(41, 45, 1.3) + circulo(44, 47, 1.3), fill: TINTA }];
    case "chapas":
      return [{ d: circulo(20, 45, 3.6) + circulo(44, 45, 3.6), fill: CREMA }];
    case "mancha":
      return [{ d: "M32 28C38 24 48 26 48 35C48 42 40 44 35 41C31 38 29 31 32 28Z", fill: CREMA }];
    case "copete":
      return [{ d: "M25 21C26 13 31 14 32 18C33 12 40 12 39 21C35 24 29 24 25 21Z", fill: TINTA }];
    case "lentes":
      return [{ d: circulo(24, 36, 7) + circulo(40, 36, 7), fill: CREMA }];
  }
}

function ojos(c: Criatura): Trazo[] {
  switch (c.ojos) {
    case "puntos":
      return [{ d: circulo(24, 36, 3) + circulo(40, 36, 3), fill: TINTA }];
    case "grandes":
      return [
        { d: circulo(24, 36, 5) + circulo(40, 36, 5), fill: CREMA },
        { d: circulo(25, 37, 2.8) + circulo(39, 37, 2.8), fill: TINTA },
      ];
    case "felices":
      return [{ d: "M20 37Q24 31 28 37M36 37Q40 31 44 37", stroke: TINTA, width: 2.8 }];
    case "guino":
      return [{ d: circulo(24, 36, 3.2), fill: TINTA }, { d: "M36 36H44", stroke: TINTA, width: 2.8 }];
  }
}

function boca(c: Criatura): Trazo[] {
  switch (c.boca) {
    case "sonrisa":
      return [{ d: "M26 45Q32 51 38 45", stroke: TINTA, width: 2.6 }];
    case "pico":
      return [{ d: "M27 43H37L32 50Z", fill: TINTA }];
    case "dientes":
      return [{ d: "M25 44H39Q38 52 32 52Q26 52 25 44Z", fill: TINTA }, { d: "M28 44H36V47H28Z", fill: CREMA }];
    case "sorpresa":
      return [{ d: circulo(32, 47, 3.4), fill: TINTA }];
  }
}

/** Sin cuenta (nunca la abrió, o la borró) no hay criatura: una silueta igual
 * para todos (docs/CUENTA.md). */
const SILUETA: Trazo[] = [
  { d: "M0 0H64V64H0Z", fill: "#30265a" },
  { d: circulo(32, 25, 11) + "M10 60C10 46 20 40 32 40C44 40 54 46 54 60Z", fill: "#c4b9dd" },
];

/** Los trazos del avatar, de atrás hacia adelante, en una caja de 64 × 64. El
 * primero es el fondo y llena la caja: quien lo pinta la recorta en círculo. */
export function trazos(direccion: DeQuien | null): Trazo[] {
  if (direccion === null) return SILUETA;
  const c = criatura(direccion);
  return [
    { d: "M0 0H64V64H0Z", fill: c.fondo },
    ...orejas(c),
    { d: CABEZA[c.cabeza], fill: c.piel },
    ...detalle(c), ...ojos(c), ...boca(c),
  ];
}

/** El avatar como SVG suelto, para una imagen o un archivo. */
export function avatarSvg(direccion: string | null, lado = 64): string {
  const cuerpo = trazos(direccion)
    .map((t) => `<path d="${t.d}" fill="${t.fill ?? "none"}"${t.stroke ? ` stroke="${t.stroke}" stroke-width="${t.width}" stroke-linecap="round"` : ""}/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 64 64">${cuerpo}</svg>`;
}
