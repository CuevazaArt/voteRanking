"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { alCambiarAnimaciones, animacionesEnPausa } from "@/lib/animaciones";
import { disfrazPuesto } from "@/lib/disfraces";
import {
  celebrateConfirmed, celebrateFarewell, celebrateSeasonClose, celebrateSigned, celebrateSupport,
} from "@/lib/celebrate";
import type { FichaDeFiesta } from "@/lib/fiesta/hitos";
import type { Capa } from "@/lib/fiesta/rafagas";
import { onSoundChange, onSoundMuted, soundEnabled } from "@/lib/sound";
import type { Textos } from "@/lib/i18n/es";
import CierreDeTemporada from "./CierreDeTemporada";
import { Enlace, useTextos } from "./Idioma";
import MomentoDeMuestra from "./MomentoDeMuestra";
import Rico from "./Rico";

type ClaveDeVoto = keyof Textos["fiestasPrueba"]["voto"]["nombres"];
type ClaveDeHito = FichaDeFiesta["clave"];

const DEL_VOTO: { clave: ClaveDeVoto; sale: () => Promise<unknown> }[] = [
  { clave: "firma", sale: () => celebrateSigned(1) },
  { clave: "gratis", sale: () => celebrateConfirmed(1) },
  { clave: "pagado", sale: () => celebrateConfirmed(3) },
  { clave: "maximo", sale: () => celebrateConfirmed(6) },
  { clave: "apoyo", sale: () => celebrateSupport(3) },
  { clave: "despedida", sale: () => celebrateFarewell() },
  { clave: "cierre", sale: () => celebrateSeasonClose() },
];

/** Los hitos, sin descargar su dibujo: los números de votos son de muestra (lib/fiesta/hitos.ts). */
const HITOS: { clave: ClaveDeHito; votos: number }[] = [
  { clave: "primeraGuirnalda", votos: 100 },
  { clave: "redoble", votos: 1_000 },
  { clave: "farolesYCohetes", votos: 10_000 },
  { clave: "saleLaMarimba", votos: 100_000 },
  { clave: "feria", votos: 500_000 },
  { clave: "verbenaMayor", votos: 750_000 },
  { clave: "granPinata", votos: 1_000_000 },
];

const baja = () => Promise.all([
  import("@/lib/fiesta/hitos"), import("@/lib/fiesta/motor"), import("@/lib/fiesta/rafagas"), import("@/lib/fiesta/catalogo"),
  import("@/lib/fiesta/funcion"), import("@/lib/fiesta/ajustes"), import("@/lib/fiesta/musica"), import("@/lib/fiesta/voto"),
  import("@/lib/fiesta/calidad"), import("@/lib/teatro/marimba"),
]).then(([hitos, motor, rafagas, catalogo, funcion, ajustes, musica, voto, calidad, marimba]) => ({
  ...hitos, ...motor, ...rafagas, ...catalogo, ...funcion, ...ajustes, ...musica, ...voto, ...calidad, Marimba: marimba.default,
}));

