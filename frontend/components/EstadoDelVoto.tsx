"use client";
import type { CSSProperties } from "react";
import { rutaParaDefender } from "@/lib/siguiente";
import { estadoDelVoto, waitText, type WalletStatus } from "@/lib/vote";
import { Enlace, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import Rico from "./Rico";
import { useYaDefendio } from "./Voces";

// Cómo va el voto de esta persona en este tema, arriba de los botones de la
// hoja (docs/PERMANENCIA.md, "Tu voto en la hoja"). Antes la hoja abría con el
// precio de un Empujón y dejaba al final, en letra chica, que el voto ya estaba
// con otro candidato: parecía que se cobraba de más.
export default function EstadoDelVoto({ status, topic, candidate, nombre, nombreDe, now, color, alSalir }: {
  status: WalletStatus; topic: string; candidate: string; nombre: string;
  nombreDe(slug: string): string; now: number; color?: string;
  /** Al irse a la Sala del jurado, la hoja se cierra. */
  alSalir(): void;
}) {
  const todos = useTextos();
  const t = todos.voto.hoja.estado;
  const e = estadoDelVoto(status, candidate, now);
  // A quien ya dijo por qué, aquí tampoco se le vuelve a pedir.
  const yaLoDijo = useYaDefendio(e.usado && e.aqui ? topic : null, candidate);
  if (!e.usado) {
    return (
      <section className="mi-voto" aria-labelledby="mi-voto">
        <h3 id="mi-voto">{t.titulo}</h3>
        <p>{t.sinUsar}</p>
      </section>
    );
  }
  return (
    <section className="mi-voto" aria-labelledby="mi-voto" style={{ "--accent": color } as CSSProperties}>
      <h3 id="mi-voto">{t.titulo}</h3>
      <div className="mi-voto-dato">
        <PostuladoImagen slug={e.con} size={48} />
        <p>
          <Rico frase={t.usado} con={{ nombre: <strong>{nombreDe(e.con)}</strong> }} />{" "}
          {t.mover(e.espera <= 0, waitText(e.espera, todos.tiempo))}
          {e.empujones > 0 && <> {t.empujones(e.empujones, e.tope)}</>}
        </p>
      </div>
      {e.aqui && yaLoDijo === false && (
        <p className="note">
          <Rico frase={t.defender(nombre)} con={{
            enlace: (texto) => <Enlace href={rutaParaDefender(topic, candidate)} onClick={alSalir}>{texto}</Enlace>,
          }} />
        </p>
      )}
    </section>
  );
}
