import { ImageResponse } from "next/og";
import { MEDALLAS, TarjetaDePortada } from "@/components/TarjetaDePodio";
import { esIdioma, textos } from "@/lib/i18n";
import { cargarLetras, dibujoComoDatos } from "@/lib/letrasDeImagen";
import { DIBUJOS_DE_PORTADA, escalones, sitioALaVista, tamanoDeTitulo } from "@/lib/vistaPrevia";

type Params = Promise<{ lang: string }>;

// La imagen de vista previa de la portada (docs/COMPARTIR.md), de 1200 × 630.
// También la usan las páginas que no traen la suya (app/[lang]/layout.tsx):
// el foro, la guía, la red… No lleva datos de ningún tema: la marca, el
// lema y un podio con tres dibujos propios del proyecto.
export async function GET(request: Request, { params }: { params: Params }) {
  const { lang } = await params;
  if (!esIdioma(lang)) return new Response(null, { status: 404 });
  const todos = textos(lang);
  const { nombre, lema } = todos.sitio;
  const invitacion = todos.compartir.imagen.invitacion;

  const dibujos = await Promise.all(
    DIBUJOS_DE_PORTADA.map((archivo) => dibujoComoDatos(new URL(archivo, request.url))),
  );
  const pisos = escalones(
    dibujos.map((dibujo, i) => ({ lugar: i + 1, dibujo })), MEDALLAS,
  ).map((e) => ({ alto: e.alto, color: e.color, centro: e.centro, lugar: todos.comun.lugar(e.lugar), dibujo: e.quien?.dibujo }));

  const letras = await cargarLetras([
    { texto: [nombre, lema, invitacion, "→", "voteRanking", sitioALaVista(), ...pisos.map((p) => p.lugar)].join(""), peso: 800 },
  ]);

  return new ImageResponse(
    <TarjetaDePortada nombre={nombre} lema={lema} tamano={tamanoDeTitulo(lema, true)} invitacion={invitacion} escalones={pisos} />,
    // Con la letra genérica se guarda un minuto: el japonés y el coreano salen en cuadritos.
    { width: 1200, height: 630, fonts: letras, headers: { "Cache-Control": `public, max-age=${letras ? 86_400 : 60}` } },
  );
}
