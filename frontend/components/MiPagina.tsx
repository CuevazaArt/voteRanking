"use client";
import { usePathname } from "next/navigation";
import { COMENTARIOS, MISIONES, TROFEOS, TROVE } from "@/lib/rutas";
import { cue } from "@/lib/sound";
import { walletLabel } from "@/lib/vote";
import AvatarConFoto from "./AvatarConFoto";
import Cofre from "./Cofre";
import { Enlace, useTextos } from "./Idioma";
import { AvisoDeRetos } from "./Retos";
import { useWallet } from "./WalletProvider";

/**
 * Lo de arriba de Trove, la página de cada quien (docs/ACCESO_RAPIDO.md): su
 * avatar, el nombre de la página, su apodo y sus cuatro pestañas. Cada pestaña
 * tiene su dirección, así que se puede guardar, y "atrás" regresa a la anterior.
 */
export default function MiPagina() {
  const t = useTextos().trove;
  const { address, member } = useWallet();
  const pagina = usePathname() ?? "";
  const pestanas = [
    { href: TROVE, dice: t.pestanas.votos }, { href: MISIONES, dice: t.pestanas.misiones },
    { href: TROFEOS, dice: t.pestanas.trofeos }, { href: COMENTARIOS, dice: t.pestanas.comentarios },
  ];
  return (
    <div className="mi-pagina">
      <div className="mi-pagina-quien">
        <AvatarConFoto address={address} foto={member?.photo?.url} size={56} />
        <p>
          <strong className="mi-pagina-trove"><Cofre size={26} />{t.nombre}</strong>{" "}
          <span className="mi-pagina-nombre">{member?.nickname ?? (address ? walletLabel(address) : t.que)}</span>
        </p>
      </div>
      <nav aria-label={t.nombre} className="tabs">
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
      <AvisoDeRetos />
    </div>
  );
}
