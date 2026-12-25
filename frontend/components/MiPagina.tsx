"use client";
import { usePathname } from "next/navigation";
import { MIS_VOTOS, MISIONES, TROFEOS } from "@/lib/rutas";
import { cue } from "@/lib/sound";
import { walletLabel } from "@/lib/vote";
import AvatarConFoto from "./AvatarConFoto";
import { Enlace, useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

/**
 * Lo de arriba de la página de cada quien (docs/ACCESO_RAPIDO.md): su avatar,
 * su apodo y sus tres pestañas. Juan, 24 de diciembre de 2026: "misiones
 * deberia estar dentro de mis votos". Cada pestaña tiene su dirección, así que
 * se puede guardar, y "atrás" regresa a la anterior.
 */
export default function MiPagina() {
  const t = useTextos().permanencia.misVotos.pestanas;
  const { address, member } = useWallet();
  const pagina = usePathname() ?? "";
  const pestanas = [
    { href: MIS_VOTOS, dice: t.votos }, { href: MISIONES, dice: t.misiones }, { href: TROFEOS, dice: t.trofeos },
  ];
  return (
    <div className="mi-pagina">
      <p className="mi-pagina-quien">
        <AvatarConFoto address={address} foto={member?.photo?.url} size={56} />
        <strong>{member?.nickname ?? (address ? walletLabel(address) : t.etiqueta)}</strong>
      </p>
      <nav aria-label={t.etiqueta} className="tabs">
        {pestanas.map(({ href, dice }) => {
          const aqui = pagina.endsWith(href);
          return (
            <Enlace key={href} href={href} className="tab" aria-current={aqui ? "page" : undefined} scroll={false}
                    onClick={() => { if (!aqui) cue("switch"); }}>
              <strong>{dice}</strong>
            </Enlace>
          );
        })}
      </nav>
    </div>
  );
}
