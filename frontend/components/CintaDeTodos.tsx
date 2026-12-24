"use client";
import { useEffect, useState } from "react";
import { fetchWalletVotes } from "@/lib/api";
import { anotarToque } from "@/lib/ultimo";
import { useIdioma } from "./Idioma";
import CintaMapa, { type PiezaDelMapa } from "./CintaMapa";
import { useWallet } from "./WalletProvider";

/**
 * La cinta de todos los candidatos (docs/CINTA_DE_TODOS.md), solo para mirar.
 * Lo único que depende de la persona es dónde van sus votos: los pide con su
 * sesión y los ve solo ella.
 */
export default function CintaDeTodos({ piezas, deVerdad, podioVacio }: { piezas: readonly PiezaDelMapa[]; deVerdad: boolean; podioVacio: string }) {
  const { account, chain, connector, votesFrom } = useWallet();
  const idioma = useIdioma();
  const [mias, setMias] = useState<ReadonlySet<string>>(new Set());
  const pregunta = deVerdad && Boolean(account) && !connector.practice && votesFrom !== "falta_entrar";
  useEffect(() => {
    setMias(new Set());
    if (!account || !pregunta) return;
    let vivo = true;
    fetchWalletVotes(account, chain.id, undefined, votesFrom === "sesion").then((r) => {
      if (!vivo || !r) return;
      setMias(new Set(r.topics.flatMap((x) => x.status.by_candidate.map((v) => `${x.galaxy}/${x.topic}/${v.candidate}`))));
    }).catch(() => undefined);
    return () => { vivo = false; };
  }, [account, pregunta, chain.id, votesFrom]);
  return (
    <CintaMapa
      piezas={piezas} mias={mias} podioVacio={podioVacio}
      // Tocar a alguien aquí también lo deja cargado en la barra.
      alElegir={(p) => { if (p.tema) anotarToque({ ...p.tema, candidate: p.slug, name: p.nombre, lang: idioma }); }}
    />
  );
}
