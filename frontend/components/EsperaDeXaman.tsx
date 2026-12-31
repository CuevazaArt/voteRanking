"use client";
import { useEffect, useRef, type RefObject } from "react";
import { elBotonDelMenu, enfocarElPrimero } from "@/lib/foco";
import AbrirXaman from "./AbrirXaman";
import EscenaDelVoto from "./EscenaDelVoto";
import { useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

/**
 * Lo que va junto a cada botón de conectar mientras se espera a Xaman: en qué va,
 * a quién le toca y cómo salir. Está desde el primer momento, porque la respuesta puede no
 * llegar nunca a esta pestaña (docs/FIRMA_EN_XAMAN.md). `sinDibujo`: ya lo trae
 * quien lo pone, como la hoja del voto. `vuelve`: el botón que recibe el foco al cancelar,
 * cuando no es el primero de su grupo.
 *
 * Cuando la firma la pidió nuestro servidor, aquí va el botón que abre Xaman: en el
 * celular lo abre directo, sin pasar por ninguna página, igual que al firmar un voto.
 */
export default function EsperaDeXaman({ sinDibujo = false, vuelve }: { sinDibujo?: boolean; vuelve?: RefObject<HTMLElement | null> }) {
  const { busy, step, prompt, connector, otra, cancelConnect } = useWallet();
  const t = useTextos().wallet;
  const caja = useRef<HTMLSpanElement>(null);
  const enlace = useRef<HTMLAnchorElement>(null);
  const link = prompt?.link;
  // El foco va al botón que sigue: estaba en el de conectar, que ya no responde.
  useEffect(() => { if (link) enlace.current?.focus(); }, [link]);
  const estado = step === "wallet" ? "te_toca" : "conectando";
  // Con otra wallet la espera se ve en su propia ventana (docs/OTHER_WALLETS.md).
  if (!busy || connector.practice || otra) return null;
  const cancelar = () => {
    // Este botón desaparece: el foco pasa al de conectar, que vuelve a servir. En el celular
    // el de la cabecera se quedó en el menú cerrado, así que pasa al del menú.
    const aqui = caja.current;
    const conectar = vuelve?.current
      ?? [...((aqui?.closest(".wallet-slot") ?? aqui?.parentElement)?.querySelectorAll("button") ?? [])].find((b) => !aqui?.contains(b));
    cancelConnect();
    setTimeout(() => enfocarElPrimero(conectar, elBotonDelMenu()), 50);
  };
  return (
    <span className="xaman-espera" ref={caja}>
      {!sinDibujo && <EscenaDelVoto estado={estado} chica />}
      <span role="status" className="recorrido" data-estado={estado}>
        <span className={step === "wallet" ? "recorrido-texto" : "recorrido-texto sigue"}>{t.pasos[step ?? "preparando"]}</span>
        {step === "wallet" && <> {t.espera}</>}
      </span>
      {prompt && (
        <AbrirXaman enlace={enlace} link={prompt.link} texto={t.abrir} />
      )}
      <button type="button" className="secondary" onClick={cancelar}>{t.cancelar}</button>
      {prompt?.qr && (
        <span className="qr">
          <img src={prompt.qr} width={180} height={180} alt={t.qrAlt} />
          <span className="note">{t.qrPie}</span>
        </span>
      )}
    </span>
  );
}
