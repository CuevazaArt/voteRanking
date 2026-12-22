import Banderines from "@/components/Banderines";
import Probador from "@/components/Disfraz";
import Marca from "@/components/Marca";
import PostuladoImagen from "@/components/PostuladoImagen";
import SonidosDeMuestra from "@/components/SonidosDeMuestra";
import { alternativas, textos } from "@/lib/i18n";
import { IMAGENES } from "@/lib/imagenes";
import { PALETTE } from "@/lib/palette";
import { VERBENA } from "@/lib/verbena";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).identidad;
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas("/identity") } };
}

// Los colores de la identidad, en el orden en que se muestran. El nombre y el
// papel de cada uno salen del diccionario. Los dos primeros son oscuros.
const COLORES = ["noche", "noche2", "papel", "cempasuchil", "turquesa", "rosa", "jacaranda", "lima"] as const;
const OSCUROS: readonly string[] = ["noche", "noche2"];

// Postulados del catálogo que todavía no tienen dibujo: llevan su emblema.
// Sus nombres, en el idioma de la página, vienen de t.nombres.
const CON_EMBLEMA = [
  "hydrogen", "gold", "orion", "milky-way", "jaguar", "jacaranda", "mole", "mango",
  "blue", "spiral", "pi", "dragon", "silence", "spring", "friday", "sunday",
] as const;

// La muestra viva de la identidad (docs/IDENTIDAD.md): todo lo que se ve aquí
// sale de las mismas piezas que usa el resto del sitio. Trae el probador de
// los disfraces de temporada (docs/DISFRACES.md).
export default async function Identidad({ params }: { params: Params }) {
  const { lang } = await params;
  const todos = textos(lang);
  const t = todos.identidad;
  return (
    <article className="pagina-identidad">
      <Banderines />
      <h1>{t.encabezado}</h1>
      <p className="lead">{t.entrada}</p>

      <section className="card" aria-labelledby="id-marca">
        <h2 id="id-marca">{t.marca.titulo}</h2>
        <p className="id-marca"><Marca /> voteRanking</p>
        <p className="note">{t.marca.nota}</p>
      </section>

      <section className="card" aria-labelledby="id-disfraces">
        <h2 id="id-disfraces">{todos.disfraces.titulo}</h2>
        <p className="note">{todos.disfraces.entrada}</p>
        <Probador />
      </section>

      <section className="card" aria-labelledby="id-colores">
        <h2 id="id-colores">{t.colores.titulo}</h2>
        <ul className="id-colores">
          {COLORES.map((c) => (
            <li key={c}>
              <span
                className="id-muestra"
                style={{ background: VERBENA[c], color: OSCUROS.includes(c) ? VERBENA.papel : VERBENA.noche }}
              >
                {VERBENA[c]}
              </span>
              <strong>{t.colores.nombres[c]}</strong>
              <span className="note">{t.colores.usos[c]}</span>
            </li>
          ))}
        </ul>
        <h3>{t.colores.graficas}</h3>
        <p className="note">{t.colores.graficasNota}</p>
        <ul className="id-serie" aria-label={t.colores.graficasEtiqueta}>
          {PALETTE.map((color) => (
            <li key={color} style={{ background: color }}><span className="sr-only">{color}</span></li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="id-letra">
        <h2 id="id-letra">{t.letra.titulo}</h2>
        <p className="id-titular">{t.letra.titular}</p>
        <p className="note">{t.letra.titularNota}</p>
        <p className="id-texto">{t.letra.texto} 0 1 2 3 4 5 6 7 8 9</p>
        <p className="note">{t.letra.textoNota}</p>
      </section>

      <section className="card" aria-labelledby="id-sonido">
        <h2 id="id-sonido">{t.sonido.titulo}</h2>
        <p className="note">{t.sonido.nota}</p>
        <SonidosDeMuestra />
      </section>

      <section className="card" aria-labelledby="id-imagenes">
        <h2 id="id-imagenes">{t.imagenes.titulo}</h2>
        <p className="note">{t.imagenes.nota(Object.keys(IMAGENES).length)}</p>
        <ul className="id-galeria">
          {Object.entries(IMAGENES).map(([slug, imagen]) => (
            <li key={slug}>
              <PostuladoImagen slug={slug} size={148} decorativa={false} />
              <span>{(t.nombres as Record<string, string>)[slug] ?? imagen.nombre}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="id-emblemas">
        <h2 id="id-emblemas">{t.emblemas.titulo}</h2>
        <p className="note">{t.emblemas.nota}</p>
        <ul className="id-galeria id-galeria-chica">
          {CON_EMBLEMA.map((slug) => (
            <li key={slug}>
              <PostuladoImagen slug={slug} size={96} />
              <span>{t.nombres[slug]}</span>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
