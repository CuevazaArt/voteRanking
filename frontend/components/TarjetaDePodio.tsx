import { PILA_DE_LETRAS } from "@/lib/letrasDeImagen";
import { PAPELES, VERBENA } from "@/lib/verbena";
import { escriturasDe, sitioALaVista } from "@/lib/vistaPrevia";

// Las tarjetas de 1200 × 630 que se ven al pegar un enlace en redes y
// mensajeros (docs/COMPARTIR.md). No son componentes de la página: las dibuja
// next/og (Satori) en el servidor, así que solo usan estilos en línea, todo
// en `display: flex`, y ninguna clase de CSS.

/** El coreano se corta entre palabras, como se escribe; si no, Satori lo
 * corta a media palabra. El japonés no lleva espacios: ahí no se toca. */
const cortes = (texto: string) => (escriturasDe(texto).coreano ? { wordBreak: "keep-all" as const } : {});

/** Ocho banderas de papel picado, con los colores de la identidad. */
const PAPER = [...PAPELES.slice(0, 5), ...PAPELES.slice(0, 3)];

/** Un color "#rrggbb" con transparencia, escrito como rgba() para Satori. */
function rgba(hex: string, alfa: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alfa})`;
}

/** La mezcla de dos colores "#rrggbb": `t` es cuánto del segundo. */
function mezcla(a: string, b: string, t: number): string {
  const [x, y] = [Number.parseInt(a.slice(1), 16), Number.parseInt(b.slice(1), 16)];
  const canal = (d: number) => Math.round(((x >> d) & 255) * (1 - t) + ((y >> d) & 255) * t);
  return `rgb(${canal(16)}, ${canal(8)}, ${canal(0)})`;
}

/** Primer, segundo y tercer lugar: los mismos colores que el podio de la web. */
export const MEDALLAS = [VERBENA.cempasuchil, VERBENA.turquesa, VERBENA.rosa] as const;

/** Un escalón ya listo para dibujar: los textos llegan traducidos. */
export type EscalonDibujado = {
  alto: number;
  color: string;
  centro: boolean;
  /** "1º", "1位"… */
  lugar: string;
  nombre?: string;
  votos?: string;
  /** El dibujo propio como dirección data:, si llegó. */
  dibujo?: string | null;
};

function Banderines() {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "0 30px" }}>
      {PAPER.map((color, i) => (
        <div
          key={i}
          style={{
            display: "flex", width: 118, height: 58 + (i % 2) * 12, backgroundColor: color,
            borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
            alignItems: "center", justifyContent: "center",
          }}
        >
          <div style={{ display: "flex", width: 24, height: 24, backgroundColor: VERBENA.noche, transform: "rotate(45deg)" }} />
        </div>
      ))}
    </div>
  );
}

/** La marca: un podio de tres barras de papel picado (components/Marca.tsx). */
function Marca({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size}>
      <path fill={VERBENA.turquesa} fillRule="evenodd" d="M2 30V14a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v16zM6 16.4l2.2 2.8L6 22l-2.2-2.8z" />
      <path fill={VERBENA.cempasuchil} fillRule="evenodd" d="M12 30V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v25zM16 7.6l2.4 3.2-2.4 3.2-2.4-3.2zM16 17.2l2.2 2.8-2.2 2.8-2.2-2.8z" />
      <path fill={VERBENA.rosa} fillRule="evenodd" d="M22 30V20a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v10zM26 21.2l2 2.6-2 2.6-2-2.6z" />
    </svg>
  );
}

/** Confeti quieto alrededor del podio: rombos y círculos de papel. */
function Confeti() {
  const piezas: Array<[number, number, string, boolean]> = [
    [30, 40, VERBENA.lima, true], [120, 10, VERBENA.rosa, false], [470, 30, VERBENA.jacaranda, true],
    [520, 120, VERBENA.cempasuchil, false], [10, 170, VERBENA.turquesa, false], [560, 220, VERBENA.lima, true],
    [250, 10, VERBENA.cempasuchil, true], [500, 160, VERBENA.rosa, false],
  ];
  return (
    <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: 580, height: 300 }}>
      {piezas.map(([x, y, color, rombo], i) => (
        <div
          key={i}
          style={{
            display: "flex", position: "absolute", left: x, top: y, width: rombo ? 16 : 14, height: rombo ? 16 : 14,
            backgroundColor: color, borderRadius: rombo ? 3 : 7, ...(rombo ? { transform: "rotate(45deg)" } : {}), opacity: 0.85,
          }}
        />
      ))}
    </div>
  );
}

/** El podio de escalones, en el orden en que se ve: segundo, primero, tercero. */
function Podio({ escalones, ancho }: { escalones: EscalonDibujado[]; ancho: number }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", position: "relative", width: ancho, height: "100%" }}>
      <Confeti />
      {escalones.map((e, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 176, margin: "0 6px" }}>
          {e.dibujo ? (
            <img src={e.dibujo} width={e.centro ? 124 : 104} height={e.centro ? 124 : 104} style={{ marginBottom: 8 }} />
          ) : null}
          {e.nombre ? (
            <div
              style={{
                display: "flex", justifyContent: "center", textAlign: "center", width: 176, marginBottom: 10,
                fontSize: e.centro ? 30 : 26, fontWeight: 800, lineHeight: 1.1, color: VERBENA.papel,
              }}
            >
              {e.nombre}
            </div>
          ) : null}
          <div
            style={{
              display: "flex", flexDirection: "column", alignItems: "center", width: 176, height: e.alto,
              backgroundColor: e.color, backgroundImage: `linear-gradient(180deg, ${e.color} 0%, ${e.color} 50%, ${mezcla(e.color, VERBENA.noche, 0.3)} 100%)`,
              borderTopLeftRadius: 18, borderTopRightRadius: 18, color: VERBENA.noche,
              boxShadow: e.centro ? `0 0 46px ${rgba(e.color, 0.55)}` : "none",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-around", width: "100%", padding: "10px 22px 0" }}>
              {[0, 1, 2].map((k) => (
                <div key={k} style={{ display: "flex", width: 12, height: 12, backgroundColor: VERBENA.noche, transform: "rotate(45deg)", opacity: 0.55 }} />
              ))}
            </div>
            <div style={{ display: "flex", fontSize: e.centro ? 58 : 48, fontWeight: 800, lineHeight: 1, marginTop: 8 }}>{e.lugar}</div>
            {e.votos ? <div style={{ display: "flex", fontSize: 24, fontWeight: 500, lineHeight: 1, marginTop: 8 }}>{e.votos}</div> : null}
          </div>
        </div>
      ))}
    </div>
  );
}

function Pie({ invitacion }: { invitacion: string }) {
  const sitio = sitioALaVista();
  return (
    <div
      style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "0 60px", height: 78, fontSize: 32, backgroundColor: VERBENA.noche2,
        borderTop: `4px solid ${VERBENA.linea}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", fontWeight: 800 }}>
        <Marca size={40} />
        <div style={{ display: "flex", marginLeft: 14 }}>voteRanking</div>
        {sitio ? <div style={{ display: "flex", marginLeft: 20, fontSize: 25, color: VERBENA.tenue }}>{sitio}</div> : null}
      </div>
      <div style={{ display: "flex", color: VERBENA.cempasuchil, fontWeight: 800 }}>{`${invitacion} →`}</div>
    </div>
  );
}

