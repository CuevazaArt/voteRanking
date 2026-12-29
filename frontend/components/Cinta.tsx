"use client";
import { useCallback, useMemo, useRef, useState, type CSSProperties } from "react";
import { hallar, nuevas, PASO, PIEZA } from "@/lib/cinta";
import { confirmar } from "@/lib/confirmar";
import { displayName } from "@/lib/explorer";
import type { RankingRow } from "@/lib/types";
import { useCinta } from "@/lib/usarCinta";
import { formatXrp, voteChoices, waitText, type WalletStatus } from "@/lib/vote";
import Avatar from "./Avatar";
import CintaRiel, { type MandoDelRiel } from "./CintaRiel";
import EsperaDeXaman from "./EsperaDeXaman";
import { Enlace, useDecir, useIdioma, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import Rico from "./Rico";
import { useWallet } from "./WalletProvider";
import { rutaDeLaSala } from "@/lib/rutas";

// Your Ribbon (docs/CINTA.md, boceto del 21 de diciembre de
// 2026): una cinta horizontal con las piezas de un ranking, lo mejor a la
// izquierda, que cada fan acomoda a su manera. PROVISIONAL: es solo suya y no
// cuenta como voto; votar sigue siendo la hoja de siempre.
//
// Cómo se mueven las piezas está en CintaRiel.tsx.

type Props = {
  galaxy: string;
  topic: string;
  /** La tabla de la comunidad, con lugares. */
  rows: (RankingRow & { rank: number })[];
  status: WalletStatus;
  /** false: el lector no dijo qué votos tiene; no se promete un precio. */
  statusKnown: boolean;
  now: number;
  colores?: Record<string, string>;
  /** Abre la hoja del voto con ese candidato. */
  onVote(candidate: string): void;
  /** Levantó una pieza. */
  alTocar?(candidate: string): void;
};

export default function Cinta({ galaxy, topic, rows, status, statusKnown, now, colores, onVote, alTocar }: Props) {
  const todos = useTextos();
  const t = todos.cinta;
  const idioma = useIdioma();
  const decir = useDecir();
  const wallet = useWallet();

  const llave = rows.map((r) => r.candidate).join("|");
  const comunidad = useMemo(() => (llave ? llave.split("|") : []), [llave]);
  const c = useCinta(galaxy, topic, comunidad);
  const { orden } = c;
  const total = orden.length;
  const filas = useMemo(() => new Map(rows.map((r) => [r.candidate, r])), [rows]);
  const nombreDe = useCallback((slug: string) => displayName(filas.get(slug) ?? { candidate: slug }), [filas]);
  const lugar = todos.comun.lugar;
  const recien = useMemo(() => new Set(nuevas(c.suya, comunidad)), [c.suya, comunidad]);

  const [texto, setTexto] = useState("");
  const [buscando, setBuscando] = useState(false);

  const mando = useRef<MandoDelRiel>(null);

  // ---- Buscar ----

  const piezas = useMemo(() => comunidad.map((slug) => ({ slug, nombre: nombreDe(slug) })), [comunidad, nombreDe]);
  const encontrada = useMemo(() => hallar(piezas, texto, idioma), [piezas, texto, idioma]);
  const buscar = (escrito: string) => {
    setTexto(escrito);
    setBuscando(true);
    const slug = hallar(piezas, escrito, idioma);
    if (slug) {
      const i = orden.indexOf(slug);
      mando.current?.centrar(i);
      mando.current?.avisar(t.avisos.hallada(nombreDe(slug), lugar(i + 1), total));
    } else mando.current?.avisar(escrito.trim() ? t.noHay : "");
  };

  if (total < 2) return null;

  return (
    <div className="cinta" style={{ "--paso": `${PASO}px`, "--pieza": `${PIEZA}px` } as CSSProperties}>

      {c.dos && (
        <div className="cinta-dos" role="group" aria-labelledby="cinta-dos">
          <p id="cinta-dos">{t.dos.titulo}</p>
          <button type="button" onClick={() => c.quedarse("cuenta")}>{t.dos.cuenta}</button>
          <button type="button" className="secondary" onClick={() => c.quedarse("navegador")}>{t.dos.navegador}</button>
        </div>
      )}

      <form className="cinta-buscar" role="search" onSubmit={(e) => {
        e.preventDefault();
        if (!encontrada) return;
        mando.current?.levantar(encontrada);
        mando.current?.enfocar(encontrada);
      }}>
        <label htmlFor="cinta-buscar">{t.buscar}</label>
        <input id="cinta-buscar" type="search" value={texto} autoComplete="off" enterKeyHint="search"
               onChange={(e) => buscar(e.target.value)} onBlur={() => setBuscando(false)} />
        {texto.trim() && !encontrada && <span className="note">{t.noHay}</span>}
      </form>

      <p className="cinta-mejor" aria-hidden="true"><span>←</span> {t.mejor}</p>
      <CintaRiel
        mando={mando} orden={orden} cambiar={c.cambiar} nombreDe={nombreDe} colores={colores} hallada={buscando ? encontrada : null} alElegir={alTocar}
        otros={<Enlace href={rutaDeLaSala(topic)} className="cinta-foro">{t.mandos.hablar}</Enlace>}
        detalle={(slug) => {
          const fila = filas.get(slug);
          return (
            <>
              {fila && fila.votes > 0 && <span className="cinta-todos">{t.todos(lugar(fila.rank))}</span>}
              {status.free_vote?.candidate === slug && (
                <span className="cinta-mia">
                  {wallet.address ? <Avatar address={wallet.address} size={26} /> : <span aria-hidden="true">♥</span>}
                  <span className="sr-only">. {t.tuVoto}</span>
                </span>
              )}
              {recien.has(slug) && <span className="cinta-nueva">{t.nueva}</span>}
            </>
          );
        }}
      />

      <div className="cinta-pie">
        <Guardado c={c} decir={decir} conectar={wallet.connector.practice ? null : () => void wallet.connect()} />
        <button type="button" className="secondary" disabled={!c.puedeDeshacer} onClick={() => { c.deshacer(); mando.current?.bajar(); mando.current?.avisar(t.avisos.deshecho); }}>
          {t.deshacer}
        </button>
        {/* Empezar de nuevo quita el orden que la persona armó: pregunta antes. */}
        <button type="button" className="secondary" disabled={!c.suya} onClick={async () => {
          if (!(await confirmar({ accion: t.empezar, texto: todos.confirmar.cinta }))) return;
          c.cambiar(null); mando.current?.bajar(); mando.current?.avisar(t.avisos.vacia);
        }}>
          {t.empezar}
        </button>
      </div>

      <VotoDeLaCinta
        primero={c.suya ? orden[0] : null} status={status} statusKnown={statusKnown} now={now} nombreDe={nombreDe} onVote={onVote}
      />
    </div>
  );
}

function Guardado({ c, decir, conectar }: {
  c: ReturnType<typeof useCinta>; decir: ReturnType<typeof useDecir>; conectar: (() => void) | null;
}) {
  const t = useTextos().cinta.guardado;
  const falla = c.estado === "falla" || c.estado === "sinLeer";
  const dice = {
    cargando: t.sola, vacia: t.sola, navegador: t.navegador, sinLugar: t.sinLugar, guardando: t.guardando, cuenta: t.cuenta,
    falla: decir(c.error, t.falla), sinLeer: t.leer,
  }[c.estado];
  return (
    <div className="cinta-guardado">
      <span role="status">
        {c.estado === "cuenta" && <span aria-hidden="true">✓ </span>}{dice}
      </span>
      {falla && <button type="button" className="link-button" onClick={c.reintentar}>{t.otraVez}</button>}
      {!falla && c.suya && c.puedeEntrar && conectar && (
        <button type="button" className="link-button" onClick={conectar}>{t.conectar}</button>
      )}
      {!falla && c.suya && c.puedeEntrar && conectar && <EsperaDeXaman />}
    </div>
  );
}

/** El primer lugar de la cinta ofrece el voto de siempre, con su precio a la vista. */
function VotoDeLaCinta({ primero, status, statusKnown, now, nombreDe, onVote }: {
  primero: string | null; status: WalletStatus; statusKnown: boolean; now: number;
  nombreDe(slug: string): string; onVote(candidate: string): void;
}) {
  const todos = useTextos();
  const t = todos.cinta.voto;
  const { member, account } = useWallet();
  if (!primero) return <p className="cinta-voto note">{t.antes}</p>;
  const nombre = <strong>{nombreDe(primero)}</strong>;
  const yaEsta = status.free_vote?.candidate === primero;
  const [opcion, otra] = voteChoices(status, primero, now);
  const incierto = Boolean(account) && (!statusKnown || Boolean(status.hidden));
  const pagar = opcion.action === "paid";
  const precio = incierto ? t.luego
    : opcion.action === "free" ? t.sinCosto
    : opcion.action === "move" ? t.mueve(nombreDe(opcion.from))
    : [
      otra?.action === "move" ? t.espera(nombreDe(otra.from), waitText(otra.availableAt - now, todos.tiempo)) : "",
      member?.age === "teen" ? todos.cuenta.edad.sinPagos
        : opcion.available ? t.costo(formatXrp(opcion.costDrops)) : t.tope,
    ].filter(Boolean).join(" ");
  const sePuede = incierto || !pagar || (opcion.available && member?.age !== "teen");
  return (
    <div className="cinta-voto">
      <span className="cinta-voto-img" aria-hidden="true"><PostuladoImagen slug={primero} size={52} /></span>
      <p>
        <Rico frase={yaEsta && !incierto ? t.yaEsta : t.primero} con={{ nombre }} />{" "}
        <span className="note">{precio}</span>
      </p>
      {sePuede && (
        <button type="button" aria-haspopup="dialog" onClick={() => onVote(primero)}>
          {pagar && !incierto ? t.empujar : t.hacer}
        </button>
      )}
    </div>
  );
}
