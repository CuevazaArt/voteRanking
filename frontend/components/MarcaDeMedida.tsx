import type { Medida } from "@/lib/fans";

// Un dibujo propio por cada medida del ranking de fans: una corona, un
// catalejo, un calendario y un globo con corazón. Acompañan a la palabra, que
// siempre va escrita al lado; el color sale de `data-medida` (globals.css).
const TRAZOS: Record<Medida, string> = {
  overall: "M4 19h16M5 15 3 6l5.5 4L12 4l3.5 6L21 6l-2 9z",
  visionary: "M3 14 15 7l3 5L6 19zM15.5 6 18 4.5l4 7-2.5 1.5M12 16l2 5M10 17l-2 4",
  steady: "M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM8 3v5M16 3v5M8 14l3 3 5-5",
  juror: "M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM12 14l-3-3a2 2 0 0 1 3-2.5 2 2 0 0 1 3 2.5z",
};

export default function MarcaDeMedida({ medida, size = 22 }: { medida: Medida; size?: number }) {
  return (
    <svg className="marca-de-medida" data-medida={medida} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path d={TRAZOS[medida]} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
