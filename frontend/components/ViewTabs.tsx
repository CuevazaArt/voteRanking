"use client";
import Link from "next/link";
import { cue } from "@/lib/sound";
import type { View } from "@/lib/types";

// Las dos vistas de un ranking: la de hoy (temporada en curso) y la histórica.
// Cambiar de vista no mueve la página, para que se vea al podio reacomodarse.
export default function ViewTabs({ base, view }: { base: string; view: View }) {
  const tabs: { key: View; label: string; hint: string; href: string }[] = [
    { key: "today", label: "Hoy", hint: "votos vigentes de la temporada en curso", href: base },
    { key: "alltime", label: "Histórico", hint: "lo que quedó en cada temporada, sumado", href: `${base}?vista=historico` },
  ];
  return (
    <nav aria-label="Vista del ranking" className="tabs">
      {tabs.map((t) => (
        <Link key={t.key} href={t.href} aria-current={t.key === view ? "page" : undefined} className="tab"
              scroll={false} onClick={() => { if (t.key !== view) cue("switch"); }}>
          <strong>{t.label}</strong>
          <small>{t.hint}</small>
        </Link>
      ))}
    </nav>
  );
}
