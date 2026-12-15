import { PORTADA } from "@/lib/textos";

// Aviso cuando la página muestra datos de ejemplo porque el lector no responde.
export default function DemoNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p className="demo" role="status">
      {PORTADA.ejemplo}
    </p>
  );
}
