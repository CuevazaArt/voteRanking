"use client";
import { useState } from "react";
import { useTextos } from "./Idioma";

/** Una dirección de XRPL entera, con su botón para copiarla. */
export default function Direccion({ de }: { de: string }) {
  const t = useTextos().cuenta.direccion;
  const [copiada, setCopiada] = useState<"" | "si" | "no">("");

  async function copiar() {
    try {
      await navigator.clipboard.writeText(de);
      setCopiada("si");
    } catch {
      setCopiada("no"); // la dirección está a la vista: se puede seleccionar a mano
    }
  }

  return (
    <>
      <p className="account-address"><code>{de}</code></p>
      <p className="account-copy">
        <button type="button" className="secondary" onClick={() => void copiar()}>{t.copiar}</button>
        <span role="status">{copiada === "si" ? t.copiada : copiada === "no" ? t.sinCopiar : ""}</span>
      </p>
    </>
  );
}
