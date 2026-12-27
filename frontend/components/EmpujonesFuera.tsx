"use client";
import { displayName } from "@/lib/explorer";
import type { EmpujonFuera } from "@/lib/misVotos";
import { formatXrp } from "@/lib/vote";
import { useTextos } from "./Idioma";

/** Los votos pagados directo en la red que no cuentan por la edad de la cuenta. En público el
 * motivo no habla de la edad; aquí sí, porque esta lista solo la ve su dueño (docs/CUENTA.md, 6). */
export default function EmpujonesFuera({ pagos }: { pagos: EmpujonFuera[] }) {
  const todos = useTextos();
  const t = todos.permanencia.misVotos.fuera;
  return (
    <section className="card" aria-labelledby="empujones-fuera">
      <h2 id="empujones-fuera">{t.titulo}</h2>
      <ul>
        {pagos.map((p) => (
          <li key={p.tx_hash}>
            {t.renglon(formatXrp(p.paid_drops, todos.localidad), displayName({ candidate: p.candidate, name: p.name }), p.title)}
          </li>
        ))}
      </ul>
      {pagos.some((p) => p.reason === "boost_age") && <p>{t.edad}</p>}
      {pagos.some((p) => p.reason === "boost_no_age") && <p>{t.sinEdad}</p>}
      <p className="note">{t.dinero} {t.soloTu}</p>
    </section>
  );
}
