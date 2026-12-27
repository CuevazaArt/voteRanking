"use client";
import { usePathname } from "next/navigation";
import { TROVE } from "@/lib/rutas";
import Cofre from "./Cofre";
import { Enlace, useTextos } from "./Idioma";
import { useMisRetos } from "./useMisRetos";

/** ¿Está en Trove? "page" en su primera página; "true" en las demás pestañas. */
export function useEnTrove(): "page" | "true" | undefined {
  const pagina = usePathname() ?? "";
  if (pagina.endsWith(TROVE)) return "page";
  return pagina.includes(`${TROVE}/`) ? "true" : undefined;
}

/**
 * El botón de Trove en la cabecera (docs/ACCESO_RAPIDO.md). Juan, 24 de diciembre
 * de 2026: "la seccion mi voto deberia estar en el encabezado de la app". Solo en
 * pantallas anchas: en el celular lo lleva la barra, con su avatar, y la cabecera
 * se queda como él la dejó.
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
