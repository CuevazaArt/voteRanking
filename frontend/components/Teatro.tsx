"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { animacionesEnPausa, alCambiarAnimaciones } from "@/lib/animaciones";
import { disfrazPuesto } from "@/lib/disfraces";
import { caidas, type Melodia } from "@/lib/teatro/compas";
import { onSoundChange, onSoundMuted, setSoundEnabled, soundEnabled } from "@/lib/sound";
import { AJUSTES_DEL_TEATRO, type Calidad, type Disputa } from "@/lib/teatro/disputa";
import { calidadGuardada, CALIDADES, CLAVE_DE_CALIDAD } from "@/lib/fiesta/calidad";
import CompartirYForo from "./CompartirYForo";
import { Enlace, useTextos } from "./Idioma";
import Rico from "./Rico";
import TuLado from "./TuLado";
import type { Musica } from "./CintaDelTeatro";
import type { Pulso } from "@/lib/fiesta/ajustes";
import type { Motor as MotorDeFiesta } from "@/lib/fiesta/motor";
import type { Capa, Espectaculo, Rafaga } from "@/lib/fiesta/rafagas";

// El teatro de la portada (el criterio, en lib/teatro/disputa.ts): cuenta en pocos segundos la
// contienda más reñida de la semana. El dibujo y la música viven en
// lib/teatro/ (escenario y piñata); aquí se decide cuándo empieza, con qué
// calidad, cómo se salta y qué queda escrito.
//
// Hay fiesta solo cuando la disputa lo merece (lib/teatro/disputa.ts). Si no,
// el teatro se queda en calma: el reposo quieto, sin función ni botones de
// fiesta. El resultado siempre está escrito debajo del escenario: nada
// depende de la animación ni solo del color.
//
// Cuando la función termina, el escenario se vuelve la cinta: los dos rivales
// vuelan a su lugar entre los demás y se pueden reordenar para ver cuántos
// votos harían falta (components/CintaDelTeatro.tsx, docs/CINTA.md). Es
// provisional. Quien no ve la función llega a ella con un botón.
//
// En la función completa, la cinta y la fiesta mediana ("Sale la marimba",
// lib/teatro/marimba.ts) son una sola escena: la marimba toca chica en una
// esquina y cada pieza cae en el listón con una nota (lib/teatro/compas.ts).
// Con sonido, el clímax lo pone una pieza de la banda ("El veredicto",
// public/music), que solo suena tras un toque.

// La cinta llega aparte: quien no la abre no la descarga.
const traerCinta = () => import("./CintaDelTeatro");
const CintaDelTeatro = dynamic(traerCinta, { ssr: false });

const CLAVE_DE_VISITA = "vr-teatro-visto";

type Escenario = typeof import("@/lib/teatro/escenario").default;
type Remate = {
  dur: number; P: Melodia; disfraz: string;
  /** La fiesta de fondo de la cinta, con la marimba chica en su esquina. */
  acompana: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number, estampa?: (capa: Capa) => void) => void;
};
type Fiesta = typeof import("@/lib/fiesta/motor") & typeof import("@/lib/fiesta/funcion") & typeof import("@/lib/fiesta/ajustes");
type Nota = { at: number };
type Motor = {
  T: Escenario;
  climax: { notas: (plan: unknown) => Nota[] };
  rotulos: unknown;
  /** La fiesta mediana que sigue al clímax en la función completa. */
  remate: Remate | null;
  notasDelRemate: ((P: unknown, desde: number) => Nota[]) | null;
  /** Lo que vuela: el reventón de la piñata y el papel de la fiesta mediana, armados una vez. */
  vuela: { F: Fiesta; reventon: (plan: unknown) => Espectaculo; catalogo: ReturnType<typeof import("@/lib/fiesta/catalogo").pintaCatalogo>; remate: Espectaculo | null; unidad: (w: number, h: number) => number } | null;
};

/** Segundos que tarda la noche en cubrir el teatro antes de la fiesta. */
const FUNDIDO = 0.6;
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
  volumen.connect(audio.destination);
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

