"use client";
import type { ReactNode } from "react";
import { ES } from "@/lib/i18n/es";
import { ProveedorDeTextos } from "../Idioma";

// Los textos en este idioma para los componentes del navegador (ver Idioma.tsx).
export default function ProveedorEs({ children }: { children: ReactNode }) {
  return <ProveedorDeTextos idioma="es" t={ES}>{children}</ProveedorDeTextos>;
}
