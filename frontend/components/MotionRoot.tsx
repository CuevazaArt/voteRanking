"use client";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { ajusteDeMotion } from "@/lib/animaciones";
import { useAnimacionesEnPausa } from "@/lib/motion";

// Ajustes comunes de Motion: resortes suaves y respeto a la pausa de las
// animaciones, la del botón de la cabecera o la de "reducir movimiento" del
// sistema (con ella, Motion quita los desplazamientos y deja solo la opacidad).
export default function MotionRoot({ children }: { children: ReactNode }) {
  const pausa = useAnimacionesEnPausa();
  return (
    <MotionConfig reducedMotion={ajusteDeMotion(pausa)} transition={{ type: "spring", stiffness: 320, damping: 26 }}>
      {children}
    </MotionConfig>
  );
}
