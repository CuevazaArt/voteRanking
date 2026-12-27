// El ranking de fans (docs/RANKING_DE_FANS.md): lo que se puede probar sin
// navegador. Los puntos los calcula el lector (indexer/.../fans.py); aquí solo
// se ordena cómo se muestran.

export const MEDIDAS = ["overall", "visionary", "steady", "juror"] as const;
export type Medida = (typeof MEDIDAS)[number];
/** Las tres que suman; "overall" es la suma. */
export const PARTES = ["visionary", "steady", "juror"] as const;
export type Parte = (typeof PARTES)[number];
export type Periodo = "season" | "all";

export type FilaDeFan = {
  address: string; nickname: string; photo?: string | null;
  /** El código de su página pública, si la tiene abierta (docs/RETOS_Y_PERFIL.md). */
  profile?: string | null;
  /** Los puntos de la medida que ordena la tabla. */
  points: number;
  place: number; tied: boolean;
} & Record<Parte, number>;

export type TemporadaDeFans = { number: number; starts_at: string; ends_at: string | null };
export type ReglasDeFans = { followers: number; juror_per_day: number; post_wait_hours: number; post_supporters: number };
export type TablaDeFans = {
  by: Medida;
  /** Entre temporadas el lector contesta con todo el tiempo ("all"). */
  period: Periodo;
  season: TemporadaDeFans | null;
  total: number; rows: FilaDeFan[]; rules: ReglasDeFans;
};

/** Un voto con el que la persona se adelantó. Solo lo ve su dueño. */
export type Adelanto = {
  galaxy: string; topic: string; title: string; candidate: string; name: string; followers: number; at: string;
};
export type MiLugar = {
  joined: boolean; votes_hidden: boolean; banned: boolean; period: Periodo; season: TemporadaDeFans | null;
  measures: Record<Medida, { points: number; place: number | null; tied: boolean }>;
  hits: Adelanto[];
};

/** Mientras el lector no contesta, los números con los que nació (FanRules en fans.py). */
export const REGLAS_DE_FANS: ReglasDeFans = { followers: 3, juror_per_day: 3, post_wait_hours: 48, post_supporters: 3 };

export const RUTA_DE_FANS = "/fans";

export type Consulta = { por: Medida; periodo: Periodo };

/** Lo que pide la dirección. Algo desconocido cae en la vista de entrada. */
export function leerConsulta(q: Record<string, string | string[] | undefined>): Consulta {
  const por = MEDIDAS.find((m) => m === q.by) ?? "overall";
  return { por, periodo: q.period === "all" ? "all" : "season" };
}

export function enlaceDeFans({ por, periodo }: Consulta): string {
  const q = new URLSearchParams();
  if (por !== "overall") q.set("by", por);
  if (periodo === "all") q.set("period", "all");
  return q.size ? `${RUTA_DE_FANS}?${q}` : RUTA_DE_FANS;
}

/** Quienes suben al podio: hasta tres, sin partir un empate. Si cinco van
 * empatados en primero, no se escoge a tres: van todos en la lista. */
export function podioDeFans(filas: readonly FilaDeFan[]): FilaDeFan[] {
  let n = Math.min(3, filas.length);
  while (n > 0 && n < filas.length && filas[n].place === filas[n - 1].place) n--;
  return filas.slice(0, n);
}

/** El ancho de cada parte de la barra, en porcentaje de quien lleva más. */
export function partesDeLaBarra(fila: FilaDeFan, por: Medida, tope: number): { parte: Parte; ancho: number }[] {
  const base = Math.max(1, tope);
  return PARTES.filter((p) => (por === "overall" || por === p) && fila[p] > 0)
    .map((parte) => ({ parte, ancho: Math.min(100, (fila[parte] / base) * 100) }));
}

// ---- Cuánto subió desde la última visita. Vive en este navegador. ----

/** Lugares que subió. 0 si bajó, si sigue igual o si no hay con qué comparar. */
export function subio(antes: string | null, ahora: number | null): number {
  const n = Number(antes);
  return antes && ahora && Number.isInteger(n) && n > ahora ? n - ahora : 0;
}
