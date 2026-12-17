"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { animacionesEnPausa, alCambiarAnimaciones } from "@/lib/animaciones";
import { onSoundMuted, soundEnabled } from "@/lib/sound";
import { AJUSTES_DEL_TEATRO, type Calidad, type Disputa } from "@/lib/teatro/disputa";
import { Enlace, useTextos } from "./Idioma";
import Rico from "./Rico";

// El teatro de la portada (el criterio, en lib/teatro/disputa.ts): cuenta en pocos segundos la
// contienda más reñida de la semana. El dibujo y la música viven en
// lib/teatro/ (escenario y piñata); aquí se decide cuándo empieza, con qué
// calidad, cómo se salta y qué queda escrito.
//
// Hay fiesta solo cuando la disputa lo merece (lib/teatro/disputa.ts). Si no,
// el teatro se queda en calma: el reposo quieto, sin función ni botones de
// fiesta. El resultado siempre está escrito debajo del escenario: nada
// depende de la animación ni solo del color.

const CLAVE_DE_CALIDAD = "vr-teatro-fiesta";
const CLAVE_DE_VISITA = "vr-teatro-visto";
const CALIDADES: Calidad[] = ["completa", "ligera", "quieta"];

type Escenario = typeof import("@/lib/teatro/escenario").default;
type Motor = { T: Escenario; climax: unknown; rotulos: unknown };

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
const calidadGuardada = (): Calidad | null => {
  const v = leer(CLAVE_DE_CALIDAD, "local");
  return CALIDADES.includes(v as Calidad) ? (v as Calidad) : null;
};

