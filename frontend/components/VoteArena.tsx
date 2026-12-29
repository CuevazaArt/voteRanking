"use client";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LayoutGroup, motion } from "motion/react";
import { alCambiarEleccion, eleccionDe, elecciones, olvidarEleccion, type Eleccion } from "@/lib/eleccion";
import { displayName, duration } from "@/lib/explorer";
import { ponerMesa } from "@/lib/hojaDeLaBarra";
import { colorEn } from "@/lib/palette";
import { clearPractice } from "@/lib/practice";
import { confirmar } from "@/lib/confirmar";
import { carreraConVotos, rivalidad } from "@/lib/rivalidad";
import { unir, type Sugerencia } from "@/lib/siguiente";
import { cue } from "@/lib/sound";
import type { RankingRow } from "@/lib/types";
import { faltaParaMover, formatXrp, misEmpujones, myVotes, waitText } from "@/lib/vote";
import { anotarToque } from "@/lib/ultimo";
import { verVoto } from "@/lib/votoEnCurso";
import { candidatoPedido, sinVotoPedido } from "@/lib/votoPreparado";
import AnimatedNumber from "./AnimatedNumber";
import BotonDeReporte, { NotaDeReporte } from "./BotonDeReporte";
import CierreDeTemporada from "./CierreDeTemporada";
import { Enlace, EnlaceAlTocar, useIdioma, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import { MiPractica } from "./Practica";
import Puerta from "./Puerta";
import Rico from "./Rico";
import { FraseDeCarrera, rivalidadCorta } from "./Rivalidad";
import Avatar from "./Avatar";
import { MejorDefensa, useDefensas, useVoces, VocesDe } from "./Voces";
import { usePractica } from "./usePractica";
import { useToqueGuardado } from "./useToqueGuardado";
import { olvidarToque } from "@/lib/toqueGuardado";
import { useVotar } from "./useVotar";
import VoteSheet from "./VoteSheet";
import { TROVE } from "@/lib/rutas";

// La cinta espera detrás de su puerta: se pide al acercarse (docs/PUERTAS.md).
const traerCinta = () => import("./Cinta");
const Cinta = lazy(traerCinta);

type Props = {
  galaxy: string;
  topic: string;
  title: string;
  rows: RankingRow[]; // la tabla de la temporada que corre
  season: number | null;
  /** Cuándo cierra la temporada, como lo manda el lector; sin fecha no hay cuenta regresiva. */
  seasonEndsAt?: string | null;
  projectAccount: string;
  costUnit: number;
  /** Escala k del freno por candidato (cost.py); null o ausente: sin freno. */
  priceScale?: number | null;
  cooldownSeconds: number;
  maxPaid: number;
  // Para la portada (docs/PORTADA.md): otro título, una línea bajo cada
  // nombre, una clase para el estado en reposo y la fiesta, y un aviso cada
  // vez que cambian las filas que se ven (con la hoja del voto abierta o no).
  heading?: string;
  summary?: ReactNode;
  className?: string;
  rowNote?: (row: RankingRow) => ReactNode;
  onShown?: (rows: RankingRow[], sheetOpen: boolean) => void;
  highlight?: string | null; // candidato que destella (la chispa o la ola)
  // "Sigue votando" (lib/siguiente.ts): a dónde invitar cuando un voto queda
  // confirmado. `siguienteDe` da la invitación propia del candidato votado
  // (en la portada, el tema del tema) y va antes que la lista general.
  siguientes?: Sugerencia[];
  siguienteDe?: (row: RankingRow) => Sugerencia | null;
  // El reporte de un toque en cada fila (docs/REPORTE_RAPIDO.md). La portada no lo lleva.
  reportable?: boolean;
  // Colores del tema entero (lib/palette.ts, coloresDeRanking).
  colores?: Record<string, string>;
  /** Muestra debajo la cinta del fan (docs/CINTA.md). */
  conCinta?: boolean;
  /** Lo que va entre la mesa y la cinta: el podio del tema. */
  podio?: ReactNode;
  /** A quién trae ya elegido la dirección (?vote=saturn, lib/votoPreparado.ts). */
  preparado?: string | null;
};

/** Lo más que un enlace con el voto preparado espera a saber si la persona ya entró. */
const ESPERA_DEL_ENLACE_MS = 2_500;

// Donde se vota: la tabla de la temporada con un botón por candidato. Al
// confirmarse un voto, las filas se reacomodan solas. Explorar no pide wallet;
// la wallet se pide hasta que alguien toca "Votar".
export default function VoteArena({
  galaxy, topic, title, rows, season, seasonEndsAt, projectAccount, costUnit, priceScale, cooldownSeconds, maxPaid,
  heading, summary, className, rowNote, onShown, highlight, siguientes, siguienteDe, colores, reportable = false, conCinta, podio, preparado = null,
}: Props) {
  const todos = useTextos();
  const t = todos.voto.mesa;
  const p = todos.permanencia;
  const idioma = useIdioma();
  const { wallet, practice, account, now, shown, status, ledger, quien, sabido, fallo, paraLaHoja } = useVotar({
    galaxy, topic, rows, season, costUnit, priceScale, cooldownSeconds, maxPaid,
  });
  const [target, elegirTarget] = useState<string | null>(null);
  /** Tocar a un candidato lo deja cargado en la barra (lib/ultimo.ts). */
  const tocado = (candidate: string) => anotarToque({ galaxy, topic, title, candidate, name: nameOf(candidate), lang: idioma });
  const setTarget = (candidate: string | null) => {
    if (candidate) tocado(candidate);
    elegirTarget(candidate);
  };
  const [guardada, setGuardada] = useState<Eleccion | null>(null); // la elección sin wallet (docs/BIENVENIDA.md)

  // Abrir la página de un tema lo deja cargado en la barra, con el candidato que ya se había tocado aquí. Una vez al
  // llegar: que cambien los votos no es tocarlo otra vez, y soltaría el tema que se esté votando desde la barra.
  useEffect(() => {
    if (conCinta && season !== null) {
      anotarToque({ galaxy, topic, title, lang: idioma }, Object.fromEntries(rows.map((r) => [r.candidate, displayName(r)])));
    }
  }, [conCinta, season, galaxy, topic, title, idioma]);

  // Con la mesa del tema en la página, la barra no abre otra para retomar una firma a medias.
  useEffect(() => ponerMesa(topic), [topic]);

  useEffect(() => {
    const load = () => setGuardada(eleccionDe(elecciones(), galaxy, topic, season));
    load();
    return alCambiarEleccion(load);
  }, [galaxy, topic, season]);

  const top = Math.max(1, ...shown.map((r) => r.votes));
  // La rivalidad sale de la misma tabla: qué carrera está más cerrada, entre quienes ya tienen votos.
  const carrera = useMemo(() => carreraConVotos(shown), [shown]);

  // La portada escucha los cambios para decidir la fiesta.
  const shownKey = shown.map((r) => `${r.candidate}:${r.votes}:${r.position}`).join("|");
  const onShownRef = useRef(onShown);
  onShownRef.current = onShown;
  const targetRef = useRef(target);
  targetRef.current = target;
  useEffect(() => {
    onShownRef.current?.(shown, targetRef.current !== null);
    // shownKey resume `shown`: solo se avisa cuando cambian votos o lugares.
  }, [shownKey]);

  // Si el orden cambia, suena (solo si la persona encendió los sonidos de la interfaz).
  const order = shown.map((r) => r.candidate).join("|");
  const lastOrder = useRef(order);
  useEffect(() => {
    if (order !== lastOrder.current) cue("rise");
    lastOrder.current = order;
  }, [order]);

  // Si la página se recargó con un voto a medio firmar, su hoja se abre sola y lo retoma.
  const retomado = useRef(false);
  useEffect(() => {
    if (!account || practice || season === null || retomado.current) return;
    retomado.current = true;
    const voto = wallet.connector.pendingVote?.(account);
    // Quien entra votando conecta con la hoja abierta, aquí o en la barra: esa ya lo sigue.
    if (voto && !verVoto().hojaAbierta && voto.galaxy === galaxy && voto.topic === topic && rows.some((r) => r.candidate === voto.candidate)) {
      setTarget(voto.candidate);
    }
  }, [account, practice, season, galaxy, topic, rows, wallet.connector]);

  // El voto preparado (docs/AGENTES.md): la dirección trae a alguien ya elegido y la hoja se abre sola con él, una
  // vez. Solo la abre: `elegirTarget` y no `setTarget`, porque la persona todavía no ha tocado nada. Se espera a saber
  // si ya entró, y un voto que dejó a medio firmar (arriba) va antes que cualquier enlace.
  const [traido, setTraido] = useState<string | null>(null);
  const [noCompite, setNoCompite] = useState(false);
  const atendido = useRef<string | null>(null);
  const asentada = wallet.ready && (Boolean(account) || !wallet.member);
  useEffect(() => {
    if (!preparado || season === null || atendido.current === preparado) return;
    const reloj = setTimeout(() => {
      atendido.current = preparado;
      if (targetRef.current || verVoto().hojaAbierta) return;
      const quien = candidatoPedido(preparado, rows);
      setNoCompite(!quien);
      setTraido(quien);
      elegirTarget(quien);
    }, asentada ? 0 : ESPERA_DEL_ENLACE_MS);
    return () => clearTimeout(reloj);
  }, [preparado, season, rows, asentada]);
  // Quien tocó Votar antes de que cargara la página ve la hoja ahora. Un voto a medio firmar (arriba) va antes.
  const mesa = useRef<HTMLElement>(null);
  useToqueGuardado(mesa, asentada, { tope: ESPERA_DEL_ENLACE_MS });
  const titulo = useRef<HTMLHeadingElement>(null);
  const cerrarHoja = () => {
    setTarget(null);
    if (!traido) return;
    // Ya se vio: recargar o volver atrás no debe abrirla otra vez. Con `null`, Next también se entera del cambio
    // (y conserva su estado); con el suyo no, y al refrescar la página volvería a poner la dirección de antes.
    setTraido(null);
    window.history.replaceState(null, "", window.location.pathname + sinVotoPedido(window.location.search) + window.location.hash);
  };
  const verTodos = () => {
    titulo.current?.scrollIntoView({ block: "start" });
    titulo.current?.focus({ preventScroll: true });
  };

  /** Nadie ha votado aquí: se invita al primero en vez de repetir "sin votos" en cada fila. */
  const sinVotos = shown.every((r) => r.votes === 0);
  // Su voto de práctica en este tema (docs/PRACTICA.md): se dice aparte y nunca toca la tabla.
  const practicado = usePractica().en(topic)?.candidate;

  const free = status.free_vote;
  // La elección en espera se muestra mientras no hay voto que cuente; con el voto puesto, se olvida.
  const eleccion = guardada && !free && !status.hidden && rows.some((r) => r.candidate === guardada.candidate) ? guardada : null;
  useEffect(() => {
    if (guardada && free) olvidarEleccion(galaxy, topic);
  }, [guardada, free, galaxy, topic]);
  const paidLeft = Math.max(0, status.max_paid_votes - status.paid_votes);
  const nameOf = (slug: string) => {
    const row = rows.find((r) => r.candidate === slug);
    return row ? displayName(row) : slug;
  };
  const targetRow = shown.find((r) => r.candidate === target) ?? null;
  const invitaciones = useMemo(
    () => unir({ galaxy, topic }, 3, targetRow && siguienteDe ? [siguienteDe(targetRow)] : [], siguientes ?? []),
    [galaxy, topic, targetRow, siguienteDe, siguientes],
  );
  // Junto a cada candidato, quiénes hablan por él en los comentarios (solo en la página del tema).
  const voces = useVoces(topic, Boolean(conCinta));
  const defensas = useDefensas(conCinta ? topic : null);

  if (season === null) {
    return (
      <>
        <section className={`card arena ${className ?? ""}`} aria-labelledby="votar-titulo">
          <h2 id="votar-titulo">{heading ?? t.titulo}</h2>
          <p>{t.sinTemporada}</p>
        </section>
        {podio}
      </>
    );
  }

  return (
    <>
    <section ref={mesa} data-toques className={`card arena ${className ?? ""}`} aria-labelledby="votar-titulo">
      <h2 id="votar-titulo" ref={titulo} tabIndex={-1}>{heading ?? t.titulo}</h2>
      {preparado && <p role="status" className={noCompite ? "note enlace-sin-candidato" : "sr-only"}>{noCompite ? t.enlaceSinCandidato : ""}</p>}
      <CierreDeTemporada endsAt={seasonEndsAt} season={season} espera={!quien || ((practice || sabido) && !free && !status.hidden)} principal conFecha />
      {summary}
      {!quien && eleccion ? (
        <p className="summary eleccion-en-espera">
          <span><Rico frase={t.eleccionEnEspera} con={{ nombre: <strong>{nameOf(eleccion.candidate)}</strong> }} /></span>
          <span className="eleccion-acciones">
            <button type="button" onClick={() => setTarget(eleccion.candidate)} aria-haspopup="dialog">{t.hacerContar}</button>
            <button type="button" className="link-button" onClick={() => { olvidarEleccion(galaxy, topic); titulo.current?.focus(); }}>{t.quitarEleccion}</button>
          </span>
        </p>
      ) : !quien ? (
        <p className="summary">
          <Rico frase={t.sinWallet} con={{ guia: (texto) => <EnlaceAlTocar href="/guide/wallet">{texto}</EnlaceAlTocar> }} />
        </p>
      ) : status.hidden ? (
        <p className="summary">{todos.cuenta.oculto.entra}</p>
      ) : !practice && !sabido ? (
        // Decir "aún no votas" sin saberlo contradice a la tarjeta "Sigo con…" y a la hoja del voto.
        <p className="summary">{fallo ? p.misVotos.sinLector : todos.voto.hoja.estado.cargando}</p>
      ) : !free ? (
        <p className="summary">
          {t.sinVotar}
          {eleccion && (
            <>{" "}<button type="button" className="link-button" onClick={() => setTarget(eleccion.candidate)} aria-haspopup="dialog">
              {t.votarPor(nameOf(eleccion.candidate))}
            </button></>
          )}
        </p>
      ) : (
        <p className="summary">
          <Rico
            frase={t.gratisCon(faltaParaMover(free, now) === 0, waitText(faltaParaMover(free, now), todos.tiempo))}
            con={{ nombre: <strong>{nameOf(free.candidate)}</strong> }}
          />{" "}
          {t.pagados(paidLeft, status.max_paid_votes, formatXrp(status.next_cost_drops))}{" "}
          <Enlace href={TROVE}>{p.siguiente.misVotos}</Enlace>
        </p>
      )}
      {sinVotos && (
        <p className="arena-libre">
          <strong>{todos.teatro.lienzo.libre}</strong> <span>{t.coronaLibre}</span>
        </p>
      )}
      {carrera && !sinVotos && (
        <p className="arena-race">
          <span aria-hidden="true">⚡ </span>
          {/* La frase va en un solo bloque: suelta, cada trozo se volvía una columna en pantallas angostas. */}
          <span><FraseDeCarrera de={carrera} nombreDe={nameOf} t={p.rivalidad} /></span>
        </p>
      )}
      <MiPractica topic={topic} />
      {practice && (
        <p className="practice-note">
          <strong>{t.practicaFuerte}</strong> {t.practica}{" "}
          {ledger.length > 0 && (
            <button type="button" className="link-button" onClick={async () => {
              // Borra de este navegador los votos de práctica: pregunta antes.
              if (await confirmar({ accion: t.borrar, texto: todos.confirmar.practica })) clearPractice();
            }}>{t.borrar}</button>
          )}
        </p>
      )}

      <LayoutGroup>
        <ol className={reportable && wallet.quickReport ? "arena-list con-reporte" : "arena-list"} data-sin-votos={sinVotos ? "true" : undefined}>
          {shown.map((r) => {
            const mine = myVotes(status, r.candidate);
            const name = displayName(r);
            const rival = mine ? rivalidad(shown, r.candidate) : null;
            return (
              <motion.li key={r.candidate} layout style={{ "--accent": colorEn(colores, r.candidate) } as CSSProperties}
                         data-mine={mine ? "true" : undefined} data-place={r.votes > 0 ? r.rank : undefined}
                         data-pick={eleccion?.candidate === r.candidate ? "true" : undefined}
                         data-tied={r.tied ? "true" : undefined}
                         data-leader={r.position === 1 && r.votes > 0 ? "true" : undefined}
                         data-highlight={highlight === r.candidate ? "true" : undefined}>
                {/* Sin votos no hay lugar que decir: "2nd · 0 votes" en ocho filas se leía como una lista sin gente. */}
                <span className="arena-place">{r.votes > 0 ? todos.comun.lugar(r.rank) : null}</span>
                <span className="arena-img">
                  <PostuladoImagen slug={r.candidate} size={52} />
                  {/* Su avatar, pegado a su elección. Solo lo ve quien votó. */}
                  {mine && wallet.address && <span className="arena-yo" aria-hidden="true"><Avatar address={wallet.address} size={24} /></span>}
                </span>
                <span className="arena-name">
                  {name}
                  {mine && (
                    <span className="arena-mine">
                      {[mine.free && t.tuVotoGratis, misEmpujones(mine) > 0 && t.empujonesTuyos(misEmpujones(mine))]
                        .filter(Boolean).join(todos.comun.punto)}
                    </span>
                  )}
                  {practicado === r.candidate && <span className="arena-mine practica-marca">{todos.practica.sello}</span>}
                  {!mine && eleccion?.candidate === r.candidate && (
                    <span className="arena-mine arena-pick">{t.tuEleccion} · {t.eleccionSinContar}</span>
                  )}
                  {rival && <span className="arena-rival">{rivalidadCorta(rival, p.rivalidad)}</span>}
                  {rowNote && <span className="arena-note">{rowNote(r)}</span>}
                  {defensas[r.candidate] ? <MejorDefensa defensa={defensas[r.candidate]} /> : <VocesDe voces={voces[r.candidate]} nombre={name} />}
                </span>
                <span className="arena-votes" data-vacio={r.votes > 0 ? undefined : "true"}>
                  {r.votes > 0 ? <AnimatedNumber value={r.votes} unidad={todos.comun.unidadDeVotos} /> : todos.comun.sinVotos}
                </span>
                <span className="arena-bar" aria-hidden="true">
                  <motion.span animate={{ scaleX: r.votes / top }} initial={false} />
                </span>
                <motion.button type="button" data-toque whileTap={{ scale: 0.92 }} onClick={() => { olvidarToque(); setTarget(r.candidate); }}
                               aria-label={t.votarPor(name)} aria-haspopup="dialog">
                  {t.votar}
                </motion.button>
                {reportable && <BotonDeReporte que={{ kind: "candidate", galaxy, topic, candidate: r.candidate }} sobre={name} />}
              </motion.li>
            );
          })}
        </ol>
      </LayoutGroup>
      {reportable && <NotaDeReporte />}
      {/* Las reglas completas, a un toque: a la vista ocupaban nueve renglones en un celular (docs/PUERTAS.md). */}
      <Puerta id="how-voting-works" titulo={t.comoSeVota} nota={t.comoSeVotaNota}>
        <p className="note">
          {t.reglas(
            duration(cooldownSeconds, todos.tiempo), maxPaid,
            [2, 3, 4].map((n) => formatXrp(costUnit * (n - 1) ** 2)),
          )}
          {(status.price_scale ?? priceScale) ? ` ${t.freno}` : ""}
        </p>
      </Puerta>

      <VoteSheet
        season={season} seasonEndsAt={seasonEndsAt}
        row={targetRow} rows={shown} galaxy={galaxy} topic={topic} title={title}
        {...paraLaHoja} projectAccount={projectAccount}
        cooldownSeconds={cooldownSeconds} siguientes={invitaciones} colores={colores}
        preparada={traido !== null && traido === target} alVerTodos={verTodos}
        onClose={cerrarHoja}
      />
    </section>
    {podio}
    {conCinta && shown.length > 1 && (
      <Puerta id="my-ribbon" titulo={todos.cinta.titulo} nota={todos.cinta.entrada} perezosa alAcercarse={() => void traerCinta()}>
        <Suspense fallback={<p className="summary">{todos.comun.cargando}</p>}>
          <Cinta
            galaxy={galaxy} topic={topic} rows={shown} status={status} now={now} colores={colores} onVote={setTarget} alTocar={tocado}
            statusKnown={practice || (sabido && paraLaHoja.statusKnown)}
          />
        </Suspense>
      </Puerta>
    )}
    </>
  );
}
