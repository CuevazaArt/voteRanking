// En qué idioma está un comentario: frases como las que escriben los fans.
import { test } from "node:test";
import assert from "node:assert/strict";
import { detectarIdioma, idiomaDelTexto } from "./idiomaDelTexto.ts";
import { ES } from "./i18n/es.ts";
import { EN } from "./i18n/en.ts";
import { PT } from "./i18n/pt.ts";
import { DE } from "./i18n/de.ts";
import { JA } from "./i18n/ja.ts";
import { KO } from "./i18n/ko.ts";

const FRASES: Record<string, string[]> = {
  es: ["Son muy sabrosas !", "La mejor prueba, la de trabajo*", "Es dulce, muy dulce", "Porque nunca llegó tarde.", "¡Viva Saturno!", "me encanta",
    "El dragón volvió de la muerte, eso cuenta doble", "el pulpo es mas listo que yo", "Tiene anillos y los demás no", "Sin duda, el tiramisú"],
  en: ["It s great!", "my home! :D", "Merlin taught a king. Nobody tops that!", "I just like the hats.", "Still Merlin.", "The original. Everyone else is a remix.",
    "best fruit ever", "it's the only one with rings", "Pizza is life", "Don Quijote de la Mancha is the best book"],
  pt: ["São muito fáceis de descascar!", "É doce, muito doce", "o melhor de todos", "eu adoro banana", "Porque nunca chegou atrasado, não é?", "nao tem igual", "A minha casa!"],
  de: ["Das ist die beste Frucht", "Es ist süß, sehr süß", "Ich liebe Bananen", "Weil er nie zu spät kam.", "Mein Zuhause!", "Einfach schön"],
  ja: ["とても甘いです", "マーリンが最高！", "Axolotlが一番好き", "土星の輪がきれい"],
  ko: ["정말 달콤해요", "멀린이 최고!", "Merlin이 제일 좋아요"],
};

test("reconoce los seis idiomas del sitio en frases de fans", () => {
  for (const [idioma, frases] of Object.entries(FRASES)) {
    for (const f of frases) assert.equal(detectarIdioma(f), idioma, f);
  }
});

test("cuando no está claro no adivina", () => {
  for (const f of ["", "   ", "Pulposo", "Banana", "😍😍😍", "10/10", "https://voteranking.app/es/topic/best-fruit", "@la_mejor #todos", "jajaja", "no", "最高",
    "Merlin", "ok", "gracias", "Danke!", "¡Genial!", "Die hard", "Hat trick", "Top man", "Пока лучший", "الأفضل"]) assert.equal(detectarIdioma(f), null, f);
  // Los que no son del sitio tampoco se hacen pasar por uno parecido.
  for (const f of ["C'est le meilleur de tous", "Je l'adore, il est très bon", "È il migliore di tutti", "Mi piace molto perché è dolce"]) assert.equal(detectarIdioma(f), null, f);
});

test("sin seguridad queda el de la página, y lo que elige quien escribe manda", () => {
  assert.equal(idiomaDelTexto("Son muy sabrosas !", undefined, "en"), "es");
  assert.equal(idiomaDelTexto("Pulposo", undefined, "en"), "en");
  assert.equal(idiomaDelTexto("Pulposo", undefined, "de"), "de");
  assert.equal(idiomaDelTexto("Pulposo", "es", "en"), "es");
  assert.equal(idiomaDelTexto("Son muy sabrosas !", "pt", "en"), "pt");
});

test("con los textos del propio sitio casi nunca se equivoca", () => {
  const textos = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(textos) : []);
  for (const [idioma, dic] of Object.entries({ es: ES, en: EN, pt: PT, de: DE, ja: JA, ko: KO })) {
    const frases = textos(dic).filter((f) => !f.includes("{") && (idioma === "ja" || idioma === "ko" ? (f.match(/[^\x00-\x7f]/g)?.length ?? 0) >= 8 : f.length >= 25));
    assert.ok(frases.length > 300, `${idioma}: ${frases.length}`);
    const dicho = frases.map((f) => [detectarIdioma(f), f] as const);
    const mal = dicho.filter(([d]) => d && d !== idioma);
    const sinSaber = dicho.filter(([d]) => !d);
    assert.ok(mal.length / frases.length < 0.002, `${idioma}: ${mal.length} de ${frases.length} mal: ${mal.slice(0, 5).map(String).join(" | ")}`);
    assert.ok(sinSaber.length / frases.length < 0.15, `${idioma}: ${sinSaber.length} de ${frases.length} sin saber`);
  }
});
