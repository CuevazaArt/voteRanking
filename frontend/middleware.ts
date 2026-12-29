import { NextResponse, type NextRequest } from "next/server";
import { GALLETA_DE_IDIOMA, idiomaDeLlegada, rutaConIdioma } from "@/lib/i18n/idiomas";
import { destinoDelQr } from "@/lib/qrDelVoto";

// Toda página vive bajo su idioma: /en, /es, /ja, /ko, /pt o /de
// (docs/IDIOMAS.md). Una dirección que llega sin idioma (el dominio solo, un
// enlace de antes) se manda a la misma página en el idioma que la persona
// eligió con el botón; si no ha elegido, en el de su navegador, y si no es uno
// de los seis, en inglés. Solo se decide: no se guarda nada.
export function middleware(req: NextRequest) {
  const idioma = idiomaDeLlegada(req.cookies.get(GALLETA_DE_IDIOMA)?.value, req.headers.get("accept-language"));
  // Quien llega por el QR de un voto (voteranking.app/A o /B, docs/QR_DEL_VOTO.md) va a la portada,
  // con la marca de la forma que lo trajo. Se cuenta solo si la persona acepta la medición.
  const porQr = destinoDelQr(req.nextUrl.pathname, idioma);
  if (porQr) return mandar(new URL(porQr, req.url));
  const destino = rutaConIdioma(req.nextUrl.pathname, idioma);
  if (!destino) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = destino;
  return mandar(url);
}

// El destino depende de quien pide: ningún caché lo guarda para otra persona.
function mandar(url: URL) {
  return NextResponse.redirect(url, { status: 307, headers: { "Cache-Control": "private, no-store", Vary: "Accept-Language, Cookie" } });
}

// Fuera quedan el puente del foro, lo interno de Next y los archivos sueltos.
export const config = {
  matcher: ["/((?!api/|_next/|candidates/|categories/|brands/|icons/|scenes/|music/|postulados/|marcas/|iconos/|escenas/|favicon.ico|robots.txt|sitemap.xml|llms.txt|manifest.webmanifest).*)"],
};
