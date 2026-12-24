import { ImageResponse } from "next/og";
import { Banderines, Marca, Medallon } from "@/components/TarjetaDePodio";
import { fetchIdentities, fetchThreadCard } from "@/lib/api";
import { avatarSvg } from "@/lib/avatar";
import { abreviar, extracto } from "@/lib/comentarios";
import { idiomaDe, textos } from "@/lib/i18n";
import { imagenDe } from "@/lib/imagenes";
import { cargarLetras, dibujoComoDatos, PILA_DE_LETRAS } from "@/lib/letrasDeImagen";
import { VERBENA } from "@/lib/verbena";
import { recortar, sitioALaVista, tamanoDeTitulo } from "@/lib/vistaPrevia";

type Params = Promise<{ lang: string; id: string }>;

// La imagen del enlace de una conversación, de 1200 × 630: su título, cómo
// empieza, quién la abrió y de qué ranking es. Solo existe si el mensaje que la
// abre lo puede leer cualquiera (Forum.shared_thread en el lector).
export async function GET(request: Request, { params }: { params: Params }) {
  const { lang, id } = await params;
  const idioma = idiomaDe(lang);
  const todos = textos(idioma);
  const t = todos.foro.compartir;
  const numero = Number(id);
  const { data: hilo } = Number.isSafeInteger(numero) && numero > 0 ? await fetchThreadCard(numero, idioma) : { data: null };
  if (!hilo) return new Response(todos.comentarios.pagina.noExiste, { status: 404 });

  const propia = hilo.face ? imagenDe(hilo.face) : null;
  const [cuentas, dibujo] = await Promise.all([
    fetchIdentities([hilo.author]), propia ? dibujoComoDatos(new URL(propia.archivo, request.url)) : null,
  ]);
  const apodo = cuentas?.[hilo.author]?.nickname ?? abreviar(hilo.author);
  // Quien no tiene cuenta, o la borró, sale con la silueta.
  const retrato = `data:image/svg+xml;base64,${Buffer.from(avatarSvg(cuentas && !cuentas[hilo.author] ? null : hilo.author, 104)).toString("base64")}`;
  const titulo = recortar(hilo.title, 90);
  const empieza = extracto(hilo.body, 150);
  const abajo = hilo.ranking ? recortar(hilo.ranking.title, 46) : todos.foro.tipos[hilo.kind];
  const pie = sitioALaVista() || "voteRanking";
  const letras = await cargarLetras([
    { texto: titulo + abajo + pie + todos.foro.titulo, peso: 800 }, { texto: empieza + apodo, peso: 500 },
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", fontFamily: PILA_DE_LETRAS, fontWeight: 500,
          color: VERBENA.papel, backgroundColor: VERBENA.noche,
          backgroundImage: `linear-gradient(135deg, ${VERBENA.noche3} 0%, ${VERBENA.noche} 70%)`,
        }}
      >
        <Banderines />
        <div style={{ display: "flex", flexGrow: 1, alignItems: "center", padding: "0 64px" }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", fontSize: 30, fontWeight: 800, color: VERBENA.cempasuchil }}>{todos.foro.titulo}</div>
            <div style={{ display: "flex", fontSize: tamanoDeTitulo(titulo, true) + 8, fontWeight: 800, lineHeight: 1.12, marginTop: 10 }}>{titulo}</div>
            <div style={{ display: "flex", fontSize: 32, lineHeight: 1.3, marginTop: 20, color: VERBENA.tenue }}>{empieza}</div>
            <div style={{ display: "flex", alignItems: "center", fontSize: 28, marginTop: 24 }}>
              <img src={retrato} width={52} height={52} style={{ borderRadius: 26, marginRight: 14 }} />
              {apodo}
            </div>
          </div>
          {/* En medallón, como en todas las tarjetas: el papel picado es solo de Verbena (docs/DISFRACES.md). */}
          {dibujo && <div style={{ display: "flex", marginLeft: 44 }}><Medallon dibujo={dibujo} lado={240} /></div>}
        </div>
        <div
          style={{
            display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 800,
            padding: "22px 64px", fontSize: 30, backgroundColor: VERBENA.noche2,
          }}
        >
          <div style={{ display: "flex" }}>{abajo}</div>
          <div style={{ display: "flex", alignItems: "center", color: VERBENA.cempasuchil }}>
            <div style={{ display: "flex", marginRight: 14 }}><Marca size={40} /></div>
            {pie}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: letras, headers: { "Cache-Control": "public, max-age=60" } },
  );
}
