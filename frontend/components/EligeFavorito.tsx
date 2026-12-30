"use client";
import { abrirHoja } from "@/lib/hojaDeLaBarra";
import { rutaDelVotoPreparado } from "@/lib/rutas";
import { cue } from "@/lib/sound";
import { faltaParaMover, waitText, type WalletStatus } from "@/lib/vote";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import Rico from "./Rico";

// La tira de candidatos del teatro (docs/PORTADA.md, sección 0): lo primero que
// se puede tocar en la portada. Cada uno abre la hoja de votar con él ya
// elegido, sin salir de la página. Sin JavaScript, o antes de que cargue, es un
// enlace a la página del tema con el voto preparado. No firma ni manda nada.
//
// Van por nombre y no por votos: así no adelantan quién va ganando ni le dan
// ventaja a quien ya va arriba.
//
// A quien ya votó en este tema no se le invita a votar otra vez: se le dice con
// quién está su voto (30 de diciembre de 2026). `estado` llega después de la
// página, y solo a su dueño; sin sesión o sin saberlo, sale la invitación.
export default function EligeFavorito({ topic, candidatos, estado }: {
  topic: string; candidatos: readonly { id: string; nombre: string }[]; estado: WalletStatus | null;
}) {
  const todos = useTextos();
  const t = todos.teatro;
  const idioma = useIdioma();
  const orden = [...candidatos].sort((a, b) => a.nombre.localeCompare(b.nombre, idioma, { ignorePunctuation: true }));
  const voto = estado?.hidden ? null : estado?.free_vote;
  const suyo = voto && candidatos.find((c) => c.id === voto.candidate);
  const falta = voto ? faltaParaMover(voto, Date.now() / 1000) : 0;
  return (
    <div className="elige-favorito">
      <p className="elige-dice" id="elige-favorito">
        {suyo
          ? <Rico frase={todos.voto.mesa.gratisCon(falta === 0, waitText(falta, todos.tiempo))} con={{ nombre: <strong>{suyo.nombre}</strong> }} />
          : <><strong>{t.elige}</strong> <span>{t.eligeNota}</span></>}
      </p>
      <ul aria-labelledby="elige-favorito">
        {orden.map((c) => (
          <li key={c.id}>
            <Enlace href={rutaDelVotoPreparado(topic, c.id)} prefetch={false} aria-label={t.votarPor(c.nombre)} aria-haspopup="dialog"
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // en otra pestaña
                      e.preventDefault();
                      cue("tap");
                      abrirHoja({ cual: "voto", topic, candidate: c.id });
                    }}>
              <PostuladoImagen slug={c.id} size={40} />
              <span>{c.nombre}</span>
            </Enlace>
          </li>
        ))}
      </ul>
    </div>
  );
}