/** El escenario de las fiestas por hitos: un lienzo y un botón por fiesta. */
function Hitos() {
  const todos = useTextos();
  const t = todos.fiestasPrueba.hitos;
  const lienzo = useRef<HTMLCanvasElement>(null);
  const [suena, setSuena] = useState<ClaveDeHito | null>(null);
  const corta = useRef<(() => void) | null>(null);
  const ultima = useRef<ClaveDeHito>("granPinata");
  const turno = useRef(0);

  /** Saca una fiesta, o con `fija` solo su mejor cuadro. */
  const sale = useCallback(async (clave: ClaveDeHito, fija = false) => {
    const mio = ++turno.current;
    corta.current?.();
    const F = await baja().catch(() => null);
    const c = lienzo.current;
    const ctx = c?.getContext("2d");
    if (!F || !c || !ctx || mio !== turno.current) return;
    ultima.current = clave;
    const calidad = F.calidadGuardada() ?? "completa";
    const quieta = fija || animacionesEnPausa() || calidad === "quieta";
    const ficha = F.FIESTAS.find((f) => f.clave === clave)!;
    const fiesta = ficha.arma({ numero: todos.comun.numero, rotulo: t.rotulo, disfraz: disfrazPuesto() });
    const rafagas = calidad === "ligera" ? F.aligeraRafagas(fiesta.rafagas, F.AJUSTES_DE_FIESTA.ligera) : fiesta.rafagas;
    const motor = F.creaMotor(F.arma(rafagas, 1), fiesta.piezas ? F.pintaCatalogo(fiesta.piezas) : null);
    const ritmo = F.pulso(motor.via === "2d" ? 2 : F.nivelDeEsteEquipo());
    c.dataset.via = motor.via;
    const pinta = (s: number) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = c.clientWidth || 320;
      const H = c.clientHeight || 240;
      if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { u } = F.Marimba.medidas(W, H);
      fiesta.dibuja(ctx, s, W, H, (capa: Capa) => motor.pinta(ctx, capa, s, { W, H, u }, ritmo.nivel));
    };
    if (quieta) {
      pinta(fiesta.postal);
      motor.suelta();
      return;
    }
    let cuadro = 0;
    let antes = 0;
    const inicio = performance.now();
    const musica = soundEnabled() ? F.empiezaMusica(fiesta.P.notas) : null;
    const termina = () => {
      if (corta.current !== termina) return;
      corta.current = null;
      cancelAnimationFrame(cuadro);
      musica?.calla();
      if (motor.via === "webgl") F.recuerdaNivel(ritmo.nivel);
      pinta(fiesta.postal);
      motor.suelta();
      setSuena(null);
    };
    corta.current = termina;
    setSuena(clave);
    const paso = (ahora: number) => {
      const s = Math.max(0, ahora - inicio) / 1000;
      if (s >= fiesta.dur) return termina();
      if (antes) ritmo.cuadro(ahora - antes);
      antes = ahora;
      c.dataset.nivel = String(ritmo.nivel);
      if (soundEnabled()) musica?.sigue(s);
      pinta(s);
      cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
  }, [t.rotulo, todos.comun.numero]);

  useEffect(() => {
    void sale(ultima.current, true);
    const dejaPausa = alCambiarAnimaciones(() => { if (animacionesEnPausa()) corta.current?.(); });
    const dejaSonido = onSoundMuted(() => corta.current?.());
    const alEscape = (e: KeyboardEvent) => { if (e.key === "Escape") corta.current?.(); };
    const alCambiarTamano = () => { if (!corta.current) void sale(ultima.current, true); };
    document.addEventListener("keydown", alEscape);
    window.addEventListener("resize", alCambiarTamano);
    return () => {
      turno.current++;
      corta.current?.();
      dejaPausa();
      dejaSonido();
      document.removeEventListener("keydown", alEscape);
      window.removeEventListener("resize", alCambiarTamano);
    };
  }, [sale]);

  return (
    <>
      <div className="fiestas-escenario"><canvas ref={lienzo} aria-hidden="true" /></div>
      <ol className="fiestas-hitos">
        {HITOS.map(({ clave, votos }) => {
          const nombre = t.nombres[clave];
          const corre = suena === clave;
          return (
            <li key={clave}>
              <button type="button" className={corre ? undefined : "secondary"} aria-label={`${corre ? t.detener : t.ver}: ${nombre}`}
                      onClick={() => {
                        if (corre) return corta.current?.();
                        lienzo.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
                        void sale(clave);
                      }}>
                <span aria-hidden="true">{corre ? "■" : "▶"}</span> {nombre}
              </button>
              <span className="note">{t.ejemplo(votos)}</span>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** La cuenta regresiva en sus etapas, con fechas inventadas a partir de ahora. */
function Cuentas() {
  const t = useTextos().fiestasPrueba.cuenta;
  const [ahora, setAhora] = useState<number | null>(null);
  const [final, setFinal] = useState<string | null>(null);
  useEffect(() => setAhora(Date.now()), []);
  if (ahora === null) return null;
  const en = (dias: number, horas = 0) => new Date(ahora + (dias * 24 + horas) * 3_600_000 + 90_000).toISOString();
  return (
    <>
      <dl className="fiestas-cuentas">
        <dt>{t.lejos}</dt><dd><CierreDeTemporada endsAt={en(69)} season={1} espera conFecha /></dd>
        <dt>{t.semana}</dt><dd><CierreDeTemporada endsAt={en(5, 7)} season={1} espera conFecha /></dd>
        <dt>{t.dia}</dt><dd><CierreDeTemporada endsAt={en(0, 5)} season={1} espera conFecha /></dd>
      </dl>
      <p><button type="button" onClick={() => setFinal(new Date(Date.now() + 15_500).toISOString())}>{t.final}</button></p>
      {final && <CierreDeTemporada key={final} endsAt={final} season={1} espera principal />}
    </>
  );
}

// La página de prueba de las fiestas (/parties): cada una con su botón, para
// verla en movimiento y decidir su intensidad (lib/fiesta/ajustes.ts).
export default function Fiestas() {
  const t = useTextos().fiestasPrueba;
  const [pausa, setPausa] = useState(false);
  const [sonido, setSonido] = useState(true);
  useEffect(() => {
    const mira = () => { setPausa(animacionesEnPausa()); setSonido(soundEnabled()); };
    mira();
    const dejar = [alCambiarAnimaciones(mira), onSoundChange(mira)];
    return () => dejar.forEach((d) => d());
  }, []);
  return (
    <>
      {pausa && <p className="note">{t.pausa}</p>}
      {!sonido && <p className="note">{t.sonido}</p>}
      <section className="card" aria-labelledby="fiestas-voto">
        <h2 id="fiestas-voto">{t.voto.titulo}</h2>
        <p className="summary">{t.voto.entrada}</p>
        <ul className="fiestas-voto">
          {DEL_VOTO.map(({ clave, sale }) => (
            <li key={clave}><button type="button" onClick={() => void sale()}>{t.voto.nombres[clave]}</button></li>
          ))}
        </ul>
      </section>
      <section className="card" aria-labelledby="fiestas-momento">
        <h2 id="fiestas-momento">{t.momento.titulo}</h2>
        <p className="summary">{t.momento.entrada}</p>
        <MomentoDeMuestra />
      </section>
      <section className="card" aria-labelledby="fiestas-hitos">
        <h2 id="fiestas-hitos">{t.hitos.titulo}</h2>
        <p className="summary">{t.hitos.entrada}</p>
        <Hitos />
      </section>
      <section className="card" aria-labelledby="fiestas-teatro">
        <h2 id="fiestas-teatro">{t.teatro.titulo}</h2>
        <p><Rico frase={t.teatro.texto} con={{ teatro: (texto) => <Enlace href="/theater">{texto}</Enlace> }} /></p>
      </section>
      <section className="card" aria-labelledby="fiestas-cuenta">
        <h2 id="fiestas-cuenta">{t.cuenta.titulo}</h2>
        <p className="summary">{t.cuenta.entrada}</p>
        <Cuentas />
      </section>
    </>
  );
}
