"use client";
import { useTextos } from "./Idioma";

// El teatro cuando el lector no contesta: lo dice y ofrece volver a intentar.
// No enseña ningún voto: los de muestra no van en el escenario
// (lib/teatro/escenarioDePortada.ts).
export default function TeatroSinDatos() {
  const t = useTextos().teatro.sinDatos;
  return (
    <section className="teatro teatro-sin-datos" aria-labelledby="teatro-titulo">
      <svg viewBox="0 0 120 80" width={120} height={80} aria-hidden="true" focusable="false">
        <path d="M14 74V22l24 22L60 6l22 38 24-22v52z" />
        <path className="gema" d="M60 44l7 9-7 9-7-9z" />
      </svg>
      <h2 id="teatro-titulo">{t.titulo}</h2>
      <p>{t.texto}</p>
      <p><button type="button" onClick={() => window.location.reload()}>{t.otraVez}</button></p>
    </section>
  );
}
