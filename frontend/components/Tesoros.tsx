"use client";
import { useEffect, useState } from "react";
import { forumApi } from "@/lib/forumApi";
import { RUTA_DEL_SORTEO, rutaDelSorteo, type MisSorteos } from "@/lib/sorteo";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import { useNombreDelSorteo } from "./Sorteo";
import Treasure from "./Treasure";
import { useWallet } from "./WalletProvider";

// El estante de los Treasures, dentro de Trophies (docs/SORTEO.md): las piezas
// únicas que ganó quien tiene la sesión abierta. Con el sorteo apagado no aparece.

export default function Tesoros() {
  const t = useTextos().sorteo;
  const idioma = useIdioma();
  const nombre = useNombreDelSorteo();
  const { member, ready, draws } = useWallet();
  const quien = member?.address ?? null;
  const [datos, setDatos] = useState<MisSorteos | null>(null);

  useEffect(() => {
    if (!ready || !draws || !quien) return setDatos(null);
    let vivo = true;
    forumApi<MisSorteos>(`account/draws?lang=${idioma}`).then((d) => { if (vivo) setDatos(d); }).catch(() => { if (vivo) setDatos(null); });
    return () => { vivo = false; };
  }, [ready, draws, quien, idioma]);

  if (!draws || !quien || !datos) return null;
  const piezas = datos.treasures.filter((s) => s.treasure && !s.winner?.withdrawn);
  return (
    <section className="card" aria-labelledby="tesoros-titulo">
      <h2 id="tesoros-titulo">{t.estante.titulo}</h2>
      <p>{piezas.length ? t.estante.entrada : t.estante.vacio}</p>
      {piezas.length > 0 && (
        <ul className="tesoros">
          {piezas.map((s) => (
            <li key={s.id}>
              <Treasure pieza={s.treasure!} size={130} />
              <Enlace href={rutaDelSorteo(s.id)} className="note">{nombre(s)}</Enlace>
            </li>
          ))}
        </ul>
      )}
      <p><Enlace href={RUTA_DEL_SORTEO} className="button-link">{t.estante.ir}</Enlace></p>
    </section>
  );
}
