"use client";
import { duration } from "@/lib/explorer";
import type { Paradigm } from "@/lib/types";
import { useTextos } from "./Idioma";

// Los valores de temporada y espera son provisionales: se dice en la página.
export default function ParadigmNote({ paradigm }: { paradigm?: Paradigm }) {
  const t = useTextos();
  if (!paradigm) return null;
  return (
    <p className="note">
      <strong>{t.paradigma.fuerte}</strong>{" "}
      {t.paradigma.nota(
        paradigm.season_months,
        duration(paradigm.move_cooldown_seconds, t.tiempo),
        paradigm.new_member_round.nomination_days,
      )}
      {paradigm.max_paid_votes ? ` ${t.paradigma.tope(paradigm.max_paid_votes)}` : ""}
      {paradigm.candidate_price_scale ? ` ${t.paradigma.freno}` : ""}{" "}
      {t.paradigma.cierre}
    </p>
  );
}
