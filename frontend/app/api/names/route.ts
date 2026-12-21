import { buscador, SEGUNDOS_DE_LA_LISTA } from "@/lib/buscador";

// La lista ligera de nombres para sugerir mientras se escribe (docs/BUSQUEDA.md).
// La red de Vercel la guarda: miles de visitas cuestan una sola lectura.
export const dynamic = "force-dynamic";

export async function GET() {
  const { lista, demo } = await buscador();
  return Response.json(lista, {
    headers: {
      "Cache-Control": demo
        ? "public, max-age=0, s-maxage=15"
        : `public, max-age=60, s-maxage=${SEGUNDOS_DE_LA_LISTA}, stale-while-revalidate=3600`,
    },
  });
}
