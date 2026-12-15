import Banderines from "@/components/Banderines";
import Marca from "@/components/Marca";
import PostuladoImagen from "@/components/PostuladoImagen";
import SonidosDeMuestra from "@/components/SonidosDeMuestra";
import { IMAGENES } from "@/lib/imagenes";
import { PALETTE } from "@/lib/palette";
import { VERBENA } from "@/lib/verbena";

export const metadata = {
  title: "Identidad: Verbena",
  description: "Cómo se ve y cómo suena voteRanking: los colores, la letra, la marca, los sonidos y las imágenes propias.",
};

// Cada color con el papel que juega en el sitio.
const COLORES: { nombre: string; color: string; uso: string; clara?: boolean }[] = [
  { nombre: "Noche", color: VERBENA.noche, uso: "El fondo de todo el sitio." },
  { nombre: "Noche alta", color: VERBENA.noche2, uso: "Lo que se abre encima: hojas y avisos." },
  { nombre: "Papel", color: VERBENA.papel, uso: "El texto.", clara: true },
  { nombre: "Cempasúchil", color: VERBENA.cempasuchil, uso: "El primer lugar y el botón principal.", clara: true },
  { nombre: "Turquesa", color: VERBENA.turquesa, uso: "El segundo lugar y los enlaces.", clara: true },
  { nombre: "Rosa", color: VERBENA.rosa, uso: "El tercer lugar y los avisos de error.", clara: true },
  { nombre: "Jacaranda", color: VERBENA.jacaranda, uso: "Las tarjetas y las guías de las gráficas.", clara: true },
  { nombre: "Lima", color: VERBENA.lima, uso: "Lo que salió bien: voto firmado, voto confirmado.", clara: true },
];

// Postulados del catálogo que todavía no tienen dibujo: llevan su emblema.
const CON_EMBLEMA: [string, string][] = [
  ["hidrogeno", "Hidrógeno"], ["oro", "Oro"], ["orion", "Orión"], ["via-lactea", "La Vía Láctea"],
  ["jaguar", "Jaguar"], ["jacaranda", "Jacaranda"], ["mole", "Mole"], ["mango", "Mango"],
  ["azul", "Azul"], ["espiral", "Espiral"], ["pi", "Pi (π)"], ["dragon", "Dragón"],
  ["silencio", "El silencio"], ["primavera", "Primavera"], ["viernes", "Viernes"], ["domingo", "Domingo"],
];

// La muestra viva de la identidad "Verbena" (docs/IDENTIDAD.md): todo lo que
// se ve aquí sale de las mismas piezas que usa el resto del sitio.
export default function Identidad() {
  return (
    <article className="identidad">
      <Banderines />
      <h1>Verbena: así se ve y así suena voteRanking</h1>
      <p className="lead">
        Una noche de feria: papel picado, banderines y una marimba. Esta página es la muestra de la
        identidad. Lo que ves y oyes aquí es lo mismo que usa todo el sitio.
      </p>

      <section className="card" aria-labelledby="id-marca">
        <h2 id="id-marca">La marca</h2>
        <p className="id-marca"><Marca /> voteRanking</p>
        <p className="note">
          Un podio de papel picado: tres barras con los colores de los tres primeros lugares.
        </p>
      </section>

      <section className="card" aria-labelledby="id-colores">
        <h2 id="id-colores">Los colores</h2>
        <ul className="id-colores">
          {COLORES.map((c) => (
            <li key={c.nombre}>
              <span className="id-muestra" style={{ background: c.color, color: c.clara ? VERBENA.noche : VERBENA.papel }}>
                {c.color}
              </span>
              <strong>{c.nombre}</strong>
              <span className="note">{c.uso}</span>
            </li>
          ))}
        </ul>
        <h3>Los colores de las gráficas</h3>
        <p className="note">Cada postulado recibe siempre el mismo color, de esta lista de diez.</p>
        <ul className="id-serie" aria-label="Los diez colores de las gráficas">
          {PALETTE.map((color) => (
            <li key={color} style={{ background: color }}><span className="sr-only">{color}</span></li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="id-letra">
        <h2 id="id-letra">La letra</h2>
        <p className="id-titular">El jurado eres tú</p>
        <p className="note">Bricolage Grotesque, apretada y gruesa, para los títulos y los lugares.</p>
        <p className="id-texto">
          Vota el orden de lo que amas: cada voto queda escrito en la cadena, a la vista de todos.
          0 1 2 3 4 5 6 7 8 9
        </p>
        <p className="note">
          Atkinson Hyperlegible Next para leer: está dibujada para que ninguna letra se confunda con otra.
        </p>
      </section>

      <section className="card" aria-labelledby="id-sonido">
        <h2 id="id-sonido">El sonido</h2>
        <p className="note">
          Marimba, palmas y sonaja, todo en sol mayor. El sonido se hace en tu navegador: no hay archivos de audio.
        </p>
        <SonidosDeMuestra />
      </section>

      <section className="card" aria-labelledby="id-imagenes">
        <h2 id="id-imagenes">Las imágenes propias</h2>
        <p className="note">
          Dibujos originales del proyecto, como hojas de papel picado con una ventana redonda.
          Estos son los primeros {Object.keys(IMAGENES).length}.
        </p>
        <ul className="id-galeria">
          {Object.entries(IMAGENES).map(([slug, imagen]) => (
            <li key={slug}>
              <PostuladoImagen slug={slug} size={148} decorativa={false} />
              <span>{imagen.nombre}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="id-emblemas">
        <h2 id="id-emblemas">Los emblemas</h2>
        <p className="note">
          Mientras un postulado no tiene dibujo, lleva un emblema: la misma hoja de papel con una roseta
          recortada que sale de su nombre. El mismo postulado lleva siempre el mismo emblema.
        </p>
        <ul className="id-galeria id-galeria-chica">
          {CON_EMBLEMA.map(([slug, nombre]) => (
            <li key={slug}>
              <PostuladoImagen slug={slug} size={96} />
              <span>{nombre}</span>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
