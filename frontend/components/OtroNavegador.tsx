"use client";
import { useEffect, useState } from "react";
import { llegaDeOtroNavegador } from "@/lib/wallets/otroNavegador";
import { useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

/**
 * Xaman abrió la página en un navegador que no es donde se pidió la firma. Se dice arriba,
 * antes de que la persona crea que no contó y vuelva a votar. Quien también tiene aquí su
 * sesión no necesita el aviso. Decisión del 30 de diciembre de 2026.
 */
export default function OtroNavegador() {
  const { ready, address, busy } = useWallet();
  const t = useTextos().wallet.otroNavegador;
  const [ajeno, setAjeno] = useState(false);
  useEffect(() => { if (llegaDeOtroNavegador()) setAjeno(true); }, []);
  return (
    <div role="status">
      {ajeno && ready && !address && !busy && (
        <div className="otro-navegador">
          <p><strong>{t.titulo}</strong></p>
          <p>{t.que}</p>
          <p className="note">{t.consejo}</p>
          <button type="button" className="secondary" onClick={() => setAjeno(false)}>{t.cerrar}</button>
        </div>
      )}
    </div>
  );
}
