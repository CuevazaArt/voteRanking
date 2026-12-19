"use client";
import type { ReactNode } from "react";
import type { Post } from "@/lib/forum";
import { useTextos } from "./Idioma";

// Lo que la escalera de alcance y las sanciones le cambian a un mensaje
// (docs/SANCIONES.md): la marca pública de un autor expulsado por fingir ser
// muchos, el mensaje plegado por una falta (se abre a pedido), el que espera
// aprobación y el retirado por el equipo.

/** La marca pública junto al autor expulsado por fingir ser muchos. */
export function MarcaDeSancion({ post }: { post: Pick<Post, "author_sanctioned"> }) {
  const t = useTextos().foro.estado;
  if (!post.author_sanctioned) return null;
  return <span className="role sanctioned" title={t.sancionadaTitulo}>{t.sancionada}</span>;
}

/** El cuerpo del mensaje: plegado tras una falta confirmada, con aviso si espera aprobación. */
export function CuerpoDelMensaje({ post, children }: { post: Pick<Post, "folded" | "pending">; children: ReactNode }) {
  const t = useTextos().foro.estado;
  const cuerpo = (
    <>
      {post.pending && <p className="note pending-note">{t.pendiente}</p>}
      {children}
    </>
  );
  if (!post.folded) return cuerpo;
  return (
    <details className="folded-post">
      <summary>
        <span>{t.plegado}</span> <span className="link-button">{t.mostrar}</span>
      </summary>
      {cuerpo}
    </details>
  );
}
