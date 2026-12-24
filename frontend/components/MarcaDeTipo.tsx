import { MARCAS } from "@/lib/marcas";
import { tipoDe } from "@/lib/mapa";

// La marca de cada tipo de cosa de la red: una forma y un color, los mismos en
// el mapa, en sus filtros, en la lista y en las sugerencias del buscador.
export default function MarcaDeTipo({ kind, size = 20 }: { kind: string; size?: number }) {
  const { color, trazo } = MARCAS[tipoDe(kind)];
  return (
    <svg className="marca-de-tipo" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path d={trazo} fill={color} />
    </svg>
  );
}
