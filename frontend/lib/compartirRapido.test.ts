// Pruebas de compartir en un toque (docs/COMPARTIR.md).
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  abrirMenu, aLoMas, datosDelMenu, modoRapido, nombreDeImagen, PESO_MAXIMO, puedeConImagen, traerImagen,
} from "./compartirRapido.ts";
import { DICCIONARIOS, IDIOMAS } from "./i18n/index.ts";

const URL_ = "https://voteranking.example/en/vote/drinks/best/tea";
const TEXTO = "I back Tea. Who's with me?";
const png = (nombre = "a.png") => new File([new Uint8Array(8)], nombre, { type: "image/png" });
const error = (name: string) => Object.assign(new Error(name), { name });

/** Un navegador de mentira que apunta lo que le piden compartir. */
function navegador(opciones: { archivos?: boolean; fallas?: string[] } = {}) {
  const pedidos: ShareData[] = [];
  const fallas = [...(opciones.fallas ?? [])];
  return {
    pedidos,
    canShare: (d: ShareData) => !d.files || (opciones.archivos ?? true),
    share: async (d: ShareData) => {
      pedidos.push(d);
      const falla = fallas.shift();
      if (falla) throw error(falla);
    },
  };
}

test("con el dedo abre el menú del sistema; en la computadora copia el enlace", () => {
  assert.equal(modoRapido(navegador(), true), "menu");
  assert.equal(modoRapido(navegador(), false), "enlace");
  assert.equal(modoRapido({}, true), "enlace");
});

test("solo promete la imagen donde el navegador la acepta", () => {
  assert.equal(puedeConImagen(navegador()), true);
  assert.equal(puedeConImagen(navegador({ archivos: false })), false);
  assert.equal(puedeConImagen({ share: async () => undefined }), false);
  assert.equal(puedeConImagen({ share: async () => undefined, canShare: () => { throw error("TypeError"); } }), false);
});

test("el enlace de vuelta viaja siempre, con imagen y sin ella", () => {
  const con = datosDelMenu(TEXTO, URL_, png());
  assert.equal(con.files?.length, 1);
  assert.equal(con.text, `${TEXTO} ${URL_}?via=menu`);
  assert.equal(con.url, undefined); // si fuera aparte, varias aplicaciones lo perderían
  const sin = datosDelMenu(TEXTO, URL_, null);
  assert.deepEqual(sin, { title: "voteRanking", text: TEXTO, url: `${URL_}?via=menu` });
});

test("al compartir manda la imagen; si el navegador la rechaza, comparte sin ella", async () => {
  const bien = navegador();
  assert.equal(await abrirMenu(bien, TEXTO, URL_, png()), "hecho");
  assert.equal(bien.pedidos[0].files?.length, 1);

  const sinArchivos = navegador({ archivos: false });
  assert.equal(await abrirMenu(sinArchivos, TEXTO, URL_, png()), "hecho");
  assert.equal(sinArchivos.pedidos[0].files, undefined);

  const rechaza = navegador({ fallas: ["DataError"] });
  assert.equal(await abrirMenu(rechaza, TEXTO, URL_, png()), "hecho");
  assert.deepEqual(rechaza.pedidos.map((p) => Boolean(p.files)), [true, false]);
});

test("cerrar el menú no insiste, y un toque vencido pide otro", async () => {
  const cerrado = navegador({ fallas: ["AbortError"] });
  assert.equal(await abrirMenu(cerrado, TEXTO, URL_, png()), "cerrado");
  assert.equal(cerrado.pedidos.length, 1);
  assert.equal(await abrirMenu(navegador({ fallas: ["NotAllowedError"] }), TEXTO, URL_, png()), "repetir");
  assert.equal(await abrirMenu(navegador({ fallas: ["DataError", "DataError"] }), TEXTO, URL_, png()), "falla");
  assert.equal(await abrirMenu({}, TEXTO, URL_, null), "falla");
});

test("la imagen llega como PNG con nombre, o no llega", async () => {
  const responder = (cuerpo: BlobPart, tipo: string, status = 200) =>
    (async () => new Response(new Blob([cuerpo], { type: tipo }), { status, headers: { "Content-Type": tipo } })) as typeof fetch;
  const buena = await traerImagen("/x", "voteranking-tea.png", responder(new Uint8Array(20), "image/png"));
  assert.equal(buena?.name, "voteranking-tea.png");
  assert.equal(buena?.type, "image/png");
  assert.equal(await traerImagen("/x", "a.png", responder("No", "text/plain", 404)), null);
  assert.equal(await traerImagen("/x", "a.png", responder("<html>", "text/html")), null);
  assert.equal(await traerImagen("/x", "a.png", responder(new Uint8Array(0), "image/png")), null);
  assert.equal(await traerImagen("/x", "a.png", responder(new Uint8Array(PESO_MAXIMO + 1), "image/png")), null);
  assert.equal(await traerImagen("/x", "a.png", (async () => { throw error("TypeError"); }) as typeof fetch), null);
});

test("no se espera la imagen para siempre", async () => {
  assert.equal(await aLoMas(new Promise<string>(() => undefined), 10), null);
  assert.equal(await aLoMas(Promise.resolve("ya"), 1000), "ya");
});

test("el archivo lleva un nombre limpio", () => {
  assert.equal(nombreDeImagen("/vote/drinks/best/tea"), "voteranking-tea.png");
  assert.equal(nombreDeImagen("/r/planets/general?via=x"), "voteranking-general.png");
  assert.equal(nombreDeImagen("/r/planets/%E3%81%82"), "voteranking-e3-81-82.png");
  assert.equal(nombreDeImagen("/"), "voteranking.png");
});

for (const { codigo } of IDIOMAS) {
  const t = DICCIONARIOS[codigo];
  test(`${codigo}: los textos para compartir son cortos y nombran al favorito`, () => {
    const c = t.compartir;
    for (const texto of [t.voto.hoja.compartir("Saturno"), c.textoSubio("Saturno", 2)]) {
      assert.ok(texto.includes("Saturno"), texto);
      assert.ok(texto.length <= 80, texto);
    }
    assert.match(c.textoSubio("Saturno", 2), /2/);
    assert.ok(c.textoMapa.length <= 80);
    // El lector de pantalla oye lo que se ve en el botón de cada fila (WCAG 2.5.3).
    assert.ok(c.candidato("Saturno").toLowerCase().includes(c.boton.toLowerCase()), c.candidato("Saturno"));
    const botones = [c.boton, c.menu, c.menuImagen, c.masFormas, c.guardar, c.copiar];
    assert.equal(new Set(botones).size, botones.length);
  });
}
