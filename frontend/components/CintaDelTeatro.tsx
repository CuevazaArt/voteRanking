"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type Ref } from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { fetchWalletStatus } from "@/lib/api";
import { mover, PASO, PIEZA } from "@/lib/cinta";
import { conMiVoto, leerOrden, votosQueFaltan, type Falta, type MiVoto } from "@/lib/cintaVotos";
import { CABEN } from "@/lib/mapaDeCinta";
import { useReducedMotion } from "@/lib/motion";
import { withPlaces } from "@/lib/places";
import type { Disputa, EnLaCinta } from "@/lib/teatro/disputa";
import { anotarToque } from "@/lib/ultimo";
import CintaMapa from "./CintaMapa";
import CintaRiel, { type MandoDelRiel } from "./CintaRiel";
import CompartirYForo from "./CompartirYForo";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import { useWallet } from "./WalletProvider";

// La cinta en el teatro de la portada (docs/CINTA.md, "La cinta en el teatro").
// Pedido del 23 de diciembre de 2026: en el espacio de esa imagen va la
// cinta interactiva, donde toman su lugar los competidores anteriores; se
// puede reordenar al gusto de cada persona, calculando lo que implicaría
// en votos cada movimiento, y ahí caben sugerencias y otros comentarios
// de utilidad.
//
// PROVISIONAL, para ver la idea: el orden no cuenta como voto, no se guarda y
// no sale de esta página. La cuenta está en lib/cintaVotos.ts.

/** La marimba que toca mientras llegan las piezas: cuándo empezó (reloj de la página, ms) y en qué segundo cae cada una. */
export type Musica = { inicio: number; caen: number[] };

type Props = {
  disputa: Disputa;
  /** Los dos rivales entran volando desde el escenario. Sin esto, la cinta aparece puesta. */
  entrada: boolean;
  /** La función sonaba: las caídas de la entrada también. */
  conSonido: boolean;
  /** Con la marimba, cada pieza cae con una nota de su melodía. Sin ella, a su paso. */
  musica?: Musica;
  /** Los enlaces van a un ranking que existe. */
  enlaza: boolean;
  /** La página del ranking, sin idioma delante. */
  destino: string;
  /** En un celular, lo que no es votar espera detrás de "More": si está abierto, y su botón. */
  mas: boolean;
  alPedirMas(): void;
  masRef: Ref<HTMLButtonElement>;
};

/** Los dos rivales se miran un momento antes de volar, y lo que tarda cada vuelo (segundos). */
const DUELO = 0.75, VUELO = 0.8, ENTRE = 0.28, DESPUES = 0.09;
/** Lo más que tardan en brotar todas las demás, sean cuantas sean. */
const TODAS = 1.8;
/** Una pieza se suelta este rato antes de su nota, para tocar el listón justo con ella. */
const CAIDA = 0.26;
/** Cuántos nombres caben en la frase cuando hacen falta varios. */
const NOMBRES = 3;

