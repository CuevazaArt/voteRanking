import { ImageResponse } from "next/og";
import { fetchRanking, fetchRankingInfo } from "@/lib/api";
import { displayName } from "@/lib/explorer";
import { textos } from "@/lib/i18n";
import { PAPELES, VERBENA } from "@/lib/verbena";
import { podioDeImagen } from "@/lib/vistaPrevia";

type Params = Promise<{ lang: string; community: string; ranking: string }>;

// Ocho banderas de papel picado, con los colores de la identidad.
const PAPER = [...PAPELES.slice(0, 5), ...PAPELES.slice(0, 3)];
// Primer, segundo y tercer lugar: los mismos colores que el podio de la web.
const MEDALLAS = [VERBENA.cempasuchil, VERBENA.turquesa, VERBENA.rosa];

// La imagen de vista previa del enlace de un ranking (docs/COMPARTIR.md), de
// 1200 × 630: el título y, si se puede, el podio del momento. Solo lleva
// texto y papel picado: ninguna imagen de los candidatos. Los nombres salen
// solo si los tres primeros tienen imagen propia registrada (lib/vistaPrevia.ts).
export async function GET(_request: Request, { params }: { params: Params }) {
  const { lang, community, ranking } = await params;
  const todos = textos(lang);
  const t = todos.compartir.imagen;
  const [info, rows] = await Promise.all([
    fetchRankingInfo(community, ranking, lang), fetchRanking(community, ranking, "today", undefined, lang),
  ]);
  if (!info.data) return new Response(todos.compartido.noExiste, { status: 404 });
  const podio = podioDeImagen(rows.data, displayName);
  const sinVotos = rows.data.every((r) => r.votes <= 0);
  const title = info.data.title;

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
                display: "flex", width: 118, height: 62 + (i % 2) * 12, backgroundColor: color,
                borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
                alignItems: "center", justifyContent: "center",
              }}
            >
              <div style={{ display: "flex", width: 26, height: 26, backgroundColor: VERBENA.noche, transform: "rotate(45deg)" }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "center", padding: "0 70px" }}>
          <div
            style={{
              display: "flex", fontSize: podio.length ? (title.length > 44 ? 46 : 56) : (title.length > 44 ? 68 : 84),
              fontWeight: 900, lineHeight: 1.1,
            }}
          >
            {title}
          </div>
          {podio.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", marginTop: 26 }}>
              <div style={{ display: "flex", fontSize: 28, color: VERBENA.tenue, marginBottom: 6 }}>{t.podio}</div>
              {podio.map((p, i) => (
                <div key={p.candidato} style={{ display: "flex", alignItems: "center", marginTop: 12 }}>
                  <div
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "center", width: 84, height: 64,
                      borderRadius: 16, backgroundColor: MEDALLAS[Math.min(p.lugar, 3) - 1], color: VERBENA.noche,
                      fontSize: 38, fontWeight: 900,
                    }}
                  >
                    {todos.comun.lugar(p.lugar)}
                  </div>
                  <div style={{ display: "flex", flexGrow: 1, marginLeft: 22, fontSize: i === 0 ? 52 : 44, fontWeight: 800 }}>
                    {p.nombre.length > 26 ? `${p.nombre.slice(0, 25)}…` : p.nombre}
                  </div>
                  <div style={{ display: "flex", fontSize: 32, color: VERBENA.tenue }}>{todos.comun.votos(p.votos)}</div>
                </div>
              ))}
            </div>
          ) : sinVotos ? (
            <div style={{ display: "flex", fontSize: 40, marginTop: 28, color: VERBENA.cempasuchil }}>{t.sinVotos}</div>
          ) : null}
        </div>
        <div
          style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "22px 70px", fontSize: 30, backgroundColor: VERBENA.noche2,
          }}
        >
          <div style={{ display: "flex", fontWeight: 800 }}>voteRanking</div>
          <div style={{ display: "flex", color: VERBENA.cempasuchil }}>{t.invitacion}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=60" } },
  );
}
