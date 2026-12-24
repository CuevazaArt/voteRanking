import type { Carrera, Rivalidad } from "@/lib/rivalidad";
import type { Textos } from "@/lib/i18n/es";
import Rico from "./Rico";

type T = Textos["permanencia"]["rivalidad"];

// La rivalidad en palabras (lib/rivalidad.ts): cómo va un candidato frente al
// que tiene enfrente. Los textos llegan de quien la usa, así sirve igual en
// las páginas del servidor y en los componentes del navegador.

/** La frase completa: "Gandalf está a 3 votos de alcanzar a Merlín, que va en el 1º lugar." */
export function FraseDeRivalidad({ de, nombre, nombreDe, t }: {
  de: Rivalidad; nombre: string; nombreDe: (slug: string) => string; t: T;
}) {
  const yo = <strong>{nombre}</strong>;
  if (de.tipo === "lider" && de.varios) return <Rico frase={t.liderDeTodos(de.ventaja)} con={{ nombre: yo }} />;
  if (de.tipo === "lider") return <Rico frase={t.lider(de.ventaja)} con={{ nombre: yo, rival: nombreDe(de.rival) }} />;
  if (de.tipo === "empate") {
    return <Rico frase={t.empate(de.lugar, de.con.length)} con={{ nombre: yo, rival: nombreDe(de.con[0] ?? "") }} />;
  }
  return <Rico frase={t.persigue(de.faltan, de.lugar)} con={{ nombre: yo, rival: nombreDe(de.rival) }} />;
}

/** La versión corta, para la fila de la tabla: "A 3 votos del 1º lugar". */
export function rivalidadCorta(de: Rivalidad, t: T): string {
  if (de.tipo === "lider") return t.fila.lider(de.ventaja);
  if (de.tipo === "empate") return t.fila.empate;
  return t.fila.persigue(de.faltan, de.lugar);
}

/** La carrera más cerrada de la tabla, en una frase. */
export function FraseDeCarrera({ de, nombreDe, t }: { de: Carrera; nombreDe: (slug: string) => string; t: T }) {
  if (de.tipo === "empate") {
    return (
      <Rico
        frase={t.carreraEmpate(de.lugar)}
        con={{ a: <strong>{nombreDe(de.a)}</strong>, b: <strong>{nombreDe(de.b)}</strong> }}
      />
    );
  }
  if (de.cuantos) {
    return <Rico frase={t.carreraDeVarios(de.cuantos, de.faltan, de.lugar)} con={{ lider: <strong>{nombreDe(de.lider)}</strong> }} />;
  }
  return (
    <Rico
      frase={t.carrera(de.faltan, de.lugar)}
      con={{ persigue: <strong>{nombreDe(de.persigue)}</strong>, lider: <strong>{nombreDe(de.lider)}</strong> }}
    />
  );
}
