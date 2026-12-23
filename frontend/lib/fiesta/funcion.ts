// Pone una fiesta encima de la página: un lienzo que no estorba los toques,
// el motor (lib/fiesta/motor.ts) y el reloj. Mide cuánto tarda cada cuadro y
// afloja sola si el equipo no puede. Solo hay una fiesta a la vez.
import { alCambiarAnimaciones, animacionesEnPausa } from "../animaciones.ts";
import { disfrazPuesto } from "../disfraces.ts";
import { AJUSTES_DE_FIESTA, NIVELES, nivelInicial, pulso, type Nivel } from "./ajustes.ts";
import { calidadGuardada } from "./calidad.ts";
import { drawGarland } from "./guirnalda.ts";
import { creaMotor } from "./motor.ts";
import { arma } from "./rafagas.ts";
import { aligera, type Guion } from "./voto.ts";

/** Cómo acabó: se vio entera, la persona la cortó (o pausó las animaciones), o no hubo nada que mover. */
export type FinDeFiesta = "completa" | "cortada" | "quieta";

/** Milisegundos en que un toque todavía no corta la fiesta: es el toque que la empezó. */
const GRACIA_MS = 700;
/** Lo que tarda en desvanecerse cuando la cortan. */
const ADIOS_MS = 260;

let actual: { corta: () => void } | null = null;
/** El nivel al que llegó la última fiesta: la siguiente empieza ahí y no vuelve a tropezar. */
let aprendido: Nivel | null = null;

/** La unidad de una fiesta a pantalla completa: en un teléfono las piezas no se encogen tanto como la pantalla. */
export function unidad(W: number, H: number): number {
  return Math.max(0.42, Math.min(1.7, (Math.min(W, H) / 900) * (H > W ? 1.35 : 1)));
}

/** Con qué nivel empezar en este equipo, contando lo aprendido en la fiesta anterior. */
export function nivelDeEsteEquipo(): Nivel {
  if (aprendido !== null) return aprendido;
  const nav = navigator as Navigator & { deviceMemory?: number };
  return nivelInicial({ nucleos: nav.hardwareConcurrency, memoria: nav.deviceMemory });
}
export const recuerdaNivel = (nivel: Nivel) => { aprendido = nivel; };

/**
 * Un lienzo a pantalla completa por encima de todo. La hoja del voto es un
 * diálogo del navegador y tapa hasta el z-index más alto: solo otra capa
 * superior, como un popover, queda delante.
 */
function lienzoEncima(): HTMLCanvasElement {
  const lienzo = document.createElement("canvas");
  lienzo.setAttribute("aria-hidden", "true");
  lienzo.className = "fiesta-encima";
  Object.assign(lienzo.style, {
    position: "fixed", inset: "0", width: "100vw", height: "100vh", maxWidth: "none", maxHeight: "none",
    margin: "0", padding: "0", border: "0", background: "transparent", pointerEvents: "none", zIndex: "9999",
  });
  document.body.appendChild(lienzo);
  try {
    if (typeof lienzo.showPopover === "function") {
      lienzo.popover = "manual";
      lienzo.showPopover();
    }
  } catch {
    // Sin capa superior: se queda con el z-index, como antes.
  }
  return lienzo;
}

/** Saca un guion a escena. La promesa se cumple cuando la fiesta termina. */
export function ponEnEscena(guion: Guion): Promise<FinDeFiesta> {
  const calidad = calidadGuardada() ?? "completa";
  if (animacionesEnPausa() || calidad === "quieta") return Promise.resolve("quieta");
  actual?.corta();
  const g = calidad === "ligera" ? aligera(guion, AJUSTES_DE_FIESTA.ligera) : guion;
  const lienzo = lienzoEncima();
  const ctx = lienzo.getContext("2d");
  if (!ctx) {
    lienzo.remove();
    return Promise.resolve("quieta");
  }
  const W = innerWidth;
  const H = innerHeight;
  const motor = creaMotor(arma(g.rafagas, 1 + Math.floor(Math.random() * 1e6)));
  // La guirnalda viste como la página; no cambia de ropa a media fiesta.
  const disfraz = disfrazPuesto();
  const ritmo = pulso(motor.via === "2d" ? 2 : nivelDeEsteEquipo());
  const escena = { W, H, u: unidad(W, H) };
  // El lienzo pierde nitidez con el nivel: en un equipo lento, llenar la pantalla cuesta más que las piezas.
  let dpr = 0;
  const mide = (nivel: Nivel) => {
    const pide = Math.min(NIVELES[nivel].puntos, window.devicePixelRatio || 1);
    if (pide === dpr) return;
    dpr = pide;
    lienzo.width = Math.round(W * dpr);
    lienzo.height = Math.round(H * dpr);
  };
  // La hora del dibujo queda a la vista de las pruebas en navegador y de quien mida.
  lienzo.dataset.via = motor.via;
  if (g.guirnalda) lienzo.dataset.guirnalda = disfraz;

  return new Promise((listo) => {
    const empieza = performance.now();
    let antes = empieza;
    let corte: number | null = null;
    let vivo = true;
    const termina = (como: FinDeFiesta) => {
      if (!vivo) return;
      vivo = false;
      dejar();
      document.removeEventListener("pointerdown", alTocar, true);
      document.removeEventListener("keydown", alTeclear, true);
      if (actual?.corta === corta) actual = null;
      if (motor.via === "webgl") aprendido = ritmo.nivel;
      motor.suelta();
      lienzo.remove();
      listo(como);
    };
    const corta = () => { corte ??= performance.now(); };
    actual = { corta };
    // Pausar las animaciones a media fiesta la quita en ese momento.
    const dejar = alCambiarAnimaciones(() => { if (animacionesEnPausa()) termina("cortada"); });
    // Un toque en cualquier parte (o Escape) la despide, sin robarse el toque.
    const alTocar = () => { if (performance.now() - empieza > GRACIA_MS) corta(); };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || corte !== null) return;
      // Este Escape es para la fiesta: sin esto cerraba también la hoja del voto,
      // y la persona se quedaba sin ver el resultado. El siguiente ya la cierra.
      e.preventDefault();
      corta();
    };
    document.addEventListener("pointerdown", alTocar, true);
    document.addEventListener("keydown", alTeclear, true);

    function cuadro(ahora: number) {
      if (!vivo) return;
      const t = Math.max(0, ahora - empieza) / 1000;
      const adios = corte === null ? 1 : 1 - (ahora - corte) / ADIOS_MS;
      if (t >= g.dura || adios <= 0) return termina(corte === null ? "completa" : "cortada");
      const nivel = ritmo.cuadro(ahora - antes);
      antes = ahora;
      lienzo.dataset.nivel = String(nivel);
      mide(nivel);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, W, H);
      const alfa = Math.max(0, Math.min(1, adios, (g.dura - t) / 0.7));
      if (g.guirnalda) {
        ctx!.save();
        ctx!.globalAlpha = alfa;
        drawGarland(ctx!, t * 1000, g.dura * 1000, W, disfraz);
        ctx!.restore();
      }
      motor.pinta(ctx!, "todo", t, { ...escena, alfa }, nivel);
      requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
  });
}
