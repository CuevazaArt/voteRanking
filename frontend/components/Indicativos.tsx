import { indicativos, TEXTOS_INDICATIVOS } from "@/lib/indicativos";

// Los indicativos del pie: sobre qué cadena y con qué wallet funciona
// voteRanking (docs/INDICATIVOS.md). El estado va escrito en cada uno y el
// logotipo, cuando lo hay, es el archivo oficial sin tocar.
export default function Indicativos() {
  // La misma condición que XAMAN_READY (lib/wallets/xaman.ts): sin clave, la
  // web vota en modo práctica y Xaman se anuncia como "Próximamente".
  const xamanConectado = (process.env.NEXT_PUBLIC_XAMAN_API_KEY ?? "") !== "";
  return (
    <section className="indicativos" aria-labelledby="indicativos-titulo">
      <h2 id="indicativos-titulo">{TEXTOS_INDICATIVOS.titulo}</h2>
      <ul>
        {indicativos(xamanConectado).map((i) => (
          <li key={i.id}>
            <a className="indicativo" data-estado={i.estado} href={i.href} rel="noopener noreferrer">
              {i.logo ? (
                // El nombre va escrito al lado: la imagen no lo repite a quien usa lector de pantalla.
                <img className="indicativo-logo" src={i.logo.archivo} width={i.logo.ancho} height={i.logo.alto} alt="" />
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
      <p className="indicativos-aviso">{TEXTOS_INDICATIVOS.aviso}</p>
    </section>
  );
}
