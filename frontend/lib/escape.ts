// Texto de la gente dentro de HTML, sin que pueda volverse código.
//
// Las gráficas pintan casi todo en un lienzo, donde un nombre es solo letras.
// La excepción es el globo que sale al pasar el cursor (el "tooltip"): si la
// gráfica le da su propio formato, ECharts lo mete en la página como HTML tal
// cual. Un candidato postulado en el foro con un nombre como
// `<img src=x onerror=...>` correría código en el navegador de quien lo vea.
// Por eso todo lo que llega a ese formato pasa antes por aquí.

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** "<b>Merlín</b>" -> "&lt;b&gt;Merlín&lt;/b&gt;": se lee igual, pero no es HTML. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => ENTITIES[ch]);
}

// Lo que ECharts le pasa al formato y viene de los datos (nombres, valores).
// `marker` no está: es HTML que arma ECharts (el punto de color) y es seguro.
const DATA_KEYS = ["name", "seriesName", "value", "data", "axisValue", "axisValueLabel"] as const;
const MAX_DEPTH = 4;

function escapeDeep(value: unknown, depth: number): unknown {
  if (typeof value === "string") return escapeHtml(value);
  if (depth >= MAX_DEPTH || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => escapeDeep(item, depth + 1));
  if (Object.getPrototypeOf(value) !== Object.prototype) return value; // fechas y demás, intactas
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, escapeDeep(v, depth + 1)]),
  );
}

/** Copia de los datos que recibe el formato de un tooltip, con sus textos ya escapados. */
export function escapeTooltipParams(params: unknown): unknown {
  if (Array.isArray(params)) return params.map(escapeTooltipParams);
  if (params === null || typeof params !== "object") return params;
  const safe: Record<string, unknown> = { ...(params as Record<string, unknown>) };
  for (const key of DATA_KEYS) {
    if (key in safe) safe[key] = escapeDeep(safe[key], 0);
  }
  return safe;
}

type Formatter = (params: unknown, ...rest: unknown[]) => unknown;

function safeTooltip(tooltip: unknown): unknown {
  if (Array.isArray(tooltip)) return tooltip.map(safeTooltip);
  if (tooltip === null || typeof tooltip !== "object") return tooltip;
  const formatter = (tooltip as { formatter?: unknown }).formatter;
  if (typeof formatter !== "function") return tooltip;
  const wrapped: Formatter = (params, ...rest) => (formatter as Formatter)(escapeTooltipParams(params), ...rest);
  return { ...(tooltip as object), formatter: wrapped };
}

/**
 * La misma gráfica, con los formatos propios de sus tooltips protegidos: lo
 * que venga de los datos les llega escapado. Cubre el tooltip general y el de
 * cada serie. Las gráficas sin formato propio no cambian: ahí ECharts ya
 * escapa por su cuenta.
 */
export function safeTooltips<T extends Record<string, unknown>>(option: T): T {
  const out: Record<string, unknown> = { ...option };
  if ("tooltip" in out) out.tooltip = safeTooltip(out.tooltip);
  if (Array.isArray(out.series)) {
    out.series = out.series.map((serie: unknown) =>
      serie !== null && typeof serie === "object" && "tooltip" in serie
        ? { ...(serie as object), tooltip: safeTooltip((serie as { tooltip: unknown }).tooltip) }
        : serie,
    );
  }
  return out as T;
}
