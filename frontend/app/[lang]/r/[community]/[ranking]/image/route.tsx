import { ImageResponse } from "next/og";
import { MEDALLAS, TarjetaDeRanking } from "@/components/TarjetaDePodio";
import { fetchRanking, fetchRankingInfo } from "@/lib/api";
import { displayName } from "@/lib/explorer";
import { textos } from "@/lib/i18n";
import { imagenDe } from "@/lib/imagenes";
import { cargarLetras, dibujoComoDatos } from "@/lib/letrasDeImagen";
import { escalones, MAXIMO_DE_TITULO, podioDeImagen, recortar, sitioALaVista, tamanoDeTitulo } from "@/lib/vistaPrevia";

type Params = Promise<{ lang: string; community: string; ranking: string }>;

// La imagen de vista previa del enlace de un ranking (docs/COMPARTIR.md), de
// 1200 × 630: el título y el podio del momento en escalones. Los nombres y
// los dibujos salen solo si los tres primeros tienen imagen propia registrada
// (lib/vistaPrevia.ts); si no, el podio va sin nombres, con los votos de hoy.
export async function GET(request: Request, { params }: { params: Params }) {
  const { lang, community, ranking } = await params;
  const todos = textos(lang);
  const t = todos.compartir.imagen;
  const [info, rows] = await Promise.all([
    fetchRankingInfo(community, ranking, lang), fetchRanking(community, ranking, "today", undefined, lang),
  ]);
  if (!info.data) return new Response(todos.compartido.noExiste, { status: 404 });

  const podio = podioDeImagen(rows.data, displayName);
  const total = rows.data.reduce((suma, r) => suma + Math.max(r.votes, 0), 0);
  const sinVotos = total <= 0;
  const titulo = recortar(info.data.title, MAXIMO_DE_TITULO);
  // Debajo del título: la invitación a ser el primero, o los votos de hoy
  // cuando el podio no puede llevar nombres.
  const nota = sinVotos ? t.sinVotos : podio.length ? undefined : todos.comun.votos(total);

  const dibujos = await Promise.all(
    podio.map((p) => {
      const propia = imagenDe(p.candidato);
      return propia ? dibujoComoDatos(new URL(propia.archivo, request.url)) : Promise.resolve(null);
    }),
  );
  const pisos = escalones(podio.map((p, i) => ({ ...p, dibujo: dibujos[i] })), MEDALLAS).map((e) => ({
    alto: e.alto, color: e.color, centro: e.centro,
    lugar: todos.comun.lugar(e.lugar),
    nombre: e.quien ? recortar(e.quien.nombre, 20) : undefined,
    votos: e.quien ? todos.comun.votos(e.quien.votos) : undefined,
    dibujo: e.quien?.dibujo,
  }));

  const negritas = [titulo, "voteRanking", sitioALaVista(), t.invitacion, "→", ...pisos.map((p) => `${p.nombre ?? ""}${p.lugar}`)];
  const normales = [t.podio, ...pisos.map((p) => p.votos ?? "")];
  if (nota) (sinVotos ? negritas : normales).push(nota);
  const letras = await cargarLetras([{ texto: negritas.join(""), peso: 800 }, { texto: normales.join(""), peso: 500 }]);

  return new ImageResponse(
    (
      <TarjetaDeRanking
        titulo={titulo}
        tamano={tamanoDeTitulo(titulo, true)}
        etiqueta={t.podio}
        nota={nota}
        notaResaltada={sinVotos}
        invitacion={t.invitacion}
        escalones={pisos}
      />
    ),
    { width: 1200, height: 630, fonts: letras, headers: { "Cache-Control": "public, max-age=60" } },
  );
}
