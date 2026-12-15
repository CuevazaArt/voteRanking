"use client";
import { useEffect, useRef, useState } from "react";
import { animate } from "motion/react";
import { useReducedMotion } from "@/lib/motion";
import { useTextos } from "./Idioma";

// Un número que cuenta hasta su nuevo valor cuando cambia, por ejemplo al pasar
// de Hoy a Histórico. La primera vez se muestra tal cual, para que la página
// se lea completa aunque no cargue JavaScript.
export default function AnimatedNumber({ value }: { value: number }) {
  const t = useTextos();
  const [shown, setShown] = useState(value);
  const previous = useRef(value);
  const reduced = useReducedMotion();
  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (from === value) return;
    if (reduced) { setShown(value); return; }
    const controls = animate(from, value, {
      duration: 0.7,
      ease: "easeOut",
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [value, reduced]);
  return <>{t.comun.numero(shown)}</>;
}
