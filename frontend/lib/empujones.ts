// Los Empujones (votos pagados) van en su propia tabla, junto al ranking. El
// orden oficial sale solo de los votos gratis, uno por fan (decisión del
// fundador, 27 de diciembre de 2026): pagar se ve, pero no da lugares.
import type { RankingRow } from "./types";

type Fila = Pick<RankingRow, "paid_votes">;

export const hayEmpujones = (rows: Fila[]) => rows.some((r) => (r.paid_votes ?? 0) > 0);

/** Los candidatos con Empujones, en el orden del ranking: ni aquí el dinero acomoda a nadie. */
export const conEmpujones = <F extends Fila>(rows: F[]) => rows.filter((r) => (r.paid_votes ?? 0) > 0);
