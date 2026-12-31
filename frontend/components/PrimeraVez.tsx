"use client";
import dynamic from "next/dynamic";
import { useEffect, useId, useState, type RefObject } from "react";
import { yaSeConecto } from "@/lib/cuenta";
import { useTextos } from "./Idioma";
import { useAlAcercarse, useWallet } from "./WalletProvider";

const OtraWallet = dynamic(() => import("./OtraWallet"), { ssr: false });

/**
 * Antes de votar sin haber entrado: ¿ya votaste aquí? (docs/CUENTA.md, sección 2). Quien llega
 * por primera vez vota y conecta con una sola firma. Quien ya votó conecta primero: así ve su
 * voto antes de pagar otro, y no se le pregunta otra vez su edad. Decisión del 30 de diciembre
 * de 2026. Si aquí ya se conectó una wallet, "ya voté" va primero. Donde se ofrecen otras
 * wallets (docs/OTHER_WALLETS.md), al final va el enlace para elegirlas.
 */
export default function PrimeraVez({ votarAsi, alVotar, alConectar, alElegirOtra }: {
  votarAsi: RefObject<HTMLButtonElement | null>; alVotar(): void; alConectar(): void; alElegirOtra(): void;
}) {
  const { busy, hayOtras } = useWallet();
  const { voto } = useTextos();
  const t = voto.hoja.unaFirma;
  const acercarse = useAlAcercarse();
  const id = useId();
  const [vuelve, setVuelve] = useState(false);
  useEffect(() => setVuelve(yaSeConecto()), []);

  const primera = (
    <li key="primera">
      <button ref={votarAsi} type="button" className={vuelve ? "secondary" : undefined} disabled={busy}
              aria-describedby={`${id}-primera`} onClick={alVotar}>{t.votar}</button>
      <p id={`${id}-primera`} className="note">{t.que}</p>
    </li>
  );
  const ya = (
    <li key="ya">
      <button type="button" className={vuelve ? undefined : "secondary"} disabled={busy}
              aria-describedby={`${id}-ya`} onClick={alConectar} {...acercarse}>
        {busy ? voto.hoja.conectar.conectando : t.yaTengo}
      </button>
      <p id={`${id}-ya`} className="note">{t.yaTengoNota}</p>
    </li>
  );
  return (
    <section className="primera-vez" aria-labelledby={`${id}-pregunta`}>
      <h3 id={`${id}-pregunta`}>{t.pregunta}</h3>
      {vuelve && <p className="note">{t.yaConecto}</p>}
      <ul className="choices">{vuelve ? [ya, primera] : [primera, ya]}</ul>
      {hayOtras && <OtraWallet alElegir={alElegirOtra} apagado={busy} />}
    </section>
  );
}
