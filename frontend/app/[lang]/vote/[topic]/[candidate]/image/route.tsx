import { ImageResponse } from "next/og";
import { TarjetaDeVoto } from "@/components/TarjetaDePodio";
import { fetchRanking, fetchTopicInfo } from "@/lib/api";
import { displayName } from "@/lib/explorer";
import { textos } from "@/lib/i18n";
import { imagenDe } from "@/lib/imagenes";
import { cargarLetras, dibujoComoDatos } from "@/lib/letrasDeImagen";
import { colorFor } from "@/lib/palette";
import { withPlaces } from "@/lib/places";
import { fraseDeLaImagen } from "@/lib/social";
import { GUARDAR_LA_TARJETA, MAXIMO_DE_TITULO, MAXIMO_DE_TITULO_CON_FRASE, recortar, sitioALaVista, tamanoDeNombre } from "@/lib/vistaPrevia";

type Params = Promise<{ lang: string; topic: string; candidate: string }>;

// La imagen "Voté por X" (docs/DISENO.md, sección 8), de 1200 × 630 para que
// se vea bien al pegar el enlace en redes y mensajeros: el nombre grande, el
// título del tema en el idioma de la ruta y el dibujo del candidato, si tiene
// uno propio. Es hermana de la tarjeta del tema (docs/COMPARTIR.md).
// Con "?ask=1", 2 o 3 lleva arriba la frase de un reto (docs/RETOS_Y_PERFIL.md).
export async function GET(request: Request, { params }: { params: Params }) {
  const { lang, topic, candidate } = await params;
  const t = textos(lang).compartido;
  const ask = fraseDeLaImagen(new URL(request.url).searchParams.get("ask"));
  const frase = ask === null ? undefined : textos(lang).social.nombres.retos[ask];
  // En un reto dice que era su voto al lanzarlo: después lo puede mover, y la imagen ya se mandó.
  const etiqueta = ask === null ? t.votePor : textos(lang).social.enlace.enImagen;
  const propia = imagenDe(candidate);
  // El dibujo se pide a la vez que los datos: así no suma espera.
  const [info, rows, dibujo] = await Promise.all([
    fetchTopicInfo(topic, lang), fetchRanking(topic, "today", undefined, lang),
    propia ? dibujoComoDatos(new URL(propia.archivo, request.url)) : null,
  ]);
  const row = withPlaces(rows.data).find((r) => r.candidate === candidate);
  if (!info.data || !row) return new Response(t.noExiste, { status: 404 });
  const nombre = recortar(displayName(row), 60);
  const titulo = recortar(info.data.title, frase ? MAXIMO_DE_TITULO_CON_FRASE : MAXIMO_DE_TITULO);
  // "Voté por X" con 0 votos se contradice: el conteo todavía no trae ese voto.
  const pie = row.votes > 0 ? t.pieDeImagen(row.rank, row.votes) : undefined;
  const letras = await cargarLetras([
    { texto: [nombre, "voteRanking", sitioALaVista(), pie ?? "", frase ?? ""].join(""), peso: 800 },
    { texto: `${etiqueta}${titulo}`, peso: 500 },
  ]);

  return new ImageResponse(
    (
      <TarjetaDeVoto
        etiqueta={etiqueta} nombre={nombre} tamano={tamanoDeNombre(nombre, Boolean(dibujo))}
        titulo={titulo} color={colorFor(candidate)} dibujo={dibujo} pie={pie} frase={frase}
      />
    ),
    { width: 1200, height: 630, fonts: letras, headers: { "Cache-Control": GUARDAR_LA_TARJETA } },
  );
}
