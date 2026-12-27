// Cómo dice alguien que escribió su mensaje (docs/AGENTES.md): con sus propias
// palabras o con ayuda de una IA. Lo declara quien escribe, si quiere; nadie lo
// comprueba y ninguna de las dos cosas cambia votos, puntos ni lugares. Son un
// solo valor, así que un mensaje no puede llevar las dos.

export const ESCRITURAS = ["own_words", "ai_assisted"] as const;
export type Escritura = (typeof ESCRITURAS)[number];

export const esEscritura = (x: unknown): x is Escritura => ESCRITURAS.includes(x as Escritura);
