import { test } from "node:test";
import assert from "node:assert/strict";
import { APERTURA, conviene, crearApertura, crearPrecargas, formaDe } from "./abrir.ts";

test("la silueta sale solo si se cambia de página, y un tema tiene la suya", () => {
  assert.equal(formaDe("/es", "/es/topic/best-fruit"), "tema");
  assert.equal(formaDe("/es/topic/best-fruit", "/es/topic/best-sport?view=alltime"), "tema");
  assert.equal(formaDe("/es/topic/best-fruit", "/es"), "pagina");
  assert.equal(formaDe("/es/topic/best-fruit", "/es/#topics"), "pagina");
  assert.equal(formaDe("/es/topic/best-fruit", "/es/topic/best-fruit/image"), "pagina");
});

test("otra vista, otra temporada o un ancla no tapan lo que ya se ve", () => {
  for (const destino of ["/es/topic/best-fruit?view=alltime", "/es/topic/best-fruit?season=1", "/es/topic/best-fruit#ciclo", "/es/topic/best-fruit/", "#votar", "https://otro.example/es"]) {
    assert.equal(formaDe("/es/topic/best-fruit", destino), null, destino);
  }
  assert.equal(formaDe("/es", "/es/#tendencias"), null);
});

test("si se toca otro enlace, manda el último, y el primero no lo apaga al terminar", () => {
  const a = crearApertura();
  let avisos = 0;
  const dejar = a.suscribe(() => { avisos++; });
  const uno = a.empieza("/es/topic/uno");
  const dos = a.empieza("/es/topic/dos");
  uno();
  assert.equal(a.lee(), "/es/topic/dos");
  dos();
  assert.equal(a.lee(), null);
  assert.equal(avisos, 3);
  dejar();
  a.empieza("/es");
  assert.equal(avisos, 3);
});

test("una copia de hace rato se vuelve a pedir al llegar, y una sola vez", () => {
  let t = 1_000;
  const p = crearPrecargas(() => t);
  assert.equal(p.vieja("/es/topic/uno"), false, "no se había pedido");
  p.anota("/es/topic/uno");
  t += APERTURA.fresca;
  assert.equal(p.vieja("/es/topic/uno"), false, "todavía es de ahora");
  p.anota("/es/topic/dos");
  t += 5_000;
  p.anota("/es/topic/dos"); // repasarla no la rejuvenece
  t += APERTURA.fresca;
  assert.equal(p.vieja("/es/topic/dos"), true);
  assert.equal(p.vieja("/es/topic/dos"), false);
});

test("con ahorro de datos o red muy lenta no se adelanta nada", () => {
  assert.equal(conviene(undefined), true);
  assert.equal(conviene({ effectiveType: "4g" }), true);
  assert.equal(conviene({ effectiveType: "3g" }), true);
  assert.equal(conviene({ effectiveType: "slow-2g" }), false);
  assert.equal(conviene({ saveData: true, effectiveType: "4g" }), false);
});
