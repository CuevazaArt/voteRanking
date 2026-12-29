import EnlaceAfuera from "@/components/EnlaceAfuera";
import Rico from "@/components/Rico";
import { HOJA } from "@/lib/emblema";
import { avisoDeIndicativos, indicativos, type Indicativo, type TextosDeIndicativos } from "@/lib/indicativos";
import { VERBENA } from "@/lib/verbena";

// Tres rombos recortados en la hoja, como en el papel picado de la identidad.
const ROMBOS = [72, 120, 168].map((x) => `M${x} 35L${x + 13} 48L${x} 61L${x - 13} 48Z`).join("");

// Un emblema propio: la hoja de papel picado de la identidad (docs/IDENTIDAD.md)
// con unas letras. No es el logotipo de nadie ni lo imita.
function Emblema({ emblema }: { emblema: NonNullable<Indicativo["emblema"]> }) {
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
// logotipo, cuando lo hay, es el archivo oficial sin tocar. Los textos llegan
// en el idioma de la página: `textos(lang).indicativos` (docs/IDIOMAS.md).
export default function Indicativos({ t }: { t: TextosDeIndicativos }) {
  // La misma condición que XAMAN_READY (lib/wallets/xaman.ts): sin clave, la
  // web vota en modo práctica y Xaman se anuncia como "Próximamente".
  const xamanConectado = (process.env.NEXT_PUBLIC_XAMAN_API_KEY ?? "") !== "";
  const lista = indicativos(xamanConectado, t);
  return (
    <section className="indicativos" aria-labelledby="indicativos-titulo">
      <h2 id="indicativos-titulo">{t.titulo}</h2>
      <ul>
        {lista.map((i) => (
          <li key={i.id}>
            <EnlaceAfuera sinFlecha className="indicativo" data-estado={i.estado} href={i.href}>
              {i.logo ? (
                // El nombre va escrito al lado: la imagen no lo repite a quien usa lector de pantalla.
                <img className="indicativo-logo" src={i.logo.archivo} width={i.logo.ancho} height={i.logo.alto} alt="" />
              ) : i.emblema ? (
                <Emblema emblema={i.emblema} />
              ) : (
                <span className="indicativo-punto" aria-hidden="true" />
              )}
              <span className="indicativo-texto">
                {/* El nombre del proyecto no se traduce: se dice en inglés en cualquier idioma. */}
                <span><Rico frase={i.frase} con={{ nombre: <strong lang="en">{i.nombre}</strong> }} /><span className="sr-only">. </span></span>
                <span className="indicativo-estado">{i.etiqueta}</span>
              </span>
            </EnlaceAfuera>
          </li>
        ))}
      </ul>
      <p className="indicativos-aviso">{avisoDeIndicativos(lista, t)}</p>
    </section>
  );
}
