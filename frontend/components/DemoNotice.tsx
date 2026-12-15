"use client";
import { useTextos } from "./Idioma";

// Aviso cuando la página muestra datos de ejemplo porque el lector no responde.
export default function DemoNotice({ show }: { show: boolean }) {
  const t = useTextos();
  if (!show) return null;
  return (
    <p className="demo" role="status">
      {t.portada.ejemplo}
    </p>
  );
}