// `muestra`: la página de prueba (/theater) usa una contienda inventada, así que
// no enlaza a un ranking que no existe.
export default function Teatro({ disputa, muestra = false }: { disputa: Disputa; muestra?: boolean }) {
  const t = useTextos();
  const p = t.teatro;
  const fiesta = disputa.estado === "fiesta";
  const lienzo = useRef<HTMLCanvasElement>(null);
  const otraRef = useRef<HTMLButtonElement>(null);
  const saltarRef = useRef<HTMLButtonElement>(null);
  const motor = useRef<Motor | null>(null);
  const reloj = useRef({ inicio: 0, cuadro: 0, ultimo: 0, plan: null as null | { fin: number }, visible: true, callar: null as null | (() => void) });
  const audio = useRef<AudioContext | null>(null);
  const [calidad, setCalidad] = useState<Calidad>(AJUSTES_DEL_TEATRO.calidadDeOmision);
  const [enCurso, setEnCurso] = useState<Calidad>("quieta");
  const [enFuncion, setEnFuncion] = useState(false);
  const [pausa, setPausa] = useState(false);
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
    m.T.dibuja(ctx, seg, w, h, {
      calidad: cual, tema: AJUSTES_DEL_TEATRO.tema, contienda: disputa.contienda,
      plan: cual === "quieta" ? undefined : reloj.current.plan, climax: m.climax, rotulos: m.rotulos,
    });
  }, [disputa.contienda]);

  const calla = () => {
    reloj.current.callar?.();
    reloj.current.callar = null;
  };

  /** El reposo: en "completa" sigue respirando despacio; en las demás queda quieto. */
  const reposo = useCallback(() => {
    enFuncionRef.current = false;
    setEnFuncion(false);
    const respira = calidadRef.current === "completa" && enCursoRef.current === "completa";
    if (!respira) {
      cancelAnimationFrame(reloj.current.cuadro);
      pinta(0, "quieta");
    }
  }, [pinta]);

  const paso = useCallback((ahora: number) => {
    const r = reloj.current;
    const seg = (ahora - r.inicio) / 1000;
    if (enFuncionRef.current && r.plan && seg >= r.plan.fin) reposo();
    const respira = calidadRef.current === "completa" && enCursoRef.current === "completa";
    if (!enFuncionRef.current && !respira) return;
    // En el reposo bastan unos 25 cuadros por segundo, y ninguno si nadie mira.
    if (enFuncionRef.current || (r.visible && !document.hidden && ahora - r.ultimo >= 40)) {
      r.ultimo = ahora;
      pinta(Math.max(0, seg), enCursoRef.current);
    }
    r.cuadro = requestAnimationFrame(paso);
  }, [pinta, reposo]);

  /** Empieza la función. El sonido solo suena si viene de un toque y está encendido en el sitio. */
  const funcion = useCallback((cual: Calidad, conSonido: boolean) => {
    const m = motor.current;
    if (!m || cual === "quieta") return;
    const r = reloj.current;
    cancelAnimationFrame(r.cuadro);
    calla();
    enCursoRef.current = cual;
    setEnCurso(cual);
    r.plan = m.T.plan(cual, disputa.contienda);
    enFuncionRef.current = true;
    setEnFuncion(true);
    r.inicio = performance.now();
    if (conSonido && soundEnabled()) {
      try {
        const Ctx = window.AudioContext
          ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Ctx) {
          audio.current = audio.current ?? new Ctx();
          if (audio.current.state === "suspended") void audio.current.resume();
          r.callar = m.T.tocar(audio.current, m.T.partitura(r.plan, m.climax));
        }
      } catch {
        // Sin sonido: la función se ve igual.
      }
    }
    r.cuadro = requestAnimationFrame(paso);
  }, [disputa.contienda, paso]);

  const salta = useCallback(() => {
    if (!enFuncionRef.current) return;
    const conFoco = document.activeElement === saltarRef.current;
    calla();
    const r = reloj.current;
    r.inicio = performance.now() - (r.plan?.fin ?? 0) * 1000;
    reposo();
    if (conFoco) requestAnimationFrame(() => otraRef.current?.focus());
  }, [reposo]);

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
      const [{ default: T }, { default: Pinata }] = await Promise.all([
        import("@/lib/teatro/escenario"), import("@/lib/teatro/pinata"),
      ]);
      if (!vivo) return;
      const c = disputa.contienda;
      motor.current = {
        T,
        climax: Pinata.climax({ piezas: Pinata.PIEZAS_VOTO.concat(Pinata.piezasDeContienda(c)) }),
        rotulos: T.rotulosDe(c, { localidad: t.localidad, lienzo: p.lienzo }),
      };
      pinta(0, "quieta");
      if (!fiesta || inicial === "quieta") return;
      if (AJUSTES_DEL_TEATRO.unaVezPorVisita && leer(CLAVE_DE_VISITA, "sesion")) return;

      const letras = document.fonts?.ready ?? Promise.resolve();
      await Promise.race([letras, new Promise((listo) => setTimeout(listo, 1200))]).catch(() => {});
      if (!vivo) return;
      const empieza = () => {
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
      if (!enFuncionRef.current && !respira) pinta(0, "quieta");
    };
    const alEscape = (e: KeyboardEvent) => { if (e.key === "Escape") salta(); };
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
        pinta(0, "quieta");
      }
    });
    const dejarSonido = onSoundMuted(calla);
    const r = reloj.current;
    return () => {
      vivo = false;
      observador?.disconnect();
      cancelAnimationFrame(r.cuadro);
      calla();
      window.removeEventListener("resize", alRedimensionar);
      document.removeEventListener("keydown", alEscape);
      dejarPausa();
      dejarSonido();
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
    r.inicio = performance.now() - (r.plan?.fin ?? 0) * 1000;
    reposo();
    if (cual === "completa") r.cuadro = requestAnimationFrame(paso);
  }

  // Quien pide la función con la fiesta en "Quieta" (o con el sitio en pausa) la pidió: sale la ligera.
  const pedida: Calidad = pausa || calidad === "quieta" ? "ligera" : calidad;
  const quieta = pausa || calidad === "quieta";
  const frases = [
    p.lidera(disputa.lider.nombre, disputa.margen),
    disputa.cambios > 0 ? p.cambios(disputa.cambios, disputa.dias) : p.sinCambios(disputa.dias),
    fiesta ? p.llamado : p.calma,
  ];
  const destino = `/r/${encodeURIComponent(disputa.community)}/${encodeURIComponent(disputa.ranking)}`;

  return (
    <section className="teatro" data-estado={enFuncion ? "funcion" : "reposo"} data-disputa={disputa.estado}
             aria-labelledby="teatro-titulo">
      <p className="eyebrow">{fiesta ? p.ceja : p.cejaCalma}</p>
      <h2 id="teatro-titulo">{p.titulo(disputa.lider.nombre, disputa.retador.nombre)}</h2>
      <p className="teatro-donde">
        <Rico frase={p.donde} con={{ r: muestra ? <span>{disputa.contienda.ranking}</span> : <Enlace href={destino}>{disputa.contienda.ranking}</Enlace> }} />
      </p>
      <div className="teatro-escenario">
        <canvas ref={lienzo} aria-hidden="true" />
        {fiesta && (
          <button type="button" className="teatro-saltar" ref={saltarRef} hidden={!enFuncion} onClick={salta}>
            {p.saltar}
          </button>
        )}
      </div>
      <p className="teatro-resultado">{frases.join(p.entreFrases)}</p>
      {muestra ? (
        <div className="teatro-acciones" aria-hidden="true">
          <span className="button-link">{p.votarPor(disputa.lider.nombre)}</span>
          <span className="button-link voto-b">{p.votarPor(disputa.retador.nombre)}</span>
        </div>
      ) : (
        <div className="teatro-acciones">
          <Enlace href={`${destino}#votar-titulo`} className="button-link">{p.votarPor(disputa.lider.nombre)}</Enlace>
          <Enlace href={`${destino}#votar-titulo`} className="button-link voto-b">{p.votarPor(disputa.retador.nombre)}</Enlace>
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
          <button type="button" className="secondary" ref={otraRef} onClick={() => funcion(pedida, true)}>
            {quieta ? p.verFuncion : p.otra}
          </button>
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
