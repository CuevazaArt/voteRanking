"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { animacionesEnPausa, alCambiarAnimaciones } from "@/lib/animaciones";
import { disfrazPuesto } from "@/lib/disfraces";
import { caidas, saleLaCinta, type Melodia } from "@/lib/teatro/compas";
import {
  musicOutput, onSoundAwake, onSoundChange, onSoundMuted, setSoundEnabled, SOUND_DEFAULTS, soundEnabled, withAudio,
} from "@/lib/sound";
import { AJUSTES_DEL_TEATRO, type Calidad, type Disputa } from "@/lib/teatro/disputa";
import { traeEmblemas, type Emblemas } from "@/lib/teatro/emblemas";
import { calidadGuardada, CALIDADES, CLAVE_DE_CALIDAD } from "@/lib/fiesta/calidad";
import CompartirYForo from "./CompartirYForo";
import EligeFavorito from "./EligeFavorito";
import { Enlace, useTextos } from "./Idioma";
import LetreroDelSonido from "./LetreroDelSonido";
import TuLado from "./TuLado";
import { useMiVotoEn } from "./useVotados";
import type { Musica } from "./CintaDelTeatro";
import type { Pulso } from "@/lib/fiesta/ajustes";
import type { Motor as MotorDeFiesta } from "@/lib/fiesta/motor";
import type { Capa, Espectaculo, Rafaga } from "@/lib/fiesta/rafagas";
import { rutaDelTema } from "@/lib/rutas";

// El teatro de la portada: cuenta en pocos segundos cómo va un tema de verdad,
// con los votos que tenga (decisión del 26 de diciembre de 2026). El
// tema lo elige lib/frente.ts y la escena, lib/teatro/disputa.ts: el duelo de
// los dos de arriba (escenario.ts) o el desfile de todos (desfile.ts), que
// también sirve con un voto o con ninguno. Aquí se decide cuándo empieza, con
// qué calidad, cómo se salta y qué queda escrito.
//
// El resultado siempre está escrito debajo del escenario: nada depende de la
// animación ni solo del color.
//
// La función tiene tres momentos (decisión del 23 de diciembre de 2026):
//   1. El duelo o el desfile, que abre sin decir quién va ganando.
//   2. El marcador: las barras de todos, con la marimba tocando chica en una
//      esquina (lib/teatro/marimba.ts), y lo escrito debajo del escenario.
//   3. La cinta: la marimba sigue y cada pieza cae en el listón con una de sus
//      notas (lib/teatro/compas.ts, components/CintaDelTeatro.tsx). Ahí se
//      queda. Es provisional; quien no ve la función llega con un botón.
// Con sonido, el clímax lo pone una pieza de la banda ("El veredicto",
// public/music). Ningún navegador suena antes del primer toque: si llega a
// media función, la música entra desde donde va lo que se ve.

// La cinta llega aparte: quien no la abre no la descarga.
const traerCinta = () => import("./CintaDelTeatro");
const CintaDelTeatro = dynamic(traerCinta, { ssr: false });

const CLAVE_DE_VISITA = "vr-teatro-visto";

type Escenario = typeof import("@/lib/teatro/escenario").default;
type Remate = {
  dur: number; P: Melodia; disfraz: string;
  /** Cuándo termina en la fiesta ligera. */
  corta: number;
  rincon: (w: number) => { suelo: number };
  /** La fiesta de fondo del marcador y de la cinta, con la marimba chica en su esquina. */
  acompana: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number, estampa?: (capa: Capa) => void) => void;
};
type Fiesta = typeof import("@/lib/fiesta/motor") & typeof import("@/lib/fiesta/funcion") & typeof import("@/lib/fiesta/ajustes");
type Nota = { at: number };
type Motor = {
  T: Escenario;
  /** La escena que toca: el escenario del duelo o el desfile. Los dos se llaman igual. */
  escena: Pick<Escenario, "plan" | "dibuja" | "partitura">;
  emblemas: Emblemas;
  climax: { notas: (plan: unknown) => Nota[]; estampa?: unknown };
  rotulos: unknown;
  /** La fiesta mediana que sigue al clímax en la función completa. */
  remate: Remate | null;
  notasDelRemate: ((P: unknown, desde: number) => Nota[]) | null;
  /** Lo que vuela: el reventón de la piñata y el papel de la fiesta mediana, armados una vez. */
  vuela: { F: Fiesta; reventon: (plan: unknown) => Espectaculo; catalogo: ReturnType<typeof import("@/lib/fiesta/catalogo").pintaCatalogo>; remate: Espectaculo | null; unidad: (w: number, h: number) => number } | null;
};

