import { NextResponse, type NextRequest } from "next/server";
import { GALLETA_DE_IDIOMA, rutaConIdioma } from "@/lib/i18n/idiomas";

// Toda página vive bajo su idioma: /en, /es, /ja, /ko, /pt o /de
// (docs/IDIOMAS.md). Una dirección que llega sin idioma (el dominio solo, un
// enlace de antes) se manda a la misma página en el idioma que la persona
// eligió con el botón, o en inglés si no ha elegido. No se mira el idioma del
// navegador: el inglés es siempre el punto de partida.
export function middleware(req: NextRequest) {
  const destino = rutaConIdioma(req.nextUrl.pathname, req.cookies.get(GALLETA_DE_IDIOMA)?.value);
  if (!destino) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = destino;
  return NextResponse.redirect(url, 307);
}

// Fuera quedan el puente del foro, lo interno de Next y los archivos sueltos.
export const config = {
  matcher: ["/((?!api/|_next/|candidates/|brands/|icons/|scenes/|music/|postulados/|marcas/|iconos/|escenas/|favicon.ico|robots.txt|sitemap.xml).*)"],
};
