import type { ReactNode } from "react";
import DibujoLegal, { type CualDibujo } from "@/components/DibujosLegales";
import EnlaceAfuera from "@/components/EnlaceAfuera";
import { Enlace } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { FUERA } from "@/lib/explorador";
import { textos } from "@/lib/i18n";
import { ANCLA_DE_CONTENIDO, AYUDA_XAMAN, GRIFO, RUTAS_LEGALES, textosLegales, type Bloque } from "@/lib/legales";
import { TROVE } from "@/lib/rutas";

// El armazón de las páginas de soporte, términos y privacidad
// (docs/LEGALES.md): título con su dibujo, aviso de versión provisional
// cuando toca, índice de apartados y un apartado por tarjeta.

/** Las piezas de cada {marca} de los textos (lib/legales/index.ts, MARCAS_LEGALES). */
function piezas(lang: string) {
  const todos = textos(lang);
  const motivos = todos.contacto.formulario.motivos;
  return {
    b: (texto: string) => <strong>{texto}</strong>,
    guia: (texto: string) => <Enlace href="/guide/wallet">{texto}</Enlace>,
    contacto: (texto: string) => <Enlace href="/contact">{texto}</Enlace>,
    terminos: (texto: string) => <Enlace href={RUTAS_LEGALES.terminos}>{texto}</Enlace>,
    privacidad: (texto: string) => <Enlace href={RUTAS_LEGALES.privacidad}>{texto}</Enlace>,
    politica: (texto: string) => <Enlace href={`${RUTAS_LEGALES.terminos}#${ANCLA_DE_CONTENIDO}`}>{texto}</Enlace>,
    misVotos: (texto: string) => <Enlace href={TROVE}>{texto}</Enlace>,
    ayudaXaman: (texto: string) => <EnlaceAfuera href={AYUDA_XAMAN}>{texto}</EnlaceAfuera>,
    grifo: (texto: string) => <EnlaceAfuera href={GRIFO}>{texto}</EnlaceAfuera>,
    exploradores: (texto: string) => <EnlaceAfuera href={FUERA.exploradores}>{texto}</EnlaceAfuera>,
    botonLeer: <strong>{todos.misiones.lectura.boton}</strong>,
    botonVer: <strong>{todos.cadena.verVoto}</strong>,
    motivoDatos: <strong>{motivos.privacy}</strong>,
    motivoRetiro: <strong>{motivos.takedown}</strong>,
    motivoFalla: <strong>{motivos.support}</strong>,
  };
}

export type Apartado = Bloque & { id: string };

/** Los apartados de una lista, con el id con que los enlaza el índice. */
export function conIds(prefijo: string, bloques: Bloque[]): Apartado[] {
  return bloques.map((b, i) => ({ ...b, id: `${prefijo}-${i + 1}` }));
}

/** Un apartado: su título, sus párrafos y sus puntos. */
export function Seccion({ apartado, lang }: { apartado: Apartado; lang: string }) {
  const con = piezas(lang);
  return (
    <section className="card legal-seccion" aria-labelledby={apartado.id} id={`${apartado.id}-section`}>
      <h2 id={apartado.id}>{apartado.titulo}</h2>
      {apartado.parrafos.map((p, i) => <p key={i}><Rico frase={p} con={con} /></p>)}
      {apartado.puntos.length > 0 && (
        <ul>
          {apartado.puntos.map((p, i) => <li key={i}><Rico frase={p} con={con} /></li>)}
        </ul>
      )}
    </section>
  );
}

/** Una frase suelta con marcas (la entrada de una parte, la línea final). */
export function Frase({ frase, lang }: { frase: string; lang: string }) {
  return <Rico frase={frase} con={piezas(lang)} />;
}

type Props = {
  lang: string;
  cual: CualDibujo;
  titulo: string;
  entrada: string;
  dibujo: string;
  /** Términos y privacidad llevan el aviso de versión provisional; soporte no. */
  provisional: boolean;
  /** La fecha del texto, si no es la de los términos. */
  fecha?: string;
  /** Los grupos de apartados del índice; cada uno puede llevar un encabezado. */
  indice: { titulo?: string; id?: string; apartados: Pick<Apartado, "id" | "titulo">[] }[];
  children: ReactNode;
};

export default function PaginaLegal({ lang, cual, titulo, entrada, dibujo, provisional, fecha, indice, children }: Props) {
  const t = textosLegales(lang);
  return (
    <article className="guide legal">
      <header className="legal-cabeza">
        <div>
          <h1>{titulo}</h1>
          <p className="lead">{entrada}</p>
        </div>
        <DibujoLegal cual={cual} descripcion={dibujo} />
      </header>

      {provisional && (
        <aside className="aviso-legal" aria-labelledby="aviso-legal-titulo">
          <h2 id="aviso-legal-titulo">{t.aviso.titulo}</h2>
          <p>{t.aviso.texto}</p>
          {t.aviso.traduccion && <p>{t.aviso.traduccion}</p>}
          <p className="note">{fecha ?? t.aviso.fecha}</p>
        </aside>
      )}

      <nav className="legal-indice" aria-labelledby="legal-indice-titulo">
        <h2 id="legal-indice-titulo">{t.indice}</h2>
        {indice.map((grupo, g) => (
          <div key={g}>
            {grupo.titulo && <p className="legal-indice-grupo"><a href={`#${grupo.id}`}>{grupo.titulo}</a></p>}
            <ul>
              {grupo.apartados.map((a) => <li key={a.id}><a href={`#${a.id}-section`}>{a.titulo}</a></li>)}
            </ul>
          </div>
        ))}
      </nav>

      {children}
    </article>
  );
}
