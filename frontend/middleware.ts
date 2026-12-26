import { NextResponse, type NextRequest } from "next/server";
import { GALLETA_DE_IDIOMA, idiomaDe, rutaConIdioma } from "@/lib/i18n/idiomas";
import { destinoDelQr } from "@/lib/qrDelVoto";

// Toda página vive bajo su idioma: /en, /es, /ja, /ko, /pt o /de
// (docs/IDIOMAS.md). Una dirección que llega sin idioma (el dominio solo, un
// enlace de antes) se manda a la misma página en el idioma que la persona
// eligió con el botón, o en inglés si no ha elegido. No se mira el idioma del
// navegador: el inglés es siempre el punto de partida.
export function middleware(req: NextRequest) {
  const elegido = req.cookies.get(GALLETA_DE_IDIOMA)?.value;
  // Quien llega por el QR de un voto (voteranking.app/A o /B, docs/QR_DEL_VOTO.md) va a la portada,
  // con la marca de la forma que lo trajo. Se cuenta solo si la persona acepta la medición.
  const porQr = destinoDelQr(req.nextUrl.pathname, idiomaDe(elegido));
  if (porQr) return NextResponse.redirect(new URL(porQr, req.url), 307);
  const destino = rutaConIdioma(req.nextUrl.pathname, elegido);
  if (!destino) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = destino;
  return NextResponse.redirect(url, 307);
}

// Fuera quedan el puente del foro, lo interno de Next y los archivos sueltos.
export const config = {
  matcher: ["/((?!api/|_next/|candidates/|brands/|icons/|scenes/|music/|postulados/|marcas/|iconos/|escenas/|favicon.ico|robots.txt|sitemap.xml).*)"],
};
