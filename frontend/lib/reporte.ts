// El reporte de un toque (docs/REPORTE_RAPIDO.md): lo que no depende de React.
// Se prueba en reporte.test.ts.
//
// Pedido por el fundador (21 de diciembre de 2026): una bandera sin respuesta,
// como señal rápida para el equipo. No oculta nada.

/** Lo que se puede reportar. `image` es el fan art ya publicado (docs/IMAGENES.md). */
export type Reportable =
  | { kind: "ranking"; community: string; ranking: string }
  | { kind: "candidate"; community: string; ranking: string; candidate: string }
  | { kind: "thread" | "post" | "image"; id: number };

/** El nombre de cada cosa, para no volver a ofrecer lo que ya se mandó en esta visita. */
export function claveDe(que: Reportable): string {
  return "id" in que ? `${que.kind}:${que.id}`
    : [que.kind, que.community, que.ranking, ...("candidate" in que ? [que.candidate] : [])].join(":");
}

/** Lo que viaja al servidor. La página va sin lo que sigue a "?" o "#". */
export function cuerpoDelReporte(que: Reportable, pagina: string, idioma: string) {
  return { ...que, page: pagina.split(/[?#]/, 1)[0], lang: idioma };
}

/** Una señal en la vista del equipo (quick_reports.py, `overview`). */
export type Senal = {
  kind: Reportable["kind"]; id: number; title: string;
  community?: string; ranking?: string; ranking_title?: string; candidate?: string;
  thread_id?: number; post_id?: number; excerpt?: string; hidden?: boolean; author?: string;
  people: number; signed_out: number; last_day: number; last_hour: number;
  first_at: string; last_at: string;
  langs: Record<string, number>; pages: string[];
  wallets: { address: string; since: string; sanctioned: boolean }[]; wallets_total: number;
  origins: { funder: string; wallets: number }[]; origins_unread: number; with_author_origin: number;
  formal_reports: number; same_author: number;
};
export type VistaDeSenales = {
  enabled: boolean; keep_days: number; targets_total: number; people_last_day: number; targets: Senal[];
};

/** Dónde se mira lo reportado. La dirección se arma aquí: la página que mandó
 * quien reporta se enseña como texto y nunca se enlaza. */
export function dondeMirar(s: Pick<Senal, "kind" | "id" | "community" | "ranking" | "thread_id" | "post_id">): string | null {
  if (s.kind === "thread") return `/forum/thread/${s.id}`;
  if (s.kind === "post" && s.thread_id) return `/forum/thread/${s.thread_id}#m${s.id}`;
  if (s.kind === "image" && s.thread_id && s.post_id) return `/forum/thread/${s.thread_id}#m${s.post_id}`;
  if (s.community && s.ranking) return `/r/${encodeURIComponent(s.community)}/${encodeURIComponent(s.ranking)}`;
  return null;
}

/** "en 5, ja 1", de más a menos. */
export function idiomasDe(langs: Record<string, number>, nombre: (codigo: string) => string): string {
  return Object.entries(langs).sort((a, b) => b[1] - a[1]).map(([codigo, n]) => `${nombre(codigo)} ${n}`).join(", ");
}
