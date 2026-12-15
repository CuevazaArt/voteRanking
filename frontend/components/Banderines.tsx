import { PAPELES } from "@/lib/verbena";

const CUANTOS = 16;
// Dos banderas de papel picado que se alternan: una con rombo y otra con flor.
const ROMBO =
  "M0 0H56V52a7 7 0 0 1-14 0a7 7 0 0 1-14 0a7 7 0 0 1-14 0a7 7 0 0 1-14 0zM28 12l11 13-11 13-11-13z"
  + "M12 9a3 3 0 1 0-6 0a3 3 0 1 0 6 0zM50 9a3 3 0 1 0-6 0a3 3 0 1 0 6 0zM12 42a3 3 0 1 0-6 0a3 3 0 1 0 6 0zM50 42a3 3 0 1 0-6 0a3 3 0 1 0 6 0z";
const FLOR =
  "M0 0H56V52a7 7 0 0 1-14 0a7 7 0 0 1-14 0a7 7 0 0 1-14 0a7 7 0 0 1-14 0zM33 25a5 5 0 1 0-10 0a5 5 0 1 0 10 0z"
  + "M32 13a4 4 0 1 0-8 0a4 4 0 1 0 8 0zM32 37a4 4 0 1 0-8 0a4 4 0 1 0 8 0zM20 25a4 4 0 1 0-8 0a4 4 0 1 0 8 0zM44 25a4 4 0 1 0-8 0a4 4 0 1 0 8 0z"
  + "M11 8l3 3-3 3-3-3zM45 8l3 3-3 3-3-3zM11 39l3 3-3 3-3-3zM45 39l3 3-3 3-3-3z";

// La hilera de banderines de la portada. Solo adorna: no dice nada que no
// esté escrito en otra parte, por eso queda oculta para lectores de pantalla.
export default function Banderines() {
  return (
    <div className="banderines" aria-hidden="true">
      {Array.from({ length: CUANTOS }, (_, i) => (
        <svg key={i} viewBox="0 0 56 60" width={56} height={60} focusable="false">
          <path fill={PAPELES[i % 5]} fillRule="evenodd" d={i % 2 ? FLOR : ROMBO} />
        </svg>
      ))}
    </div>
  );
}
