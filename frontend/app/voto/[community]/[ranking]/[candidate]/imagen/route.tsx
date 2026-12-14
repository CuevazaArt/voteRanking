import { ImageResponse } from "next/og";
import { fetchRanking, fetchRankingInfo } from "@/lib/api";
import { displayName } from "@/lib/explorer";
import { colorFor } from "@/lib/palette";

type Params = Promise<{ community: string; ranking: string; candidate: string }>;

const PAPER = ["#ff4d6d", "#ffb703", "#06d6a0", "#3a86ff", "#8338ec", "#ff006e", "#8ac926", "#ffb703"];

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
          backgroundColor: "#14092e", backgroundImage: "linear-gradient(135deg, #2b1055 0%, #0b0b1a 70%)",
          color: "#f3f3f3", fontFamily: "sans-serif",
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
              <div style={{ display: "flex", width: 34, height: 34, backgroundColor: "#14092e", transform: "rotate(45deg)" }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "center", padding: "0 70px" }}>
          <div style={{ display: "flex", fontSize: 44, color: "#c9c9dc" }}>Voté por</div>
          <div
            style={{
              display: "flex", fontSize: name.length > 16 ? 96 : 132, fontWeight: 900, lineHeight: 1.05,
              borderLeft: `18px solid ${accent}`, paddingLeft: 28, marginTop: 10,
            }}
          >
            {name}
          </div>
          <div style={{ display: "flex", fontSize: 40, marginTop: 26, color: "#f3f3f3" }}>{info.data.title}</div>
        </div>
        <div
          style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "22px 70px", fontSize: 30, backgroundColor: "rgba(255,255,255,0.08)",
          }}
        >
          <div style={{ display: "flex", fontWeight: 800 }}>voteRanking</div>
          <div style={{ display: "flex", color: "#ffd166" }}>
            {`Lugar ${row.position} · ${row.votes.toLocaleString("es-MX")} ${row.votes === 1 ? "voto" : "votos"}`}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=60" } },
  );
}
