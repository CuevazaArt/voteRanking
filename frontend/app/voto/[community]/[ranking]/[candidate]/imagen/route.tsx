import { ImageResponse } from "next/og";
import { fetchRanking, fetchRankingInfo } from "@/lib/api";
import { displayName } from "@/lib/explorer";
import { colorFor } from "@/lib/palette";

type Params = Promise<{ community: string; ranking: string; candidate: string }>;

const PAPER = ["#f75464", "#ffc66d", "#6aab73", "#56a8f5", "#c77dbb", "#cf8e6d", "#bbb529", "#ffc66d"];

// La imagen "Voté por X" (docs/DISENO.md, sección 8), de 1200 × 630 para que
// se vea bien al pegar el enlace en redes y mensajeros. Lleva una hilera de
// papel picado, el nombre grande y el título del ranking.
export async function GET(_request: Request, { params }: { params: Params }) {
  const { community, ranking, candidate } = await params;
  const [info, rows] = await Promise.all([fetchRankingInfo(community, ranking), fetchRanking(community, ranking)]);
  const row = rows.data.find((r) => r.candidate === candidate);
  if (!info.data || !row) return new Response("No existe", { status: 404 });
  const name = displayName(row);
  const accent = colorFor(candidate);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column",
          backgroundColor: "#1e1f22", backgroundImage: "linear-gradient(135deg, #2b2d30 0%, #16171a 70%)",
          color: "#dfe1e5", fontFamily: "sans-serif",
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
              <div style={{ display: "flex", width: 34, height: 34, backgroundColor: "#1e1f22", transform: "rotate(45deg)" }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "center", padding: "0 70px" }}>
          <div style={{ display: "flex", fontSize: 44, color: "#9da5b0" }}>Voté por</div>
          <div
            style={{
              display: "flex", fontSize: name.length > 16 ? 96 : 132, fontWeight: 900, lineHeight: 1.05,
              borderLeft: `18px solid ${accent}`, paddingLeft: 28, marginTop: 10,
            }}
          >
            {name}
          </div>
          <div style={{ display: "flex", fontSize: 40, marginTop: 26, color: "#dfe1e5" }}>{info.data.title}</div>
        </div>
        <div
          style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "22px 70px", fontSize: 30, backgroundColor: "rgba(255,255,255,0.08)",
          }}
        >
          <div style={{ display: "flex", fontWeight: 800 }}>voteRanking</div>
          <div style={{ display: "flex", color: "#ffc66d" }}>
            {`Lugar ${row.position} · ${row.votes.toLocaleString("es-MX")} ${row.votes === 1 ? "voto" : "votos"}`}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=60" } },
  );
}
