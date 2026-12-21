// La hora del servidor, para que la cuenta regresiva del cierre diga la verdad
// aunque el reloj del equipo ande mal (components/CierreDeTemporada.tsx). Solo
// se pide en los últimos dos días de una temporada, una vez por visita.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ now: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}
