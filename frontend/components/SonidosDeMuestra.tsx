"use client";
import { celebrate, celebrateFarewell, celebrateSupport } from "@/lib/celebrate";
import {
  audition, countdownNotes, cueNotes, familyNotes, fanfareNotes, farewellNotes, thanksNotes, type Note,
} from "@/lib/sound";
import type { Textos } from "@/lib/i18n/es";
import { useTextos } from "./Idioma";

type Clave = keyof Textos["identidad"]["sonidos"]["nombres"];

const SONIDOS: { clave: Clave; notas: () => Note[] }[] = [
  { clave: "tocar", notas: () => cueNotes("tap") },
  { clave: "cambiar", notas: () => cueNotes("switch") },
  { clave: "chico", notas: () => familyNotes("chico") },
  { clave: "toca", notas: () => familyNotes("toca") },
  { clave: "firmado", notas: () => familyNotes("camino") },
  { clave: "sigue", notas: () => familyNotes("sigue") },
  { clave: "confirmado", notas: () => familyNotes("exito") },
  { clave: "masPeso", notas: () => fanfareNotes(4) },
  { clave: "muchoPeso", notas: () => fanfareNotes(6) },
  { clave: "vuelta", notas: () => familyNotes("vuelta") },
  { clave: "fallo", notas: () => familyNotes("fallo") },
  { clave: "error", notas: () => familyNotes("error") },
  { clave: "cuentaAtras", notas: () => countdownNotes() },
  { clave: "ultimoPaso", notas: () => countdownNotes(true) },
  { clave: "despedida", notas: farewellNotes },
  { clave: "gracias", notas: () => thanksNotes(2) },
];

// Cada sonido de la identidad con su botón. Suenan aunque el sonido del
// sitio esté apagado: aquí cada uno suena porque alguien lo pidió.
export default function SonidosDeMuestra() {
  const t = useTextos().identidad.sonidos;
  return (
    <>
      <ul className="id-sonidos">
        {SONIDOS.map((s) => (
          <li key={s.clave}>
            <button type="button" className="secondary" onClick={() => audition(s.notas())}>{t.nombres[s.clave]}</button>
          </li>
        ))}
      </ul>
      <p className="vote">
        <button type="button" onClick={() => celebrate(5)}>{t.fiesta}</button>
        <button type="button" className="secondary" onClick={() => celebrateFarewell()}>{t.despedida}</button>
        <button type="button" className="secondary" onClick={() => celebrateSupport(3)}>{t.gracias}</button>
      </p>
    </>
  );
}
