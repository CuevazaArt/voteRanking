"use client";
import { useEffect, useState } from "react";
import { fetchWalletStatus } from "@/lib/api";
import type { Disputa } from "@/lib/teatro/disputa";
import { myVotes } from "@/lib/vote";
import AvatarConFoto from "./AvatarConFoto";
import { useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

// En el teatro (docs/MOMENTO_DEL_FAN.md, punto 20): si la persona votó por uno
// de los dos que disputan, su avatar sale sobre el escenario y dice con quién
// está. Lo ve solo ella: se pide su propio estado, con su sesión si la tiene.
export default function TuLado({ disputa }: { disputa: Disputa }) {
  const t = useTextos().teatro;
  const { account, address, member, chain, connector, votesFrom } = useWallet();
  const [con, setCon] = useState<string | null>(null);
  const practica = Boolean(connector.practice);
  const conSesion = votesFrom === "sesion";

  useEffect(() => {
    setCon(null);
    if (!account || practica || disputa.ejemplo) return;
    let vivo = true;
    fetchWalletStatus(disputa.community, disputa.ranking, account, chain.id, conSesion).then((estado) => {
      if (!vivo || !estado || estado.hidden) return;
      // Si votó por los dos, cuenta su voto propio; si no, el que tenga más votos suyos.
      const lados = [disputa.lider, disputa.retador]
        .map((lado) => ({ lado, voto: myVotes(estado, lado.id) }))
        .filter((x) => x.voto)
        .sort((a, b) => Number(Boolean(b.voto!.free)) - Number(Boolean(a.voto!.free)) || b.voto!.votes - a.voto!.votes);
      setCon(lados[0]?.lado.nombre ?? null);
    }).catch(() => undefined);
    return () => { vivo = false; };
  }, [account, practica, conSesion, chain.id, disputa]);

  if (!con) return null;
  return (
    <p className="teatro-tulado">
      <AvatarConFoto address={address} foto={member?.photo?.url} size={30} />
      <span>{t.tuLado(con)}</span>
    </p>
  );
}
