import assert from "node:assert/strict";
import { test } from "node:test";
import { CODIGOS } from "./idiomas.ts";
import { textos } from "./index.ts";

// Una sola regla para la semana que cuenta (decisión del 28 de diciembre de 2026): decir
// "Sigo con…" cuenta en el ranking de fans igual que en las misiones. Antes la regla de
// Constancia decía "votas o escribes", y las misiones contaban además el toque: dos
// pantallas con dos reglas. Los puntos los calcula el lector con una sola cuenta
// (indexer/.../follows.py, `active`); aquí se cuida que las dos pantallas la digan igual.

// Cómo nombra cada idioma las cuatro cosas que hacen contar una semana.
const COSAS: Record<string, Record<"votar" | "seguir" | "mover" | "escribir", RegExp>> = {
  en: { votar: /\bvoted?\b/, seguir: /you're staying/, mover: /moved? your vote/, escribir: /\bwr[io]te\b/ },
  es: { votar: /\bvota/, seguir: /que sigues/, mover: /(mueves|moviste) tu voto/, escribir: /escrib/ },
  pt: { votar: /\bvot(a|ou)\b/, seguir: /que continua/, mover: /mud(a|ou) seu voto/, escribir: /escrev/ },
  de: { votar: /abstimmst|abgestimmt/, seguir: /dass du (dabei|bei deinem Favoriten) bleibst/, mover: /deine Stimme (änderst|geändert)/, escribir: /schreibst|geschrieben/ },
  ja: { votar: /投票する/, seguir: /「変わらず応援」と伝える/, mover: /票を移す/, escribir: /書き(こ|込)む/ },
  ko: { votar: /투표하거나/, seguir: /계속 응원한다고 하거나/, mover: /표를 옮기거나/, escribir: /글을 (쓰|쓴)/ },
};

test("el ranking de fans y las misiones nombran las mismas cuatro cosas, en cada idioma", () => {
  for (const codigo of CODIGOS) {
    const t = textos(codigo);
    const cosas = COSAS[codigo];
    assert.ok(cosas, `${codigo}: falta decir cómo nombra las cuatro cosas`);
    for (const [donde, texto] of [
      ["el ranking de fans", t.fans.reglas.steady],
      ["las misiones", t.misiones.reglas.seguir(3)],
    ] as const) {
      for (const [cosa, forma] of Object.entries(cosas)) assert.match(texto, forma, `${codigo}, ${donde}: ${cosa}`);
    }
  }
});

test("en inglés, la regla de Steady cuenta también decir que sigues con tu favorito", () => {
  const t = textos("en");
  assert.equal(
    t.fans.reglas.steady,
    "One point for every week you vote, say you're staying with your favorite, move your vote, or write in the Jury Room. "
    + "Missing a week takes nothing away.",
  );
  assert.equal(
    t.misiones.reglas.seguir(3),
    "A week counts for a topic if you voted there, said you're staying, moved your vote, or wrote. "
    + "Up to 3 topics count each week, so voting in more doesn't get you ahead.",
  );
});