export default function CintaDelTeatro({ disputa, entrada, conSonido, musica, enlaza, destino, mas, alPedirMas, masRef }: Props) {
  const todos = useTextos();
  const t = todos.teatro.cinta;
  const quieto = useReducedMotion();
  const { tabla } = disputa;
  const filas = useMemo(() => tabla.map((p) => ({ candidate: p.id, votes: p.votos })), [tabla]);
  const comunidad = useMemo(() => tabla.map((p) => p.id), [tabla]);
  const piezas = useMemo(() => new Map(tabla.map((p) => [p.id, p])), [tabla]);
  const colores = useMemo(() => Object.fromEntries(tabla.map((p) => [p.id, p.color])), [tabla]);
  const nombreDe = useCallback((slug: string) => piezas.get(slug)?.nombre ?? slug, [piezas]);

  const mando = useRef<MandoDelRiel>(null);
  const [orden, setOrden] = useState(comunidad);
  const [movida, setMovida] = useState<string | null>(null);
  /** Lo que quedaría mientras la pieza va en la mano: la cuenta cambia al pasar por cada lugar. */
  const [previo, setPrevio] = useState<{ orden: string[]; slug: string } | null>(null);
  const ver = previo ?? { orden, slug: movida };
  const lectura = leerOrden(filas, ver.orden, ver.slug);
  const faltan = votosQueFaltan(filas, ver.orden);
  /** Los lugares de ese orden si llegaran esos votos: los empatados de hoy comparten el suyo. */
  const lugares = new Map(withPlaces(
    ver.orden.map((slug, i) => ({ slug, position: i + 1, votes: (piezas.get(slug)?.votos ?? 0) + (faltan.get(slug) ?? 0) })), { recompute: true },
  ).map((x) => [x.slug, x]));
  // Tocar una pieza la deja cargada en la barra, si su tema existe de verdad.
  const idioma = useIdioma();
  const tocada = (slug: string) => {
    if (enlaza) anotarToque({ galaxy: disputa.galaxy, topic: disputa.topic, title: disputa.contienda.topic, candidate: slug, name: nombreDe(slug), lang: idioma });
  };
  const mio = useMiVoto(disputa);
  const suVoto = mio === "nosesabe" ? null : mio.con;
  const deLaPersona = useMemo(() => new Set(suVoto ? [suVoto] : []), [suVoto]);

  const frase = useCallback((nuevo: string[], slug: string | null) => {
    const l = leerOrden(filas, nuevo, slug);
    const lista = (otras: Falta[]) => {
      const dichas = otras.slice(0, NOMBRES).map((o) => t.leFaltan(nombreDe(o.slug), o.faltan));
      if (otras.length > NOMBRES) dichas.push(t.masPiezas(otras.length - NOMBRES));
      return t.lista(dichas);
    };
    if (l.tipo === "igual") return l.cerca ? t.hoy(nombreDe(l.cerca.slug), nombreDe(l.cerca.pasa), l.cerca.faltan) : t.sinVotos;
    if (l.tipo === "sube") {
      return [t.sube(nombreDe(l.slug), nombreDe(l.pasa), l.faltan), l.total > l.faltan ? t.enTotal(l.total) : ""].filter(Boolean).join(todos.teatro.entreFrases);
    }
    if (l.tipo === "baja") return t.baja(nombreDe(l.slug), todos.comun.lugarLargo(nuevo.indexOf(l.slug) + 1), lista(l.otras));
    return t.varios(lista(l.otras), l.total);
  }, [filas, nombreDe, t, todos]);

  const cambiar = useCallback((nuevo: string[], slug: string) => { setOrden(nuevo); setMovida(slug); }, []);
  const alPasar = useCallback((nuevo: string[] | null, slug: string) => setPrevio(nuevo && { orden: nuevo, slug }), []);

  // ---- La entrada: del escenario a la cinta ----

  const vuela = entrada && !quieto && tabla.length <= CABEN;
  const [esperan, setEsperan] = useState<ReadonlySet<string>>(() => new Set(vuela ? comunidad : []));
  const capa = useRef<HTMLDivElement>(null);
  const relojes = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [vuelos, setVuelos] = useState<Vuelo[]>([]);
  useLayoutEffect(() => {
    const c = capa.current?.getBoundingClientRect();
    if (!vuela || !c) return;
    const rivales = [disputa.lider.id, disputa.retador.id];
    const grande = c.width < 560 ? 1.15 : 1.5;
    // En qué segundo, desde ahora, cae cada pieza: con su nota, o a su paso si no hay marimba.
    const pasados = musica ? (performance.now() - musica.inicio) / 1000 : 0;
    const resto = comunidad.filter((s) => !rivales.includes(s));
    const brota = Math.min(DESPUES, TODAS / Math.max(1, resto.length));
    const cuando = (i: number) => (musica ? musica.caen[i] - pasados
      : i < 2 ? DUELO + VUELO + i * ENTRE : DUELO + VUELO + ENTRE + (i - 2) * brota);
    setVuelos(rivales.flatMap((slug, i) => {
      const caja = mando.current?.caja(slug);
      const pieza = piezas.get(slug);
      if (!caja || !pieza) return [];
      return [{
        pieza, espera: Math.max(0.3, cuando(i) - VUELO), escala: grande,
        x: caja.left - c.left, y: caja.top - c.top,
        // Frente a frente, donde estaban en el escenario: uno de cada lado.
        x0: c.width * (i === 0 ? 0.27 : 0.73) - caja.width / 2, y0: Math.max(caja.top - c.top, 70),
      }];
    }));
    // Las demás, después: una por una, o de varias en varias si son muchas.
    const juntas = new Map<number, string[]>();
    resto.forEach((slug, i) => {
      const t = Math.round(cuando(i + 2) * 1000);
      juntas.set(t, [...(juntas.get(t) ?? []), slug]);
    });
    const a = (ms: number, hacer: () => void) => relojes.current.push(setTimeout(hacer, Math.max(0, ms)));
    for (const [t, slugs] of juntas) {
      a(musica ? t - CAIDA * 1000 : t, () => setEsperan((e) => new Set([...e].filter((s) => !slugs.includes(s)))));
      // La nota ya la toca la marimba: la pieza solo golpea el listón.
      if (musica) a(t, () => mando.current?.llegar(slugs[0], false));
    }
    return () => relojes.current.forEach(clearTimeout);
    // Solo al salir a escena: la disputa de la página no cambia mientras se ve.
  }, []);
  const aterriza = useCallback((slug: string) => {
    setVuelos((v) => v.filter((x) => x.pieza.id !== slug));
    setEsperan((e) => new Set([...e].filter((s) => s !== slug)));
    mando.current?.llegar(slug, conSonido && !musica);
  }, [conSonido, musica]);
  // Si se pausan las animaciones o alguien salta la función a media entrada, todas quedan puestas.
  useEffect(() => {
    if (entrada && !quieto) return;
    relojes.current.forEach(clearTimeout);
    setVuelos([]);
    setEsperan(new Set());
  }, [entrada, quieto]);

  // ---- Las sugerencias ----

  const cerca = lectura.tipo === "igual" ? lectura.cerca : null;
  const apoyar = lectura.tipo === "igual" ? cerca && { slug: cerca.slug, faltan: cerca.faltan } : lectura.apoyar;
  // La cuenta de fans se hace sobre el orden que se ve; en el de hoy, sobre la carrera más cerrada.
  const meta = cerca ? mover(comunidad, cerca.slug, cerca.lugar) : ver.orden;
  const suyo = mio === "nosesabe" ? { con: null, libre: false } : mio;
  const plan = apoyar && conMiVoto(filas, meta, apoyar.slug, suyo);
  const consejo = !apoyar || !plan ? null
    : mio === "nosesabe" ? t.cadaQuien(plan.fans)
    : plan.hace === "ya" ? t.yaVotaste(nombreDe(apoyar.slug), plan.fans)
    : plan.hace === "espera" ? t.espera(nombreDe(suyo.con ?? ""), plan.fans)
    : plan.hace === "mueve" ? t.mueve(nombreDe(suyo.con ?? ""), nombreDe(apoyar.slug), plan.fans)
    : t.da(nombreDe(apoyar.slug), plan.fans);

  const cuenta = (
    <div className="teatro-cuenta" data-tipo={lectura.tipo}>
      <p className="teatro-cuenta-frase">{frase(ver.orden, ver.slug)}</p>
      {consejo && <p className="teatro-cuenta-consejo">{consejo}</p>}
      <p className="note">{t.momento}</p>
    </div>
  );

  return (
    <div className="teatro-cinta" ref={capa} data-entrando={vuelos.length ? "true" : undefined} data-musica={musica ? "true" : undefined} style={{ "--paso": `${PASO}px`, "--pieza": `${PIEZA}px` } as CSSProperties}>
      <h3 className="teatro-cinta-titulo"><span>{t.titulo}</span></h3>
      <p className="teatro-cinta-como">{t.como}</p>
      {tabla.length > CABEN ? (
        // Con muchos, la cinta es un mapa: se busca la pieza y se escribe el lugar (docs/CINTA_DE_TODOS.md).
        <>
          <CintaMapa
            alElegir={(p) => tocada(p.slug)}
            mias={deLaPersona} mover={(slug, lugar) => cambiar(mover(orden, slug, lugar - 1), slug)}
            piezas={orden.map((slug) => {
              const p = piezas.get(slug);
              return {
                id: slug, slug, nombre: nombreDe(slug), color: p?.color ?? "var(--link)", dato: t.votos(p?.votos ?? 0), falta: faltan.get(slug),
                // Los que no tienen votos ni les harían falta esperan juntos al final.
                lugar: p?.votos || faltan.get(slug) ? lugares.get(slug)?.rank ?? null : null,
              };
            })}
          />
          {cuenta}
        </>
      ) : (
        <CintaRiel
          mando={mando} orden={orden} cambiar={cambiar} alPasar={alPasar} alElegir={tocada} nombreDe={nombreDe} colores={colores} esperan={esperan} lugares={lugares}
          leer={(nombre, lugar, total) => t.pieza(nombre, lugar, total)} consecuencia={frase}
          detalle={(slug) => {
            const suyos = faltan.get(slug) ?? 0;
            return (
              <>
                <span className="cinta-todos">{t.votos(piezas.get(slug)?.votos ?? 0)}</span>
                {suyos > 0 && (
                  <span className="cinta-falta">
                    <span aria-hidden="true">+{todos.comun.numero(suyos)}</span><span className="sr-only">. {t.leFaltan(nombreDe(slug), suyos)}</span>
                  </span>
                )}
              </>
            );
          }}
        >
          {cuenta}
        </CintaRiel>
      )}
      <div className="teatro-cinta-pie">
        {/* Votar va primero y es el único botón fuerte: lo demás es para jugar con la cinta. */}
        {enlaza && (
          <Enlace href={`${destino}#votar-titulo`} className="button-link">{apoyar ? todos.teatro.votarPor(nombreDe(apoyar.slug)) : todos.voto.mesa.votar}</Enlace>
        )}
        <button type="button" className="secondary teatro-mas" ref={masRef} aria-expanded={mas} aria-controls="teatro-botones" onClick={alPedirMas}>
          {todos.teatro.mas}
        </button>
        {cerca ? (
          <button type="button" className="secondary teatro-cinta-probar" onClick={() => {
            mando.current?.dejar(cerca.slug, cerca.lugar);
            mando.current?.centrar(cerca.lugar);
          }}>{t.probar(nombreDe(cerca.slug), todos.comun.lugarLargo(cerca.lugar + 1))}</button>
        ) : (
          <button type="button" className="secondary teatro-cinta-volver" onClick={() => {
            setOrden(comunidad);
            setMovida(null);
            mando.current?.bajar();
            mando.current?.avisar(t.devuelta);
          }}>{t.volver}</button>
        )}
        {enlaza && (
          <CompartirYForo topic={disputa.topic} destino={destino} sobre={disputa.contienda.topic}
                          texto={todos.compartir.textoTema(disputa.contienda.topic)}>{t.invitar}</CompartirYForo>
        )}
      </div>
      {vuelos.map((v) => <Rival key={v.pieza.id} vuelo={v} alLlegar={aterriza} />)}
    </div>
  );
}

