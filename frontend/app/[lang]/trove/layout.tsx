import type { ReactNode } from "react";
import MiPagina from "@/components/MiPagina";

// Trove, la página de cada quien (docs/ACCESO_RAPIDO.md): lo de arriba se queda
// quieto al pasar entre sus votos, sus misiones, sus trofeos y sus comentarios.
export default function Trove({ children }: { children: ReactNode }) {
  return <><MiPagina />{children}</>;
}
