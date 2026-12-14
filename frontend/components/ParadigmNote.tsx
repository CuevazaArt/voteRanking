import { duration } from "@/lib/explorer";
import type { Paradigm } from "@/lib/types";

// Los valores de temporada y espera son provisionales: se dice en la página.
export default function ParadigmNote({ paradigm }: { paradigm?: Paradigm }) {
  if (!paradigm) return null;
  return (
    <p className="note">
      <strong>Valores provisionales:</strong> temporadas de {paradigm.season_months} meses,{" "}
      {duration(paradigm.move_cooldown_seconds)} de espera para mover tu voto gratis y una ronda de
      miembros nuevos al inicio de cada temporada, con {paradigm.new_member_round.nomination_days} días
      para postular.{paradigm.max_paid_votes ? ` Hasta ${paradigm.max_paid_votes} votos pagados por wallet en cada temporada.` : ""}{" "}
      Se ajustarán con la experiencia.
    </p>
  );
}
