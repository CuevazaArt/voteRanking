"use client";
import { useEffect, useState } from "react";
import { fetchWalletVotes } from "@/lib/api";
import CintaMapa, { type PiezaDelMapa } from "./CintaMapa";
import { useWallet } from "./WalletProvider";

/**
 * La cinta de todos los candidatos (docs/CINTA_DE_TODOS.md), solo para mirar.
 * Lo único que depende de la persona es dónde van sus votos: los pide con su
 * sesión y los ve solo ella.
 */
export default function CintaDeTodos({ piezas, deVerdad, podioVacio }: { piezas: readonly PiezaDelMapa[]; deVerdad: boolean; podioVacio: string }) {
  const { account, chain, connector, votesFrom } = useWallet();
  const [mias, setMias] = useState<ReadonlySet<string>>(new Set());
  const pregunta = deVerdad && Boolean(account) && !connector.practice && votesFrom !== "falta_entrar";
  useEffect(() => {
    setMias(new Set());
    if (!account || !pregunta) return;
    let vivo = true;
    fetchWalletVotes(account, chain.id, undefined, votesFrom === "sesion").then((r) => {
      if (!vivo || !r) return;
      setMias(new Set(r.rankings.flatMap((x) => x.status.by_candidate.map((v) => `${x.community}/${x.ranking}/${v.candidate}`))));
    }).catch(() => undefined);
    return () => { vivo = false; };
  }, [account, pregunta, chain.id, votesFrom]);
  return <CintaMapa piezas={piezas} mias={mias} podioVacio={podioVacio} />;
}
