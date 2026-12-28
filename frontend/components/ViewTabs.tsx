"use client";
import { Enlace, useTextos } from "./Idioma";
import { cue } from "@/lib/sound";
import type { View } from "@/lib/types";

// Las dos vistas de un tema: la de hoy (temporada en curso) y la histórica.
// Viven en la puerta de las gráficas (docs/PUERTAS.md).
export default function ViewTabs({ base, view }: { base: string; view: View }) {
  const t = useTextos().topic.vistas;
  // Las dos llevan a la misma puerta: al cambiar de vista cambia lo de arriba y la página se quedaría en otro lugar.
  const tabs: { key: View; label: string; hint: string; href: string }[] = [
    { key: "today", label: t.hoy, hint: t.hoyNota, href: `${base}#charts` },
    { key: "alltime", label: t.historico, hint: t.historicoNota, href: `${base}?view=alltime#charts` },
  ];
  return (
    <nav aria-label={t.etiqueta} className="tabs">
      {tabs.map((tab) => (
        <Enlace key={tab.key} href={tab.href} aria-current={tab.key === view ? "page" : undefined} className="tab"
              onClick={() => { if (tab.key !== view) cue("switch"); }}>
          <strong>{tab.label}</strong>
          <small>{tab.hint}</small>
        </Enlace>
      ))}
    </nav>
  );
}
