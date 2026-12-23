import { Fragment } from "react";
import { conGuion, frases } from "@/lib/frases";

/** Un texto grande que cambia de renglón entre frases, no a la mitad de una. */
export default function Frases({ texto }: { texto: string }) {
  return frases(texto).map(({ frase, espacio }) => (
    <Fragment key={frase}><span className="frase">{frase}</span>{espacio}</Fragment>
  ));
}

/** Un texto corrido que no parte sus palabras cortas con guion ("on-chain") al cambiar de renglón. */
export function SinPartir({ texto }: { texto: string }) {
  return conGuion(texto).map(({ trozo, entera }, i) => (
    entera ? <span key={i} className="entera">{trozo}</span> : <Fragment key={i}>{trozo}</Fragment>
  ));
}
