import { ImageResponse } from "next/og";
import { fetchRanking, fetchRankingInfo } from "@/lib/api";
import { displayName } from "@/lib/explorer";
import { textos } from "@/lib/i18n";
import { colorFor } from "@/lib/palette";
import { withPlaces } from "@/lib/places";
import { sitioALaVista } from "@/lib/vistaPrevia";
import { PAPELES, VERBENA } from "@/lib/verbena";

type Params = Promise<{ lang: string; community: string; ranking: string; candidate: string }>;

// Ocho banderas de papel picado, con los colores de la identidad.
const PAPER = [...PAPELES.slice(0, 5), ...PAPELES.slice(0, 3)];

// La imagen "Voté por X" (docs/DISENO.md, sección 8), de 1200 × 630 para que
// se vea bien al pegar el enlace en redes y mensajeros. Lleva una hilera de
// papel picado, el nombre grande y el título del ranking, en el idioma de la ruta.
export async function GET(_request: Request, { params }: { params: Params }) {
  const { lang, community, ranking, candidate } = await params;
  const t = textos(lang).compartido;
  const [info, rows] = await Promise.all([
    fetchRankingInfo(community, ranking, lang), fetchRanking(community, ranking, "today", undefined, lang),
  ]);
  const row = withPlaces(rows.data).find((r) => r.candidate === candidate);
  if (!info.data || !row) return new Response(t.noExiste, { status: 404 });
  const name = displayName(row);
  const accent = colorFor(candidate);
  const sitio = sitioALaVista();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column",
          backgroundColor: VERBENA.noche, backgroundImage: `linear-gradient(135deg, ${VERBENA.noche3} 0%, ${VERBENA.noche} 70%)`,
          color: VERBENA.papel, fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", padding: "0 30px" }}>
          {PAPER.map((color, i) => (
            <div
              key={i}
              style={{
                display: "flex", width: 118, height: 92 + (i % 2) * 14, backgroundColor: color,
                borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
                alignItems: "center", justifyContent: "center",
              }}
            >
              <div style={{ display: "flex", width: 34, height: 34, backgroundColor: VERBENA.noche, transform: "rotate(45deg)" }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "center", padding: "0 70px" }}>
          <div style={{ display: "flex", fontSize: 44, color: VERBENA.tenue }}>{t.votePor}</div>
          <div
            style={{
              display: "flex", fontSize: name.length > 16 ? 96 : 132, fontWeight: 900, lineHeight: 1.05,
              borderLeft: `18px solid ${accent}`, paddingLeft: 28, marginTop: 10,
            }}
          >
            {name}
          </div>
          <div style={{ display: "flex", fontSize: 40, marginTop: 26, color: VERBENA.papel }}>{info.data.title}</div>
        </div>
        <div
          style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "22px 70px", fontSize: 30, backgroundColor: VERBENA.noche2,
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", fontWeight: 800 }}>voteRanking</div>
            {sitio ? <div style={{ display: "flex", marginLeft: 20, fontSize: 25, color: VERBENA.tenue }}>{sitio}</div> : null}
          </div>
          <div style={{ display: "flex", color: VERBENA.cempasuchil }}>
            {t.pieDeImagen(row.rank, row.votes)}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=60" } },
  );
}
