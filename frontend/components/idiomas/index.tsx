"use client";
import dynamic from "next/dynamic";
import type { ComponentType, ReactNode } from "react";
import type { Idioma } from "@/lib/i18n/idiomas";

// El proveedor de textos del idioma de la página. Cada idioma va en su propio
// pedazo de JavaScript (un `import()` por idioma): el servidor pinta la página
// con su diccionario y le dice al navegador que descargue solo ese pedazo,
// no los seis diccionarios.
type Proveedor = ComponentType<{ children: ReactNode }>;

const PROVEEDORES: Record<Idioma, Proveedor> = {
  en: dynamic(() => import("./en")),
  es: dynamic(() => import("./es")),
  ja: dynamic(() => import("./ja")),
  ko: dynamic(() => import("./ko")),
  pt: dynamic(() => import("./pt")),
  de: dynamic(() => import("./de")),
};

export default function IdiomaProvider({ idioma, children }: { idioma: Idioma; children: ReactNode }) {
  const Proveedor = PROVEEDORES[idioma];
  return <Proveedor>{children}</Proveedor>;
}
