import { DEFAULT_CHAIN } from "@/lib/chains";
import { servidorPublico } from "@/lib/explorador";
import { IDIOMA_POR_DEFECTO, textos } from "@/lib/i18n";
import { manualEnTexto } from "@/lib/manual";

// El manual del asistente invitado como texto simple (docs/AGENTES.md, sección 8): lo mismo que
// dice /agents, para quien lee sin navegador. Va en inglés, el idioma de partida del sitio, y sin
// idioma delante: /llms.txt es donde muchos asistentes buscan primero. Se escribe al compilar.
export const dynamic = "force-static";

export function GET() {
  const texto = manualEnTexto(
    textos(IDIOMA_POR_DEFECTO), IDIOMA_POR_DEFECTO,
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000", servidorPublico(DEFAULT_CHAIN),
  );
  return new Response(texto, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
