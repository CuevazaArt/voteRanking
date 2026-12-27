"use client";
import { abrirHoja } from "@/lib/hojaDeLaBarra";
import { rutaDelVotoPreparado } from "@/lib/rutas";
import { cue } from "@/lib/sound";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";

// La tira de candidatos del teatro (docs/PORTADA.md, sección 0): lo primero que
// se puede tocar en la portada. Cada uno abre la hoja de votar con él ya
// elegido, sin salir de la página. Sin JavaScript, o antes de que cargue, es un
// enlace a la página del tema con el voto preparado. No firma ni manda nada.
//
// Van por nombre y no por votos: así no adelantan quién va ganando ni le dan
// ventaja a quien ya va arriba.
export default function EligeFavorito({ topic, candidatos }: { topic: string; candidatos: readonly { id: string; nombre: string }[] }) {
  const t = useTextos().teatro;
  const idioma = useIdioma();
  const orden = [...candidatos].sort((a, b) => a.nombre.localeCompare(b.nombre, idioma, { ignorePunctuation: true }));
  return (
    <div className="elige-favorito">
      <p className="elige-dice" id="elige-favorito"><strong>{t.elige}</strong> <span>{t.eligeNota}</span></p>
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
