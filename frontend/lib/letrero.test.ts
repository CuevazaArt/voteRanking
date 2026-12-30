// El letrero del sonido sale en las dos primeras visitas, y nunca a quien ya
// eligió cómo quiere el sonido (docs/SONIDO_Y_ANIMACION.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ponerAudio } from "./pruebas/audio.ts";

const p = ponerAudio();
const deLaVisita = new Map<string, string>();
Object.assign(globalThis, { sessionStorage: { getItem: (k: string) => deLaVisita.get(k) ?? null, setItem: (k: string, v: string) => deLaVisita.set(k, v) } });
const { tocaLetrero, vioElLetrero } = await import("./letrero.ts");
const s = await import("./sound.ts");
const otraVisita = () => deLaVisita.clear();
const deNuevo = () => { p.guardado.clear(); otraVisita(); };

test("sale en dos visitas, una vez en cada una, y ya no", () => {
  for (let visita = 1; visita <= 2; visita++) {
    assert.ok(tocaLetrero(), `visita ${visita}`);
    vioElLetrero();
    vioElLetrero(); // verlo otra vez en la misma visita no gasta la que sigue
    assert.ok(!tocaLetrero(), "volver a la portada no lo repite");
    otraVisita();
  }
  assert.ok(!tocaLetrero());
});

test("a quien no lo alcanzó a ver le sigue tocando", () => {
  deNuevo();
  for (let i = 0; i < 5; i++) { assert.ok(tocaLetrero()); otraVisita(); }
});

test("quien ya eligió, encender, apagar o bajarle, no lo ve", () => {
  for (const elige of [() => s.setSoundEnabled(true), () => s.setSoundEnabled(false), () => s.setLowVolume(true), () => s.setLowVolume(false)]) {
    deNuevo();
    assert.ok(tocaLetrero());
    elige();
    assert.ok(!tocaLetrero());
  }
});
