"use client";
import type { Disputa } from "@/lib/teatro/disputa";
import { myVotes, type WalletStatus } from "@/lib/vote";
import AvatarConFoto from "./AvatarConFoto";
import { useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

// En el teatro (docs/MOMENTO_DEL_FAN.md, punto 20): si la persona ya votó
// en este tema, su avatar sale en una esquina del escenario durante la función y
// dice con quién está, sin tapar nada de lo escrito (app/arte.css). Lo ve solo ella: `estado` es el suyo, con su sesión si la tiene, y lo
// pide el teatro una vez para la tira de candidatos y para esto.
export default function TuLado({ disputa, estado }: { disputa: Disputa; estado: WalletStatus | null }) {
  const t = useTextos().teatro;
  const { address, member, connector } = useWallet();
  if (!estado || estado.hidden || connector.practice) return null;
  // Si votó por varios, cuenta su voto propio; si no, el que tenga más votos suyos.
  const [primero] = disputa.tabla
    .map((lado) => ({ lado, voto: myVotes(estado, lado.id) }))
    .filter((x) => x.voto)
    .sort((a, b) => Number(Boolean(b.voto!.free)) - Number(Boolean(a.voto!.free)) || b.voto!.votes - a.voto!.votes);
  if (!primero) return null;
  return (
    <p className="teatro-tulado">
      <AvatarConFoto address={address} foto={member?.photo?.url} size={30} />
      <span>{t.tuLado(primero.lado.nombre)}</span>
    </p>
  );
}
