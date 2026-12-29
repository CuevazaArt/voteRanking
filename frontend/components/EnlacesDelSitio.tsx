import EnlaceALaLiga from "@/components/EnlaceALaLiga";
import { Enlace } from "@/components/Idioma";
import { EnlaceACleanCount } from "@/components/PiezasDeCleanCount";
import type { Textos } from "@/lib/i18n/es";
import { AGENTES, MISIONES, TROVE } from "@/lib/rutas";

/** Lo demás del sitio, en una sola lista: la usan el menú del celular (que ya trae su botón de apoyar) y la puerta del pie. */
export default function EnlacesDelSitio({ t, enElMenu = false }: { t: Textos; enElMenu?: boolean }) {
  return (
    <ul className="del-sitio">
      <li><Enlace href={TROVE}>{t.trove.nombre}</Enlace></li>
      <li><Enlace href={MISIONES}>{t.misiones.enlace}</Enlace></li>
      <li><Enlace href="/fans">{t.fans.enlace}</Enlace></li>
      <EnlaceACleanCount />
      <EnlaceALaLiga />
      <li><Enlace href="/archive">{t.historico.enlace}</Enlace></li>
      {!enElMenu && <li><Enlace href="/contribute">{t.apoyo.enlaceDelPie}</Enlace></li>}
      <li><Enlace href="/identity">{t.pie.identidad}</Enlace></li>
      <li><Enlace href="/contact">{t.pie.contacto}</Enlace></li>
      <li><Enlace href={AGENTES}>{t.pie.agentes}</Enlace></li>
    </ul>
  );
}
