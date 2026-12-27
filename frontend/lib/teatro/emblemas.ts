// El dibujo de cada candidato dentro de su medallón del teatro: el mismo que
// lleva en todo el sitio (lib/imagenes.ts) o, si todavía no tiene, su emblema de
// papel picado (lib/emblema.ts). Se pintan una vez en su propio lienzo, ya
// recortados en círculo: en cada cuadro de la función solo se estampan.
import { emblema, HOJA, recortes } from "../emblema.ts";
import { imagenDe } from "../imagenes.ts";

export type Emblemas = Record<string, (ctx: CanvasRenderingContext2D, r: number) => void>;

/** El lado del lienzo de cada uno, en pixeles: da para un medallón grande en pantalla fina. */
const LADO = 200;

/**
 * Los emblemas de estos candidatos. Salen de inmediato con el papel picado de
 * su color; cuando llega el dibujo propio de uno, lo reemplaza y avisa.
 */
export function traeEmblemas(candidatos: readonly { id: string; color: string }[], alLlegar: () => void): Emblemas {
  return Object.fromEntries(candidatos.map(({ id, color }) => {
    const c = document.createElement("canvas");
    c.width = LADO;
    c.height = LADO;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.beginPath();
      ctx.arc(LADO / 2, LADO / 2, LADO / 2, 0, Math.PI * 2);
      ctx.clip();
      // El dibujo mide 240 por 240, con el centro de su figura un poco arriba.
      const pinta = (que: () => void) => {
        ctx.clearRect(0, 0, LADO, LADO);
        ctx.save();
        ctx.scale(LADO / 200, LADO / 200);
        ctx.translate(-20, -12);
        que();
        ctx.restore();
      };
      pinta(() => {
        ctx.fillStyle = color;
        ctx.fill(new Path2D(HOJA + recortes(emblema(id))), "evenodd");
      });
      const propia = imagenDe(id);
      if (propia) {
        // Con su medida escrita: sin ella, algunos navegadores no estampan un SVG en un lienzo.
        void fetch(propia.archivo).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status))))).then((svg) => {
          const img = new Image();
          img.onload = () => { pinta(() => ctx.drawImage(img, 0, 0, 240, 240)); alLlegar(); };
          img.src = `data:image/svg+xml,${encodeURIComponent(svg.replace("<svg ", '<svg width="240" height="240" '))}`;
        }).catch(() => undefined); // se queda con su papel picado
      }
    }
    return [id, (destino: CanvasRenderingContext2D, r: number) => destino.drawImage(c, -r, -r, r * 2, r * 2)];
  }));
}
