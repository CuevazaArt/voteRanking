import type { CSSProperties } from "react";
import { pretty } from "@/lib/explorer";
import { cimaDe } from "@/lib/frente";
import type { Textos } from "@/lib/i18n/es";
import { colorFor } from "@/lib/palette";
import { rutaDelTema } from "@/lib/rutas";
import type { TodosLosCandidatos } from "@/lib/types";
import { Enlace } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";

export type TemaAlFrente = {
  topic: string; title?: string; titleLang?: string;
  /** Sus candidatos con los votos de hoy. null: el lector no los dio, y no se dice nada de votos. */
  candidatos: TodosLosCandidatos["topics"][number]["candidates"] | null;
};

/** Cuántas caras se asoman en cada tarjeta. */
const CARAS = 4;

// Los temas que van al frente de la portada (lib/frente.ts): cada uno con sus
// candidatos a la vista y cómo va, con los votos de hoy.
export default function AlFrente({ temas, cuantosMas, t }: { temas: TemaAlFrente[]; cuantosMas: number; t: Textos }) {
  const f = t.portada.frente;
  if (!temas.length) return null;
  const comoVa = (filas: NonNullable<TemaAlFrente["candidatos"]>) => {
    const { votos, quienes } = cimaDe(filas);
    if (!quienes.length) return f.nadie;
    return quienes.length === 1 ? f.va(quienes[0].nombre, votos) : f.empate(quienes.length, votos);
  };
  return (
    <section id="topics" className="al-frente" aria-labelledby="frente-titulo">
      <h2 id="frente-titulo">{f.titulo}</h2>
      <p className="summary">{f.resumen(temas.length)}</p>
      <ul>
        {temas.map((tema) => (
          <li key={tema.topic} style={{ "--accent": colorFor(tema.topic) } as CSSProperties}>
            <Enlace href={rutaDelTema(tema.topic)}>
              {tema.candidatos && (
                <span className="frente-caras" aria-hidden="true">
                  {tema.candidatos.slice(0, CARAS).map((c) => <PostuladoImagen key={c.candidate} slug={c.candidate} size={44} />)}
                  {tema.candidatos.length > CARAS && <span>+{t.comun.numero(tema.candidatos.length - CARAS)}</span>}
                </span>
              )}
              <strong lang={tema.titleLang}>{tema.title ?? pretty(tema.topic)}</strong>
              {tema.candidatos && <span className="frente-va">{comoVa(tema.candidatos)}</span>}
            </Enlace>
          </li>
        ))}
      </ul>
      {cuantosMas > 0 && <p><a href="#more-topics" className="button-link secondary">{f.resto(cuantosMas)}</a></p>}
    </section>
  );
}
