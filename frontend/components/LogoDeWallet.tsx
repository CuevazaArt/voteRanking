"use client";
import { useEffect, useState, type ReactNode } from "react";

/** Una extensión puede presentarse un momento después de que cargue la página. */
const MIRAR = { cada: 500, veces: 8 };

/**
 * El logo de una wallet, tal cual lo publica o lo entrega ella (docs/INDICATIVOS.md, "Wallets"). Siempre
 * va junto a su nombre escrito, así que a quien usa lector de pantalla no se le repite. `de` dice de dónde
 * sale; si no hay, o la imagen no carga, queda lo que venga dentro (`children`).
 */
export default function LogoDeWallet({ de, tam = 40, children = null }: { de?: () => string | undefined; tam?: number; children?: ReactNode }) {
  const [src, setSrc] = useState<string | undefined>(undefined);
  const [rota, setRota] = useState(false);
  useEffect(() => {
    setRota(false);
    let quedan = MIRAR.veces;
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const mira = () => {
      const hay = de?.();
      setSrc(hay);
      if (!hay && de && quedan-- > 0) reloj = setTimeout(mira, MIRAR.cada);
    };
    mira();
    return () => clearTimeout(reloj);
  }, [de]);
  if (!src || rota) return children;
  // Solo como imagen: lo que entrega una extensión es un dato de fuera (lib/wallets/otras/icono.ts).
  return <img className="wallet-logo" src={src} width={tam} height={tam} alt="" onError={() => setRota(true)} />;
}
