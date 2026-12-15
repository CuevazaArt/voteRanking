import { HOJA } from "@/lib/emblema";
import { indicativos, TEXTOS_INDICATIVOS, type EmblemaDeIndicativo } from "@/lib/indicativos";
import { VERBENA } from "@/lib/verbena";

// Tres rombos recortados en la hoja, como en el papel picado de la identidad.
const ROMBOS = [72, 120, 168].map((x) => `M${x} 35L${x + 13} 48L${x} 61L${x - 13} 48Z`).join("");

// Un emblema propio: la hoja de papel picado de la identidad (docs/IDENTIDAD.md)
// con unas letras. No es el logotipo de nadie ni lo imita.
function Emblema({ emblema }: { emblema: EmblemaDeIndicativo }) {
  return (
    <svg className="indicativo-emblema" viewBox="0 0 240 240" width={44} height={44} role="img" aria-label={emblema.alt}>
      <path fill={VERBENA.turquesa} fillRule="evenodd" d={HOJA + ROMBOS} />
      <text
        x={120} y={168} textAnchor="middle" textLength={164} lengthAdjust="spacingAndGlyphs"
        fontSize={96} fontWeight={800} fill={VERBENA.noche}
      >
        {emblema.letras}
      </text>
    </svg>
  );
}

// Los indicativos del pie: sobre qué cadena y con qué wallet funciona
// voteRanking (docs/INDICATIVOS.md). El estado va escrito en cada uno y el
// logotipo, cuando lo hay, es el archivo oficial sin tocar.
export default function Indicativos() {
  // La misma condición que XAMAN_READY (lib/wallets/xaman.ts): sin clave, la
  // web vota en modo práctica y Xaman se anuncia como "Próximamente".
  const xamanConectado = (process.env.NEXT_PUBLIC_XAMAN_API_KEY ?? "") !== "";
  const lista = indicativos(xamanConectado);
  const conEmblemaProvisional = lista.some((i) => i.emblema?.provisional);
  return (
    <section className="indicativos" aria-labelledby="indicativos-titulo">
      <h2 id="indicativos-titulo">{TEXTOS_INDICATIVOS.titulo}</h2>
      <ul>
        {lista.map((i) => (
          <li key={i.id}>
            <a className="indicativo" data-estado={i.estado} href={i.href} rel="noopener noreferrer">
              {i.logo ? (
                // El nombre va escrito al lado: la imagen no lo repite a quien usa lector de pantalla.
                <img className="indicativo-logo" src={i.logo.archivo} width={i.logo.ancho} height={i.logo.alto} alt="" />
              ) : i.emblema ? (
                <Emblema emblema={i.emblema} />
              ) : (
                <span className="indicativo-punto" aria-hidden="true" />
              )}
              <span className="indicativo-texto">
                <span>{i.antes ? `${i.antes} ` : ""}<strong>{i.nombre}</strong><span className="sr-only">.</span></span>
                <span className="indicativo-estado">{i.etiqueta}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="indicativos-aviso">
        {TEXTOS_INDICATIVOS.aviso}
        {conEmblemaProvisional ? ` ${TEXTOS_INDICATIVOS.emblemaXrp.nota}` : ""}
      </p>
    </section>
  );
}
