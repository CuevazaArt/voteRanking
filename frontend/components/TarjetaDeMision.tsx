import type { ReactNode } from "react";
import { avatarSvg } from "@/lib/avatar";
import { PILA_DE_LETRAS } from "@/lib/letrasDeImagen";
import { piezaSvg } from "@/lib/misiones/dibujos";
import { VERBENA } from "@/lib/verbena";
import { escriturasDe, sitioALaVista } from "@/lib/vistaPrevia";

// Las tarjetas de las misiones, de 1200 × 630 (docs/MISIONES.md). Las dibuja
// next/og (Satori) en el servidor: solo estilos en línea y todo en `flex`.
// Llevan el avatar y el apodo de su dueño, nunca su wallet.

const datos = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
const cortes = (texto: string) => (escriturasDe(texto).coreano ? { wordBreak: "keep-all" as const } : {});

export type Dueno = { address: string; apodo: string };

function Marco({ children, dueno, pregunta }: { children: ReactNode; dueno: Dueno; pregunta: string }) {
  const sitio = sitioALaVista();
  return (
    <div
      style={{
        width: "100%", height: "100%", display: "flex", flexDirection: "column", color: VERBENA.papel, fontFamily: PILA_DE_LETRAS,
        backgroundColor: VERBENA.noche, backgroundImage: `linear-gradient(135deg, ${VERBENA.noche3} 0%, ${VERBENA.noche} 70%)`,
      }}
    >
      <div style={{ display: "flex", flexGrow: 1 }}>{children}</div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 56px", backgroundColor: VERBENA.noche2 }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={datos(avatarSvg(dueno.address, 128))} width={64} height={64} style={{ borderRadius: 32 }} alt="" />
          <div style={{ display: "flex", marginLeft: 18, fontSize: 32, fontWeight: 800 }}>{dueno.apodo}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 800, color: VERBENA.cempasuchil }}>{pregunta}</div>
          <div style={{ display: "flex", fontSize: 24, color: VERBENA.tenue }}>{["voteRanking", sitio].filter(Boolean).join(" · ")}</div>
        </div>
      </div>
    </div>
  );
}

/** Los rayos de fiesta detrás del medallón, para una pieza con vida o terminada. */
function rayosSvg(color: string): string {
  const rayos = Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8, b = a + Math.PI / 20;
    const p = (r: number, t: number) => `${(260 + r * Math.cos(t)).toFixed(1)} ${(260 + r * Math.sin(t)).toFixed(1)}`;
    return `<path d="M${p(150, a)}L${p(258, a)}L${p(258, b)}L${p(150, b)}Z" fill="${color}" opacity="0.3"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="520" viewBox="0 0 520 520">${rayos}</svg>`;
}

/** El aro del medallón madura con la pieza: de la línea tenue del boceto al oro de la fiesta. */
const ARO = [VERBENA.linea, VERBENA.tenue, VERBENA.turquesa, VERBENA.rosa, VERBENA.cempasuchil];

/**
 * Una pieza y la etapa a la que llegó, con su camino: las cinco etapas en
 * fila, a color las que ya ganó y en boceto las que faltan. `ranking` va solo
 * si su dueño no oculta sus votos.
 */
