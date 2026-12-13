"use client";
import { useEffect, useState } from "react";
import { celebrate, setSoundEnabled, soundEnabled } from "@/lib/celebrate";

// Botones para probar la celebración y activar o silenciar la fanfarria.
export default function CelebrationDemo() {
  const [sound, setSound] = useState(true);
  useEffect(() => setSound(soundEnabled()), []);
  return (
    <span className="vote">
      <button onClick={() => celebrate(1)}>Probar celebración</button>
      <button onClick={() => celebrate(5)}>Voto fuerte</button>
      <label>
        <input
          type="checkbox"
          checked={sound}
          onChange={(e) => { setSound(e.target.checked); setSoundEnabled(e.target.checked); }}
        />{" "}
        Fanfarria
      </label>
    </span>
  );
}
