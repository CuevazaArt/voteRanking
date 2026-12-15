"use client";
import { celebrate, celebrateFarewell, celebrateSupport } from "@/lib/celebrate";
import {
  audition, countdownNotes, cueNotes, fanfareNotes, farewellNotes, signedNotes, thanksNotes, type Note,
} from "@/lib/sound";

const SONIDOS: { nombre: string; notas: () => Note[] }[] = [
  { nombre: "Tocar un botón", notas: () => cueNotes("tap") },
  { nombre: "Cambiar de vista", notas: () => cueNotes("switch") },
  { nombre: "Alguien sube de lugar", notas: () => cueNotes("rise") },
  { nombre: "Alguien baja de lugar", notas: () => cueNotes("fall") },
  { nombre: "Voto firmado", notas: signedNotes },
  { nombre: "Voto confirmado", notas: () => fanfareNotes(2) },
  { nombre: "Voto con más peso", notas: () => fanfareNotes(4) },
  { nombre: "Voto con mucho peso", notas: () => fanfareNotes(6) },
  { nombre: "Cuenta atrás", notas: () => countdownNotes() },
  { nombre: "Último paso de la cuenta", notas: () => countdownNotes(true) },
  { nombre: "Despedida de un ranking", notas: farewellNotes },
  { nombre: "Gracias por un apoyo", notas: () => thanksNotes(2) },
];

// Cada sonido de la identidad con su botón. Suenan aunque el sonido del
// sitio esté apagado: aquí cada uno suena porque alguien lo pidió.
export default function SonidosDeMuestra() {
  return (
    <>
      <ul className="id-sonidos">
        {SONIDOS.map((s) => (
          <li key={s.nombre}>
            <button type="button" className="secondary" onClick={() => audition(s.notas())}>{s.nombre}</button>
          </li>
        ))}
      </ul>
      <p className="vote">
        <button type="button" onClick={() => celebrate(5)}>Ver la fiesta completa</button>
        <button type="button" className="secondary" onClick={() => celebrateFarewell()}>Ver la despedida</button>
        <button type="button" className="secondary" onClick={() => celebrateSupport(3)}>Ver las gracias por un apoyo</button>
      </p>
    </>
  );
}
