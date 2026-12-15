"use client";
import { useEffect, useState } from "react";
import { useTextos } from "./Idioma";
import { onSoundChange, setSoundEnabled, soundEnabled } from "@/lib/sound";

// Botón visible en la cabecera para encender o apagar todo el sonido.
export default function SoundToggle() {
  const t = useTextos();
  const [on, setOn] = useState(true);
  useEffect(() => {
    setOn(soundEnabled());
    return onSoundChange(() => setOn(soundEnabled()));
  }, []);
  return (
    <button
      type="button"
      className="sound-toggle"
      aria-pressed={on}
      onClick={() => setSoundEnabled(!on)}
    >
      <span aria-hidden="true">{on ? "🔊" : "🔇"}</span> {t.cabecera.sonido}
    </button>
  );
}
