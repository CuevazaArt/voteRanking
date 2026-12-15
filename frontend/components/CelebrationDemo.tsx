"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { celebrate } from "@/lib/celebrate";
import { cue, onSoundChange, setUiSoundEnabled, uiSoundEnabled } from "@/lib/sound";
import { PORTADA } from "@/lib/textos";

// Prueba de la celebración y el ajuste de los sonidos de la interfaz.
export default function CelebrationDemo() {
  const [ui, setUi] = useState(false);
  useEffect(() => {
    setUi(uiSoundEnabled());
    return onSoundChange(() => setUi(uiSoundEnabled()));
  }, []);
  return (
    <div className="vote">
      <motion.button type="button" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.92 }} onClick={() => celebrate(1)}>
        {PORTADA.fiesta.celebrar}
      </motion.button>
      <motion.button type="button" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.92 }} onClick={() => celebrate(5)}>
        {PORTADA.fiesta.celebrarFuerte}
      </motion.button>
      <label className="check">
        <input
          type="checkbox"
          checked={ui}
          onChange={(e) => { setUiSoundEnabled(e.target.checked); if (e.target.checked) cue("switch"); }}
        />
        {PORTADA.fiesta.sonidosDeInterfaz}
      </label>
    </div>
  );
}