// `muestra`: la página de prueba (/theater) usa una contienda inventada, así que
// no enlaza a un ranking que no existe. `grande`: el escenario de la portada,
// al frente. Una disputa de ejemplo (`disputa.ejemplo`) lo dice arriba y abajo;
// sus botones llevan al ranking de verdad solo si `enlazaEjemplo`.
export default function Teatro({ disputa, muestra = false, grande = false, enlazaEjemplo = false }: {
  disputa: Disputa; muestra?: boolean; grande?: boolean; enlazaEjemplo?: boolean;
}) {
  const t = useTextos();
  const p = t.teatro;
  const fiesta = disputa.estado === "fiesta";
  const lienzo = useRef<HTMLCanvasElement>(null);
  const otraRef = useRef<HTMLButtonElement>(null);
  const saltarRef = useRef<HTMLButtonElement>(null);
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
  const audio = useRef<AudioContext | null>(null);
  const [calidad, setCalidad] = useState<Calidad>(AJUSTES_DEL_TEATRO.calidadDeOmision);
  const [enCurso, setEnCurso] = useState<Calidad>("quieta");
  const [enFuncion, setEnFuncion] = useState(false);
  const [pausa, setPausa] = useState(false);
  const [sonido, setSonido] = useState(false);
  /** Qué hay en el escenario: el duelo dibujado o la cinta. `entrada`: los rivales llegan volando. */
  const [vista, setVista] = useState<{ que: "duelo" } | { que: "cinta"; entrada: boolean; conSonido: boolean; musica?: Musica }>({ que: "duelo" });
  const vistaRef = useRef(vista);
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
    const teatro = (t: number) => m.T.dibuja(ctx, t, w, h, {
      calidad: cual, tema: AJUSTES_DEL_TEATRO.tema, contienda: disputa.contienda,
      plan, climax: m.climax, rotulos: m.rotulos,
    });
    const noche = (alfa: number) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alfa));
      ctx.fillStyle = NOCHE;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    };
    if (vistaRef.current.que === "cinta") {
      // Una sola escena: el barrio y la marimba en su esquina, y la cinta delante. Sin función, su cuadro de reposo.
      if (!m.remate) return;
      const f = r.motores;
      const s = enFuncionRef.current && r.remate && plan ? seg - plan.fin - FUNDIDO : m.remate.dur;
      const alfa = Math.max(0, Math.min(1, m.remate.dur - s));
      // Qué guirnalda cuelga, a la vista de las pruebas en navegador.
      c.dataset.guirnalda = m.remate.disfraz;
      return m.remate.acompana(ctx, Math.max(0, s), w, h, (capa) => {
        if (alfa) f?.remate?.pinta(ctx, capa, s, { W: w, H: h, u: m.vuela?.unidad(w, h) ?? 1, alfa }, f.ritmo.nivel);
      });
    }
    delete c.dataset.guirnalda;
    const remate = r.remate && plan ? m.remate : null;
    if (!remate || !plan) return teatro(seg);
    // Después del clímax, la noche cubre el teatro: detrás de ella sale la cinta, con la marimba.
    const s = seg - plan.fin;
    if (s < 0) return teatro(seg);
    if (enFuncionRef.current) { teatro(plan.fin); return noche(s / FUNDIDO); }
    teatro(seg);
  }, [disputa.contienda]);

  const muestraVista = useCallback((nueva: typeof vista) => {
    vistaRef.current = nueva;
    setVista(nueva);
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
    // Cae la noche y sale la cinta, con la marimba tocando a un lado: las piezas llegan con sus notas.
    if (enFuncionRef.current && r.plan && remate && vistaRef.current.que === "duelo" && seg >= r.plan.fin + FUNDIDO) {
      const caen = caidas(disputa.tabla.length, remate.P);
      muestraVista({ que: "cinta", entrada: true, conSonido: r.conSonido, musica: { inicio: r.inicio + (r.plan.fin + FUNDIDO) * 1000, caen } });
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
  }, [pinta, reposo, muestraVista, disputa.tabla.length]);

  /** Empieza la función. El sonido solo suena si viene de un toque y está encendido en el sitio. */
  const funcion = useCallback((cual: Calidad, conSonido: boolean) => {
    const m = motor.current;
    if (!m || cual === "quieta") return;
    const r = reloj.current;
    cancelAnimationFrame(r.cuadro);
    calla();
    suelta();
    muestraVista({ que: "duelo" });
    r.conSonido = conSonido;
    void traerCinta(); // que ya esté cuando termine
    enCursoRef.current = cual;
    setEnCurso(cual);
    const plan = m.T.plan(cual, disputa.contienda);
    r.plan = plan;
    if (cual === "completa" && m.vuela) {
      const { F, reventon, catalogo, remate } = m.vuela;
      const deReventon = F.creaMotor(reventon(plan), catalogo);
      r.motores = {
        reventon: deReventon, remate: remate && F.creaMotor(remate),
        ritmo: F.pulso(deReventon.via === "2d" ? 2 : F.nivelDeEsteEquipo()), antes: 0,
      };
    }
    r.remate = Boolean(m.remate) && cual === "completa";
    r.fin = plan.fin + (r.remate && m.remate ? FUNDIDO + m.remate.dur : 0);
    enFuncionRef.current = true;
    setEnFuncion(true);
    r.inicio = performance.now();
    if (conSonido && soundEnabled()) {
      try {
        const Ctx = window.AudioContext
          ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Ctx) {
          const a = audio.current ?? new Ctx();
          audio.current = a;
          if (a.state === "suspended") void a.resume();
          // La presentación y el duelo, con la marimba del teatro; el clímax lo pone la banda.
          const alClimax = plan.climax[0];
          let notas = (m.T.partitura(plan, { notas: () => [] }) as Nota[]).filter((n) => n.at < alClimax - 0.01);
          if (r.remate && m.remate && m.notasDelRemate) notas = notas.concat(m.notasDelRemate(m.remate.P, plan.fin + FUNDIDO));
          const inicio = a.currentTime + 0.03;
          const callarNotas = m.T.tocar(a, notas);
          const callables: (() => void)[] = [callarNotas];
          // Si la pieza no llega a tiempo, el clímax suena con la marimba de siempre desde donde va.
          const siFalla = (pasados: number) => {
            const quedan = m.climax.notas(plan).filter((n) => n.at > pasados).map((n) => ({ ...n, at: n.at - pasados }));
            if (quedan.length) callables.push(m.T.tocar(a, quedan));
          };
          callables.push(tocaPista(a, inicio, alClimax, siFalla));
          r.callar = () => callables.forEach((c) => c());
        }
      } catch {
        // Sin sonido: la función se ve igual.
      }
    }
    r.cuadro = requestAnimationFrame(paso);
  }, [disputa.contienda, paso, muestraVista]);

  const salta = useCallback(() => {
    if (!enFuncionRef.current) return;
    const conFoco = document.activeElement === saltarRef.current;
    calla();
    const r = reloj.current;
    r.inicio = performance.now() - r.fin * 1000;
    muestraVista({ que: "cinta", entrada: false, conSonido: false });
    reposo();
    if (conFoco) requestAnimationFrame(() => otraRef.current?.focus());
  }, [reposo, muestraVista]);

  // Arranque: carga el dibujo, pinta el reposo y, si hay fiesta, saca la
  // función cuando el escenario está a la vista y las letras ya llegaron.
  useEffect(() => {
    let vivo = true;
    let observador: IntersectionObserver | null = null;
    const elegida = calidadGuardada();
    const enPausaAhora = animacionesEnPausa();
    setPausa(enPausaAhora);
    if (elegida) setCalidad(elegida);
    const inicial: Calidad = enPausaAhora ? "quieta" : elegida ?? AJUSTES_DEL_TEATRO.calidadDeOmision;
    calidadRef.current = elegida ?? AJUSTES_DEL_TEATRO.calidadDeOmision;

    (async () => {
      const [{ default: T }, { default: Pinata }, Marimba, F] = await Promise.all([
        import("@/lib/teatro/escenario"), import("@/lib/teatro/pinata"),
        fiesta ? import("@/lib/teatro/marimba").then((x) => x.default) : Promise.resolve(null),
        fiesta ? Promise.all([
          import("@/lib/fiesta/motor"), import("@/lib/fiesta/funcion"), import("@/lib/fiesta/ajustes"),
          import("@/lib/fiesta/rafagas"), import("@/lib/fiesta/catalogo"),
        ]).then(([motor, funcion, ajustes, rafagas, catalogo]) => ({ ...motor, ...funcion, ...ajustes, ...rafagas, ...catalogo })) : Promise.resolve(null),
      ]);
      if (!vivo) return;
      const c = disputa.contienda;
      const piezas = Pinata.PIEZAS_VOTO.concat(Pinata.piezasDeContienda(c));
      const climax = Pinata.climax({
        piezas,
        // El reventón de la función completa: lo dibuja el motor de esa función.
        estampa: F ? (ctx: CanvasRenderingContext2D, capa: Capa, seg: number, escena: import("@/lib/fiesta/motor").Escena) => {
          const f = reloj.current.motores;
          f?.reventon.pinta(ctx, capa, seg, escena, f.ritmo.nivel);
        } : undefined,
      });
      const remate = Marimba ? Marimba.saleLaMarimba({ numero: t.comun.numero(disputa.margen), rotulo: p.datoDiferencia(disputa.margen), disfraz: disfrazPuesto() }) : null;
      motor.current = {
        T,
        climax,
        rotulos: T.rotulosDe(c, { localidad: t.localidad, lienzo: p.lienzo }),
        remate,
        notasDelRemate: Marimba ? Marimba.notasDeTeatro : null,
        vuela: F && {
          F, reventon: (plan) => F.arma(F.espaciaDestellos(climax.rafagas(plan) as Rafaga[]), 7), catalogo: F.pintaCatalogo(piezas),
          remate: remate ? F.arma(F.espaciaDestellos(remate.rafagas as Rafaga[]), 7) : null, unidad: (w, h) => Marimba?.medidas(w, h).u ?? 1,
        },
      };
      pinta(0, "quieta");
      if (!fiesta || inicial === "quieta") return;
      if (AJUSTES_DEL_TEATRO.unaVezPorVisita && leer(CLAVE_DE_VISITA, "sesion")) return;

      const letras = document.fonts?.ready ?? Promise.resolve();
      await Promise.race([letras, new Promise((listo) => setTimeout(listo, 1200))]).catch(() => {});
      if (!vivo) return;
      const empieza = () => {
        // Quien ya abrió la cinta con el botón la está usando: la función no se la quita.
        if (vistaRef.current.que === "cinta") return;
        guardar(CLAVE_DE_VISITA, "1", "sesion");
        funcion(inicial, false);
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
    })();

    const alRedimensionar = () => {
      const respira = calidadRef.current === "completa" && enCursoRef.current === "completa";
      if (vistaRef.current.que === "duelo" && !enFuncionRef.current && !respira) pinta(0, "quieta");
    };
    const alEscape = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) salta(); };
    window.addEventListener("resize", alRedimensionar);
    document.addEventListener("keydown", alEscape);
    const dejarPausa = alCambiarAnimaciones(() => {
      const ahora = animacionesEnPausa();
      setPausa(ahora);
      if (ahora) {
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
      if (!soundEnabled()) calla();
    });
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
    };
    // Solo al montar: la disputa de la página no cambia mientras se ve.
  }, []);

  function eligeCalidad(nueva: Calidad) {
    setCalidad(nueva);
    calidadRef.current = nueva;
    guardar(CLAVE_DE_CALIDAD, nueva, "local");
    const r = reloj.current;
    cancelAnimationFrame(r.cuadro);
    calla();
    const cual: Calidad = pausa ? "quieta" : nueva;
    enCursoRef.current = cual;
    setEnCurso(cual);
    if (motor.current && cual !== "quieta") r.plan = motor.current.T.plan(cual, disputa.contienda);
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
  const frases = [
    p.lidera(disputa.lider.nombre, disputa.margen),
    disputa.cambios > 0 ? p.cambios(disputa.cambios, disputa.dias) : p.sinCambios(disputa.dias),
    fiesta ? p.llamado : p.calma,
  ];
  const destino = `/r/${encodeURIComponent(disputa.community)}/${encodeURIComponent(disputa.ranking)}`;
  // El ejemplo de la portada solo enlaza si su ranking existe de verdad; sus votos son inventados.
  const enlaza = !muestra && (!disputa.ejemplo || enlazaEjemplo);
  const etiquetaJugar = sonido ? (quieta ? p.verFuncion : p.otra) : p.conSonido;
  const jugar = () => {
    if (!sonido) {
      setSoundEnabled(true);
      setSonido(true);
    }
    funcion(pedida, true);
  };

  return (
    <section className={grande ? "teatro teatro-grande" : "teatro"} data-estado={enFuncion ? "funcion" : "reposo"} data-disputa={disputa.estado} data-vista={vista.que} data-marimba={fiesta ? "true" : undefined}
             aria-labelledby="teatro-titulo">
      <p className="eyebrow">{disputa.ejemplo ? p.cejaEjemplo : fiesta ? p.ceja : p.cejaCalma}</p>
      <h2 id="teatro-titulo">{p.titulo(disputa.lider.nombre, disputa.retador.nombre)}</h2>
      <p className="teatro-donde">
        <Rico frase={p.donde} con={{ r: enlaza ? <Enlace href={destino}>{disputa.contienda.ranking}</Enlace> : <span>{disputa.contienda.ranking}</span> }} />
      </p>
      {disputa.ejemplo && <p className="teatro-nota-ejemplo">{p.notaEjemplo}</p>}
      <div className="teatro-escenario">
        <canvas ref={lienzo} aria-hidden="true" />
        {!muestra && <TuLado disputa={disputa} />}
        {fiesta && (
          <button type="button" className="teatro-saltar" ref={saltarRef} hidden={!enFuncion} onClick={salta}>
            {p.saltar}
          </button>
        )}
        {vista.que === "cinta" && (
          <CintaDelTeatro disputa={disputa} entrada={vista.entrada} conSonido={vista.conSonido} musica={vista.musica} enlaza={enlaza} destino={destino} />
        )}
        <div className="teatro-botones" hidden={enFuncion}>
          {disputa.tabla.length > 1 && (
            <button type="button" className="teatro-ver" onClick={cambiaVista} onPointerEnter={() => void traerCinta()}>
              {vista.que === "cinta" ? p.cinta.duelo : p.cinta.ver}
            </button>
          )}
          {fiesta && (
            <button type="button" className="teatro-jugar" ref={otraRef} onClick={jugar}>
              <span aria-hidden="true">▶</span> {etiquetaJugar}
            </button>
          )}
        </div>
      </div>
      <p className="teatro-resultado">{frases.join(p.entreFrases)}</p>
      {disputa.ejemplo && !enlaza ? null : muestra ? (
        <div className="teatro-acciones" aria-hidden="true">
          <span className="button-link">{p.votarPor(disputa.lider.nombre)}</span>
          <span className="button-link voto-b">{p.votarPor(disputa.retador.nombre)}</span>
        </div>
      ) : (
        <div className="teatro-acciones">
          {/* En la cinta, votar, compartir y conversar van junto a la cuenta. */}
          {vista.que === "duelo" && (
            <>
              <Enlace href={`${destino}#votar-titulo`} className="button-link">{p.votarPor(disputa.lider.nombre)}</Enlace>
              <Enlace href={`${destino}#votar-titulo`} className="button-link voto-b">{p.votarPor(disputa.retador.nombre)}</Enlace>
              <CompartirYForo community={disputa.community} ranking={disputa.ranking} destino={destino} sobre={disputa.contienda.ranking}
                              texto={t.compartir.textoRanking(disputa.contienda.ranking)} />
            </>
          )}
          <Enlace href={destino}>{p.verRanking}</Enlace>
        </div>
      )}
      <ul className="teatro-datos">
        <li><strong>{t.comun.numero(disputa.margen)}</strong> {p.datoDiferencia(disputa.margen)}</li>
        <li><strong>{t.comun.numero(disputa.cambios)}</strong> {p.datoCambios(disputa.cambios)}</li>
        <li><strong>{t.comun.numero(disputa.votosDelPeriodo)}</strong> {p.datoVotos(disputa.dias)}</li>
      </ul>
      {fiesta && (
        <div className="teatro-pie">
          <fieldset className="fiesta">
            <legend className="fiesta-titulo">{p.fiesta}</legend>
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
        </div>
      )}
    </section>
  );
}
