"use client";
import type { ReactNode } from "react";
import { JA } from "@/lib/i18n/ja";
import { ProveedorDeTextos } from "../Idioma";

// Los textos en este idioma para los componentes del navegador (ver Idioma.tsx).
export default function ProveedorJa({ children }: { children: ReactNode }) {
  return <ProveedorDeTextos idioma="ja" t={JA}>{children}</ProveedorDeTextos>;
}
