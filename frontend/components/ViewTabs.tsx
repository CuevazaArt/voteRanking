"use client";
import { Enlace, useTextos } from "./Idioma";
import { cue } from "@/lib/sound";
import type { View } from "@/lib/types";

// Las dos vistas de un ranking: la de hoy (temporada en curso) y la histórica.
// Cambiar de vista no mueve la página, para que se vea al podio reacomodarse.
export default function ViewTabs({ base, view }: { base: string; view: View }) {
  const t = useTextos().ranking.vistas;
  const tabs: { key: View; label: string; hint: string; href: string }[] = [
    { key: "today", label: t.hoy, hint: t.hoyNota, href: base },
    { key: "alltime", label: t.historico, hint: t.historicoNota, href: `${base}?vista=historico` },
  ];
  return (
    <nav aria-label={t.etiqueta} className="tabs">
      {tabs.map((tab) => (
        <Enlace key={tab.key} href={tab.href} aria-current={tab.key === view ? "page" : undefined} className="tab"
              scroll={false} onClick={() => { if (tab.key !== view) cue("switch"); }}>
          <strong>{tab.label}</strong>
          <small>{tab.hint}</small>
        </Enlace>
      ))}
    </nav>
  );
}
