import { alVolver } from "./espera.ts";
import type { VoteVerdict } from "./vote.ts";

// Esperar a que el lector cuente un voto ya firmado (docs/FIRMA_EN_XAMAN.md).

/** El pago ya no puede entrar: el lector leyó hasta su último ledger y no estaba. */
export const NO_ENTRO = "no_entro";
export type Resultado = VoteVerdict | typeof NO_ENTRO;

/** Lo que contesta el lector sobre un pago. `leido`: hasta qué ledger había leído
 * antes de buscarlo; falta si no se sabe. */
export type Respuesta = { veredicto: VoteVerdict | null; leido?: number | null };

/** Lo que ya se sabe del pago, o null si todavía puede entrar. */
export function resultadoDe({ veredicto, leido }: Respuesta, limite?: number | null): Resultado | null {
  if (veredicto) return veredicto;
  return limite != null && leido != null && leido >= limite ? NO_ENTRO : null;
}

/** Cada cuánto se pregunta. La primera vez, en cuanto está firmado: cada pregunta
 * despierta además al lector (docs/FIRMA_EN_XAMAN.md, "Contar antes"). Casi todos los
 * votos se cuentan en los primeros segundos, así que ahí se pregunta seguido (`pronto`);
 * pasado `seguido` se afloja (`medio`), y al minuto más todavía, con tope. En el
 * primer minuto suman 42 preguntas como mucho, contra las 300 lecturas que el lector acepta. */
export const RITMO = { pronto: 1_000, seguido: 20_000, medio: 2_000, minuto: 60_000, luego: 5_000, tope: 8 * 60_000,
  /** Lo que se espera a que se abra la cuenta de quien vota y entra con la misma firma: el
   * lector puede leer el pago antes de que su cuenta esté abierta (docs/CUENTA.md). */
  cuenta: 30_000 };

/** Espera, pero no más allá de cuando la persona vuelve a la página: con el
 * celular dormido los relojes se paran, y al volver hay que preguntar ya. */
const pausa = (ms: number) => new Promise<void>((listo) => {
  const dejar = typeof window === "undefined" ? () => {} : alVolver(seguir);
  const reloj = setTimeout(seguir, ms);
  function seguir() { clearTimeout(reloj); dejar(); listo(); }
});

/** Pregunta hasta saber en qué terminó. Sin `limite` se deja de preguntar al
 * minuto, como siempre: null. Con él se sigue, porque el final sí se puede saber. */
export async function esperarVeredicto(
  preguntar: () => Promise<Respuesta>, { limite, alTardar, alLeer }: {
    limite?: number | null; alTardar?: () => void;
    /** Cada respuesta del lector: hasta qué ledger va, o nada si no contestó. */
    alLeer?: (leido?: number | null) => void;
  } = {},
): Promise<Resultado | null> {
  const inicio = Date.now(); // por reloj y no por vueltas: el rato dormido también cuenta
  let avisado = false, sinCuenta = 0;
  for (;;) {
    const respuesta = await preguntar();
    const final = resultadoDe(respuesta, limite);
    if (final && final !== NO_ENTRO && final.waiting) {
      sinCuenta ||= Date.now();
      if (Date.now() - sinCuenta >= RITMO.cuenta) return final;
      await pausa(RITMO.pronto);
      continue;
    }
    if (final) return final;
    alLeer?.(respuesta.leido);
    const lleva = Date.now() - inicio;
    if (lleva >= RITMO.minuto && !avisado) {
      if (limite == null) return null;
      avisado = true;
      alTardar?.();
    }
    if (lleva >= RITMO.tope) return null;
    await pausa(avisado ? RITMO.luego : lleva >= RITMO.seguido ? RITMO.medio : RITMO.pronto);
  }
}
