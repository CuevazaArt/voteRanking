"use client";
import { FUERA } from "@/lib/explorador";
import { useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

/**
 * Para quien todavía no tiene Xaman: dónde conseguirla y cómo crear la cuenta,
 * al lado de cada botón de conectar. Con la wallet de práctica no hace falta
 * Xaman, así que no sale. Hoy solo se conecta Xaman: aquí no se anuncian otras.
 */
export default function EnlacesDeXaman() {
  const todos = useTextos();
  const t = todos.wallet.xaman;
  const { connector } = useWallet();
  if (connector.practice) return null;
  const pestana = <span className="sr-only"> ({todos.compartir.nuevaPestana})</span>;
  return (
    <div className="xaman-enlaces">
      <ul>
        <li><a href={FUERA.xaman} target="_blank" rel="noopener noreferrer">{t.obtener}{pestana}</a></li>
        <li><a href={FUERA.cuentaDeXaman} target="_blank" rel="noopener noreferrer">{t.cuenta}{pestana}</a></li>
      </ul>
      <p className="note">{t.nota}</p>
    </div>
  );
}
