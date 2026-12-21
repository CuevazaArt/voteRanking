import { Fragment } from "react";
import { frases } from "@/lib/frases";

/** Un texto grande que cambia de renglón entre frases, no a la mitad de una. */
export default function Frases({ texto }: { texto: string }) {
  return frases(texto).map(({ frase, espacio }) => (
    <Fragment key={frase}><span className="frase">{frase}</span>{espacio}</Fragment>
  ));
}
