// Cómo escribe el sitio los números, uno solo para textos, montos y dibujos.
//
// El español los escribe como los textos de la XRPL: punto en los decimales y coma
// en los miles, "12,345.5". Los demás idiomas siguen su forma, salvo en los montos:
// un monto en XRP se lee igual en los seis, "0.0015 XRP", para que coincida con lo
// que se ve en la red. Decisión del 29 de diciembre de 2026.

/** La localidad que escribe como los textos de la XRPL. */
const COMO_LA_XRPL = "en-US";

export function escribirNumero(n: number, localidad: string, opciones: Intl.NumberFormatOptions = {}): string {
  return n.toLocaleString(/^es\b/.test(localidad) ? COMO_LA_XRPL : localidad, opciones);
}

/** Un monto en la moneda de la red: igual en los seis idiomas. */
export function escribirMonto(monto: number, decimales: number): string {
  return monto.toLocaleString(COMO_LA_XRPL, { maximumFractionDigits: decimales });
}
