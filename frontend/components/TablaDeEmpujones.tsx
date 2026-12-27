import PostuladoImagen from "./PostuladoImagen";
import { conEmpujones } from "@/lib/empujones";
import { displayName } from "@/lib/explorer";
import type { Textos } from "@/lib/i18n";
import type { RankingRow } from "@/lib/types";

// Los Empujones de cada candidato, al lado del ranking y sin lugares ni
// medallas, para que nadie los tome por el orden oficial (lib/empujones.ts).
export default function TablaDeEmpujones({ rows, todos }: { rows: RankingRow[]; todos: Textos }) {
  const filas = conEmpujones(rows);
  if (!filas.length) return null;
  const t = todos.topic.empujones;
  const col = todos.topic.grafica.columnas;
  return (
    <section className="card empujones" aria-labelledby="empujones-titulo">
      <h2 id="empujones-titulo">{t.titulo}</h2>
      <p className="note">{t.nota}</p>
      <table>
        <caption className="sr-only">{t.tabla}</caption>
        <thead><tr><th scope="col">{col.candidato}</th><th scope="col">{col.pagados}</th></tr></thead>
        <tbody>
          {filas.map((r) => (
            <tr key={r.candidate}>
              <th scope="row"><span><PostuladoImagen slug={r.candidate} size={32} />{displayName(r)}</span></th>
              <td>{todos.comun.numero(r.paid_votes ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
