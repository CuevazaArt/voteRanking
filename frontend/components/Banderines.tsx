"use client";
import type { IdDeDisfraz } from "@/lib/disfraces";
import { GUIRNALDAS, type Colgante } from "@/lib/guirnaldas";
import { useDisfraz } from "@/lib/usarDisfraz";

const CUANTOS = 16;

/** Un colgante de la guirnalda, dibujado en su caja de 56 × 60. */
export function ColganteDibujado({ capas, lado = 56 }: { capas: Colgante; lado?: number }) {
  // El foco brilla con el color de su vidrio: la capa más grande que no es línea.
  const luz = capas.find((c) => !c.trazo && c.d.length > 60)?.color ?? capas[0].color;
  return (
    <svg viewBox="0 0 56 60" width={lado} height={(lado * 60) / 56} focusable="false" style={{ color: luz }}>
      {capas.map((c, i) => (c.trazo ? (
        <path key={i} d={c.d} fill="none" stroke={c.color} strokeWidth={c.trazo} strokeLinecap="round" strokeLinejoin="round" opacity={c.alfa} />
      ) : (
        <path key={i} d={c.d} fill={c.color} fillRule={c.recortes ? "evenodd" : undefined} opacity={c.alfa} />
      )))}
    </svg>
  );
}

/** La hilera de un disfraz, tal cual: para la página y para el probador. */
/** `muestra`: está en el probador, a la vista aunque la página lleve otro disfraz. */
export function Guirnalda({ disfraz, cuantos = CUANTOS, muestra }: { disfraz: IdDeDisfraz; cuantos?: number; muestra?: boolean }) {
  const g = GUIRNALDAS[disfraz];
  return (
    <div className={muestra ? "banderines banderines-muestra" : "banderines"} data-de={disfraz} data-gesto={g.gesto} aria-hidden="true">
      {Array.from({ length: cuantos }, (_, i) => <ColganteDibujado key={i} capas={g.colgantes[i % g.colgantes.length]} />)}
    </div>
  );
}

// La guirnalda de las páginas principales (docs/DISFRACES.md): la hilera de
// adornos del disfraz de la temporada. En la base son banderines de fiesta; en
// septiembre, el papel picado de Verbena. Solo adorna: no dice nada que no
// esté escrito en otra parte, por eso queda oculta para lectores de pantalla.
//
// El servidor no sabe qué día es para quien mira: manda la de la base y la
// página se pone la suya al cargar. Mientras tanto, la hoja de estilos esconde
// la que no corresponde (app/disfraces.css), para que no se vea el cambio.
export default function Banderines() {
  return <Guirnalda disfraz={useDisfraz()} />;
}
