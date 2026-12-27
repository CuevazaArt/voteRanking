// Pruebas de las letras de las imágenes para compartir (docs/COMPARTIR.md).
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cargarLetras, dibujoComoDatos, FAMILIA_COREANA, FAMILIA_DE_TITULOS, FAMILIA_JAPONESA,
  letrasUnicas, pedidos, urlDeHoja, urlDeLetra,
} from "./letrasDeImagen.ts";

const HOJA = `@font-face {
  font-family: 'Bricolage Grotesque';
  font-weight: 800;
  src: url(https://fonts.gstatic.com/l/font?kit=abc&skey=1&v=v10) format('truetype');
}`;

test("cada letra va una sola vez y sin espacios", () => {
  assert.equal(letrasUnicas("hola  hola"), "0123456789ahlo");
  assert.equal(letrasUnicas("日本 日本"), ["日", "本"].sort().reduce((s, l) => s + l, "0123456789"));
  assert.equal(letrasUnicas("1 voto"), letrasUnicas("20 voto"), "un voto más no cambia lo que se pide");
});

test("la dirección pide la familia, el peso y solo esas letras", () => {
  assert.equal(
    urlDeHoja("Noto Sans JP", 800, "あ&"),
    "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@800&text=%E3%81%82%26",
  );
});

test("de la hoja sale el archivo TrueType, y nada que no venga de fonts.gstatic.com", () => {
  assert.equal(urlDeLetra(HOJA), "https://fonts.gstatic.com/l/font?kit=abc&skey=1&v=v10");
  assert.equal(urlDeLetra(HOJA.replace("truetype", "woff2")), null);
  assert.equal(urlDeLetra(HOJA.replace("fonts.gstatic.com", "otro.example")), null);
  assert.equal(urlDeLetra(""), null);
});

test("el japonés y el coreano suman su letra solo cuando hacen falta", () => {
  const latin = pedidos([{ texto: "Best planet?", peso: 800 }, { texto: "Vote", peso: 500 }]);
  assert.deepEqual(latin.map((p) => [p.familia, p.peso]), [[FAMILIA_DE_TITULOS, 800], [FAMILIA_DE_TITULOS, 500]]);
  const mezcla = pedidos([{ texto: "一番の惑星は？", peso: 800 }, { texto: "투표하세요", peso: 500 }]);
  assert.deepEqual(mezcla.map((p) => [p.familia, p.peso]), [
    [FAMILIA_DE_TITULOS, 800], [FAMILIA_JAPONESA, 800], [FAMILIA_DE_TITULOS, 500], [FAMILIA_COREANA, 500],
  ]);
  assert.deepEqual(pedidos([{ texto: "  ", peso: 800 }]), []);
});

function falsoFetch(respuestas: Record<string, Response | Error>) {
  const pedidas: string[] = [];
  const traer = async (url: string) => {
    pedidas.push(url);
    const clave = Object.keys(respuestas).find((k) => url.includes(k));
    const r = clave ? respuestas[clave] : new Response("no", { status: 404 });
    if (r instanceof Error) throw r;
    return r.clone();
  };
  return { traer, pedidas };
}

test("las letras que llegan se entregan con su nombre y su peso", async () => {
  const { traer } = falsoFetch({
    "fonts.googleapis.com": new Response(HOJA),
    "fonts.gstatic.com": new Response(new Uint8Array([0, 1, 0, 0])),
  });
  const letras = await cargarLetras([{ texto: "Hola", peso: 800 }], traer);
  assert.equal(letras?.length, 1);
  assert.equal(letras![0].name, FAMILIA_DE_TITULOS);
  assert.equal(letras![0].weight, 800);
  assert.equal(letras![0].data.byteLength, 4);
});

// `undefined` y no []: con una lista vacía next/og no dibuja nada (compilado/imagenes.test.ts lo prueba de verdad).
test("si Google falla o no responde, la imagen sale igual, sin esas letras", async () => {
  assert.deepEqual(await cargarLetras([{ texto: "Hola", peso: 800 }], falsoFetch({}).traer), undefined);
  assert.deepEqual(
    await cargarLetras([{ texto: "Hola", peso: 800 }], falsoFetch({ "fonts.googleapis.com": new Error("sin red") }).traer),
    undefined,
  );
  assert.deepEqual(
    await cargarLetras([{ texto: "Hola", peso: 800 }], falsoFetch({ "fonts.googleapis.com": new Response("sin letra") }).traer),
    undefined,
  );
});

test("un dibujo propio entra como SVG en base64; lo que no es SVG se queda fuera", async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"/>';
  const ok = await dibujoComoDatos(new URL("https://x.example/candidates/earth.svg"), falsoFetch({ earth: new Response(svg) }).traer);
  assert.equal(ok, `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`);
  assert.equal(await dibujoComoDatos(new URL("https://x.example/a.svg"), falsoFetch({ "a.svg": new Response("<html>") }).traer), null);
  assert.equal(await dibujoComoDatos(new URL("https://x.example/a.svg"), falsoFetch({}).traer), null);
  assert.equal(await dibujoComoDatos(new URL("https://x.example/a.svg"), falsoFetch({ "a.svg": new Error("x") }).traer), null);
});

test("si Google acepta y se queda callado, la imagen no lo espera más de dos segundos", async () => {
  const callado = (_: string, init?: RequestInit) => new Promise<Response>((_listo, falla) => {
    init?.signal?.addEventListener("abort", () => falla(new Error("tarda")));
  });
  const inicio = Date.now();
  const despierto = setInterval(() => {}, 100); // el tope no mantiene viva la prueba
  assert.deepEqual(await cargarLetras([{ texto: "Hola", peso: 800 }, { texto: "voto", peso: 500 }], callado), undefined);
  clearInterval(despierto);
  assert.ok(Date.now() - inicio < 2_000);
});
