import type { Textos } from "@/lib/i18n/es";
import { versionDeLasReglas } from "@/lib/manual";

// La línea de cambios, donde haya reglas (docs/AGENTES.md, sección 9): pueden cambiar en cualquier
// momento, vale la versión de la página, y un cambio no castiga lo hecho antes. `dia` es el de esa
// versión (lib/manual.ts, VERSION_DE_LAS_REGLAS). Se arma en el servidor: va en el HTML.
export default function ReglasVigentes({ t, dia }: { t: Textos; dia: string }) {
  const c = t.manual.cambios;
  return (
    <p className="note reglas-vigentes">
      {c.texto} {c.antes} <time dateTime={dia}>{versionDeLasReglas(t, dia)}</time>
    </p>
  );
}
