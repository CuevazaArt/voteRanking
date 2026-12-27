import type { ReactNode } from "react";
import { caida, type Mana } from "@/lib/cleanCount";

// Los dibujos de Clean Count (docs/CLEAN_COUNT.md): originales, de este
// proyecto. Quien finge es siempre la misma capa con dos ojos: no se parece a
// nadie. La burla es a la maña. Los colores salen de las variables del sitio.

const NOCHE = "var(--bg)";
const PAPEL = "var(--text)";
const TENUE = "var(--muted)";
const CAPA = "var(--line-campo)";
const COLORES = ["var(--cempasuchil)", "var(--turquesa)", "var(--rosa)", "var(--jacaranda)", "var(--lima)"];

/** Siete máscaras de papel: su forma, sus ojos y su boca, en una caja de -20 a 20. */
const FORMAS: { d: string; ojos: "puntos" | "gato" | "risa"; boca?: string }[] = [
  { d: "M-15-4C-15-16 15-16 15-4C15 10 7 17 0 17C-7 17-15 10-15-4Z", ojos: "puntos", boca: "M-5 9Q0 13 5 9" },
  { d: "M-17-13L-8-9Q0-12 8-9L17-13C18 2 12 15 0 15C-12 15-18 2-17-13Z", ojos: "gato", boca: "M-4 8L0 11L4 8" },
  { d: "M-14-14H14V6Q14 16 0 16Q-14 16-14 6Z", ojos: "puntos", boca: "M-5 9H5" },
  { d: "M0-18L6-11L15-11L13-2L16 7L6 9L0 17L-6 9L-16 7L-13-2L-15-11L-6-11Z", ojos: "puntos", boca: "M-3.5 6Q0 9 3.5 6" },
  { d: "M-12-16Q0-20 12-16Q17 0 10 12Q0 21-10 12Q-17 0-12-16Z", ojos: "risa", boca: "M-4 10Q0 7 4 10" },
  { d: "M-18-6Q-9-15 0-8Q9-15 18-6Q16 9 5 8Q0 5-5 8Q-16 9-18-6Z", ojos: "gato" },
  { d: "M0-17C10-17 16-8 16 1C16 11 9 16 0 16C-9 16-16 11-16 1C-16-8-10-17 0-17Z", ojos: "risa", boca: "M-5 8Q0 13 5 8" },
];

function Mascara({ i, x = 0, y = 0, escala = 1, giro = 0 }: { i: number; x?: number; y?: number; escala?: number; giro?: number }) {
  const { d, ojos, boca } = FORMAS[i % FORMAS.length];
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${escala})`}>
      <path d={d} fill="#07041a" opacity={0.45} transform="translate(1.4 2)" />
      <path d={d} fill={COLORES[(i * 3 + Math.floor(i / 5)) % COLORES.length]} />
      {ojos === "puntos" && <path d="M-6-2h.01M6-2h.01" stroke={NOCHE} strokeWidth={6.6} strokeLinecap="round" />}
      {ojos === "gato" && <path d="M-11-3Q-6-7-2.5-1Q-7 2-11-3ZM11-3Q6-7 2.5-1Q7 2 11-3Z" fill={NOCHE} />}
      {ojos === "risa" && <path d="M-10-2Q-6-7-2-2M10-2Q6-7 2-2" stroke={NOCHE} strokeWidth={2.6} fill="none" strokeLinecap="round" />}
      {boca && <path d={boca} stroke={NOCHE} strokeWidth={2.2} fill="none" strokeLinecap="round" />}
    </g>
  );
}

/** Una capa con dos ojos. Con `manos`, lo que carga le sale de las manos. */
function Capa({ x, y, escala = 1, manos = false }: { x: number; y: number; escala?: number; manos?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`}>
      <path d="M-62 96C-60 40-46 8-24-8C-22-34 22-34 24-8C46 8 60 40 62 96Z" fill={CAPA} />
      <path d="M-62 96C-60 40-46 8-24-8C-14 10-20 60-30 96Z" fill="var(--line)" opacity={0.6} />
      <path d="M-17-6C-17-24 17-24 17-6C17 8 9 15 0 15C-9 15-17 8-17-6Z" fill={NOCHE} />
      <path d="M-6-4h.01M6-4h.01" stroke={PAPEL} strokeWidth={6} strokeLinecap="round" />
      {manos && <path d="M-8 44h.01M8 44h.01" stroke={PAPEL} strokeWidth={16} strokeLinecap="round" />}
    </g>
  );
}

