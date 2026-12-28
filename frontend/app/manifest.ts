import type { MetadataRoute } from "next";
import { EN } from "@/lib/i18n/en";
import { manifiesto } from "@/lib/instalar";

// Lo que el teléfono lee para poner voteRanking como ícono en su pantalla de
// inicio (docs/EN_EL_CELULAR.md). Next lo entrega en /manifest.webmanifest y lo
// anuncia en cada página. Es uno solo, en inglés, la lengua de partida del
// sitio: al abrir, cada quien llega a su idioma.
export default function manifest(): MetadataRoute.Manifest {
  return manifiesto(EN.sitio.descripcion);
}
