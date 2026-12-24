"use client";
import { useEffect, useState } from "react";
import { extracto, type PaginaDeComentarios } from "@/lib/comentarios";
import { forumApi } from "@/lib/forumApi";
import { vocesPorCandidato, type Defensa, type Voces } from "@/lib/voces";
import { Cara, useNombre } from "./Identidad";
import { Enlace, useIdioma, useTextos } from "./Idioma";

// Las voces junto a cada candidato (docs/MOMENTO_DEL_FAN.md, punto 20): las
// caras de quienes hablan por él en los comentarios del ranking y lo último
// que dijeron. Salen de lo que cada quien publicó con su apodo, nunca de sus
// votos (lib/voces.ts): el voto oculto sigue oculto.

/** Se avisa aquí cuando alguien deja una frase nueva, para volver a leer las voces. */
export const VOZ_NUEVA = "vr-voz-nueva";
const A_LEER = 20;

/** Las voces de un ranking. Sin servidor de foro, o si falla, no hay ninguna. */
export function useVoces(community: string, ranking: string, activo: boolean): Record<string, Voces> {
  const idioma = useIdioma();
  const [voces, setVoces] = useState<Record<string, Voces>>({});
  useEffect(() => {
    if (!activo) return;
    let vivo = true;
    const leer = () => {
      forumApi<PaginaDeComentarios>(`rankings/${encodeURIComponent(community)}/${encodeURIComponent(ranking)}/comments?limit=${A_LEER}&lang=${idioma}`)
        .then((p) => { if (vivo) setVoces(p.hidden ? {} : vocesPorCandidato(p.comments)); })
        .catch(() => undefined);
    };
    leer();
    window.addEventListener(VOZ_NUEVA, leer);
    return () => { vivo = false; window.removeEventListener(VOZ_NUEVA, leer); };
  }, [community, ranking, activo, idioma]);
  return voces;
}

/** Las caras y la última frase de quienes hablan por un candidato. Lleva al comentario. */
export function VocesDe({ voces, nombre }: { voces: Voces | undefined; nombre: string }) {
  const t = useTextos().voces;
  if (!voces) return null;
  const cita = extracto(voces.ultimo.body, 64);
  const resto = voces.personas - voces.caras.length;
  return (
    <a className="voces" href={`#comment-${voces.ultimo.id}`} aria-label={`${t.etiqueta(voces.personas, nombre)}: ${cita}`}>
      <span className="voces-caras" aria-hidden="true">
        {voces.caras.map((a) => <Cara key={a} address={a} size={24} />)}
        {resto > 0 && <span className="voces-mas">{t.mas(resto)}</span>}
      </span>
      <span className="voces-frase" aria-hidden="true" lang={voces.ultimo.lang}>{cita}</span>
    </a>
  );
}

/** La mejor defensa de cada candidato de un ranking. Con un lector anterior no hay ninguna. */
export function useDefensas(community: string, ranking: string, activo: boolean): Record<string, Defensa> {
  const [defensas, setDefensas] = useState<Record<string, Defensa>>({});
  useEffect(() => {
    if (!activo) return;
    let vivo = true;
    forumApi<{ defenses: Defensa[] }>(`rankings/${encodeURIComponent(community)}/${encodeURIComponent(ranking)}/defenses`)
      .then(({ defenses }) => { if (vivo) setDefensas(Object.fromEntries(defenses.map((d) => [d.candidate, d]))); })
      .catch(() => undefined);
    return () => { vivo = false; };
  }, [community, ranking, activo]);
  return defensas;
}

/** El mensaje que más gente apoyó entre los que defienden a un candidato
 * (docs/FORO_Y_CICLO.md, sección 13). Va en lugar de sus voces y lleva a él. */
export function MejorDefensa({ defensa: d, pagina }: {
  defensa: Defensa;
  /** La página del ranking, sin idioma delante, cuando se enseña fuera de ella. */
  pagina?: string;
}) {
  const t = useTextos().voces;
  const nombre = useNombre(d.author);
  const dentro = (
    <>
      <span className="defensa-tag">{t.defensa}</span>{" "}
      <q lang={d.lang}>{extracto(d.excerpt, 120)}</q>{" "}
      <span className="defensa-pie"><Cara address={d.author} size={20} /> <span>{nombre}</span> <span>{t.apoyos(d.support)}</span></span>
    </>
  );
  if (d.kind === "comments" && pagina) return <Enlace className="defensa" href={`${pagina}#comment-${d.id}`}>{dentro}</Enlace>;
  return d.kind === "comments"
    ? <a className="defensa" href={`#comment-${d.id}`}>{dentro}</a>
    : <Enlace className="defensa" href={`/forum/thread/${d.thread_id}#m${d.id}`}>{dentro}</Enlace>;
}
