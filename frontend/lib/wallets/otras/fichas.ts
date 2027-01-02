// Lo que se anuncia de cada wallet que no es Xaman: su nombre y su página (components/AnuncioDeWallets.tsx).
// Va aparte de cómo se habla con ella, para que el anuncio no descargue lo que solo hace falta al conectar.
// Viaja únicamente cuando el servidor dice que hay alguna abierta (docs/OTHER_WALLETS.md).

export type Ficha = { id: string; nombre: string; sitio: string };

/** En el orden en que se ofrecen (otras/index.ts). */
export const FICHAS: readonly Ficha[] = [
  { id: "xyra", nombre: "Xyra", sitio: "https://www.xyra.now" },
  { id: "ghostsig", nombre: "GHOSTSIG", sitio: "https://ghostsig.dev" },
  { id: "joey", nombre: "Joey", sitio: "https://joeywallet.xyz" },
  { id: "crossmark", nombre: "Crossmark", sitio: "https://crossmark.io" },
  { id: "otsu", nombre: "Otsu", sitio: "https://github.com/RomThpt/otsu-wallet" },
  { id: "metamask", nombre: "MetaMask", sitio: "https://metamask.io" },
];
