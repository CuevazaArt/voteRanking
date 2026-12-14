"use client";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

// Ajustes comunes de Motion: resortes suaves y respeto a "reducir movimiento"
// del sistema (con él, Motion quita los desplazamientos y deja solo la opacidad).
export default function MotionRoot({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 320, damping: 26 }}>
      {children}
    </MotionConfig>
  );
}
