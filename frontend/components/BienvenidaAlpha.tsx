"use client";

import { EleccionDeMedicion, useBienvenidaAlpha } from "@/components/Medicion";

// La parte viva de la página de bienvenida de la alpha (docs/MEDICION.md):
// si la persona ya dijo que sí a contar sus visitas, la marca como del grupo
// alpha; si no, le ofrece elegir aquí mismo.
export default function BienvenidaAlpha({ titulo }: { titulo: string }) {
  useBienvenidaAlpha();
  return <EleccionDeMedicion grupo="alpha" titulo={titulo} />;
}
