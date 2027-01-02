// El logo de Xaman, que va con el sitio entero (docs/INDICATIVOS.md, "Wallets"). Los de las demás
// viven con ellas (lib/wallets/otras/logos.ts): aquí no se nombra ninguna otra.

/** Un logo que la propia wallet publica. */
export type LogoPublicado = {
  /** Ruta dentro de `public/`. */
  archivo: string;
  /** Huella SHA-256 del archivo que se sirve: la prueba avisa si alguien lo cambia. */
  sha256: string;
  /** Huella del archivo que publica la wallet, si el nuestro es el mismo dibujo en chico. */
  original?: string;
};

/** "Xumm-Xaman-Icon.png" de github.com/XRPL-Labs/Xaman-Branding (commit f6f8c58), leído el 2 de enero de
 * 2027. El suyo mide 512 px y pesa 126 KB; el nuestro es el mismo a 96 px, sin otro cambio. */
export const LOGO_XAMAN: LogoPublicado = {
  archivo: "/brands/wallets/xaman.png",
  sha256: "aa2683a44153abc27b95f8234e7780ae7efa045cba0948318a10ae0d913f62e6",
  original: "e97dea1468f9793c02ff5e39d4e23536fd883f359fc01aa77966a239af693dbb",
};

/** Lo que usa components/LogoDeWallet.tsx: de dónde sale la imagen, si la hay. */
export const logoDeXaman = (): string => LOGO_XAMAN.archivo;
