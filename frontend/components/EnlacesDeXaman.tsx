"use client";
import { FUERA } from "@/lib/explorador";
import EnlaceAfuera from "./EnlaceAfuera";
import { useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

/**
 * Para quien todavía no tiene Xaman: dónde conseguirla y cómo crear la cuenta,
 * al lado de cada botón de conectar. Con la wallet de práctica no hace falta
 * Xaman, así que no sale. Hoy solo se conecta Xaman: aquí no se anuncian otras.
 */
export default function EnlacesDeXaman() {
  const t = useTextos().wallet.xaman;
  const { connector } = useWallet();
  if (connector.practice) return null;
  return (
    <div className="xaman-enlaces">
      <ul>
        <li><EnlaceAfuera href={FUERA.xaman}>{t.obtener}</EnlaceAfuera></li>
        <li><EnlaceAfuera href={FUERA.cuentaDeXaman}>{t.cuenta}</EnlaceAfuera></li>
      </ul>
      <p className="note">{t.nota}</p>
    </div>
  );
}
