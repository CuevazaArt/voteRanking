import { VERBENA } from "@/lib/verbena";

// Los dibujos propios de las páginas de soporte, términos y privacidad
// (docs/LEGALES.md), con la identidad "Verbena": noche de feria, papel picado
// y cempasúchil. Se mueven solo con CSS (clases .dl-*, en app/globals.css),
// así que obedecen la pausa de animaciones del sitio y el "reducir
// movimiento" del sistema sin código extra: quietos, se ven completos.
//
// Cada uno es una imagen con nombre (role="img"): el texto lo da la página
// en su idioma.

export type CualDibujo = "soporte" | "terminos" | "privacidad";

const V = VERBENA;

/** Una estrellita de cuatro puntas centrada en (x, y). */
function Estrella({ x, y, r, color, retraso }: { x: number; y: number; r: number; color: string; retraso: string }) {
  const d = `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`;
  return <path className="dl-titilar" style={{ animationDelay: retraso }} d={d} fill={color} />;
}

/** La hilera de papel picado de arriba, que comparten los tres dibujos. */
function Picado({ ancho }: { ancho: number }) {
  const colores = [V.rosa, V.cempasuchil, V.turquesa, V.jacaranda, V.lima];
  const cuantos = Math.floor(ancho / 34);
  return (
    <g>
      <path d={`M0 6H${ancho}`} stroke={V.tenue} strokeWidth={1.5} />
      {Array.from({ length: cuantos }, (_, i) => {
        const x = 8 + i * 34;
        return (
          <g key={i} className="dl-picado" style={{ animationDelay: `${-i * 0.7}s` }}>
            <path
              fill={colores[i % colores.length]}
              fillRule="evenodd"
              d={`M${x} 6h24v20l-4 4-4-4-4 4-4-4-4 4-4-4zM${x + 12} 12l4 5-4 5-4-5z`}
            />
          </g>
        );
      })}
    </g>
  );
}

function Soporte() {
  return (
    <>
      <Picado ancho={300} />
      <Estrella x={40} y={70} r={6} color={V.lima} retraso="-0.4s" />
      <Estrella x={262} y={60} r={7} color={V.rosa} retraso="-1.6s" />
      <Estrella x={250} y={160} r={5} color={V.jacaranda} retraso="-2.4s" />
      {/* El farolito cuelga de su hilo y se mece. */}
      <g className="dl-mecer">
        <path d="M110 30V52" stroke={V.tenue} strokeWidth={2} />
        <circle className="dl-brillo" cx={110} cy={86} r={42} fill={V.cempasuchil} opacity={0.22} />
        <rect x={98} y={50} width={24} height={8} rx={2} fill={V.cempasuchilSombra} />
        <path d="M86 60h48c8 10 10 34 0 50H86c-10-16-8-40 0-50z" fill={V.rosa} />
        <path d="M100 60c-4 14-4 36 0 50M120 60c4 14 4 36 0 50" stroke={V.noche} strokeOpacity={0.35} strokeWidth={2} fill="none" />
        <circle cx={110} cy={85} r={8} fill={V.cempasuchil} />
        <rect x={98} y={110} width={24} height={7} rx={2} fill={V.cempasuchilSombra} />
        <path d="M110 117v10" stroke={V.cempasuchil} strokeWidth={2} />
      </g>
      {/* El celular, con la palomita que se dibuja sola. */}
      <g>
        <rect x={160} y={92} width={66} height={118} rx={12} fill={V.noche3} stroke={V.jacaranda} strokeWidth={3} />
        <rect x={168} y={106} width={50} height={86} rx={4} fill={V.noche} />
        <circle cx={193} cy={200} r={4} fill={V.jacaranda} />
        <circle cx={193} cy={145} r={20} fill={V.lima} opacity={0.18} />
        <path className="dl-palomita" d="M182 146l8 8 15-17" stroke={V.lima} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    </>
  );
}

