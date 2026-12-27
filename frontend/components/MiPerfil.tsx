"use client";
import { useEffect, useState } from "react";
import type { Member } from "@/lib/forum";
import { forumApi } from "@/lib/forumApi";
import { rutaDelPerfil } from "@/lib/rutas";
import { DE_LOS_VOTOS, PARTES, type MiPerfil as Datos } from "@/lib/social";
import BotonCompartir from "./Compartir";
import { Enlace, useTextos } from "./Idioma";
import Interruptor from "./Interruptor";

const guardarPerfil = (body: object) => forumApi<Datos>("account/profile", { method: "POST", body });

/**
 * Los interruptores de la página pública, en la hoja de la cuenta (docs/RETOS_Y_PERFIL.md).
 * Todo nace apagado: primero se abre la página y luego se prende cada parte.
 */
export default function MiPerfil({ member }: { member: Member }) {
  const todos = useTextos();
  const t = todos.social.cuenta;
  const [mio, setMio] = useState<Datos | null>(null);
  // Ocultar los votos apaga tres partes: se vuelve a preguntar cómo quedó.
  useEffect(() => {
    let vivo = true;
    forumApi<Datos>("account/profile").then((d) => { if (vivo) setMio(d); }).catch(() => { /* sin esto la cuenta sigue igual */ });
    return () => { vivo = false; };
  }, [member.address, member.votes_hidden]);
  if (!mio?.available) return null;

  return (
    <div className="mi-perfil" data-abierto={mio.open || undefined}>
      <Interruptor titulo={t.titulo} que={t.que} prendido={mio.open} fallo={t.fallo}
                   guardar={async (open) => {
                     const nuevo = await guardarPerfil({ open });
                     setMio(nuevo);
                     return nuevo.open ? t.abierta : t.cerrada;
                   }} />
      {mio.open && mio.code && (
        <>
          <div className="mi-perfil-partes" role="group" aria-label={todos.social.nombres.perfil}>
            {PARTES.map((parte) => {
              const impedido = member.votes_hidden && DE_LOS_VOTOS.includes(parte) ? t.conOculto : undefined;
              return (
                <Interruptor key={parte} titulo={t.partes[parte].titulo} prendido={mio.parts[parte]} fallo={t.fallo} impedido={impedido}
                             que={<>{t.partes[parte].que}{impedido && <> {impedido}</>}</>}
                             guardar={async (on) => {
                               const nuevo = await guardarPerfil({ part: parte, on });
                               setMio(nuevo);
                               return nuevo.parts[parte] ? t.prendida : t.apagada;
                             }} />
              );
            })}
          </div>
          <div className="mi-perfil-enlaces">
            <Enlace href={rutaDelPerfil(mio.code)} className="button-link">{t.ver}</Enlace>
            <BotonCompartir destino={rutaDelPerfil(mio.code)} imagen="/image" texto={t.texto} sobre={todos.social.nombres.perfil}>{t.compartir}</BotonCompartir>
          </div>
        </>
      )}
    </div>
  );
}
