import EnlaceALaLiga from "@/components/EnlaceALaLiga";
import { EnlaceAlTocar } from "@/components/Idioma";
import { EnlaceACleanCount } from "@/components/PiezasDeCleanCount";
import type { Textos } from "@/lib/i18n/es";
import { RUTAS_LEGALES } from "@/lib/legales";
import { AGENTES, MISIONES, TROVE } from "@/lib/rutas";

/**
 * Lo demás del sitio, en una sola lista: la usan el menú del celular y la puerta del pie. El menú
 * ya trae su botón de apoyar, y suma `ayuda` (el nombre de la Ayuda), que en el pie está siempre a la vista.
 */
export default function EnlacesDelSitio({ t, ayuda }: { t: Textos; ayuda?: string }) {
  return (
    <ul className="del-sitio">
      <li><EnlaceAlTocar href={TROVE}>{t.trove.nombre}</EnlaceAlTocar></li>
      <li><EnlaceAlTocar href={MISIONES}>{t.misiones.enlace}</EnlaceAlTocar></li>
      <li><EnlaceAlTocar href="/fans">{t.fans.enlace}</EnlaceAlTocar></li>
      <EnlaceACleanCount />
      <EnlaceALaLiga />
      <li><EnlaceAlTocar href="/archive">{t.historico.enlace}</EnlaceAlTocar></li>
      {!ayuda && <li><EnlaceAlTocar href="/contribute">{t.apoyo.enlaceDelPie}</EnlaceAlTocar></li>}
      <li><EnlaceAlTocar href="/identity">{t.pie.identidad}</EnlaceAlTocar></li>
      {ayuda && <li><EnlaceAlTocar href={RUTAS_LEGALES.soporte}>{ayuda}</EnlaceAlTocar></li>}
      <li><EnlaceAlTocar href="/contact">{t.pie.contacto}</EnlaceAlTocar></li>
      <li><EnlaceAlTocar href={AGENTES}>{t.pie.agentes}</EnlaceAlTocar></li>
    </ul>
  );
}
