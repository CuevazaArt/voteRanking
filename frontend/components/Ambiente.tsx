"use client";
import { useEffect, useRef, useState } from "react";
import { pausarAnimaciones } from "@/lib/animaciones";
import { answerAlerts } from "@/lib/avisos";
import { useAnimacionesEnPausa } from "@/lib/motion";
import {
  answerTouches, onSoundAwake, onSoundChange, onSoundMuted, SOUND_DEFAULTS, soundAwake, soundEnabled, switchSound, wakeOnTouch,
} from "@/lib/sound";
import { useTextos } from "./Idioma";

// Los dos botones que deciden cómo se vive la fiesta
// (docs/SONIDO_Y_ANIMACION.md):
//  - Sonido: empieza como diga SOUND_DEFAULTS y recuerda lo que la persona
//    elija. Encendido pero antes del primer toque, el navegador no deja sonar
//    nada: las ondas salen tenues y su letrero lo dice.
//  - Animaciones: pausa o reanuda todo lo que se mueve. Arranca siguiendo a
//    "reducir movimiento" del sistema.
// Cada toque contesta con un letrero corto, que también oye quien usa lector
// de pantalla.
//
// Van juntos en la cabecera. En el celular el altavoz baja a la barra y le deja su
// lugar a Trove (decisión del 30 de diciembre de 2026, docs/ACCESO_RAPIDO.md): los dos
// altavoces están en la página y los estilos enseñan uno solo, así no hay brinco al llegar.

type Dicho = { texto: string; n: number };

/** Lo que contesta un toque: se queda un momento y se va. */
function useDicho() {
  const [dicho, setDicho] = useState<Dicho | null>(null);
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (reloj.current) clearTimeout(reloj.current); }, []);
  const decir = (texto: string) => {
    setDicho((antes) => ({ texto, n: (antes?.n ?? 0) + 1 }));
    if (reloj.current) clearTimeout(reloj.current);
    reloj.current = setTimeout(() => setDicho(null), 2400);
  };
  return { dicho, decir };
}

const Aviso = ({ dicho }: { dicho: Dicho | null }) => (
  <span className="ambiente-aviso" role="status">
    {dicho && <span key={dicho.n}>{dicho.texto}</span>}
  </span>
);

/** El altavoz, igual en los dos lugares donde vive. */
function Altavoz({ className, claseDelNombre, decir }: { className: string; claseDelNombre: string; decir(texto: string): void }) {
  const t = useTextos().cabecera;
  const [sonido, setSonido] = useState(SOUND_DEFAULTS.sound);
  const [despierto, setDespierto] = useState(false);
  // La fiesta quiso sonar y el sonido sigue apagado: el botón se hace notar un momento.
  const [llama, setLlama] = useState(0);

  useEffect(() => {
    setSonido(soundEnabled());
    const dejarDeOir = onSoundChange(() => setSonido(soundEnabled()));
    setDespierto(soundAwake());
    const dejarDeEsperar = onSoundAwake(() => setDespierto(true));
    const dejarDeAvisar = onSoundMuted(() => setLlama((n) => n + 1));
    return () => { dejarDeOir(); dejarDeEsperar(); dejarDeAvisar(); };
  }, []);

  function alternar() {
    switchSound(!sonido);
    setLlama(0);
    decir(sonido ? t.sonidoApagado : t.sonidoEncendido);
  }

  const espera = sonido && !despierto;
  return (
    <button
      type="button"
      className={`${className} sound-toggle`}
      aria-pressed={sonido}
      title={espera ? t.sonidoEspera : sonido ? t.apagarSonido : t.encenderSonido}
      data-llama={llama ? "" : undefined}
      data-espera={espera ? "" : undefined}
      onClick={alternar}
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
      <span className={claseDelNombre}>{t.sonido}</span>
    </button>
  );
}

/** El altavoz en la barra de abajo, solo en el celular. Se pinta como Trove: su dibujo y su nombre. */
export function AltavozDeLaBarra() {
  const { dicho, decir } = useDicho();
  return (
    <div className="barra-sonido">
      <Altavoz className="barra-altavoz" claseDelNombre="barra-tu-nombre" decir={decir} />
      <Aviso dicho={dicho} />
    </div>
  );
}

export default function Ambiente() {
  const t = useTextos().cabecera;
  const pausa = useAnimacionesEnPausa() === true;
  const { dicho, decir } = useDicho();

  useEffect(() => {
    const dejarElToque = wakeOnTouch();
    // Está en todas las páginas y una sola vez: desde aquí contesta todo lo que se toca en el sitio.
    const dejarDeContestar = answerTouches();
    const dejarDeDecir = answerAlerts();
    return () => { dejarElToque(); dejarDeContestar(); dejarDeDecir(); };
  }, []);

  function alternarAnimaciones() {
    pausarAnimaciones(!pausa);
    decir(pausa ? t.animacionesEnMarcha : t.animacionesEnPausa);
  }

  const accionDeAnimaciones = pausa ? t.reanudarAnimaciones : t.pausarAnimaciones;

  return (
    <div className="ambiente" role="group" aria-label={t.ambiente}>
      <Altavoz className="ambiente-boton" claseDelNombre="ambiente-texto" decir={decir} />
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
      <Aviso dicho={dicho} />
    </div>
  );
}
