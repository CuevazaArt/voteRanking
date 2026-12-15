import Link from "next/link";
import Banderines from "@/components/Banderines";
import SupportPanel from "@/components/SupportPanel";
import { fetchConfig } from "@/lib/api";
import { APOYO } from "@/lib/textos-apoyo";

export const metadata = {
  title: APOYO.pagina.titulo,
  description: APOYO.pagina.descripcion,
};

export const revalidate = 15;

// La página del botón Apoyar (docs/APOYO.md): un apoyo voluntario al
// proyecto. Se lee sin wallet; la wallet solo se usa para firmar el apoyo.
// La cuenta que lo recibe es la del proyecto, la misma que dice el lector.
export default async function SupportPage() {
  const config = await fetchConfig();
  return (
    <article className="guide">
      <Banderines />
      <h1>{APOYO.pagina.titulo}</h1>
      <p className="lead">{APOYO.pagina.entrada}</p>

      <SupportPanel projectAccount={config.data.project_account} />

      <section className="card" aria-labelledby="saber-titulo">
        <h2 id="saber-titulo">{APOYO.saber.titulo}</h2>
        <dl className="support-facts">
          {APOYO.saber.puntos.map((punto) => (
            <div key={punto.titulo}>
              <dt>{punto.titulo}</dt>
              <dd>{punto.texto}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card" aria-labelledby="otras-titulo">
        <h2 id="otras-titulo">{APOYO.otras.titulo}</h2>
        <p>{APOYO.otras.texto}</p>
        <p>{APOYO.otras.sinPagar}</p>
        <p className="vote">
          <Link href="/#rankings" className="button-link">{APOYO.otras.votar}</Link>
          <Link href="/foro">{APOYO.otras.foro}</Link>
        </p>
      </section>
    </article>
  );
}
