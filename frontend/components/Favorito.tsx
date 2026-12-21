"use client";
import type { CSSProperties } from "react";
import { useTextos } from "@/components/Idioma";
import PostuladoImagen from "@/components/PostuladoImagen";
import Rico from "@/components/Rico";
import { displayName } from "@/lib/explorer";
import type { Candidato, Post } from "@/lib/forum";
import { colorEn, coloresDeRanking } from "@/lib/palette";
import { bandos } from "@/lib/reacciones";

// El favorito que defiende cada mensaje (docs/FORO_Y_CICLO.md, sección 10). Lo
// elige quien escribe y puede quedar vacío; nunca sale de sus votos, para no
// romper el voto oculto. El color y el dibujo son del favorito, no de la persona.

/** El mismo color que lleva en la página de su ranking (vienen en ese orden). */
export const colorDelFavorito = (slug: string, candidatos: readonly Candidato[]) =>
  colorEn(coloresDeRanking(candidatos.map((c) => c.candidate)), slug);

const nombre = (slug: string, candidatos: readonly Candidato[]) =>
  displayName(candidatos.find((c) => c.candidate === slug) ?? { candidate: slug });

export function ElegirFavorito({ id, candidatos, valor, onCambio }: {
  id: string; candidatos: readonly Candidato[]; valor: string; onCambio: (slug: string) => void;
}) {
  const t = useTextos().foro.favorito;
  const localidad = useTextos().localidad;
  const elegibles = candidatos.filter((c) => !c.retired)
    .sort((a, b) => displayName(a).localeCompare(displayName(b), localidad));
  if (!elegibles.length) return null;
  return (
    <div className="pick-favorite">
      <label htmlFor={id}>{t.campo}</label>
      <span className="pick-favorite-row">
        {valor && <PostuladoImagen slug={valor} size={44} />}
        <select id={id} value={valor} aria-describedby={`${id}-nota`} onChange={(e) => onCambio(e.target.value)}>
          <option value="">{t.ninguno}</option>
          {elegibles.map((c) => <option key={c.candidate} value={c.candidate}>{displayName(c)}</option>)}
        </select>
      </span>
      <p id={`${id}-nota`} className="note">{t.nota}</p>
    </div>
  );
}

/** "Defiende a Saturno", con su dibujo y su color. */
export function Defiende({ post, candidatos }: { post: Pick<Post, "backs">; candidatos: readonly Candidato[] }) {
  const t = useTextos().foro.favorito;
  if (!post.backs) return null;
  return (
    <span className="backs" style={{ "--accent": colorDelFavorito(post.backs, candidatos) } as CSSProperties}>
      <PostuladoImagen slug={post.backs} size={26} />
      <span><Rico frase={t.defiende} con={{ quien: <strong>{nombre(post.backs, candidatos)}</strong> }} /></span>
    </span>
  );
}

/** A quién se defiende en el hilo, de un vistazo. */
export function Bandos({ posts, candidatos }: { posts: readonly Post[]; candidatos: readonly Candidato[] }) {
  const t = useTextos().foro.favorito;
  const lista = bandos(posts, candidatos);
  if (!lista.length) return null;
  return (
    <section className="sides" aria-labelledby="bandos">
      <h2 id="bandos">{t.bandos}</h2>
      <ul>
        {lista.map(({ candidato, personas }) => (
          <li key={candidato.candidate} className="backs" style={{ "--accent": colorDelFavorito(candidato.candidate, candidatos) } as CSSProperties}>
            <PostuladoImagen slug={candidato.candidate} size={36} />
            <span>{t.bando(displayName(candidato), personas)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
