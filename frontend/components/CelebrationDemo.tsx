"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { celebrate } from "@/lib/celebrate";
import { cue, onSoundChange, setUiSoundEnabled, SOUND_DEFAULTS, uiSoundEnabled } from "@/lib/sound";
import { useTextos } from "./Idioma";

// Prueba de la celebración y el ajuste de los sonidos de la interfaz.
export default function CelebrationDemo() {
  const t = useTextos().portada.fiesta;
  const [ui, setUi] = useState(SOUND_DEFAULTS.ui);
  useEffect(() => {
    setUi(uiSoundEnabled());
    return onSoundChange(() => setUi(uiSoundEnabled()));
  }, []);
  return (
    <div className="vote">
      <motion.button type="button" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.92 }} onClick={() => celebrate(1)}>
        {t.celebrar}
      </motion.button>
      <motion.button type="button" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.92 }} onClick={() => celebrate(5)}>
        {t.celebrarFuerte}
      </motion.button>
      <label className="check">
        <input
          type="checkbox"
          checked={ui}
          onChange={(e) => { setUiSoundEnabled(e.target.checked); if (e.target.checked) cue("switch"); }}
        />
        {t.sonidosDeInterfaz}
      </label>
    </div>
  );
}
