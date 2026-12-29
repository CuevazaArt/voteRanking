// En qué idioma está escrito un comentario (docs/TRADUCCION.md). Antes se guardaba
// el de la página, y "Son muy sabrosas !" quedó como inglés: a quien lee en inglés
// no se le ofrecía traducirlo.
//
// Se mira aquí mismo, en el navegador: el texto no sale a ningún servicio ni cuesta
// nada. Reconoce la escritura (japonés, coreano) y las palabras más comunes de cada
// idioma del sitio. Si no está claro devuelve null y se guarda el de la página, como
// antes; una sola palabra nunca lo está. Sin React. Se prueba en idiomaDelTexto.test.ts.

import type { Idioma } from "./i18n/idiomas.ts";

// Palabras que casi cualquier frase lleva. Las que comparten dos idiomas ("es", "no",
// "die") van en los dos y valen la mitad en cada uno: por eso el inglés lleva también "man",
// "hat" o "son". El francés y el italiano no son
// del sitio: están para no confundirlos con el español o el portugués.
const COMUNES = {
  en: "the a an and or but not no is are was were be been it its it's i i'm im my me you your we our they their he she his her this that these those of to in on at for from with by as so if than then because just only very really too more most best better great good love like have has had do does did don't can can't will would should all always never ever everyone who what when where why how there here about out up one yes thanks wins win still think know than into over also nothing something else back when much many him them us off man die hat war sin son mag",
  es: "el la los las un una unos unas y e o u pero no ni es son soy eres somos fue era ser está están estoy estar hay de del al a en con por para sin sobre se me te le les lo nos mi mis tu tus su sus que qué como cómo cuando donde quien porque si sí más mas muy mucho mucha muchos muchas también tambien todo toda todos todas nada nadie siempre nunca ya aún solo sólo mejor mejores peor bien bueno buena gusta gustan encanta creo tiene tienen tengo hace esto esta este estos estas eso esa ese yo él ella ellos nosotros gracias hasta desde entre otro otra así aquí mejor viva puede",
  pt: "o a os as um uma uns umas e ou mas não nao nem é são sao sou somos foi era ser está estão estou estar há tem têm tenho de do da dos das no na nos nas em com por pelo pela para pra sem sobre se me te lhe eu ele ela eles elas você voce vocês nós meu minha meus minhas seu sua seus suas que como quando onde quem porque sim mais muito muita muitos muitas também tambem tudo todo toda todos todas nada ninguém sempre nunca já só melhor melhores pior bem bom boa gosto adoro acho isso isto esse essa este esta obrigado obrigada até entre outro outra assim aqui ao aos à às",
  de: "der die das den dem des ein eine einen einem einer und oder aber nicht kein keine ist sind war waren bin bist sein hat haben habe ich du er sie es wir ihr mich mir dich dir uns mein meine dein deine sein seine ihre zu zum zur in im am an auf aus bei mit nach von vom vor für fur über uber unter um als wie wenn weil dass daß so auch nur noch schon sehr mehr viel viele immer nie alle alles nichts besser beste bester besten gut guter gute liebe mag was wer wo warum hier da doch mal ja nein danke ganz einfach man kann wird werden",
  fr: "le la les un une des du de et ou mais ne pas non est sont c'est suis je tu il elle nous vous ils elles mon ma mes ton ta son sa ses que qui quoi comme pour par avec sans sur dans en au aux ce cette ces très tres plus trop tout tous toujours jamais j'aime j'adore meilleur meilleure bien bon merci parce être c'était oui fait",
  it: "il lo la gli le un una uno di del della dei delle da dal in nel nella con per su e o ma non è sono sei siamo era che chi come quando dove perché perche io tu lui lei noi voi loro mio mia tuo suo questo questa molto più piu tutto tutti sempre mai meglio migliore bene buono grazie anche solo ho ha hanno si ci mi ti",
} as const;
type Latino = keyof typeof COMUNES;
const LATINOS = Object.keys(COMUNES) as Latino[];

/** Cada palabra, con los idiomas que la usan. */
const DE_QUIEN = new Map<string, Set<Latino>>();
for (const l of LATINOS) for (const p of COMUNES[l].split(" ")) DE_QUIEN.set(p, (DE_QUIEN.get(p) ?? new Set()).add(l));

