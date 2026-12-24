import type { ReactNode } from "react";
import MiPagina from "@/components/MiPagina";

// La página de cada quien (docs/ACCESO_RAPIDO.md): lo de arriba se queda
// quieto al pasar entre sus votos, sus misiones y sus trofeos.
export default function LoDeCadaQuien({ children }: { children: ReactNode }) {
  return <><MiPagina />{children}</>;
}
