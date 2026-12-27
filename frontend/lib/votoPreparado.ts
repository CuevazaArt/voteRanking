// El voto preparado (docs/AGENTES.md): una dirección normal del sitio que abre
// la hoja de votar con el candidato ya elegido. La puede armar un asistente, un
// amigo o cualquiera. No firma ni pide nada: la solicitud nace en el navegador
// de la persona cuando ella toca votar, y ese voto es igual a todos.
import { displayName } from "./explorer.ts";
import { suggestSlug } from "./forum.ts";

type Fila = Parameters<typeof displayName>[0];

const LARGO = 120;

/** Lo que pide la dirección (?vote=saturn), si pide algo. */
export function votoPedido(valor: string | string[] | undefined): string | null {
  const uno = (Array.isArray(valor) ? valor[0] : valor)?.trim();
  return uno && uno.length <= LARGO ? uno : null;
}

const llano = (s: string) => s.normalize("NFKC").trim().toLowerCase();

/** A qué candidato se refiere. Se acepta su nombre corto o el que se lee en la
 * página, porque un asistente suele escribir el que ve. Si no está, null: nunca
 * se adivina uno parecido. */
export function candidatoPedido(pedido: string, filas: readonly Fila[]): string | null {
  const corto = suggestSlug(pedido);
  const por = (prueba: (f: Fila) => boolean) => filas.find(prueba)?.candidate;
  return por((f) => f.candidate === llano(pedido))
    ?? por((f) => corto !== "" && f.candidate === corto)
    ?? por((f) => llano(displayName(f)) === llano(pedido))
    ?? null;
}

/** La misma dirección sin el voto preparado: ya se vio, y recargar no debe abrirlo otra vez. */
export function sinVotoPedido(consulta: string): string {
  const q = new URLSearchParams(consulta);
  if (!q.has("vote")) return consulta;
  q.delete("vote");
  const queda = q.toString();
  return queda ? `?${queda}` : "";
}
