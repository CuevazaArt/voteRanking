"use client";
import { useRef } from "react";
import { useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

/**
 * Lo que va junto a cada botón de conectar mientras se espera a Xaman: qué hacer
 * y cómo salir. Está desde el primer momento, porque la respuesta puede no
 * llegar nunca a esta pestaña (docs/FIRMA_EN_XAMAN.md).
 */
export default function EsperaDeXaman() {
  const { busy, connector, cancelConnect } = useWallet();
  const t = useTextos().wallet;
  const caja = useRef<HTMLSpanElement>(null);
  if (!busy || connector.practice) return null;
  const cancelar = () => {
    // Este botón desaparece: el foco pasa al de conectar, que vuelve a servir.
    const conectar = (caja.current?.closest(".wallet-slot") ?? caja.current?.parentElement)?.querySelector("button");
    cancelConnect();
    setTimeout(() => conectar?.focus(), 50);
  };
  return (
    <span className="xaman-espera" ref={caja}>
      <span role="status">{t.espera}</span>
      <button type="button" className="secondary" onClick={cancelar}>{t.cancelar}</button>
    </span>
  );
}