export function TarjetaDePieza({ pieza, etapa, nombre, objeto, letrero, ranking, camino, dueno, pregunta }: {
  pieza: string; etapa: number; nombre: string; objeto: string; letrero: string; ranking: string | null; camino: string;
  dueno: Dueno; pregunta: string;
}) {
  const aro = ARO[Math.max(1, Math.min(5, etapa)) - 1];
  return (
    <Marco dueno={dueno} pregunta={pregunta}>
      <div style={{ display: "flex", position: "relative", width: 520, alignItems: "center", justifyContent: "center" }}>
        {etapa >= 4 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={datos(rayosSvg(aro))} width={520} height={520} alt="" style={{ position: "absolute", left: 0, top: 5 }} />
        ) : null}
        <div
          style={{
            display: "flex", width: 400, height: 400, borderRadius: 200, alignItems: "center", justifyContent: "center",
            backgroundColor: VERBENA.noche3, border: `${etapa >= 3 ? 10 : 6}px ${etapa === 1 ? "dashed" : "solid"} ${aro}`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={datos(piezaSvg(pieza, etapa, 640))} width={320} height={320} alt="" />
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexShrink: 1, width: 600, justifyContent: "center", paddingRight: 56 }}>
        <div style={{ display: "flex", fontSize: 32, color: VERBENA.tenue, ...cortes(nombre) }}>{nombre}</div>
        <div style={{ display: "flex", fontSize: 72, fontWeight: 800, lineHeight: 1.05, marginTop: 4, ...cortes(objeto) }}>{objeto}</div>
        <div style={{ display: "flex", fontSize: 32, fontWeight: 800, marginTop: 12, color: VERBENA.cempasuchil, ...cortes(letrero) }}>{letrero}</div>
        {ranking ? <div style={{ display: "flex", fontSize: 28, marginTop: 14, lineHeight: 1.2, ...cortes(ranking) }}>{ranking}</div> : null}
        <div style={{ display: "flex", fontSize: 22, marginTop: 22, color: VERBENA.tenue, ...cortes(camino) }}>{camino}</div>
        <div style={{ display: "flex", marginTop: 8 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              style={{
                display: "flex", width: 88, height: 88, marginRight: 12, borderRadius: 44, alignItems: "center", justifyContent: "center",
                backgroundColor: n <= etapa ? VERBENA.noche3 : VERBENA.noche2,
                border: `${n === etapa ? 5 : 3}px solid ${n === etapa ? VERBENA.cempasuchil : n < etapa ? ARO[n - 1] : VERBENA.linea}`,
              }}
            >
              {/* Lo que falta se ve en boceto, tenue: se sabe que hay más, sin enseñarlo todo. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={datos(piezaSvg(pieza, n <= etapa ? n : 1, 256, n <= etapa ? 1 : 0.3))} width={66} height={66} alt="" />
            </div>
          ))}
        </div>
      </div>
    </Marco>
  );
}

/** La estantería entera, como quedó al cerrar una temporada. */
export function TarjetaDeEstanteria({ titulo, temporada, resumen, piezas, dueno, pregunta }: {
  titulo: string; temporada: string; resumen: string; piezas: { pieza: string; etapa: number }[]; dueno: Dueno; pregunta: string;
}) {
  const filas = [piezas.slice(0, 7), piezas.slice(7)];
  return (
    <Marco dueno={dueno} pregunta={pregunta}>
      <div style={{ display: "flex", flexDirection: "column", width: "100%", padding: "30px 56px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 56, fontWeight: 800, ...cortes(titulo) }}>{titulo}</div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <div
              style={{
                display: "flex", fontSize: 32, fontWeight: 800, color: VERBENA.noche, backgroundColor: VERBENA.cempasuchil,
                padding: "6px 24px", borderRadius: 30,
              }}
            >
              {temporada}
            </div>
            <div style={{ display: "flex", fontSize: 24, marginTop: 6, color: VERBENA.tenue }}>{resumen}</div>
          </div>
        </div>
        {filas.map((fila, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", marginTop: i ? 14 : 18 }}>
            <div style={{ display: "flex", justifyContent: "space-around", padding: "0 12px" }}>
              {fila.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.pieza} src={datos(piezaSvg(p.pieza, p.etapa, 256, p.etapa ? 1 : 0.35))} width={138} height={138} alt="" />
              ))}
            </div>
            <div style={{ display: "flex", height: 14, marginTop: 4, borderRadius: 7, backgroundColor: "#c9803f" }} />
          </div>
        ))}
      </div>
    </Marco>
  );
}