function Terminos() {
  return (
    <>
      <Picado ancho={300} />
      <Estrella x={36} y={64} r={7} color={V.cempasuchil} retraso="-0.8s" />
      <Estrella x={268} y={74} r={6} color={V.turquesa} retraso="-2s" />
      <Estrella x={46} y={180} r={5} color={V.rosa} retraso="-1.2s" />
      {/* El pergamino con su orilla de papel picado. */}
      <rect x={70} y={48} width={160} height={14} rx={7} fill={V.cempasuchilSombra} />
      <path d="M78 55h144v140l-9 9-9-9-9 9-9-9-9 9-9-9-9 9-9-9-9 9-9-9-9 9-9-9-9 9-9-9-9 9-9-9z" fill={V.papel} />
      <path d="M150 70l6 8-6 8-6-8z" fill={V.rosa} />
      <g fill={V.jacaranda} opacity={0.55}>
        <rect x={96} y={96} width={108} height={6} rx={3} />
        <rect x={96} y={112} width={92} height={6} rx={3} />
        <rect x={96} y={128} width={104} height={6} rx={3} />
        <rect x={96} y={144} width={80} height={6} rx={3} />
      </g>
      {/* El renglón que se está escribiendo y el lápiz que lo escribe. */}
      <rect className="dl-renglon" x={96} y={160} width={70} height={6} rx={3} fill={V.turquesa} />
      <g className="dl-lapiz">
        <g transform="rotate(35 172 160)">
          <rect x={166} y={112} width={12} height={46} rx={2} fill={V.cempasuchil} />
          <rect x={166} y={106} width={12} height={8} rx={2} fill={V.rosa} />
          <path d="M166 158h12l-6 12z" fill={V.papel} stroke={V.cempasuchilSombra} strokeWidth={1} />
          <path d="M170 166h4l-2 4z" fill={V.noche} />
        </g>
      </g>
      {/* El sello: una roseta rosa con centro de cempasúchil. */}
      <g transform="translate(196 176)">
        <circle r={14} fill={V.rosa} />
        <circle r={5} fill={V.cempasuchil} />
      </g>
    </>
  );
}

function Privacidad() {
  const petalos = Array.from({ length: 10 }, (_, i) => i * 36);
  return (
    <>
      <Picado ancho={300} />
      <Estrella x={40} y={66} r={6} color={V.rosa} retraso="-1s" />
      <Estrella x={150} y={58} r={5} color={V.lima} retraso="-2.2s" />
      {/* El candado. */}
      <path d="M68 116V92a32 32 0 0 1 64 0v24" stroke={V.tenue} strokeWidth={10} strokeLinecap="round" fill="none" />
      <rect x={52} y={112} width={96} height={86} rx={14} fill={V.cempasuchil} />
      <rect x={52} y={112} width={96} height={14} rx={7} fill={V.cempasuchilSombra} opacity={0.5} />
      {/* El cempasúchil del candado gira despacio; en medio, el ojo de la cerradura. */}
      <g className="dl-girar">
        {petalos.map((grados) => (
          <ellipse key={grados} cx={100} cy={142} rx={6} ry={16} fill={V.rosa} transform={`rotate(${grados} 100 158)`} />
        ))}
      </g>
      <circle cx={100} cy={158} r={12} fill={V.noche} />
      <path d="M96 160h8l3 18h-14z" fill={V.noche} />
      {/* La cadena pública: tres bloques que se encienden por turnos. */}
      <path d="M186 150h70" stroke={V.tenue} strokeWidth={3} strokeDasharray="6 6" />
      {[0, 1, 2].map((i) => (
        <g key={i} className="dl-bloque" style={{ animationDelay: `${i * 0.6}s` }}>
          <rect x={172 + i * 36} y={134} width={30} height={30} rx={6} fill={V.noche3} stroke={V.turquesa} strokeWidth={3} />
          <path d={`M${180 + i * 36} 146h14M${180 + i * 36} 153h9`} stroke={V.turquesa} strokeWidth={3} strokeLinecap="round" />
        </g>
      ))}
    </>
  );
}

const DIBUJOS = { soporte: Soporte, terminos: Terminos, privacidad: Privacidad } as const;

export default function DibujoLegal({ cual, descripcion }: { cual: CualDibujo; descripcion: string }) {
  const Dibujo = DIBUJOS[cual];
  return (
    <div className="dibujo-legal">
      <svg viewBox="0 0 300 220" role="img" aria-label={descripcion} focusable="false">
        <Dibujo />
      </svg>
    </div>
  );
}
