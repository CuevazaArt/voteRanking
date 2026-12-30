"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { tocaLetrero, vioElLetrero } from "@/lib/letrero";
import { onSoundAwake, onSoundChange, setLowVolume, setSoundEnabled, soundAwake } from "@/lib/sound";
import { useTextos } from "./Idioma";

type Estado = "espera" | "suena" | "bajo" | "apagado";
/** Lo que se queda después de empezar la música: da tiempo de leerlo y elegir. */
const SUENA_MS = 8000;
/** Lo que se queda lo que contesta a la elección. */
const DICHO_MS = 4500;

// El letrero del sonido (docs/SONIDO_Y_ANIMACION.md). Cuelga de la cabecera, sobre
// la guirnalda: en un celular es lo único que se ve al llegar. En la computadora sale
// del altavoz. En el celular el altavoz está en la barra de abajo, y encima de ella el
// letrero taparía la función: se queda arriba y, mientras se ve, el altavoz lleva un
// aro dorado que enseña dónde se cambia (app/barra.css). Con la cabecera fuera de la vista sale debajo del
// escenario, donde lo escrito todavía espera para no adelantar quién gana. En
// ninguno de los dos tapa la función ni nada que se toque.
//  - Antes del primer toque dice cómo oír la música. Nunca que ya suena: ningún
//    navegador la deja. Se va cuando sale el marcador, que trae lo escrito.
//  - Con el primer toque dice que ya suena, y deja bajarla o apagarla.
//  - Al elegir, contesta y dice dónde se cambia después.
export default function LetreroDelSonido({ momento, alSalir }: {
  /** En qué va la función, o null si no hay función o ya salió la cinta. */
  momento: "duelo" | "marcador" | null;
  /** Se fue de abajo del escenario con el foco adentro: hay que darle otro lugar. */
  alSalir(): void;
}) {
  const t = useTextos().ajustes.letrero;
  const [estado, setEstado] = useState<Estado | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const dicho = useRef<HTMLParagraphElement>(null);
  /** La elección salió de aquí: el aviso del cambio no lo quita. */
  const mia = useRef(false);
  /** De dónde cuelga en la cabecera, mientras se ve. */
  const [percha, setPercha] = useState<Element | null>(null);
  const aLaVista = useRef(false);
  const hayFuncion = momento !== null;
  const quita = () => {
    if (caja.current?.contains(document.activeElement)) {
      // Colgado de la cabecera, el foco pasa al altavoz que se ve: el de arriba o el de la barra.
      const boton = caja.current.closest(".ambiente") && [...document.querySelectorAll<HTMLElement>(".sound-toggle")].find((b) => b.offsetParent);
      if (boton) boton.focus({ preventScroll: true });
      else alSalir();
    }
    setEstado(null);
  };

  useEffect(() => {
    if (!hayFuncion || !tocaLetrero()) return;
    const suena = soundAwake();
    const cabecera = document.querySelector(".ambiente");
    setPercha(cabecera && cabecera.getBoundingClientRect().bottom > 0 ? cabecera : null);
    setEstado(suena ? "suena" : "espera");
    // Una sola vez: si el audio se duerme y vuelve a despertar, no hay nada nuevo que decir.
    const dejaDeEsperar = suena ? () => {} : onSoundAwake(() => {
      dejaDeEsperar();
      setEstado((e) => (e === "espera" || e === null ? "suena" : e));
    });
    // Quien lo cambia en otro lado ya sabe dónde se cambia.
    const dejaDeOir = onSoundChange(() => { if (!mia.current) { dejaDeEsperar(); quita(); } });
    return () => { dejaDeEsperar(); dejaDeOir(); quita(); };
  }, [hayFuncion]);

  // Sin primer toque, le deja su lugar a lo que se escribe con el marcador.
  useEffect(() => { if (momento === "marcador" && estado === "espera") quita(); }, [momento, estado]);

  useEffect(() => {
    if (estado === null || estado === "espera") return;
    let reloj: ReturnType<typeof setTimeout>;
    const seVa = () => {
      const c = caja.current;
      // Quien está por elegir no se queda sin botones, y quien no lo ha visto, sin letrero.
      if (estado === "suena" && c && (!aLaVista.current || c.matches(":focus-within") || (matchMedia("(hover: hover)").matches && c.matches(":hover")))) {
        reloj = setTimeout(seVa, 1500);
        return;
      }
      quita();
    };
    reloj = setTimeout(seVa, estado === "suena" ? SUENA_MS : DICHO_MS);
    return () => clearTimeout(reloj);
  }, [estado]);

  const seVe = estado !== null;
  useEffect(() => {
    const cabecera = document.querySelector(".ambiente");
    if (!seVe || !cabecera) return;
    const mira = new IntersectionObserver(([e]) => {
      // Mudarlo con el foco adentro lo soltaría.
      if (!caja.current?.contains(document.activeElement)) setPercha(e.isIntersecting ? cabecera : null);
    });
    mira.observe(cabecera);
    return () => mira.disconnect();
  }, [seVe]);
  useEffect(() => {
    if (!seVe || !caja.current) return;
    const mira = new IntersectionObserver(([e]) => { aLaVista.current = e.isIntersecting; if (e.isIntersecting) vioElLetrero(); }, { threshold: 0.9 });
    mira.observe(caja.current);
    return () => { aLaVista.current = false; mira.disconnect(); };
  }, [seVe, percha]);

  if (!estado) return null;

  function elige(como: "bajo" | "apagado") {
    vioElLetrero();
    mia.current = true;
    if (como === "bajo") setLowVolume(true);
    else setSoundEnabled(false);
    mia.current = false;
    // Los botones se van: el foco se queda en lo que contesta.
    dicho.current?.focus({ preventScroll: true });
    setEstado(como);
  }

  const letrero = (
    <div className="teatro-letrero" role="group" aria-label={t.nombre} data-estado={estado} ref={caja}>
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
           strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 9.6h3.3l4.7-3.9v12.6l-4.7-3.9H3.5z" fill="currentColor" stroke="none" />
        {estado === "apagado" ? <path d="m15.2 9.4 5.2 5.2m0-5.2-5.2 5.2" /> : <path d="M14.6 9.2a4 4 0 0 1 0 5.6" />}
        {(estado === "espera" || estado === "suena") && <path d="M17.3 6.6a7.7 7.7 0 0 1 0 10.8" />}
      </svg>
      <p role="status" tabIndex={-1} ref={dicho}>{t[estado]}</p>
      {(estado === "espera" || estado === "suena") && (
        <>
          <button type="button" className="secondary" onClick={() => elige("bajo")}>{t.bajar}</button>
          <button type="button" className="secondary" data-sin-sonido onClick={() => elige("apagado")}>{t.apagar}</button>
        </>
      )}
    </div>
  );
  return percha ? createPortal(letrero, percha) : letrero;
}
