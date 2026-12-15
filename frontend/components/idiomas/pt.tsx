"use client";
import type { ReactNode } from "react";
import { PT } from "@/lib/i18n/pt";
import { ProveedorDeTextos } from "../Idioma";

// Los textos en este idioma para los componentes del navegador (ver Idioma.tsx).
export default function ProveedorPt({ children }: { children: ReactNode }) {
  return <ProveedorDeTextos idioma="pt" t={PT}>{children}</ProveedorDeTextos>;
}
