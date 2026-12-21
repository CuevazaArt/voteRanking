"use client";
import { laMasCercana, type Pieza } from "@/lib/misiones";
import { Enlace, useTextos } from "./Idioma";
import PiezaDeMision from "./PiezaDeMision";
import Rico from "./Rico";
import { useMisiones } from "./useMisiones";

/** Las trece piezas en fila, sobre sus repisas. */
export function Repisas({ piezas, nuevas = [], size = 72 }: { piezas: readonly Pieza[]; nuevas?: readonly string[]; size?: number }) {
  const t = useTextos().misiones;
  return (
    <ul className="repisas">
      {piezas.map((p) => (
        <li key={p.piece} data-etapa={p.stage} data-nueva={nuevas.includes(p.piece) || undefined}>
          <PiezaDeMision pieza={p.piece} etapa={p.stage} size={size} />
          <span className="repisa-nombre">{t.piezas[p.piece].nombre}</span>
          <span className="repisa-etapa">{p.stage ? t.etapas[p.stage - 1] : p.state === "soon" ? t.pieza.pronto : t.pieza.sinEmpezar}</span>
        </li>
      ))}
    </ul>
  );
}

/** Lo que creció desde la última visita, dicho en una frase. */
export function LoQueCrecio({ nuevas }: { nuevas: readonly (keyof ReturnType<typeof useTextos>["misiones"]["piezas"])[] }) {
  const todos = useTextos();
  const t = todos.misiones;
  if (!nuevas.length) return null;
  return <p className="mision-crecio" role="status">{t.estanteria.crecieron(nuevas.map((id) => t.piezas[id].objeto).join(", "))}</p>;
}

// La estantería del fan en su página, "Mis votos" (docs/MISIONES.md). Solo la
// ve su dueño: sin sesión no ocupa lugar, porque la página ya invita a conectar.
export default function Estanteria() {
  const t = useTextos().misiones;
  const estado = useMisiones();
  if (estado.fase === "visita") return null;
  return (
    <section className="card estanteria" aria-labelledby="estanteria-titulo">
      <h2 id="estanteria-titulo">{t.estanteria.titulo}</h2>
      {estado.fase === "cargando" && <p className="note" aria-live="polite">{t.estanteria.cargando}</p>}
      {estado.fase === "falla" && <p className="note" role="status">{t.estanteria.sinLector}</p>}
      {estado.fase === "listo" && (estado.datos.banned
        ? <p className="sanction-notice" role="status">{t.estanteria.sancionada}</p>
        : <Contenido piezas={estado.datos.pieces} nuevas={estado.nuevas} />)}
      <p className="my-actions"><Enlace href="/missions" className="button-link secondary">{t.estanteria.ver}</Enlace></p>
    </section>
  );
}

function Contenido({ piezas, nuevas }: { piezas: Pieza[]; nuevas: Pieza["piece"][] }) {
  const t = useTextos().misiones;
  const cerca = laMasCercana(piezas);
  return (
    <>
      <LoQueCrecio nuevas={nuevas} />
      <Repisas piezas={piezas} nuevas={nuevas} />
      <p>{t.estanteria.resumen(piezas.filter((p) => p.stage > 0).length, piezas.length)}</p>
      {cerca?.next && (
        <p className="mision-cerca">
          <Rico frase={t.estanteria.cerca} con={{
            pieza: <strong>{t.piezas[cerca.piece].objeto}</strong>,
            falta: t.pieza.falta(cerca.next.missing, t.etapas[cerca.next.stage - 1]),
          }} />{" "}{t.piezas[cerca.piece].como}
        </p>
      )}
      <p className="note">{t.estanteria.soloTuya}</p>
    </>
  );
}
