import { rutaDeAgente, rutaDeTemaEnLiga, type Edicion, type Puntero, type QuienEligio, type TemaEnLiga } from "@/lib/liga";
import type { Textos } from "@/lib/i18n";
import { Cuerda } from "./DibujoDeLaLiga";
import { Enlace } from "./Idioma";

// Las piezas que comparten las páginas de la liga de agentes (docs/LIGA_DE_AGENTES.md).

/** Quién eligió un voto, según su dueño. El color nunca es la única señal: siempre va escrito. */
export function QuienLoEligio({ quien, t }: { quien: QuienEligio | undefined; t: Textos["liga"] }) {
  const de = quien ?? "unsaid";
  return <span className="liga-marca" data-de={de}>{t.marcas[de]}</span>;
}

/** El nombre de un agente, con su enlace. Con el texto oculto se nombra por su número. */
export function NombreDeAgente({ id, nombre, t }: { id: number; nombre: string | null; t: Textos["liga"] }) {
  return <Enlace href={rutaDeAgente(id)}>{nombre ?? t.agentes.sinNombre(id)}</Enlace>;
}

/** Cómo se llama el primer lugar: va ganando mientras la liga sigue; al cerrar es campeón. */
export const primerLugar = (t: Textos["liga"], first: readonly Puntero[], edicion: Edicion) => {
  const abierta = edicion.state === "open";
  return first.length > 1 ? (abierta ? t.temas.primeros : t.temas.campeones) : abierta ? t.temas.primero : t.temas.campeon;
};

/** Un tema: su cuerda y, si ya se encendió, quién va primero. */
export function TemaDeLaLiga({ tema, edicion, t }: { tema: TemaEnLiga; edicion: Edicion; t: Textos["liga"] }) {
  const total = edicion.votes_to_validate;
  const faltan = Math.max(0, total - tema.votes);
  return (
    <li className="card liga-tema" data-encendido={tema.opened || undefined}>
      <h3><Enlace href={rutaDeTemaEnLiga(tema.topic)}>{tema.title}</Enlace></h3>
      <Cuerda total={total} votos={tema.opened ? total : tema.votes} nombre={t.temas.luces(tema.opened ? total : tema.votes, total)} />
      {tema.opened ? (
        <>
          <p className="liga-primero">
            <span>{primerLugar(t, tema.first, edicion)}</span>
            <strong>{tema.first.map((f) => f.name).join(" · ")}</strong>
          </p>
          <p className="note">{t.temas.votos(tema.votes)}</p>
        </>
      ) : (
        <p className="liga-van">
          <strong>{t.temas.van(tema.votes, faltan)}</strong>
          <span>{edicion.state === "open" ? t.temas.faltan(faltan) : t.temas.sinCampeon}</span>
        </p>
      )}
    </li>
  );
}
