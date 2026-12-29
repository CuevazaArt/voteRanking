"use client";
import type { ReactNode } from "react";
import { useTextos } from "./Idioma";

type Props = {
  id: string;
  title: string;
  summary: string; // lo que la gráfica dice, en una o dos frases
  children: ReactNode; // la gráfica
  table: { caption: string; headers: string[]; rows: (string | number | ReactNode)[][] }; // una celda puede ser <Fecha>
};

// Una gráfica accesible: título, resumen en palabras y los mismos datos en
// una tabla. Los lectores de pantalla leen el resumen y la tabla; la
// gráfica es para los ojos.
export default function ChartFigure({ id, title, summary, children, table }: Props) {
  const t = useTextos();
  return (
    <section className="card" aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`}>{title}</h2>
      <p className="summary">{summary}</p>
      {children}
      <details className="data-table">
        <summary>{t.graficas.verTabla}</summary>
        {/* En el celular la tabla se recorre de lado: con el teclado, enfocándola. */}
        <div className="table-scroll" tabIndex={0} role="region" aria-label={table.caption}>
          <table>
            <caption>{table.caption}</caption>
            <thead>
              <tr>{table.headers.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) =>
                    j === 0 ? <th key={j} scope="row">{cell}</th> : <td key={j}>{cell}</td>,
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
