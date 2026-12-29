"use client";
import { useEffect, useMemo, useState } from "react";
import { extracto, yaDefendio, type PaginaDeComentarios } from "@/lib/comentarios";
import { forumApi } from "@/lib/forumApi";
import { avanzarGuia, verGuia } from "@/lib/guiaDelVoto";
import { anotarToque, type Toque } from "@/lib/ultimo";
import { vocesPorCandidato, type Defensa, type Voces } from "@/lib/voces";
import { MarcaDeEscritura } from "./ComoSeEscribio";
import { Cara, useNombre } from "./Identidad";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";
import { rutaDelHilo } from "@/lib/rutas";

// Las voces junto a cada candidato (docs/MOMENTO_DEL_FAN.md, punto 20): las
// caras de quienes hablan por él en los comentarios del tema y lo último
// que dijeron. Salen de lo que cada quien publicó con su apodo, nunca de sus
// votos (lib/voces.ts): el voto oculto sigue oculto.

/** Se avisa aquí cuando la persona publica algo, para volver a leer las voces. */
const VOZ_NUEVA = "vr-voz-nueva";
const A_LEER = 20;

// La mesa del tema y la barra de abajo preguntan lo mismo: se pide una vez por minuto.
const MINUTO = 60_000;
const pedidos = new Map<string, { hasta: number; llega: Promise<unknown> }>();
function unaVez<T>(ruta: string, quien: string): Promise<T> {
  const clave = `${quien} ${ruta}`;
  const antes = pedidos.get(clave);
  if (antes && antes.hasta > Date.now()) return antes.llega as Promise<T>;
  const llega = forumApi<T>(ruta);
  pedidos.set(clave, { hasta: Date.now() + MINUTO, llega });
  llega.catch(() => pedidos.delete(clave)); // lo que falló se vuelve a pedir
  return llega;
}

/** La persona publicó algo en un tema. `quien`: quién avisa, si ya lo sabe y no quiere oírse. */
export function avisarVoz(quien?: string) {
  pedidos.clear();
  window.dispatchEvent(new CustomEvent(VOZ_NUEVA, { detail: quien }));
}
/** Lo mismo, cuando se sabe el tema: comentar también es tocarlo, y es un paso de la guía de después de votar. */
export function seComento(toque: Toque, quien?: string) {
  anotarToque(toque);
  if (verGuia()?.voto.topic === toque.topic) avanzarGuia("comentar");
  avisarVoz(quien);
}
export function alPublicar(hacer: () => void, quien?: string): () => void {
  const oido = (e: Event) => { if (!quien || (e as CustomEvent).detail !== quien) hacer(); };
  window.addEventListener(VOZ_NUEVA, oido);
  return () => window.removeEventListener(VOZ_NUEVA, oido);
}

/** Los comentarios más nuevos de un tema. null: no han llegado, o no hay servidor de foro. */
export function useComentarios(topic: string | null, pulso?: unknown): PaginaDeComentarios | null {
  const idioma = useIdioma();
  const quien = useWallet().member?.address ?? ""; // con sesión, el lector dice cuáles son suyos
  const [llego, setLlego] = useState<{ de: string; pagina: PaginaDeComentarios } | null>(null);
  useEffect(() => {
    if (!topic) return;
    let vivo = true;
    const leer = () => {
      unaVez<PaginaDeComentarios>(`topics/${encodeURIComponent(topic)}/comments?limit=${A_LEER}&lang=${idioma}`, quien)
        .then((pagina) => { if (vivo) setLlego({ de: topic, pagina }); })
        .catch(() => undefined);
    };
    leer();
    const dejar = alPublicar(leer);
    return () => { vivo = false; dejar(); };
  }, [topic, idioma, quien, pulso]);
  return llego && llego.de === topic ? llego.pagina : null; // los del tema de antes no son de este
}

/** Si ya dijo por qué este es su favorito, para no volver a preguntarlo. null: todavía no se sabe, o no hay servidor de foro. */
export function useYaDefendio(topic: string | null, candidate: string): boolean | null {
  const pagina = useComentarios(topic);
  return pagina && yaDefendio(pagina, candidate);
}

/** Las voces de un tema. Sin servidor de foro, o si falla, no hay ninguna. */
export function useVoces(topic: string, activo: boolean): Record<string, Voces> {
  const pagina = useComentarios(activo ? topic : null);
  return useMemo(() => (!pagina || pagina.hidden ? {} : vocesPorCandidato(pagina.comments)), [pagina]);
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

const NINGUNA: Record<string, Defensa> = {};
/** La mejor defensa de cada candidato de un tema. Con un lector anterior no hay ninguna. */
export function useDefensas(topic: string | null, pulso?: unknown): Record<string, Defensa> {
  const [llegaron, setLlegaron] = useState<{ de: string; defensas: Record<string, Defensa> } | null>(null);
  useEffect(() => {
    if (!topic) return;
    let vivo = true;
    unaVez<{ defenses: Defensa[] }>(`topics/${encodeURIComponent(topic)}/defenses`, "")
      .then(({ defenses }) => { if (vivo) setLlegaron({ de: topic, defensas: Object.fromEntries(defenses.map((d) => [d.candidate, d])) }); })
      .catch(() => undefined);
    return () => { vivo = false; };
  }, [topic, pulso]);
  return llegaron && llegaron.de === topic ? llegaron.defensas : NINGUNA;
}

/** El mensaje que más gente apoyó entre los que defienden a un candidato
 * (docs/FORO_Y_CICLO.md, sección 13). Va en lugar de sus voces y lleva a él. */
export function MejorDefensa({ defensa: d, pagina }: {
  defensa: Defensa;
  /** La página del tema, sin idioma delante, cuando se enseña fuera de ella. */
  pagina?: string;
}) {
  const t = useTextos().voces;
  const nombre = useNombre(d.author);
  const dentro = (
    <>
      <span className="defensa-tag">{t.defensa}</span>{" "}
      <q lang={d.lang}>{extracto(d.excerpt, 120)}</q>{" "}
      <span className="defensa-pie"><Cara address={d.author} size={20} /> <span>{nombre}</span> <span>{t.apoyos(d.support)}</span> <MarcaDeEscritura de={d.written} /></span>
    </>
  );
  if (d.kind === "comments" && pagina) return <Enlace className="defensa" href={`${pagina}#comment-${d.id}`}>{dentro}</Enlace>;
  return d.kind === "comments"
    ? <a className="defensa" href={`#comment-${d.id}`}>{dentro}</a>
    : <Enlace className="defensa" href={rutaDelHilo(d.thread_id, d.id)}>{dentro}</Enlace>;
}
