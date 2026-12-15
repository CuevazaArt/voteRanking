"use client";
import type { ReactNode } from "react";
import { EN } from "@/lib/i18n/en";
import { ProveedorDeTextos } from "../Idioma";

// Los textos en este idioma para los componentes del navegador (ver Idioma.tsx).
export default function ProveedorEn({ children }: { children: ReactNode }) {
  return <ProveedorDeTextos idioma="en" t={EN}>{children}</ProveedorDeTextos>;
}
