"use client";
import { useId, useState, type ReactNode } from "react";
import { useDecir } from "./Idioma";

/** Un interruptor de la cuenta (docs/CUENTA.md): guarda al tocarlo y dice qué pasó. */
export default function Interruptor({ titulo, que, prendido, impedido, guardar, fallo, callado }: {
  titulo: string; que: ReactNode; prendido: boolean;
  /** Por qué no se puede tocar ahora. */
  impedido?: string;
  /** Guarda y devuelve lo que se le dice a la persona. */
  guardar(on: boolean): Promise<string>;
  fallo: string;
  /** No suena al tocarlo: el del sonido contesta él mismo, y al apagarlo no debe oírse nada. */
  callado?: boolean;
}) {
  const decir = useDecir();
  const id = useId();
  const [ocupado, setOcupado] = useState(false);
  const [nota, setNota] = useState("");
  const [problema, setProblema] = useState("");

  async function cambiar() {
    if (ocupado) return;
    setNota(""); setProblema("");
    if (impedido) return setNota(impedido);
    setOcupado(true);
    try {
      setNota(await guardar(!prendido));
    } catch (err) {
      setProblema(decir(err, fallo));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="account-switch">
      <button type="button" role="switch" className="switch" aria-checked={prendido} aria-describedby={`${id}-que`}
              aria-disabled={ocupado || Boolean(impedido) || undefined} data-sin-sonido={callado || undefined} onClick={() => void cambiar()}>
        <span>{titulo}</span>
        <span className="switch-track" aria-hidden="true"><span /></span>
      </button>
      <p id={`${id}-que`} className="note">{que}</p>
      <p role="status" className="account-note">{nota}</p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </div>
  );
}
