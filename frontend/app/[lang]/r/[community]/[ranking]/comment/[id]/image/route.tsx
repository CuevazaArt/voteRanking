import { ImageResponse } from "next/og";
import { fetchComment, fetchIdentities } from "@/lib/api";
import { abreviar, extracto, letraDeImagen } from "@/lib/comentarios";
import { avatarSvg } from "@/lib/avatar";
import { idiomaDe, textos } from "@/lib/i18n";
import { sitioALaVista } from "@/lib/vistaPrevia";
import { PAPELES, VERBENA } from "@/lib/verbena";

type Params = Promise<{ lang: string; community: string; ranking: string; id: string }>;

// Una tira de papel picado arriba, como en la imagen "Voté por X".
const PAPER = [...PAPELES.slice(0, 5), ...PAPELES.slice(0, 3)];
const MAXIMO = 280;

// La captura de un comentario (docs/COMENTARIOS.md): 1200 × 630 para que se vea
// bien al pegar su enlace en redes y mensajeros, o para bajarla y subirla como
// imagen. Lleva el comentario (recortado si es largo), quién lo dijo (su
// avatar y su apodo, docs/CUENTA.md) y el título del ranking.
export async function GET(_request: Request, { params }: { params: Params }) {
  const { lang, community, ranking, id } = await params;
  const idioma = idiomaDe(lang);
  const t = textos(idioma).comentarios.pagina;
  const numero = Number(id);
  const { data: c } = Number.isInteger(numero) && numero > 0 ? await fetchComment(numero, idioma) : { data: null };
  if (!c || c.ranking.community !== community || c.ranking.slug !== ranking) {
    return new Response(t.noExiste, { status: 404 });
  }
  const texto = extracto(c.body.replace(/\s+/g, " "), MAXIMO);
  const cuentas = await fetchIdentities([c.author]);
  const apodo = cuentas?.[c.author]?.nickname ?? abreviar(c.author);
  // Quien no tiene cuenta, o la borró, sale con la silueta.
  const dibujo = cuentas && !cuentas[c.author] ? null : c.author;
  const retrato = `data:image/svg+xml;base64,${Buffer.from(avatarSvg(dibujo, 104)).toString("base64")}`;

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
                display: "flex", width: 118, height: 64 + (i % 2) * 12, backgroundColor: color,
                borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
              }}
            />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "center", padding: "0 76px" }}>
          <div style={{ display: "flex", fontSize: 34, color: VERBENA.tenue }}>{t.dijo}</div>
          <div
            style={{
              display: "flex", fontSize: letraDeImagen(texto), fontWeight: 700, lineHeight: 1.2,
              borderLeft: `14px solid ${VERBENA.cempasuchil}`, paddingLeft: 30, marginTop: 14,
            }}
          >
            {`“${texto}”`}
          </div>
          <div style={{ display: "flex", alignItems: "center", fontSize: 28, marginTop: 22, color: VERBENA.tenue }}>
            <img src={retrato} width={52} height={52} style={{ borderRadius: 26, marginRight: 14 }} />
            {apodo}
          </div>
        </div>
        <div
          style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "22px 76px", fontSize: 30, backgroundColor: VERBENA.noche2,
          }}
        >
          <div style={{ display: "flex", fontWeight: 800 }}>{extracto(c.ranking.title, 48)}</div>
          <div style={{ display: "flex", color: VERBENA.cempasuchil }}>{sitioALaVista() || t.pie}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=60" } },
  );
}