/** Segundos que tarda la noche en cubrir el teatro antes de la fiesta. */
const FUNDIDO = 0.6;
/** Arriba de esto, las piezas de la cinta no caben en una frase de empate: se dice cuántos son. */
const EMPATE_CON_NOMBRES = 2;
/** La pieza del clímax y el segundo en que revienta (medido en el banco de sonido). */
const PISTA = { nombre: "teatro-veredicto", reventon: 1.56, volumen: 0.6 };
const NOCHE = "#1a1430";

/**
 * Toca la pieza del clímax para que reviente `alClimax` segundos después de `inicio`
 * (en el reloj del audio). Si no llega a tiempo, avisa a `siFalla` con los segundos
 * de función ya pasados. Devuelve con qué callarla.
 */
function tocaPista(audio: AudioContext, inicio: number, alClimax: number, siFalla: (pasados: number) => void) {
  let callada = false;
  let fuente: AudioBufferSourceNode | null = null;
  const volumen = audio.createGain();
  volumen.gain.value = PISTA.volumen;
  volumen.connect(musicOutput(audio));
  const ogg = typeof Audio !== "undefined" && new Audio().canPlayType('audio/ogg; codecs="vorbis"') !== "";
  fetch(`/music/${PISTA.nombre}.${ogg ? "ogg" : "mp3"}`)
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
    .then((datos) => audio.decodeAudioData(datos))
    .then((buffer) => {
      if (callada) return;
      const cuando = inicio + alClimax - PISTA.reventon;
      const ahora = audio.currentTime;
      // Si llegó tarde por menos de lo que tarda en reventar, entra a media pieza; si no, no entra.
      if (ahora - cuando > PISTA.reventon - 0.1) return siFalla(ahora - inicio);
      fuente = audio.createBufferSource();
      fuente.buffer = buffer;
      fuente.connect(volumen);
      if (cuando >= ahora) fuente.start(cuando);
      else fuente.start(ahora, ahora - cuando);
    })
    .catch(() => { if (!callada) siFalla(audio.currentTime - inicio); });
  return () => {
    callada = true;
    try {
      volumen.gain.cancelScheduledValues(audio.currentTime);
      volumen.gain.setTargetAtTime(0.0001, audio.currentTime, 0.03);
      fuente?.stop(audio.currentTime + 0.3);
    } catch {
      // Ya no había nada que callar.
    }
  };
}

function leer(clave: string, donde: "local" | "sesion"): string | null {
  try {
    return (donde === "local" ? localStorage : sessionStorage).getItem(clave);
  } catch {
    return null;
  }
}
function guardar(clave: string, valor: string, donde: "local" | "sesion") {
  try {
    (donde === "local" ? localStorage : sessionStorage).setItem(clave, valor);
  } catch {
    // Sin almacenamiento: vale solo esta visita.
  }
}

