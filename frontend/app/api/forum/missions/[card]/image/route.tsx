import { cookies } from "next/headers";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { TarjetaDeEstanteria, TarjetaDePieza } from "@/components/TarjetaDeMision";
import { textos } from "@/lib/i18n";
import { rellenar } from "@/lib/i18n/rico";
import { cargarLetras } from "@/lib/letrasDeImagen";
import { esPieza, PIEZAS, rankingDe, terminada, type Misiones } from "@/lib/misiones";
import type { Member } from "@/lib/forum";
import { shortAddress } from "@/lib/vote";
import { recortar, sitioALaVista } from "@/lib/vistaPrevia";

// La tarjeta de una pieza ("/api/forum/missions/evolve/image") o de toda la
// estantería al cerrar una temporada ("/api/forum/missions/shelf/image?season=
// 2027-03-01"). La dibuja el sitio con la sesión de su dueño, y solo a él:
//   - la dirección no lleva wallet ni apodo, así que nadie puede pedir la de
//     otra persona ni escribir en una lo que quiera;
//   - vive bajo /api/forum porque la cookie de la sesión solo llega ahí.
// Sale únicamente cuando la persona la pide para compartirla o guardarla.

const INDEXER = process.env.INDEXER_URL ?? process.env.NEXT_PUBLIC_INDEXER_URL ?? "";
const SIN_GUARDAR = { "Cache-Control": "private, no-store" };
const nada = (status: number) => new Response(null, { status, headers: SIN_GUARDAR });

async function pedir<T>(ruta: string, token: string): Promise<T | null> {
  try {
    const res = await fetch(new URL(ruta, INDEXER), {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ card: string }> }) {
  const { card } = await params;
  const token = (await cookies()).get("vr_forum")?.value;
  if (card !== "shelf" && !esPieza(card)) return nada(404);
  if (!INDEXER || !token) return nada(401);
  const lang = req.nextUrl.searchParams.get("lang") ?? undefined;
  const todos = textos(lang);
  const t = todos.misiones;
  const [yo, datos] = await Promise.all([
    pedir<{ member: Member | null }>("/foro/yo", token),
    pedir<Misiones>(`/foro/cuenta/misiones?lang=${encodeURIComponent(lang ?? "en")}`, token),
  ]);
  if (!yo?.member) return nada(401);
  if (!datos || datos.banned) return nada(404);
  // Sin apodo (no debería pasar) va la dirección abreviada, la misma que ya enseña el foro.
  const dueno = { address: yo.member.address, apodo: yo.member.nickname ?? shortAddress(yo.member.address) };
  const pregunta = t.compartir.pregunta;
  const fijos = [dueno.apodo, pregunta, "voteRanking · ", sitioALaVista()].join("");

  if (card === "shelf") {
    const sello = datos.seasons.find((s) => s.closed === req.nextUrl.searchParams.get("season"));
    if (!sello) return nada(404);
    const [titulo, temporada] = [t.temporadas.miEstanteria, t.temporadas.sello(sello.season)];
    const resumen = t.temporadas.detalle(sello.rankings, sello.votes);
    return dibujar(
      <TarjetaDeEstanteria
        titulo={titulo} temporada={temporada} resumen={resumen} dueno={dueno} pregunta={pregunta}
        piezas={PIEZAS.map((pieza) => ({ pieza, etapa: sello.shelf[pieza] ?? 0 }))}
      />, [fijos, titulo, temporada].join(""), resumen);
  }

  const pieza = datos.pieces.find((p) => p.piece === card);
  if (!pieza?.stage) return nada(404);
  const { nombre, objeto } = t.piezas[pieza.piece];
  // Sin decir cuántas etapas tiene la pieza ni cómo se llama la que sigue: eso es secreto.
  const letrero = terminada(pieza) ? t.pieza.completa : t.pieza.forma(pieza.stage);
  // Con el voto oculto la tarjeta no dice en qué ranking votó.
  const titulo = yo.member.votes_hidden ? null : rankingDe(pieza)?.title ?? null;
  const ranking = titulo && rellenar(t.pieza.crecioCon, { ranking: recortar(titulo, 90) });
  return dibujar(
    <TarjetaDePieza
      pieza={pieza.piece} etapa={pieza.stage} nombre={nombre} objeto={objeto} letrero={letrero} ranking={ranking}
      dueno={dueno} pregunta={pregunta}
    />, [fijos, objeto, letrero].join(""), [nombre, ranking ?? "", "voteRanking · ", sitioALaVista()].join(""));
}

async function dibujar(tarjeta: React.ReactElement, gruesas: string, medias: string) {
  const letras = await cargarLetras([{ texto: gruesas, peso: 800 }, { texto: medias, peso: 500 }]);
  return new ImageResponse(tarjeta, { width: 1200, height: 630, fonts: letras, headers: SIN_GUARDAR });
}
