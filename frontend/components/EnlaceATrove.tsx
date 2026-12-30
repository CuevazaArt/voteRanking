"use client";
import { usePathname } from "next/navigation";
import { TROVE } from "@/lib/rutas";
import AvatarConFoto from "./AvatarConFoto";
import Cofre from "./Cofre";
import { Enlace, useTextos } from "./Idioma";
import { useMisRetos } from "./useMisRetos";
import { useWallet } from "./WalletProvider";

/** ¿Está en Trove? "page" en su primera página; "true" en las demás pestañas. */
export function useEnTrove(): "page" | "true" | undefined {
  const pagina = usePathname() ?? "";
  if (pagina.endsWith(TROVE)) return "page";
  return pagina.includes(`${TROVE}/`) ? "true" : undefined;
}

/**
 * El botón de Trove en la cabecera (docs/ACCESO_RAPIDO.md). Decisión del 24 de
 * diciembre de 2026: la sección del voto propio va en el encabezado. Este, con su
 * nombre a un lado, solo en pantallas anchas; en las demás va TroveConAvatar.
 */
export default function EnlaceATrove() {
  const { trove: t, social } = useTextos();
  const { nuevas } = useMisRetos();
  return (
    <Enlace href={TROVE} className="trove-link" aria-label={nuevas ? `${t.abrir}. ${social.mios.nuevas(nuevas)}` : t.abrir} aria-current={useEnTrove()}>
      <Cofre size={22} />{t.nombre}{nuevas > 0 && <span className="punto-de-reto" aria-hidden="true" />}
    </Enlace>
  );
}

/**
 * Trove con el avatar de quien mira, su cofre, el punto de los retos y el nombre
 * debajo. En el celular va en la cabecera, junto al engranaje, en el lugar que tenía
 * el volumen, que bajó a la barra (decisión del 30 de diciembre de 2026: Trove es más
 * importante). En pantallas más anchas sigue en la barra. Los estilos enseñan uno solo.
 */
export function TroveConAvatar({ className, size }: { className: string; size: number }) {
  const { trove: t, social } = useTextos();
  const { nuevas } = useMisRetos();
  const { address, member } = useWallet();
  return (
    <Enlace href={TROVE} className={className} aria-label={nuevas ? `${t.abrir}. ${social.mios.nuevas(nuevas)}` : t.abrir} aria-current={useEnTrove()}>
      <span className="barra-tu-cara">
        <AvatarConFoto address={address} foto={member?.photo?.url} size={size} />
        <span className="barra-cofre"><Cofre size={14} /></span>
        {nuevas > 0 && <span className="punto-de-reto" aria-hidden="true" />}
      </span>
      <span className="barra-tu-nombre">{t.nombre}</span>
    </Enlace>
  );
}
