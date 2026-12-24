import { ImageResponse } from "next/og";
import { fetchRanking, fetchTopicInfo } from "@/lib/api";
import { displayName } from "@/lib/explorer";
import { textos } from "@/lib/i18n";
import { colorFor } from "@/lib/palette";
import { withPlaces } from "@/lib/places";
import { GUARDAR_LA_TARJETA, sitioALaVista } from "@/lib/vistaPrevia";
import { PAPELES, VERBENA } from "@/lib/verbena";

type Params = Promise<{ lang: string; topic: string; candidate: string }>;

// Ocho banderines de fiesta, con los colores de la identidad: los de la base (docs/DISFRACES.md).
const PAPER = [...PAPELES.slice(0, 5), ...PAPELES.slice(0, 3)];

// La imagen "Voté por X" (docs/DISENO.md, sección 8), de 1200 × 630 para que
// se vea bien al pegar el enlace en redes y mensajeros. Lleva una hilera de
// papel picado, el nombre grande y el título del tema, en el idioma de la ruta.
export async function GET(_request: Request, { params }: { params: Params }) {
  const { lang, topic, candidate } = await params;
  const t = textos(lang).compartido;
  const [info, rows] = await Promise.all([
    fetchTopicInfo(topic, lang), fetchRanking(topic, "today", undefined, lang),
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
            <svg key={i} width={118} height={104 + (i % 2) * 16} viewBox={`0 0 118 ${104 + (i % 2) * 16}`}>
              <path d={`M3 0H115L62 ${104 + (i % 2) * 16 - 5}Q59 ${104 + (i % 2) * 16} 56 ${104 + (i % 2) * 16 - 5}Z`} fill={color} />
              <circle cx={59} cy={(104 + (i % 2) * 16) * 0.3} r={(104 + (i % 2) * 16) * 0.11} fill={VERBENA.noche} />
            </svg>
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
            {/* "Voté por X" con 0 votos se contradice: el conteo todavía no trae ese voto. */}
            {row.votes > 0 ? t.pieDeImagen(row.rank, row.votes) : null}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": GUARDAR_LA_TARJETA } },
  );
}
