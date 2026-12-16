// Lo que se lee mientras un número cuenta hasta su nuevo valor. La unidad
// ("voto", "votos") se calcula con el número que se ve en ese instante, no con
// el valor final: si no, durante la cuenta se lee "0 voto" o "1 votos".
export function textoDelConteo(
  visto: number,
  numero: (n: number) => string,
  unidad?: (n: number) => string,
): string {
  return numero(visto) + (unidad ? unidad(visto) : "");
}