const FONDO = {
  width: "100%", height: "100%", display: "flex", flexDirection: "column" as const,
  backgroundColor: VERBENA.noche,
  backgroundImage: `radial-gradient(circle at 78% 70%, ${VERBENA.noche3} 0%, ${VERBENA.noche} 62%)`,
  color: VERBENA.papel, fontFamily: PILA_DE_LETRAS,
};

/** La tarjeta de un ranking: su título a la izquierda y su podio a la derecha. */
export function TarjetaDeRanking(props: {
  titulo: string;
  tamano: number;
  /** "El podio de hoy". */
  etiqueta: string;
  /** Debajo del título: los votos de hoy o la invitación a ser el primero. */
  nota?: string;
  notaResaltada?: boolean;
  invitacion: string;
  escalones: EscalonDibujado[];
}) {
  return (
    <div style={FONDO}>
      <Banderines />
      <div style={{ display: "flex", flexGrow: 1, padding: "0 40px 0 64px" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 520, paddingBottom: 16 }}>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 500, color: VERBENA.tenue, letterSpacing: 1 }}>{props.etiqueta}</div>
          <div style={{ display: "flex", fontSize: props.tamano, fontWeight: 800, lineHeight: 1.08, marginTop: 12, ...cortes(props.titulo) }}>{props.titulo}</div>
          {props.nota ? (
            <div
              style={{
                display: "flex", fontSize: 30, fontWeight: props.notaResaltada ? 800 : 500, marginTop: 22,
                color: props.notaResaltada ? VERBENA.cempasuchil : VERBENA.tenue, ...cortes(props.nota),
              }}
            >
              {props.nota}
            </div>
          ) : null}
        </div>
        <div style={{ display: "flex", flexGrow: 1, justifyContent: "flex-end", paddingTop: 20 }}>
          <Podio escalones={props.escalones} ancho={576} />
        </div>
      </div>
      <Pie invitacion={props.invitacion} />
    </div>
  );
}

/** La tarjeta de la portada y de las páginas que no traen la suya. */
export function TarjetaDePortada(props: {
  nombre: string;
  lema: string;
  tamano: number;
  invitacion: string;
  escalones: EscalonDibujado[];
}) {
  return (
    <div style={FONDO}>
      <Banderines />
      <div style={{ display: "flex", flexGrow: 1, padding: "0 40px 0 64px" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 540, paddingBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <Marca size={76} />
            <div style={{ display: "flex", fontSize: 64, fontWeight: 800, marginLeft: 18, letterSpacing: -1 }}>{props.nombre}</div>
          </div>
          <div style={{ display: "flex", fontSize: props.tamano, fontWeight: 800, lineHeight: 1.1, marginTop: 24, color: VERBENA.cempasuchil, ...cortes(props.lema) }}>
            {props.lema}
          </div>
        </div>
        <div style={{ display: "flex", flexGrow: 1, justifyContent: "flex-end", paddingTop: 20 }}>
          <Podio escalones={props.escalones} ancho={576} />
        </div>
      </div>
      <Pie invitacion={props.invitacion} />
    </div>
  );
}
