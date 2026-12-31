"use client";
import { useEffect, useState } from "react";
import type { TextosDeWallets } from "@/lib/i18n/wallets/es";
import { textosDeWallets } from "@/lib/wallets/otras";
import { useIdioma } from "./Idioma";

/** El enlace que abre la ventana para elegir wallet desde la hoja del voto. Se descarga solo donde se ofrecen otras. */
export default function OtraWallet({ alElegir, apagado }: { alElegir(): void; apagado: boolean }) {
  const idioma = useIdioma();
  const [t, setT] = useState<TextosDeWallets | null>(null);
  useEffect(() => {
    let vivo = true;
    textosDeWallets(idioma).then((x) => { if (vivo) setT(x); }, () => {});
    return () => { vivo = false; };
  }, [idioma]);
  if (!t) return null;
  return <button type="button" className="link-button otra-wallet" disabled={apagado} onClick={alElegir}>{t.otras}</button>;
}