/** Letras y finales que delatan a un idioma aunque la frase no traiga palabras comunes. */
const SENAS: readonly [RegExp, Latino, number][] = [
  [/ñ/, "es", 1], [/ción$/, "es", 1], [/ciones$/, "es", 1], [/.{2}(ó|ísim[oa]s?)$/, "es", 0.75], [/^ll|[aeiou]ll[aeoó]/, "es", 0.5], [/[^qg]ue[^s]|ie[nrlt]/, "es", 0.4],
  [/[ãõ]/, "pt", 1], [/ç(ão|ões)$/, "pt", 0.5], [/[aeiou](lh|nh)[aeiou]/, "pt", 0.75], [/.{2}ou$|.ei(r[oa]s?)?$|[aeo]ss[aeo]/, "pt", 0.5],
  [/ß/, "de", 1], [/[äö]/, "de", 0.75], [/.{3}(ung|heit|keit|lich|isch)(e[nrs]?)?$/, "de", 0.75],
  [/^[cdjlnmst]'[a-zéèê]/, "fr", 1], [/[èêœ]/, "fr", 0.75],
  [/.{3}(zione|zioni|issim[oaie])$/, "it", 1],
  [/.{4}(ness|ingly|ful)$/, "en", 0.75],
];

/** Lo que hace falta para darlo por seguro: una palabra que solo sea suya, y ventaja sobre el segundo. */
const MINIMO = 1;
const VENTAJA = 0.75;

const cuenta = (texto: string, de: RegExp) => texto.match(de)?.length ?? 0;

/** El idioma del sitio en que está escrito un texto, o null si no está claro. */
export function detectarIdioma(texto: string): Idioma | null {
  // Un enlace, una mención o una etiqueta no dicen en qué idioma se habla.
  const limpio = texto.normalize("NFC").replace(/https?:\/\/\S+|www\.\S+|[@#][\p{L}\p{N}_]+/gu, " ").toLowerCase().replace(/’/g, "'");
  const letras = cuenta(limpio, /\p{L}/gu);
  if (!letras) return null;
  const kana = cuenta(limpio, /[\p{Script=Hiragana}\p{Script=Katakana}]/gu);
  const hangul = cuenta(limpio, /\p{Script=Hangul}/gu);
  const latinas = cuenta(limpio, /\p{Script=Latin}/gu);
  const ideogramas = cuenta(limpio, /\p{Script=Han}/gu);
  // Un nombre en letras latinas dentro de una frase en japonés o en coreano no la cambia de idioma.
  if (hangul && hangul >= kana && hangul * 2 >= latinas) return "ko";
  if (kana && (kana + ideogramas) * 2 >= latinas) return "ja";
  // Solo ideogramas puede ser chino, y las demás escrituras no son del sitio.
  if (latinas * 2 <= letras) return null;

  const palabras = limpio.match(/\p{L}+(?:'\p{L}+)*/gu) ?? [];
  // Una sola palabra puede ser un nombre o de varios idiomas a la vez.
  if (palabras.length < 2) return null;
  const puntos: Record<Latino, number> = { en: 0, es: 0, pt: 0, de: 0, fr: 0, it: 0 };
  if (/[¿¡]/.test(limpio)) puntos.es += 1;
  for (const palabra of palabras) {
    const suyos = DE_QUIEN.get(palabra);
    if (suyos) for (const l of suyos) puntos[l] += 1 / suyos.size;
    else for (const [sena, l, vale] of SENAS) if (sena.test(palabra)) puntos[l] += vale;
  }
  const [primero, segundo] = LATINOS.map((l) => [l, puntos[l]] as const).sort((a, b) => b[1] - a[1]);
  if (primero[1] < MINIMO || primero[1] - segundo[1] < VENTAJA) return null;
  return primero[0] === "fr" || primero[0] === "it" ? null : primero[0];
}

/** Con qué idioma se guarda: el que eligió quien escribe, el que se reconoce o el de la página. */
export const idiomaDelTexto = (texto: string, elegido: Idioma | undefined, pagina: Idioma): Idioma =>
  elegido ?? detectarIdioma(texto) ?? pagina;
