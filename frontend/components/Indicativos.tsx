import { Fragment } from "react";
import EnlaceAfuera from "@/components/EnlaceAfuera";
import MasWallets from "@/components/MasWallets";
import Rico from "@/components/Rico";
import SimboloDeXrpl from "@/components/SimboloDeXrpl";
import { indicativos, type TextosDeIndicativos } from "@/lib/indicativos";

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
          <Fragment key={i.id}>
          <li>
            <EnlaceAfuera sinFlecha className="indicativo" data-estado={i.estado} href={i.href}>
              {i.id === "xrpl" ? (
                <SimboloDeXrpl lugar="pie" />
              ) : i.logo ? (
                // El nombre va escrito al lado: la imagen no lo repite a quien usa lector de pantalla.
                <img className="indicativo-logo" data-marca={i.id} src={i.logo.archivo} width={i.logo.ancho} height={i.logo.alto} alt="" />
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
          {/* Junto a Xaman, las otras que ya están abiertas a todos. */}
          {i.id === "xaman" && <MasWallets donde="pie" />}
          </Fragment>
        ))}
      </ul>
      <p className="indicativos-aviso">{t.aviso}</p>
    </section>
  );
}
