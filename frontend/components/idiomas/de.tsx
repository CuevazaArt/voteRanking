"use client";
import type { ReactNode } from "react";
import { DE } from "@/lib/i18n/de";
import { ProveedorDeTextos } from "../Idioma";

// Los textos en este idioma para los componentes del navegador (ver Idioma.tsx).
export default function ProveedorDe({ children }: { children: ReactNode }) {
  return <ProveedorDeTextos idioma="de" t={DE}>{children}</ProveedorDeTextos>;
}
