import { Fragment, type ReactNode } from "react";
import { partes } from "@/lib/i18n/rico";

type Pieza = ReactNode | ((texto: string) => ReactNode);

// Una frase del diccionario con piezas dentro (lib/i18n/rico.ts): en cada
// {marca} va la pieza que le toca. Así cada idioma ordena la frase a su manera.
export default function Rico({ frase, con }: { frase: string; con: Record<string, Pieza> }) {
  return (
    <>
      {partes(frase).map((p, i) => {
        if (!("clave" in p)) return <Fragment key={i}>{p.texto}</Fragment>;
        const pieza = con[p.clave];
        return <Fragment key={i}>{typeof pieza === "function" ? pieza(p.texto ?? "") : pieza}</Fragment>;
      })}
    </>
  );
}
