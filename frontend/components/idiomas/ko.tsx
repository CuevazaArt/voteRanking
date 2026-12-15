"use client";
import type { ReactNode } from "react";
import { KO } from "@/lib/i18n/ko";
import { ProveedorDeTextos } from "../Idioma";

// Los textos en este idioma para los componentes del navegador (ver Idioma.tsx).
export default function ProveedorKo({ children }: { children: ReactNode }) {
  return <ProveedorDeTextos idioma="ko" t={KO}>{children}</ProveedorDeTextos>;
}
