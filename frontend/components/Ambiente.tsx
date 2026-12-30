"use client";
import { useEffect, useRef, useState } from "react";
import { pausarAnimaciones } from "@/lib/animaciones";
import { answerAlerts } from "@/lib/avisos";
import { useAnimacionesEnPausa } from "@/lib/motion";
import {
  answerTouches, onSoundAwake, onSoundChange, onSoundMuted, SOUND_DEFAULTS, soundAwake, soundEnabled, switchSound, wakeOnTouch,
} from "@/lib/sound";
import { useTextos } from "./Idioma";

// Los dos botones de la cabecera que deciden cómo se vive la fiesta
// (docs/SONIDO_Y_ANIMACION.md):
//  - Sonido: empieza como diga SOUND_DEFAULTS y recuerda lo que la persona
//    elija. Encendido pero antes del primer toque, el navegador no deja sonar
//    nada: las ondas salen tenues y su letrero lo dice.
//  - Animaciones: pausa o reanuda todo lo que se mueve. Arranca siguiendo a
//    "reducir movimiento" del sistema.
// Cada toque contesta con un letrero corto, que también oye quien usa lector
// de pantalla.
export default function Ambiente() {
  const t = useTextos().cabecera;
  const [sonido, setSonido] = useState(SOUND_DEFAULTS.sound);
  const [despierto, setDespierto] = useState(false);
  const pausa = useAnimacionesEnPausa() === true;
  const [aviso, setAviso] = useState<{ texto: string; n: number } | null>(null);
  // La fiesta quiso sonar y el sonido sigue apagado: el botón se hace notar un momento.
  const [llama, setLlama] = useState(0);
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setSonido(soundEnabled());
    const dejarDeOir = onSoundChange(() => setSonido(soundEnabled()));
    setDespierto(soundAwake());
    const dejarDeEsperar = onSoundAwake(() => setDespierto(true));
    const dejarElToque = wakeOnTouch();
    // Está en todas las páginas: desde aquí contesta todo lo que se toca en el sitio.
    const dejarDeContestar = answerTouches();
    const dejarDeDecir = answerAlerts();
    const dejarDeAvisar = onSoundMuted(() => setLlama((n) => n + 1));
    return () => {
      dejarDeOir();
      dejarDeAvisar();
      dejarDeEsperar();
      dejarElToque();
      dejarDeContestar();
      dejarDeDecir();
      if (reloj.current) clearTimeout(reloj.current);
    };
  }, []);

  function decir(texto: string) {
    setAviso((antes) => ({ texto, n: (antes?.n ?? 0) + 1 }));
    if (reloj.current) clearTimeout(reloj.current);
    reloj.current = setTimeout(() => setAviso(null), 2400);
  }

  function alternarSonido() {
    switchSound(!sonido);
    setLlama(0);
    decir(sonido ? t.sonidoApagado : t.sonidoEncendido);
  }

  function alternarAnimaciones() {
    pausarAnimaciones(!pausa);
    decir(pausa ? t.animacionesEnMarcha : t.animacionesEnPausa);
  }

  const espera = sonido && !despierto;
  const accionDeSonido = espera ? t.sonidoEspera : sonido ? t.apagarSonido : t.encenderSonido;
  const accionDeAnimaciones = pausa ? t.reanudarAnimaciones : t.pausarAnimaciones;

  return (
    <div className="ambiente" role="group" aria-label={t.ambiente}>
      <button
        type="button"
        className="ambiente-boton sound-toggle"
        aria-pressed={sonido}
        title={accionDeSonido}
        data-llama={llama ? "" : undefined}
        data-espera={espera ? "" : undefined}
        onClick={alternarSonido}
      >
        <svg key={`${sonido}-${espera}-${llama}`} className="ambiente-icono" aria-hidden="true" focusable="false"
             viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
             strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 9.6h3.3l4.7-3.9v12.6l-4.7-3.9H3.5z" fill="currentColor" stroke="none" />
          {sonido ? (
            <>
              <path className="onda onda-1" d="M14.6 9.2a4 4 0 0 1 0 5.6" />
              <path className="onda onda-2" d="M17.3 6.6a7.7 7.7 0 0 1 0 10.8" />
            </>
          ) : (
            <path d="m15.2 9.4 5.2 5.2m0-5.2-5.2 5.2" />
          )}
        </svg>
        <span className="ambiente-texto">{t.sonido}</span>
      </button>
      <button
        type="button"
        className="ambiente-boton motion-toggle"
        aria-label={accionDeAnimaciones}
        title={accionDeAnimaciones}
        data-pausa={pausa ? "" : undefined}
        onClick={alternarAnimaciones}
      >
        <svg key={String(pausa)} className="ambiente-icono" aria-hidden="true" focusable="false"
             viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
          {pausa ? (
            <path d="M8.2 5.3v13.4a1 1 0 0 0 1.5.9l10.6-6.7a1 1 0 0 0 0-1.8L9.7 4.4a1 1 0 0 0-1.5.9z" />
          ) : (
            <path d="M6.5 4.5h3a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1zm8 0h3a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1z" />
          )}
        </svg>
        <span className="ambiente-texto">{t.animaciones}</span>
      </button>
      <span className="ambiente-aviso" role="status">
        {aviso && <span key={aviso.n}>{aviso.texto}</span>}
      </span>
    </div>
  );
}
