"use client";
import { laMasCercana, terminada, type Pieza } from "@/lib/misiones";
import { useTextos } from "./Idioma";
import PiezaDeMision from "./PiezaDeMision";
import Rico from "./Rico";

/** Las catorce piezas en fila, sobre sus repisas. */
function Repisas({ piezas, nuevas = [], size = 72 }: { piezas: readonly Pieza[]; nuevas?: readonly string[]; size?: number }) {
  const t = useTextos().misiones;
  return (
    <ul className="repisas">
      {piezas.map((p) => (
        <li key={p.piece} data-etapa={p.stage} data-nueva={nuevas.includes(p.piece) || undefined}>
          <PiezaDeMision pieza={p.piece} etapa={p.stage} size={size} />
          <span className="repisa-nombre">{t.piezas[p.piece].nombre}</span>
          <span className="repisa-etapa">
            {terminada(p) ? t.pieza.completa : p.stage ? t.pieza.forma(p.stage) : p.state === "soon" ? t.pieza.pronto : t.pieza.sinEmpezar}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Lo que creció desde la última visita, dicho en una frase. */
function LoQueCrecio({ nuevas }: { nuevas: readonly (keyof ReturnType<typeof useTextos>["misiones"]["piezas"])[] }) {
  const todos = useTextos();
  const t = todos.misiones;
  if (!nuevas.length) return null;
  return <p className="mision-crecio" role="status">{t.estanteria.crecieron(nuevas.map((id) => t.piezas[id].objeto).join(", "))}</p>;
}

/** La estantería de la persona, arriba de los caminos de sus misiones (docs/MISIONES.md). Solo la ve su dueño. */
export default function Estanteria({ piezas, nuevas }: { piezas: Pieza[]; nuevas: Pieza["piece"][] }) {
  const t = useTextos().misiones;
  const cerca = laMasCercana(piezas);
  return (
    <section className="card estanteria" aria-labelledby="estanteria-titulo">
      <h2 id="estanteria-titulo">{t.estanteria.titulo}</h2>
      <LoQueCrecio nuevas={nuevas} />
      <Repisas piezas={piezas} nuevas={nuevas} />
      <p><strong>{t.estanteria.resumen(piezas.filter((p) => p.stage > 0).length, piezas.length)}</strong></p>
      {cerca?.next && (
        <p className="mision-cerca">
          <Rico frase={t.estanteria.cerca} con={{ pieza: <strong>{t.piezas[cerca.piece].objeto}</strong> }} />{" "}{t.piezas[cerca.piece].como}
        </p>
      )}
      <p className="note">{t.estanteria.soloTuya} {t.secreto}</p>
    </section>
  );
}