function Escena({ nombre, caja, children }: { nombre: string; caja: string; children: ReactNode }) {
  return <svg className="mana-escena" viewBox={caja} role="img" aria-label={nombre}>{children}</svg>;
}

/** The Crowd of One: una figura con nueve máscaras en palitos. */
function Multitud({ nombre }: { nombre: string }) {
  const puestas = Array.from({ length: 9 }, (_, i) => {
    const arriba = i < 6;
    const a = ((arriba ? -72 + i * 28.8 : -40 + (i - 6) * 40) * Math.PI) / 180;
    const r = arriba ? 126 : 82;
    return { x: Math.round(150 + r * Math.sin(a) * 0.98), y: Math.round(158 - r * Math.cos(a)), giro: Math.round((a * 180) / Math.PI * 0.4) };
  });
  return (
    <Escena nombre={nombre} caja="0 0 300 200">
      {puestas.map((m, i) => <path key={i} d={`M150 160L${m.x} ${m.y}`} stroke={TENUE} strokeWidth={2.6} strokeLinecap="round" />)}
      <Capa x={150} y={132} escala={0.72} manos />
      {puestas.map((m, i) => <Mascara key={i} i={i} x={m.x} y={m.y} giro={m.giro} escala={1.02} />)}
    </Escena>
  );
}

/** The Robot Choir: cinco iguales, la misma nota al mismo tiempo. */
function Coro({ nombre }: { nombre: string }) {
  return (
    <Escena nombre={nombre} caja="0 0 300 200">
      <path d="M18 168H282V184H18Z" fill="var(--bg-3)" />
      <path d="M18 168H282" stroke={CAPA} strokeWidth={3} />
      {Array.from({ length: 5 }, (_, i) => (
        <g key={i} transform={`translate(${42 + i * 54} 118)`}>
          <path d="M0-37V-46" stroke={TENUE} strokeWidth={2.6} strokeLinecap="round" />
          <path d="M0-48h.01" stroke="var(--rosa)" strokeWidth={7} strokeLinecap="round" />
          <rect x={-18} y={-37} width={36} height={30} rx={7} fill="var(--turquesa)" />
          <path d="M-8-25h.01M8-25h.01" stroke={NOCHE} strokeWidth={6.4} strokeLinecap="round" />
          <ellipse cx={0} cy={-14} rx={5} ry={4} fill={NOCHE} />
          <rect x={-15} y={-3} width={30} height={32} rx={6} fill="var(--jacaranda)" />
          <path d="M-8 6H8M-8 13H8M-8 20H2" stroke={NOCHE} strokeWidth={2.2} strokeLinecap="round" opacity={0.7} />
          <path d="M-15 3L-22 18M15 3L22 18M-7 29V49M7 29V49" stroke={TENUE} strokeWidth={4} strokeLinecap="round" />
          {/* La misma nota, a la misma altura. */}
          <path d="M10-66V-84L18-81" stroke="var(--cempasuchil)" strokeWidth={2.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx={6} cy={-65} rx={5.4} ry={4.2} fill="var(--cempasuchil)" transform="rotate(-18 6 -65)" />
        </g>
      ))}
    </Escena>
  );
}

/** The Cardboard Fans: siluetas con su puntal por detrás; dos ya en el suelo. */
function Carton({ nombre }: { nombre: string }) {
  const caidos = new Set([4, 9]);
  return (
    <Escena nombre={nombre} caja="0 0 300 200">
      {[0, 1].map((f) => <path key={f} d={`M${26 - f * 12} ${112 + f * 62}H${274 + f * 12}`} stroke={CAPA} strokeWidth={5} strokeLinecap="round" />)}
      {Array.from({ length: 11 }, (_, i) => {
        const fila = i < 5 ? 0 : 1;
        const k = fila ? i - 5 : i;
        const x = fila ? 34 + k * 46 : 56 + k * 47;
        const cayo = caidos.has(i);
        return (
          <g key={i} transform={`translate(${x} ${108 + fila * 62}) rotate(${cayo ? 78 : 0})`}>
            {!cayo && <path d="M6-26L20 0" stroke="#7a5326" strokeWidth={3} strokeLinecap="round" />}
            <path d="M-15 0V-22Q-15-32-7-33Q-11-37-11-43Q-11-54 0-54Q11-54 11-43Q11-37 7-33Q15-32 15-22V0Z" fill="#d9a566" stroke="#7a5326" strokeWidth={2} strokeLinejoin="round" />
            <path d="M-4-45h.01M4-45h.01" stroke="#4a2f12" strokeWidth={3.4} strokeLinecap="round" />
            <path d="M-4-40Q0-36 4-40" stroke="#4a2f12" strokeWidth={1.8} fill="none" strokeLinecap="round" />
            <path d="M-10-16H10M-10-10H10" stroke="#7a5326" strokeWidth={1.4} opacity={0.65} />
          </g>
        );
      })}
      <path d="M4 30H64Q80 30 80 20Q80 12 72 12M10 44H104Q116 44 116 52M150 24H190" stroke="var(--turquesa)" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.8} />
    </Escena>
  );
}

