"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { leerEdad } from "@/lib/cuenta";
import { anotar } from "@/lib/fases";
import { useTextos } from "./Idioma";

/**
 * La edad de quien vota y conecta con una sola firma (docs/CUENTA.md, sección 6). Es la
 * misma pregunta neutral de Cuenta.tsx, pero va antes de abrir Xaman: después de firmar
 * el voto ya va en camino. La respuesta va al servidor y aquí no se guarda.
 */
export default function EdadParaVotar({ alContestar, alVolver }: { alContestar(anos: number): void; alVolver(): void }) {
  const todos = useTextos();
  const t = todos.cuenta.edad;
  const una = todos.voto.hoja.unaFirma;
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState("");
  const [problema, setProblema] = useState("");
  useEffect(() => { anotar("edad", "asked"); campo.current?.focus(); }, []);

  function contestar(e: FormEvent) {
    e.preventDefault();
    const edad = leerEdad(texto);
    if (!edad.ok) {
      setProblema(t.numero);
      campo.current?.focus();
      return;
    }
    anotar("edad", "answered");
    alContestar(edad.anos);
  }

  return (
    <form className="edad-para-votar" onSubmit={contestar} noValidate>
      <label htmlFor={`${id}-edad`}>{t.campo}</label>
      <input id={`${id}-edad`} ref={campo} className="age-field" type="text" inputMode="numeric" autoComplete="off" maxLength={3}
             value={texto} aria-describedby={`${id}-nota${problema ? ` ${id}-problema` : ""}`} aria-invalid={problema ? true : undefined}
             onChange={(e) => { setTexto(e.target.value); setProblema(""); }} />
      <p id={`${id}-nota`} className="note">{t.nota} {una.porQueAhora}</p>
      {problema && <p id={`${id}-problema`} className="sheet-error" role="alert">{problema}</p>}
      <div className="sheet-actions">
        <button type="submit">{t.seguir}</button>
        <button type="button" className="secondary" onClick={alVolver}>{una.volver}</button>
      </div>
    </form>
  );
}
