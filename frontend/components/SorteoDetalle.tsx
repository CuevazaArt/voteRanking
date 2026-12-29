"use client";
import { useState } from "react";
import { enlaceDeCuenta, enlaceDeTransaccion } from "@/lib/explorador";
import { comprobar, RUTA_DEL_SORTEO, TERMINOS_DEL_SORTEO, walletCorta, type Comprobacion, type DetalleDelSorteo, type ReglasDelSorteo } from "@/lib/sorteo";
import EnlaceAfuera from "./EnlaceAfuera";
import { Fecha } from "./Fecha";
import { Enlace, useTextos } from "./Idioma";
import Rico from "./Rico";
import { ResultadoDelSorteo, useNombreDelSorteo } from "./Sorteo";
import Treasure from "./Treasure";

// Un sorteo con todo lo que hace falta para repetir su cuenta (docs/SORTEO.md):
// quién entró, la lista publicada, las huellas y el texto del que sale el ganador.

export default function SorteoDetalle({ sorteo: s, cadena }: { sorteo: DetalleDelSorteo; cadena: string }) {
  const t = useTextos().sorteo;
  const nombre = useNombreDelSorteo();
  return (
    <>
      <p><Enlace href={RUTA_DEL_SORTEO}>← {t.detalle.volver}</Enlace></p>
      <h1>{nombre(s)}</h1>
      <p className="lead">
        {t.detalle.estado[s.state]}
        {" · "}<Rico frase={t.abiertos.cierra} con={{ fecha: <Fecha iso={s.closes_at} hora /> }} />
      </p>

      {(s.state === "drawn" || s.state === "void") && (
        <section className="card sorteo-resultado" aria-labelledby="sorteo-resultado-titulo">
          <h2 id="sorteo-resultado-titulo">{t.resultados.titulo}</h2>
          {s.treasure && !s.winner?.withdrawn && <Treasure pieza={s.treasure} />}
          <ResultadoDelSorteo sorteo={s} />
          {s.winner && s.winner.attempt > 1 && <p className="note">{t.detalle.intento(s.winner.attempt)}</p>}
        </section>
      )}

      <section className="card" aria-labelledby="sorteo-entrantes-titulo">
        <h2 id="sorteo-entrantes-titulo">{t.detalle.entrantes}</h2>
        {s.entrants.length === 0 ? <p>{t.detalle.nadie}</p> : (
          <div className="table-scroll">
            <table className="sorteo-entrantes">
              <thead>
                <tr>
                  <th scope="col">{t.detalle.columnas.wallet}</th>
                  <th scope="col">{t.detalle.columnas.semanas}</th>
                  <th scope="col">{t.detalle.columnas.boletos}</th>
                  <th scope="col">{t.detalle.columnas.nota}</th>
                </tr>
              </thead>
              <tbody>
                {s.entrants.map((e) => {
                  const cuenta = enlaceDeCuenta(cadena, e.wallet);
                  const entrada = enlaceDeTransaccion(cadena, e.tx);
                  return (
                    <tr key={e.tx}>
                      <th scope="row" title={e.wallet}>
                        {cuenta ? <EnlaceAfuera href={cuenta}>{walletCorta(e.wallet)}</EnlaceAfuera> : walletCorta(e.wallet)}
                      </th>
                      <td>{e.weeks ?? "·"}</td>
                      <td>{e.tickets ?? "·"}</td>
                      <td>
                        {e.left_out ? <PorQueFuera motivo={e.left_out} reglas={s.rules} /> : e.tickets === null ? t.detalle.firmo : t.detalle.enLista}
                        {entrada && <> · <EnlaceAfuera href={entrada}>{t.abiertos.verEntrada}</EnlaceAfuera></>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="note">{t.reglas.publico}</p>
      </section>

      <section className="card" aria-labelledby="sorteo-lista-titulo">
        <h2 id="sorteo-lista-titulo">{t.detalle.lista}</h2>
        {s.list_text === null ? <p>{t.detalle.listaVacia}</p> : (
          <>
            {/* La caja se desplaza y recibe el foco: lleva el nombre de su sección. Un grupo, no otra región con el mismo nombre. */}
            <pre className="sorteo-lista" tabIndex={0} role="group" aria-labelledby="sorteo-lista-titulo">{s.list_text}</pre>
            <dl className="sorteo-datos">
              <dt>{t.detalle.huellaLista}</dt><dd><code className="huella">{s.list_hash}</code></dd>
              {s.closing_ledger !== null && <><dt>{t.detalle.ledgerCierre}</dt><dd>{s.closing_ledger}</dd></>}
              {s.draw_ledger !== null && <><dt>{t.detalle.ledgerSuerte}</dt><dd>{s.draw_ledger}</dd></>}
              {s.ledger_hash && <><dt>{t.detalle.huellaLedger}</dt><dd><code className="huella">{s.ledger_hash}</code></dd></>}
              {s.seed && <><dt>{t.detalle.semilla}</dt><dd><code className="huella">{s.seed}</code></dd></>}
            </dl>
          </>
        )}
        <dl className="sorteo-datos">
          <dt>{t.detalle.huellaLlave}</dt><dd><code className="huella">{s.seal_commit}</code></dd>
          {s.seal_key && <><dt>{t.detalle.llave}</dt><dd><code className="huella">{s.seal_key}</code></dd></>}
        </dl>
      </section>

      {s.list_text !== null && <Comprobar sorteo={s} />}
      <ReglasDelSorteoEnBreve reglas={s.rules} />
    </>
  );
}

function PorQueFuera({ motivo, reglas }: { motivo: NonNullable<DetalleDelSorteo["entrants"][number]["left_out"]>; reglas: ReglasDelSorteo }) {
  const t = useTextos().sorteo.abiertos.porQue;
  return <>{motivo === "too_new" ? t.too_new(reglas.first_vote_days) : t[motivo]}</>;
}

/** "Check it yourself": el navegador repite la cuenta con lo que está publicado. */
function Comprobar({ sorteo }: { sorteo: DetalleDelSorteo }) {
  const t = useTextos().sorteo.comprobar;
  const [estado, setEstado] = useState<"quieto" | "haciendo" | "falla" | Comprobacion>("quieto");
  async function hacer() {
    setEstado("haciendo");
    try {
      setEstado(await comprobar(sorteo));
    } catch {
      setEstado("falla");
    }
  }
  const r = typeof estado === "object" ? estado : null;
  return (
    <section className="card sorteo-comprobar" aria-labelledby="sorteo-comprobar-titulo">
      <h2 id="sorteo-comprobar-titulo">{t.titulo}</h2>
      <p>{t.entrada}</p>
      <button type="button" disabled={estado === "haciendo"} onClick={() => void hacer()}>
        {estado === "haciendo" ? t.haciendo : t.boton}
      </button>
      <div role="status" aria-live="polite">
        {estado === "falla" && <p className="sheet-error">{t.fallo}</p>}
        {r && (
          <ul className="sorteo-cuenta">
            <Paso bien={r.lista}>{r.lista ? t.lista.bien : t.lista.mal}</Paso>
            {r.sellos !== null && <Paso bien={r.sellos}>{r.sellos ? t.sellos.bien : t.sellos.mal}</Paso>}
            {r.boletos !== null && <Paso bien={r.boletos}>{r.boletos ? t.boletos.bien(sorteo.rules.weeks_per_ticket) : t.boletos.mal}</Paso>}
            {r.ganador === null ? <li>{t.sinGanador}</li> : (
              <Paso bien={r.ganador}>{r.ganador ? t.ganador.bien((r.lugar ?? 0) + 1) : t.ganador.mal}</Paso>
            )}
            {r.pieza !== null && <Paso bien={r.pieza}>{r.pieza ? t.pieza.bien : t.pieza.mal}</Paso>}
          </ul>
        )}
      </div>
    </section>
  );
}

function Paso({ bien, children }: { bien: boolean; children: React.ReactNode }) {
  return <li data-bien={bien}><span aria-hidden="true">{bien ? "✓" : "✗"}</span> {children}</li>;
}

/** Las reglas del sorteo, en una lista. Los números son los de ese sorteo. */
export function ReglasDelSorteoEnBreve({ reglas }: { reglas: ReglasDelSorteo }) {
  const t = useTextos().sorteo.reglas;
  return (
    <section className="card sorteo-reglas" aria-labelledby="sorteo-reglas-titulo">
      <h2 id="sorteo-reglas-titulo">{t.titulo}</h2>
      <ul>
        <li>{t.boleto(reglas.weeks_per_ticket)}</li>
        <li>{t.entrar}</li>
        {reglas.site_entries_only && <li>{t.sitio}</li>}
        <li>{t.antiguedad(reglas.first_vote_days)}</li>
        <li>{t.minimo(reglas.min_people)}</li>
        <li>{t.persona}</li>
        <li>{t.semanal}</li>
        <li>{t.cierre}</li>
        <li>{t.suerte(reglas.wait_ledgers)}</li>
        <li>{t.premio}</li>
        <li>{t.publico}</li>
      </ul>
      <p className="note"><Rico frase={t.terminos} con={{ terminos: (texto) => <Enlace href={TERMINOS_DEL_SORTEO}>{texto}</Enlace> }} /></p>
    </section>
  );
}
