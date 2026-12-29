import assert from "node:assert/strict";
import { test } from "node:test";
import { DICCIONARIOS } from "./index.ts";

// Una palabra, un solo significado (docs/GLOSARIO.md). Aquí se cuida que no
// vuelvan las palabras viejas a lo que lee un fan.

/** Cada texto con su clave. De una función se lee el código, sin lo que va dentro de ${…}. */
function porClave(o: unknown, clave = "", salida: Record<string, string> = {}) {
  if (typeof o === "string") salida[clave] = o;
  else if (typeof o === "function") salida[clave] = String(o).replace(/\$\{[^}]*\}/g, "…").replace(/^\([^)]*\)\s*=>/, "");
  else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) porClave(v, clave ? `${clave}.${k}` : k, salida);
  return salida;
}

// "Ranking" es el orden que sale de contar, o un nombre propio (Fan Ranking,
// The Grand Ranking). La pregunta que se vota es un tema.
const RANKING = /^(sitio|pie\.marcas|portada\.(inicio|granRanking|bienvenida|despedida)|topic\.(vistas|grafica|resumen|historia)|compartido|compartir\.imagen|foro\.(errores\.votes_hidden|compartir)|cuenta\.borrar|asistente\.motivos\.living_person|fans|historico\.vacio\.guarda|teatro\.verTema|cintaMapa\.verTema|todos\.noEsVoto|guia\.dudas|apoyo\.saber|escenasPrueba|voto\.hoja\.(recorrido\.tira\.ver|tarde|hecho\.pagado|estado\.(sinUsar|extra))|topic\.empujones|voto\.mesa\.reglas|guia\.voto\.pagado|agentes\.(puede\.lista|asistente\.antes)|permanencia\.misVotos\.jurado\.premio|cinta\.voto\.costo|alpha\.probar|historico\.enCurso|todos\.unaVez)/;
/** Aquí la galaxia es la gente. */
const LA_GENTE = /^(permanencia\.conversacion\.entrada|misiones\.ramas\.community)$/;

const VIEJAS: Record<string, { topic: RegExp; postular: RegExp; comunidad: RegExp }> = {
  en: { topic: /\brankings?\b/i, postular: /\bnomin/i, comunidad: /\bcommunit/i },
  es: { topic: /\brankings?\b/i, postular: /postulaci/i, comunidad: /\bcomunidad/i },
  pt: { topic: /\brankings?\b/i, postular: /\bindica(ção|ções|do|dos|r)\b/i, comunidad: /\bcomunidade/i },
  de: { topic: /rankings?\b/i, postular: /nomin/i, comunidad: /\bcommunit?y/i },
  ja: { topic: /ランキング/, postular: /ノミネート|推薦/, comunidad: /コミュニティ/ },
  ko: { topic: /랭킹/, postular: /후보 추천/, comunidad: /커뮤니티/ },
};

for (const [codigo, viejas] of Object.entries(VIEJAS)) {
  const textos = Object.entries(porClave(DICCIONARIOS[codigo]))
    .map(([clave, texto]) => [clave, texto.replaceAll("voteRanking", "").replace(/\{topics?(?=[:}])/g, "{")] as const);

  test(`${codigo}: "ranking" es el orden que resulta, no la pregunta que se vota`, () => {
    assert.deepEqual(textos.filter(([clave, texto]) => viejas.topic.test(texto) && !RANKING.test(clave)), []);
  });

  test(`${codigo}: lo propuesto se llama siempre igual`, () => {
    assert.deepEqual(textos.filter(([, texto]) => viejas.postular.test(texto)), []);
  });

  test(`${codigo}: la comunidad es solo la gente`, () => {
    assert.deepEqual(textos.filter(([clave, texto]) => viejas.comunidad.test(texto) && !LA_GENTE.test(clave)), []);
  });
}

test("el tema principal de una familia no se confunde con el Gran Ranking", () => {
  const { en, es } = DICCIONARIOS;
  assert.deepEqual([en.topic.main, es.topic.main], ["Main", "Principal"]);
  for (const t of Object.values(DICCIONARIOS)) assert.ok(!t.portada.granRanking.tituloDeRespaldo.includes(t.topic.main));
});

test("nunca se dice level ni nominee para un candidato", () => {
  for (const [clave, texto] of Object.entries(porClave(DICCIONARIOS.en))) {
    if (!clave.startsWith("dibujos.")) assert.doesNotMatch(texto, /\blevels?\b|\bnominee|\boverall\b/i, clave);
  }
});