const ESCENAS = { crowd: Multitud, choir: Coro, cardboard: Carton };

export function EscenaDeMana({ mana, nombre }: { mana: Mana; nombre: string }) {
  const Dibujo = ESCENAS[mana] ?? Multitud;
  return <Dibujo nombre={nombre} />;
}

/** El caso cerrado: la figura sola y sus máscaras en el suelo. */
export function MascarasCaidas({ wallets, nombre }: { wallets: number; nombre: string }) {
  const suelo = caida(wallets);
  return (
    <svg className="mascaras-caidas" viewBox="0 0 520 190" role="img" aria-label={nombre}>
      <ellipse cx={260} cy={150} rx={250} ry={34} fill="var(--bg-3)" />
      <Capa x={260} y={56} escala={0.92} />
      {suelo.map((m, i) => <Mascara key={i} i={i} x={260 + m.x} y={130 + m.y} giro={m.giro} escala={0.95} />)}
    </svg>
  );
}

/** El sello Keen Eye: un ojo que mira por un cedazo, sobre una roseta de papel. */
export function SelloKeenEye({ size = 88, nombre }: { size?: number; nombre?: string }) {
  return (
    <svg viewBox="-76 -76 152 152" width={size} height={size} {...(nombre ? { role: "img", "aria-label": nombre } : { "aria-hidden": true })}>
      {Array.from({ length: 12 }, (_, i) => <ellipse key={i} cy={-54} rx={13} ry={18} fill="var(--cempasuchil)" transform={`rotate(${i * 30})`} />)}
      <circle r={50} fill="var(--bg-3)" />
      <circle r={42} fill="var(--turquesa)" />
      <path d="M-34-24H34M-40-12H40M-42 0H42M-40 12H40M-34 24H34M-24-34V34M-12-40V40M0-42V42M12-40V40M24-34V34" stroke={NOCHE} strokeWidth={1.6} opacity={0.35} />
      <path d="M-34 0Q0-30 34 0Q0 30-34 0Z" fill={PAPEL} />
      <circle r={13} fill={NOCHE} />
      <circle cx={4} cy={-4} r={4} fill={PAPEL} />
    </svg>
  );
}