// `muestra`: la página de prueba (/theater) usa una contienda inventada y lo
// dice, así que no enlaza a un tema que no existe. `grande`: el escenario de la
// portada, al frente.
export default function Teatro({ disputa, muestra = false, grande = false }: { disputa: Disputa; muestra?: boolean; grande?: boolean }) {
  const t = useTextos();
  const p = t.teatro;
  // Su voto en este tema: lo leen la tira de candidatos y el escenario, con una sola pregunta al servidor.
  const miVoto = useMiVotoEn(muestra ? undefined : disputa.galaxy, muestra ? undefined : disputa.topic);
  const duelo = disputa.escena === "duelo";
  const lienzo = useRef<HTMLCanvasElement>(null);
  const otraRef = useRef<HTMLButtonElement>(null);
  const verRef = useRef<HTMLButtonElement>(null);
  const saltarRef = useRef<HTMLButtonElement>(null);
  /** En un celular, con la cinta puesta, lo que no es votar espera detrás de "More" (docs/CINTA.md, sección 6). */
  const [mas, setMas] = useState(false);
  const masRef = useRef<HTMLButtonElement | null>(null);
  /** El foco que espera a "More": la cinta puede tardar en llegar. */
  const esperaFoco = useRef(false);
  const ponMas = useCallback((b: HTMLButtonElement | null) => {
    masRef.current = b;
    if (!b || !esperaFoco.current) return;
    esperaFoco.current = false;
    // Solo si el foco se quedó sin lugar: en la página misma, o en un botón que ya no se ve.
    const enfocado = document.activeElement as HTMLElement | null;
    if (!enfocado?.offsetParent) b.focus();
  }, []);
  /** Lleva el foco a ese botón, o a "More" si el botón quedó detrás de él. */
  const llevaElFoco = useCallback((a: () => HTMLElement | null) => {
    requestAnimationFrame(() => {
      const b = a();
      if (b?.offsetParent) b.focus();
      else if (masRef.current) masRef.current.focus();
      else esperaFoco.current = true;
    });
  }, []);
  const motor = useRef<Motor | null>(null);
  const reloj = useRef({
    inicio: 0, cuadro: 0, ultimo: 0, plan: null as null | { fin: number; climax: number[] }, visible: true,
    /** Cuándo termina la función entera (el teatro y, si toca, la fiesta mediana). */
    fin: 0,
    /** Si esta función lleva la fiesta mediana después del clímax. */
    remate: false,
    callar: null as null | (() => void),
    /** Si esta función sonó: la entrada de la cinta también suena. */
    conSonido: false,
    /** Los motores de esta función y su ritmo: se piden al empezar y se sueltan al terminar. */
    motores: null as null | { reventon: MotorDeFiesta; remate: MotorDeFiesta | null; ritmo: Pulso; antes: number },
  });
  const [calidad, setCalidad] = useState<Calidad>(AJUSTES_DEL_TEATRO.calidadDeOmision);
  const [enCurso, setEnCurso] = useState<Calidad>("quieta");
  const [enFuncion, setEnFuncion] = useState(false);
  const [pausa, setPausa] = useState(false);
  const [sonido, setSonido] = useState(SOUND_DEFAULTS.sound);
  /** Qué hay en el escenario: el duelo dibujado o la cinta. `entrada`: los rivales llegan volando. */
  const [vista, setVista] = useState<{ que: "duelo" } | { que: "cinta"; entrada: boolean; conSonido: boolean; musica?: Musica }>({ que: "duelo" });
  const vistaRef = useRef(vista);
  /** En qué va la función antes de la cinta: el duelo, o el marcador con la marimba. */
  const [momento, setMomento] = useState<"duelo" | "marcador">("duelo");
  const momentoRef = useRef(momento);
  /**
   * Quién va ganando ya se puede decir. Lo escrito debajo del escenario espera
   * a que lo diga la función; el lector de pantalla lo tiene siempre.
   */
  const [revelado, setRevelado] = useState(false);
  const enFuncionRef = useRef(false);
  const calidadRef = useRef(calidad);
  const enCursoRef = useRef(enCurso);
  calidadRef.current = calidad;
  enCursoRef.current = enCurso;

  /** Dibuja el segundo `seg` de la función en la calidad dada. */
  const pinta = useCallback((seg: number, cual: Calidad) => {
    const c = lienzo.current;
    const m = motor.current;
    const ctx = c?.getContext("2d");
    if (!c || !m || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = c.clientWidth || 320;
    const h = c.clientHeight || 300;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = reloj.current;
    const plan = cual === "quieta" ? undefined : r.plan;
    const teatro = (t: number) => m.escena.dibuja(ctx, t, w, h, {
      calidad: cual, tema: AJUSTES_DEL_TEATRO.tema, contienda: disputa.contienda,
      plan, climax: m.climax, rotulos: m.rotulos, emblemas: m.emblemas,
    });
    const noche = (alfa: number) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alfa));
      ctx.fillStyle = NOCHE;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    };
    const s = r.remate && plan && enFuncionRef.current ? seg - plan.fin - FUNDIDO : null;
    const enCinta = vistaRef.current.que === "cinta";
    // Los momentos 2 y 3: el barrio y la marimba en su esquina, con el marcador o la cinta. Sin función, su cuadro de reposo.
    if (m.remate && (enCinta || (s !== null && s >= 0))) {
      const f = r.motores;
      const t = s === null ? m.remate.dur : Math.max(0, s);
      const alfa = s === null ? 0 : Math.max(0, Math.min(1, r.fin - seg));
      // Qué guirnalda cuelga, a la vista de las pruebas en navegador.
      c.dataset.guirnalda = m.remate.disfraz;
      m.remate.acompana(ctx, t, w, h, (capa) => {
        if (alfa) f?.remate?.pinta(ctx, capa, t, { W: w, H: h, u: m.vuela?.unidad(w, h) ?? 1, alfa }, f.ritmo.nivel);
      });
      if (!enCinta) m.T.marcador(ctx, t, w, h, { arriba: m.remate.rincon(w).suelo + 14, abajo: h - 12 }, disputa.contienda, m.rotulos, (saleLaCinta(m.remate.P) - t) / 0.3);
      return;
    }
    delete c.dataset.guirnalda;
    if (enCinta) return;
    // Entre el duelo y el marcador cae la noche. Al volver al duelo, el teatro está destapado.
    if (s === null || s < -FUNDIDO) return teatro(seg);
    teatro(plan!.fin);
    noche(1 + s / FUNDIDO);
  }, [disputa.contienda]);

  const ponMomento = useCallback((nuevo: typeof momento) => {
    if (momentoRef.current === nuevo) return;
    momentoRef.current = nuevo;
    // Ya, en este mismo cuadro: React lo pone uno después, y «Estás con…» quedaba un instante sobre el marcador.
    const teatro = lienzo.current?.closest<HTMLElement>(".teatro");
    if (teatro) teatro.dataset.momento = nuevo;
    setMomento(nuevo);
    if (nuevo === "marcador") setRevelado(true);
  }, []);

  const muestraVista = useCallback((nueva: typeof vista) => {
    vistaRef.current = nueva;
    setVista(nueva);
    setMas(false);
    if (nueva.que === "cinta") setRevelado(true);
  }, []);

  const calla = () => {
    reloj.current.callar?.();
    reloj.current.callar = null;
  };

  const suelta = () => {
    const f = reloj.current.motores;
    if (!f) return;
    reloj.current.motores = null;
    motor.current?.vuela?.F.recuerdaNivel(f.ritmo.nivel);
    f.reventon.suelta();
    f.remate?.suelta();
  };

  /** El reposo: en "completa" sigue respirando despacio; en las demás queda quieto. */
  const reposo = useCallback(() => {
    enFuncionRef.current = false;
    setEnFuncion(false);
    suelta();
    const respira = calidadRef.current === "completa" && enCursoRef.current === "completa" && vistaRef.current.que === "duelo";
    if (!respira) {
      cancelAnimationFrame(reloj.current.cuadro);
      pinta(0, "quieta");
    }
  }, [pinta]);

  const paso = useCallback((ahora: number) => {
    const r = reloj.current;
    const seg = (ahora - r.inicio) / 1000;
    const remate = r.remate ? motor.current?.remate : null;
    if (enFuncionRef.current && r.plan && remate && vistaRef.current.que === "duelo") {
      const escena = r.plan.fin + FUNDIDO;
      // El segundo momento: el duelo ya dijo quién gana, así que salen el marcador y lo escrito debajo.
      if (seg >= escena) ponMomento("marcador");
      // El tercero: la cinta, con la marimba tocando todavía. Las piezas llegan con sus notas.
      if (seg >= escena + saleLaCinta(remate.P)) {
        muestraVista({
          que: "cinta", entrada: true, conSonido: r.conSonido,
          musica: { inicio: r.inicio + escena * 1000, caen: caidas(disputa.tabla.length, remate.P) },
        });
      }
    }
    if (enFuncionRef.current && r.plan && seg >= r.fin) {
      if (vistaRef.current.que === "duelo") muestraVista({ que: "cinta", entrada: true, conSonido: r.conSonido });
      reposo();
    }
    const respira = calidadRef.current === "completa" && enCursoRef.current === "completa" && vistaRef.current.que === "duelo";
    if (!enFuncionRef.current && !respira) return;
    // En el reposo bastan unos 25 cuadros por segundo, y ninguno si nadie mira.
    if (enFuncionRef.current || (r.visible && !document.hidden && ahora - r.ultimo >= 40)) {
      r.ultimo = ahora;
      if (r.motores) {
        // El motor mide su propia fluidez y afloja si el equipo no puede.
        if (r.motores.antes) r.motores.ritmo.cuadro(ahora - r.motores.antes);
        r.motores.antes = ahora;
      }
      pinta(Math.max(0, seg), enCursoRef.current);
    }
    r.cuadro = requestAnimationFrame(paso);
  }, [pinta, reposo, muestraVista, ponMomento, disputa.tabla.length]);

  /**
   * Pone la música de la función desde donde va. Si el navegador todavía no
   * deja sonar nada, no hace nada: se vuelve a llamar con el primer toque, y la
   * música entra a media función, a tiempo con lo que se ve.
   */
  const suena = useCallback(() => {
    const r = reloj.current;
    const toca = () => enFuncionRef.current && r.conSonido && !r.callar && r.plan && soundEnabled() && !document.hidden;
    const m = motor.current;
    if (!m || !toca()) return;
    const deEsta = r.inicio;
    withAudio((a) => {
      if (r.inicio !== deEsta || !toca() || !r.plan) return;
      const plan = r.plan;
      try {
        const va = (performance.now() - r.inicio) / 1000;
        const desdeAqui = (notas: Nota[], seg: number) => notas.filter((n) => n.at >= seg).map((n) => ({ ...n, at: n.at - seg }));
        // La presentación y el duelo, con la marimba del teatro; el clímax lo pone la banda.
        const alClimax = plan.climax[0];
        let notas = (m.escena.partitura(plan, { notas: () => [] }) as Nota[]).filter((n) => n.at < alClimax - 0.01);
        if (r.remate && m.remate && m.notasDelRemate) notas = notas.concat(m.notasDelRemate(m.remate.P, plan.fin + FUNDIDO));
        const inicio = a.currentTime + 0.03 - va;
        const callables: (() => void)[] = [m.T.tocar(a, desdeAqui(notas, va), musicOutput(a))];
        // Si la pieza no llega a tiempo, el clímax suena con la marimba de siempre desde donde va.
        const siFalla = (pasados: number) => {
          const quedan = desdeAqui(m.climax.notas(plan), pasados);
          if (quedan.length) callables.push(m.T.tocar(a, quedan, musicOutput(a)));
        };
        if (va < alClimax) callables.push(tocaPista(a, inicio, alClimax, siFalla));
        else siFalla(va);
        r.callar = () => callables.forEach((c) => c());
      } catch {
        // Sin sonido: la función se ve igual.
      }
    }, Infinity);
  }, []);

  /** Empieza la función. `conSonido`: con su música, si el sonido del sitio está encendido. */
  const funcion = useCallback((cual: Calidad, conSonido: boolean) => {
    const m = motor.current;
    if (!m || cual === "quieta") return;
    const r = reloj.current;
    cancelAnimationFrame(r.cuadro);
    calla();
    suelta();
    muestraVista({ que: "duelo" });
    ponMomento("duelo");
    r.conSonido = conSonido;
    void traerCinta(); // que ya esté cuando termine
    enCursoRef.current = cual;
    setEnCurso(cual);
    const plan = m.escena.plan(cual, disputa.contienda);
    r.plan = plan;
    if (cual === "completa" && m.vuela) {
      const { F, reventon, catalogo, remate } = m.vuela;
      const deReventon = F.creaMotor(reventon(plan), catalogo);
      r.motores = {
        reventon: deReventon, remate: remate && F.creaMotor(remate),
        ritmo: F.pulso(deReventon.via === "2d" ? 2 : F.nivelDeEsteEquipo()), antes: 0,
      };
    }
    // Los tres momentos salen en las dos fiestas; en la ligera, sin papel ni cohetes del motor, y más corta.
    r.remate = Boolean(m.remate);
    r.fin = plan.fin + (m.remate ? FUNDIDO + (cual === "completa" ? m.remate.dur : m.remate.corta) : 0);
    enFuncionRef.current = true;
    setEnFuncion(true);
    r.inicio = performance.now();
    suena();
    r.cuadro = requestAnimationFrame(paso);
  }, [disputa.contienda, paso, muestraVista, ponMomento, suena]);

  const salta = useCallback(() => {
    if (!enFuncionRef.current) return;
    const conFoco = document.activeElement === saltarRef.current;
    calla();
    const r = reloj.current;
    r.inicio = performance.now() - r.fin * 1000;
    muestraVista({ que: "cinta", entrada: false, conSonido: false });
    reposo();
    if (conFoco) llevaElFoco(() => otraRef.current);
  }, [reposo, muestraVista, llevaElFoco]);

  // Arranque: carga el dibujo, pinta el reposo y, si hay fiesta, saca la
  // función cuando el escenario está a la vista y las letras ya llegaron.
  useEffect(() => {
    let vivo = true;
    let observador: IntersectionObserver | null = null;
    const elegida = calidadGuardada();
    const enPausaAhora = animacionesEnPausa();
    setPausa(enPausaAhora);
    if (elegida) setCalidad(elegida);
    if (enPausaAhora || elegida === "quieta") setRevelado(true);
    const inicial: Calidad = enPausaAhora ? "quieta" : elegida ?? AJUSTES_DEL_TEATRO.calidadDeOmision;
    calidadRef.current = elegida ?? AJUSTES_DEL_TEATRO.calidadDeOmision;

    (async () => {
      const [{ default: T }, { default: Pinata }, desfile, { default: Marimba }, F] = await Promise.all([
        import("@/lib/teatro/escenario"), import("@/lib/teatro/pinata"),
        duelo ? null : import("@/lib/teatro/desfile").then((x) => x.default),
        import("@/lib/teatro/marimba"),
        Promise.all([
          import("@/lib/fiesta/motor"), import("@/lib/fiesta/funcion"), import("@/lib/fiesta/ajustes"),
          import("@/lib/fiesta/rafagas"), import("@/lib/fiesta/catalogo"),
        ]).then(([motor, funcion, ajustes, rafagas, catalogo]) => ({ ...motor, ...funcion, ...ajustes, ...rafagas, ...catalogo })),
      ]);
      if (!vivo) return;
      const c = disputa.contienda;
      // Los dibujos llegan después: mientras, el papel picado de cada quien. Si nada se mueve, se repinta con ellos.
      const emblemas = traeEmblemas(c.candidatos.filter((x) => !x.emblema), () => {
        if (vivo && motor.current && !enFuncionRef.current && vistaRef.current.que === "duelo") pinta(0, enCursoRef.current);
      });
      const piezas = Pinata.PIEZAS_VOTO.concat(Pinata.piezasDeContienda(c, emblemas));
      // El reventón de la función completa lo dibuja el motor de esa función.
      const estampa = (ctx: CanvasRenderingContext2D, capa: Capa, seg: number, escena: import("@/lib/fiesta/motor").Escena) => {
        const f = reloj.current.motores;
        f?.reventon.pinta(ctx, capa, seg, escena, f.ritmo.nivel);
      };
      const deLaPinata = Pinata.climax({ piezas, estampa });
      const remate = Marimba.saleLaMarimba({ numero: t.comun.numero(disputa.margen), rotulo: p.datoDiferencia(disputa.margen), disfraz: disfrazPuesto() });
      motor.current = {
        T,
        escena: desfile ?? T,
        emblemas,
        climax: desfile ? { notas: desfile.notas, estampa } : deLaPinata,
        rotulos: T.rotulosDe(c, { localidad: t.localidad, lienzo: { ...p.lienzo, votos: t.comun.votos } }),
        remate,
        notasDelRemate: Marimba.notasDeTeatro,
        vuela: {
          F, reventon: (plan) => F.arma(F.espaciaDestellos(deLaPinata.rafagas(plan) as Rafaga[]), 7), catalogo: F.pintaCatalogo(piezas),
          remate: F.arma(F.espaciaDestellos(remate.rafagas as Rafaga[]), 7), unidad: (w, h) => Marimba.medidas(w, h).u,
        },
      };
      const sinFuncion = inicial === "quieta" || (AJUSTES_DEL_TEATRO.unaVezPorVisita && leer(CLAVE_DE_VISITA, "sesion"));
      if (sinFuncion || calidadRef.current === "quieta" || vistaRef.current.que === "cinta") {
        setRevelado(true);
        return pinta(0, "quieta");
      }
      // Mientras la función no empieza, el escenario enseña su primer cuadro: los dos rivales, sin decir quién gana.
      reloj.current.plan = motor.current.escena.plan(inicial, c);
      pinta(0, inicial);

      const letras = document.fonts?.ready ?? Promise.resolve();
      await Promise.race([letras, new Promise((listo) => setTimeout(listo, 1200))]).catch(() => {});
      if (!vivo) return;
      const empieza = () => {
        // Quien ya abrió la cinta con el botón la está usando: la función no se la quita.
        if (vistaRef.current.que === "cinta") return;
        guardar(CLAVE_DE_VISITA, "1", "sesion");
        funcion(inicial, true);
      };
      // La función no empieza si el escenario no está a la vista: espera a que la persona llegue a él.
      if (!("IntersectionObserver" in window) || !lienzo.current) return empieza();
      let pendiente = true;
      observador = new IntersectionObserver((entradas) => {
        const e = entradas[entradas.length - 1];
        reloj.current.visible = e.isIntersecting;
        if (pendiente && e.intersectionRatio >= 0.5) {
          pendiente = false;
          empieza();
        }
      }, { threshold: [0, 0.5] });
      observador.observe(lienzo.current);
    })().catch(() => setRevelado(true)); // sin dibujo no hay a qué esperar

    const alRedimensionar = () => {
      const respira = calidadRef.current === "completa" && enCursoRef.current === "completa";
      if (vistaRef.current.que === "duelo" && !enFuncionRef.current && !respira) pinta(0, "quieta");
    };
    // Con una hoja abierta, Escape es para cerrarla: no se lleva de paso la función.
    const alEscape = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("dialog[open]")) salta(); };
    window.addEventListener("resize", alRedimensionar);
    document.addEventListener("keydown", alEscape);
    const dejarPausa = alCambiarAnimaciones(() => {
      const ahora = animacionesEnPausa();
      setPausa(ahora);
      if (ahora) {
        setRevelado(true);
        // Si el sitio pausa las animaciones, la función se detiene en su reposo quieto.
        calla();
        enCursoRef.current = "quieta";
        setEnCurso("quieta");
        enFuncionRef.current = false;
        setEnFuncion(false);
        cancelAnimationFrame(reloj.current.cuadro);
        suelta();
        pinta(0, "quieta");
      }
    });
    const dejarSonido = onSoundMuted(calla);
    setSonido(soundEnabled());
    const dejarAjuste = onSoundChange(() => {
      setSonido(soundEnabled());
      if (soundEnabled()) suena();
      else calla();
    });
    // El primer toque llega a media función: la música entra ahí mismo.
    const dejarToque = onSoundAwake(suena);
    // Quien se va a otra pestaña no se queda con la música puesta.
    const alEsconder = () => (document.hidden ? calla() : suena());
    document.addEventListener("visibilitychange", alEsconder);
    const r = reloj.current;
    return () => {
      vivo = false;
      observador?.disconnect();
      cancelAnimationFrame(r.cuadro);
      calla();
      suelta();
      window.removeEventListener("resize", alRedimensionar);
      document.removeEventListener("keydown", alEscape);
      dejarPausa();
      dejarSonido();
      dejarAjuste();
      dejarToque();
      document.removeEventListener("visibilitychange", alEsconder);
    };
    // Solo al montar: la disputa de la página no cambia mientras se ve.
  }, []);

  function eligeCalidad(nueva: Calidad) {
    setRevelado(true);
    setCalidad(nueva);
    calidadRef.current = nueva;
    guardar(CLAVE_DE_CALIDAD, nueva, "local");
    const r = reloj.current;
    cancelAnimationFrame(r.cuadro);
    calla();
    const cual: Calidad = pausa ? "quieta" : nueva;
    enCursoRef.current = cual;
    setEnCurso(cual);
    if (motor.current && cual !== "quieta") r.plan = motor.current.escena.plan(cual, disputa.contienda);
    r.remate = false;
    r.fin = r.plan?.fin ?? 0;
    r.inicio = performance.now() - r.fin * 1000;
    reposo();
    if (cual === "completa" && vista.que === "duelo") r.cuadro = requestAnimationFrame(paso);
  }

  /** Del duelo a la cinta y de regreso, con un botón: también para quien no ve la función. */
  function cambiaVista() {
    if (vista.que === "duelo") {
      cancelAnimationFrame(reloj.current.cuadro);
      llevaElFoco(() => verRef.current);
      return muestraVista({ que: "cinta", entrada: false, conSonido: false });
    }
    muestraVista({ que: "duelo" });
  }
  // El lienzo se mide cuando vuelve a verse.
  useEffect(() => {
    if (vista.que === "cinta") {
      // El fondo de la cinta en reposo: se repinta si cambia de tamaño (al girar el celular, o si un texto ocupa otro renglón).
      const mira = new ResizeObserver(() => { if (!enFuncionRef.current) pinta(0, "quieta"); });
      if (lienzo.current) mira.observe(lienzo.current);
      return () => mira.disconnect();
    }
    if (enFuncionRef.current) return;
    if (calidadRef.current === "completa" && enCursoRef.current === "completa") reloj.current.cuadro = requestAnimationFrame(paso);
    else pinta(0, "quieta");
  }, [vista, paso, pinta]);

  // Quien pide la función con la fiesta en "Quieta" (o con el sitio en pausa) la pidió: sale la ligera.
  const pedida: Calidad = pausa || calidad === "quieta" ? "ligera" : calidad;
  const quieta = pausa || calidad === "quieta";
  const { cima, votosDeLaCima, margen } = disputa;
  // Cómo va, dicho con los votos de hoy y sin prometer lo que un voto no puede.
  const frases = !cima.length ? [p.nadie] : [
    cima.length > EMPATE_CON_NOMBRES ? p.empateDeMuchos(cima.length, votosDeLaCima)
      : cima.length === 2 ? p.empate(cima[0].nombre, cima[1].nombre, votosDeLaCima)
      : disputa.votos === votosDeLaCima ? p.solo(cima[0].nombre, votosDeLaCima)
      : p.lidera(cima[0].nombre, margen),
    ...(duelo && (margen > 0 || disputa.cambios > 0) ? [disputa.cambios > 0 ? p.cambios(disputa.cambios, disputa.dias) : p.sinCambios(disputa.dias)] : []),
    margen === 0 ? p.desempata : margen === 1 ? p.alcanza : p.cadaVoto,
  ];
  const destino = rutaDelTema(disputa.topic);
  const etiquetaJugar = sonido ? (quieta ? p.verFuncion : p.otra) : p.conSonido;
  const jugar = () => {
    if (!sonido) {
      setSoundEnabled(true);
      setSonido(true);
    }
    funcion(pedida, true);
  };

  return (
    <section className={grande ? "teatro teatro-grande" : "teatro"} data-estado={enFuncion ? "funcion" : "reposo"} data-escena={disputa.escena} data-vista={vista.que} data-momento={vista.que === "cinta" ? "cinta" : momento}
             data-marimba="true" data-secreto={revelado ? undefined : "true"} data-mas={mas ? "true" : undefined}
             aria-labelledby="teatro-titulo">
      <p className="eyebrow">{muestra ? p.muestra : p.ceja(disputa.votos)}</p>
      <h2 id="teatro-titulo">{disputa.contienda.topic}</h2>
      <p className="teatro-quienes">{duelo ? p.titulo(disputa.lider.nombre, disputa.retador.nombre) : p.candidatos(disputa.tabla.length)}</p>
      {!muestra && <EligeFavorito topic={disputa.topic} candidatos={disputa.tabla} estado={miVoto} />}
      <div className="teatro-escenario">
        <canvas ref={lienzo} aria-hidden="true" />
        {!muestra && <TuLado disputa={disputa} estado={miVoto} />}
        <button type="button" className="teatro-saltar" ref={saltarRef} hidden={!enFuncion} onClick={salta}>
          {p.saltar}
        </button>
        {vista.que === "cinta" && (
          <CintaDelTeatro disputa={disputa} entrada={vista.entrada} conSonido={vista.conSonido} musica={vista.musica} enlaza={!muestra} destino={destino}
                          mas={mas} alPedirMas={() => setMas(!mas)} masRef={ponMas} />
        )}
        {/* Mientras la primera función no empieza no hay nada que volver a ver. */}
        <div className="teatro-botones" id="teatro-botones" hidden={enFuncion || !revelado}>
          <button type="button" className="teatro-ver" ref={verRef} onClick={cambiaVista} onPointerEnter={() => void traerCinta()}>
            {vista.que === "cinta" ? p.cinta.duelo : p.cinta.ver}
          </button>
          <button type="button" className="teatro-jugar" ref={otraRef} onClick={jugar}>
            <span aria-hidden="true">▶</span> {etiquetaJugar}
          </button>
        </div>
        <LetreroDelSonido momento={enFuncion && vista.que === "duelo" ? momento : null} alSalir={() => llevaElFoco(() => saltarRef.current)} />
      </div>
      <p className="teatro-resultado">{frases.join(p.entreFrases)}</p>
      {!muestra && (
        <div className="teatro-acciones">
          {/* En la cinta, compartir y conversar van junto a la cuenta. */}
          {vista.que === "duelo" && (
            <CompartirYForo topic={disputa.topic} destino={destino} sobre={disputa.contienda.topic}
                            texto={t.compartir.textoTema(disputa.contienda.topic)} />
          )}
          <Enlace href={destino}>{p.verTema}</Enlace>
        </div>
      )}
      {duelo && (
        <ul className="teatro-datos">
          <li><strong>{t.comun.numero(margen)}</strong> {p.datoDiferencia(margen)}</li>
          <li><strong>{t.comun.numero(disputa.cambios)}</strong> {p.datoCambios(disputa.cambios)}</li>
          <li><strong>{t.comun.numero(disputa.votosDelPeriodo)}</strong> {p.datoVotos(disputa.dias)}</li>
        </ul>
      )}
      <div className="teatro-pie">
        <details className="fiesta-ajuste">
        <summary>{p.fiesta}</summary>
        <fieldset className="fiesta">
          <legend className="sr-only">{p.fiesta}</legend>
          {CALIDADES.map((c) => (
            <label key={c}>
              <input type="radio" name="teatro-fiesta" value={c} checked={calidad === c}
                     onChange={() => eligeCalidad(c)} />
              <span>{p.calidades[c]}</span>
            </label>
          ))}
          <p className="fiesta-nota" role="status">
            {p.notas[calidad]}
            {pausa ? `${p.entreFrases}${p.enPausa}` : ""}
          </p>
        </fieldset>
        </details>
      </div>
    </section>
  );
}