type Vuelo = { pieza: EnLaCinta; espera: number; escala: number; x: number; y: number; x0: number; y0: number };

/** Un rival que sale del escenario: se planta grande de su lado y vuela en arco hasta su lugar. Es adorno: la pieza de verdad espera en la cinta. */
function Rival({ vuelo, alLlegar }: { vuelo: Vuelo; alLlegar(slug: string): void }) {
  const { pieza, espera, escala, x, y, x0, y0 } = vuelo;
  const mx = useMotionValue(x0);
  const my = useMotionValue(y0);
  const tam = useMotionValue(0.4);
  const ve = useMotionValue(0);
  useEffect(() => {
    let vivo = true;
    const curva = [0.5, 0, 0.3, 1] as const;
    const pasos = [
      animate(ve, 1, { duration: 0.2 }),
      animate(tam, escala, { type: "spring", stiffness: 320, damping: 17 }),
    ];
    const reloj = setTimeout(() => {
      const alto = Math.min(y0, y) - 46;
      pasos.push(
        animate(mx, x, { duration: VUELO, ease: curva }),
        animate(my, [y0, alto, y], { duration: VUELO, ease: ["easeOut", "easeIn"], times: [0, 0.45, 1] }),
      );
      const ultimo = animate(tam, 1, { duration: VUELO, ease: curva });
      pasos.push(ultimo);
      void ultimo.then(() => { if (vivo) alLlegar(pieza.id); });
    }, espera * 1000);
    return () => { vivo = false; clearTimeout(reloj); pasos.forEach((p) => p.stop()); };
    // El vuelo se traza una vez, al nacer.
  }, []);
  return (
    <motion.span className="teatro-rival" aria-hidden="true" style={{ x: mx, y: my, scale: tam, opacity: ve, ["--accent" as string]: pieza.color }}>
      <PostuladoImagen slug={pieza.id} size={62} />
      <span className="cinta-nombre">{pieza.nombre}</span>
      <span className="cinta-todos">{useTextos().teatro.cinta.votos(pieza.votos)}</span>
    </motion.span>
  );
}

/** Sin wallet: su voto está por darse. */
const POR_DAR: MiVoto = { con: null, libre: true };

/** Dónde está el voto de la persona en este ranking. Lo ve solo ella, como en TuLado.tsx. */
function useMiVoto(disputa: Disputa): MiVoto | "nosesabe" {
  const { account, chain, connector, votesFrom } = useWallet();
  const pregunta = Boolean(account) && !connector.practice;
  const [mio, setMio] = useState<MiVoto | "nosesabe">("nosesabe");
  const conSesion = votesFrom === "sesion";
  useEffect(() => {
    setMio("nosesabe");
    if (!account || !pregunta) return;
    let vivo = true;
    fetchWalletStatus(disputa.topic, account, chain.id, conSesion).then((estado) => {
      if (!vivo || !estado || estado.hidden) return;
      const libre = estado.free_vote;
      setMio(libre ? { con: libre.candidate, libre: Date.now() / 1000 >= libre.can_move_at } : POR_DAR);
    }).catch(() => undefined);
    return () => { vivo = false; };
  }, [account, pregunta, conSesion, chain.id, disputa]);
  return pregunta ? mio : POR_DAR;
}
