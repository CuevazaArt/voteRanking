"use client";
import { LayoutGroup, motion } from "motion/react";
import { PARTES, partesDeLaBarra, podioDeFans, type FilaDeFan, type Medida, type TablaDeFans as Tabla } from "@/lib/fans";
import { rutaDelPerfil } from "@/lib/rutas";
import AnimatedNumber from "./AnimatedNumber";
import AvatarConFoto from "./AvatarConFoto";
import { Enlace, useTextos } from "./Idioma";
import MarcaDeMedida from "./MarcaDeMedida";
import { useWallet } from "./WalletProvider";

// El podio y la lista del ranking de fans (docs/RANKING_DE_FANS.md). Al cambiar
// de medida cada fan viaja a su nuevo lugar. Cada quien sale con su apodo y su
// avatar, nunca con la dirección.
export default function TablaDeFans({ tabla }: { tabla: Tabla }) {
  const t = useTextos().fans;
  const { member } = useWallet();
  const podio = podioDeFans(tabla.rows);
  const resto = tabla.rows.slice(podio.length);
  const tope = tabla.rows[0]?.points ?? 1;
  const yo = member?.address;
  if (!tabla.rows.length) return <PodioVacio />;
  return (
    <LayoutGroup>
      {podio.length > 0 && (
        <ol className="podium-big fans-podio" aria-label={t.podio} data-cuantos={podio.length}>
          {podio.map((f, i) => (
            <motion.li key={f.address} layout className={`place-${i + 1}`} data-lugar={f.place} data-yo={f.address === yo || undefined}
                       whileHover={{ y: -4 }}>
              <span className="fan-retrato"><AvatarConFoto address={f.address} foto={f.photo} size={f.place === 1 ? 116 : 88} /></span>
              <Lugar f={f} />
              <Quien f={f} yo={f.address === yo} />
              <span className="place-votes"><AnimatedNumber value={f.points} unidad={t.unidad} /></span>
              <Desglose f={f} por={tabla.by} />
            </motion.li>
          ))}
        </ol>
      )}
      {resto.length > 0 && (
        <ol className="fans-lista" aria-label={t.lista}>
          {resto.map((f) => (
            <motion.li key={f.address} layout="position" data-yo={f.address === yo || undefined}>
              <Lugar f={f} />
              <AvatarConFoto address={f.address} foto={f.photo} size={48} />
              <span className="fan-datos">
                <Quien f={f} yo={f.address === yo} />
                <Desglose f={f} por={tabla.by} />
              </span>
              <span className="fan-puntos"><AnimatedNumber value={f.points} unidad={t.unidad} /></span>
              <span className="fan-barra" aria-hidden="true">
                {partesDeLaBarra(f, tabla.by, tope).map((p) => <span key={p.parte} data-medida={p.parte} style={{ width: `${p.ancho}%` }} />)}
              </span>
            </motion.li>
          ))}
        </ol>
      )}
    </LayoutGroup>
  );
}

function Lugar({ f }: { f: FilaDeFan }) {
  const todos = useTextos();
  return (
    <span className="place-number">
      {todos.comun.lugar(f.place)}
      {f.tied && <span className="sr-only"> {todos.fans.mio.empatado}</span>}
    </span>
  );
}

function Quien({ f, yo }: { f: FilaDeFan; yo: boolean }) {
  const t = useTextos().fans;
  // Quien abrió su página se puede visitar desde aquí (docs/RETOS_Y_PERFIL.md).
  return <span className="place-name">{f.profile ? <Enlace href={rutaDelPerfil(f.profile)} className="identidad-enlace">{f.nickname}</Enlace> : f.nickname}{yo && <>{" "}<span className="fan-tu">{t.tu}</span></>}</span>;
}

/** De qué están hechos los puntos. En la tabla de una sola medida no hace falta. */
function Desglose({ f, por }: { f: FilaDeFan; por: Medida }) {
  const t = useTextos().fans;
  if (por !== "overall") return null;
  return (
    <span className="fan-partes">
      {PARTES.filter((p) => f[p] > 0).map((p) => (
        <span key={p} data-medida={p}><MarcaDeMedida medida={p} size={18} /> {t.medidas[p].nombre} {f[p]}</span>
      ))}
    </span>
  );
}

function PodioVacio() {
  const t = useTextos().fans.vacio;
  return (
    <section className="card past-empty" aria-labelledby="podio-vacio">
      <svg viewBox="0 0 240 132" width={240} height={132} aria-hidden="true" focusable="false">
        <g fill="none" strokeWidth={5} strokeDasharray="11 8" strokeLinecap="round">
          <path stroke="var(--turquesa)" d="M12 124V72H80V124" />
          <path stroke="var(--cempasuchil)" d="M86 124V38H154V124" />
          <path stroke="var(--rosa)" d="M160 124V90H228V124" />
        </g>
      </svg>
      <div>
        <h2 id="podio-vacio">{t.titulo}</h2>
        <p>{t.texto}</p>
      </div>
    </section>
  );
}
