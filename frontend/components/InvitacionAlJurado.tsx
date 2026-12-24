"use client";
import type { CSSProperties } from "react";
import { displayName } from "@/lib/explorer";
import type { aDefender } from "@/lib/misVotos";
import { colorFor } from "@/lib/palette";
import { destino, rutaParaDefender } from "@/lib/siguiente";
import { Enlace, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import { MejorDefensa, useDefensas } from "./Voces";
import { useWallet } from "./WalletProvider";

// En "Mis votos": la invitación a la Sala del jurado (docs/PERMANENCIA.md). No
// pide "participa": pide una razón por el favorito de su último voto, dice cómo
// se da una buena y enseña la que hoy va junto a él, si ya hay una.
export default function InvitacionAlJurado({ por }: { por: NonNullable<ReturnType<typeof aDefender>> }) {
  const todos = useTextos();
  const t = todos.permanencia.misVotos.jurado;
  const { available, member } = useWallet();
  const { r, candidate } = por;
  const defensa = useDefensas(r.community, r.ranking, available)[candidate];
  if (!available) return null;
  const nombre = displayName({ candidate, name: por.name });
  return (
    <section className="card al-jurado" aria-labelledby="al-jurado" style={{ "--accent": colorFor(candidate) } as CSSProperties}>
      <div className="al-jurado-cabeza">
        <PostuladoImagen slug={candidate} size={64} />
        <div>
          <h2 id="al-jurado">{t.titulo(nombre)}</h2>
          <p className="my-meta">{r.title}</p>
        </div>
      </div>
      <p>{t.entrada}</p>
      <ul className="al-jurado-consejos">{t.consejos.map((c) => <li key={c}>{c}</li>)}</ul>
      {defensa ? (
        <>
          <p>{t.supera}</p>
          <MejorDefensa defensa={defensa} pagina={destino(r)} />
        </>
      ) : <p>{t.premio(nombre)}</p>}
      <p className="my-actions">
        <Enlace href={rutaParaDefender(r.community, r.ranking, candidate)} className="button-link">{t.boton(nombre)}</Enlace>
      </p>
      {member?.votes_hidden && <p className="note">{todos.momento.frase.oculto}</p>}
    </section>
  );
}
