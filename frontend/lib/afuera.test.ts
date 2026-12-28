// Los enlaces que salen del sitio (docs/ACCESIBILIDAD.md, "Links that leave the site").
// Decisión del 28 de diciembre de 2026: todo enlace a otro sitio abre en otra pestaña, lo
// avisa y no dice de dónde viene la persona; los internos no cambian, y el viaje a Xaman
// y su vuelta no son enlaces de estos.
//
// Tres partes: la lógica pura, el enlace ya dibujado en los seis idiomas, y una guardia
// que lee el código (no lo ejecuta) para que nadie escriba un enlace a otro sitio a mano.
import "./pruebas/enlazar.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { REL_DE_AFUERA, relDeAfuera, saleDelSitio } from "./afuera.ts";
import { DICCIONARIOS, IDIOMAS } from "./i18n/index.ts";

const RAIZ = new URL("..", import.meta.url).pathname;
const leer = (ruta: string) => readFileSync(join(RAIZ, ruta), "utf8");

test("el rel de un enlace a otro sitio: lo de siempre y lo que ya traía, sin repetir", () => {
  assert.equal(REL_DE_AFUERA, "noopener noreferrer");
  assert.equal(relDeAfuera(), "noopener noreferrer");
  assert.equal(relDeAfuera(""), "noopener noreferrer");
  // Un enlace que escribió la gente conserva lo suyo.
  assert.equal(relDeAfuera("ugc nofollow"), "noopener noreferrer ugc nofollow");
  assert.equal(relDeAfuera("nofollow  noopener\nUGC"), "noopener noreferrer nofollow ugc");
});

test("sale del sitio lo que empieza con http://, https:// o //", () => {
  for (const fuera of ["https://xrpl.org", "http://example.org/a", "//example.org", " HTTPS://XAMAN.APP "]) assert.ok(saleDelSitio(fuera), fuera);
  for (const dentro of ["/en/help", "#comments", "/llms.txt", "mailto:a@example.org", "?view=alltime", "", "topic/httpsomething"]) {
    assert.ok(!saleDelSitio(dentro), dentro);
  }
});

const { createElement: h } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const { default: EnlaceAfuera } = await import("../components/EnlaceAfuera.tsx");
const { ProveedorDeTextos } = await import("../components/Idioma.tsx");

for (const { codigo } of IDIOMAS) {
  const t = DICCIONARIOS[codigo];
  const aviso = t.compartir.nuevaPestana;
  const pintar = (props: object, hijos = "XRP Ledger") => renderToStaticMarkup(
    h(ProveedorDeTextos, { idioma: codigo, t, children: h(EnlaceAfuera, { href: "https://xrpl.org", ...props } as never, hijos) }));

  test(`${codigo}: abre en otra pestaña, no dice de dónde viene y lo avisa en su nombre`, () => {
    assert.ok(aviso.trim().length > 0);
    assert.equal(
      pintar({}),
      `<a href="https://xrpl.org" target="_blank" rel="noopener noreferrer" class="va-afuera">XRP Ledger<span class="sr-only"> (${aviso})</span></a>`,
    );
  });

  test(`${codigo}: el que parece botón conserva su aspecto, y el que trae su nombre lo lleva con el aviso`, () => {
    // Sin flecha: ni una clase de más.
    assert.equal(
      pintar({ sinFlecha: true, className: "button-link" }),
      `<a href="https://xrpl.org" target="_blank" rel="noopener noreferrer" class="button-link">XRP Ledger<span class="sr-only"> (${aviso})</span></a>`,
    );
    // Con aria-label, el nombre sale de ahí: el aviso va ahí y no se repite dentro.
    assert.equal(
      pintar({ sinFlecha: true, className: "red", "aria-label": "Share on X", "data-red": "x" }, "X"),
      `<a data-red="x" href="https://xrpl.org" target="_blank" rel="noopener noreferrer" class="red" aria-label="Share on X (${aviso})">X</a>`,
    );
  });
}

test("nadie le quita la otra pestaña ni el rel, y lo que escribió la gente conserva el suyo", () => {
  const t = DICCIONARIOS.en;
  const pintar = (props: object) => renderToStaticMarkup(
    h(ProveedorDeTextos, { idioma: "en", t, children: h(EnlaceAfuera, { href: "https://example.org", ...props } as never, "x") }));
  assert.match(pintar({ rel: "ugc nofollow" }), / target="_blank" rel="noopener noreferrer ugc nofollow" /);
  // Aunque llegue otro destino por descuido, manda el del componente.
  const colado = pintar({ target: "_self" });
  assert.match(colado, / target="_blank"/);
  assert.doesNotMatch(colado, /_self/);
  // La flecha se pinta desde los estilos, del color del enlace: no añade texto que se lea.
  assert.match(leer("app/globals.css"), /\.va-afuera::after \{\s*content: "";[^}]*background: currentColor;/);
});

// ---------------------------------------------------------------------------
// La guardia: lee el código de las páginas y los componentes.

/** Todos los .tsx de una carpeta, con subcarpetas. */
function archivos(carpeta: string): string[] {
  return readdirSync(join(RAIZ, carpeta), { withFileTypes: true }).flatMap((e) => {
    const ruta = `${carpeta}/${e.name}`;
    return e.isDirectory() ? archivos(ruta) : e.name.endsWith(".tsx") ? [ruta] : [];
  });
}
const CODIGO = [...archivos("app"), ...archivos("components")];
const EL_UNICO = "components/EnlaceAfuera.tsx";
/** El código sin sus comentarios, para no leer un enlace que solo está explicado. */
const sinComentarios = (fuente: string) => fuente.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** Hasta dónde llega lo que abre en `desde`: una llave con todo lo que lleva dentro, o una etiqueta hasta su `>`. */
function hastaCerrar(fuente: string, desde: number, cierra: "}" | ">"): number {
  let llaves = 0;
  let comilla = "";
  for (let i = desde; i < fuente.length; i += 1) {
    const c = fuente[i];
    if (comilla) { if (c === comilla && fuente[i - 1] !== "\\") comilla = ""; continue; }
    if (c === '"' || c === "'" || c === "`") comilla = c;
    else if (c === "{") llaves += 1;
    else if (c === "}") { llaves -= 1; if (cierra === "}" && llaves === 0) return i; }
    else if (c === ">" && cierra === ">" && llaves === 0 && fuente[i - 1] !== "=") return i;
  }
  throw new Error("no cierra");
}

type Etiqueta = { entera: string; href: string };
/** Las etiquetas que abren con ese nombre, y lo que llevan escrito en `href`. */
function etiquetas(fuente: string, nombre: string): Etiqueta[] {
  return [...sinComentarios(fuente).matchAll(new RegExp(`<${nombre}(?=[\\s>])`, "g"))].map((m) => {
    const codigo = m.input;
    const entera = codigo.slice(m.index, hastaCerrar(codigo, m.index, ">") + 1);
    const en = entera.search(/\bhref=/);
    if (en < 0) return { entera, href: "" };
    const valor = en + "href=".length;
    const href = entera[valor] === "{"
      ? entera.slice(valor, hastaCerrar(entera, valor, "}") + 1)
      : entera.slice(valor, entera.indexOf('"', valor + 1) + 1);
    return { entera, href };
  });
}

const XAMAN = "abre Xaman o su pedido de firma: es el viaje a Xaman, no un enlace a otro sitio, y queda como está (docs/FIRMA_EN_XAMAN.md)";
const SORTEO = "el sorteo no se toca en este cambio: ya abre en otra pestaña y con su rel; le falta el aviso, y está anotado como pendiente";
const INTERNO = "es del propio sitio";

// Los únicos <a> que quedan escritos a mano fuera de EnlaceAfuera, con su razón. Los de la
// misma página (href="#…") y los que descargan una imagen propia (download) no hace falta
// anotarlos. Quien añada uno nuevo decide: `Enlace` si es interno, `EnlaceAfuera` si sale
// del sitio; aquí solo entra lo que no es ninguno de los dos.
const A_MANO: Record<string, { href: string; veces?: number; porque: string }[]> = {
  // El viaje a Xaman: el botón "Abrir Xaman" de cada firma. No se toca.
  "components/EsperaDeXaman.tsx": [{ href: "{prompt.link}", porque: XAMAN }],
  "components/ForumSession.tsx": [{ href: "{prompt.link}", porque: XAMAN }],
  "components/SupportPanel.tsx": [{ href: "{prompt.link}", porque: XAMAN }],
  "components/TopicCycle.tsx": [{ href: "{prompt.link}", porque: XAMAN }],
  "components/VoteSheet.tsx": [{ href: "{prompt.link}", porque: XAMAN }],
  "components/Sorteo.tsx": [
    { href: "{prompt.link}", porque: XAMAN },
    { href: "{entrada}", porque: SORTEO },
    { href: "{enlace}", porque: SORTEO },
  ],
  "components/SorteoDetalle.tsx": [{ href: "{cuenta}", porque: SORTEO }, { href: "{entrada}", porque: SORTEO }],
  // Internos que no pasan por `Enlace`.
  "components/ComoSeEscribio.tsx": [{ href: "{ruta(AGENTES)}", porque: `${INTERNO}, y abre en otra pestaña a propósito: el campo no guarda lo escrito al salir` }],
  "components/Bienvenida.tsx": [{ href: "{destino}", porque: `${INTERNO}: funciona antes de que cargue el programa de la página` }],
  "app/[lang]/agents/page.tsx": [{ href: "{ARCHIVO_DEL_MANUAL}", porque: `${INTERNO}: un archivo, no una página con idioma` }],
  // Correo: abre el programa de correo, no otra página.
  "components/ContactInbox.tsx": [{ href: "{enlaceDeRespuesta(m)}", veces: 2, porque: "es mailto:" }],
};

test("ningún enlace a otro sitio se escribe a mano: todos pasan por EnlaceAfuera", () => {
  const vistos = new Set<string>();
  for (const ruta of CODIGO) {
    if (ruta === EL_UNICO) continue;
    const aMano = etiquetas(leer(ruta), "a")
      .filter((e) => !/^("#|\{`#)/.test(e.href) && !/\sdownload[=\s>]/.test(e.entera));
    const permitidos = (A_MANO[ruta] ?? []).flatMap((p) => Array<string>(p.veces ?? 1).fill(p.href));
    assert.deepEqual(
      aMano.map((e) => e.href).sort(), permitidos.sort(),
      `${ruta}: un <a> escrito a mano. Si sale del sitio va con EnlaceAfuera; si es interno, con Enlace`,
    );
    if (aMano.length) vistos.add(ruta);
    for (const e of aMano) {
      // Una dirección escrita entera hacia otro sitio nunca va a mano, ni en un archivo anotado.
      assert.doesNotMatch(e.href, /^[{"'`\s]*(https?:)?\/\//i, `${ruta}: ${e.href}`);
      // Los del sorteo ya abren en otra pestaña y con su rel: que no lo pierdan mientras esperan.
      if (A_MANO[ruta].find((p) => p.href === e.href)?.porque === SORTEO) {
        assert.match(e.entera, / target="_blank" rel="noopener noreferrer"/, `${ruta}: ${e.href}`);
      }
    }
  }
  // La lista no guarda archivos que ya no tienen nada a mano.
  assert.deepEqual([...vistos].sort(), Object.keys(A_MANO).sort());
});

test("una dirección de otro sitio escrita en el código solo va en EnlaceAfuera, y EnlaceAfuera no lleva internas", () => {
  for (const ruta of CODIGO) {
    const fuente = sinComentarios(leer(ruta));
    for (const m of fuente.matchAll(/\bhref=\{?\s*["'`]\s*(?:https?:)?\/\//gi)) {
      const etiqueta = fuente.slice(0, m.index).match(/<([A-Za-z][\w.]*)[^<]*$/)?.[1];
      assert.equal(etiqueta, "EnlaceAfuera", `${ruta}: ${fuente.slice(m.index, m.index + 60)}`);
    }
    for (const e of etiquetas(leer(ruta), "EnlaceAfuera")) {
      assert.notEqual(e.href, "", `${ruta}: un EnlaceAfuera sin href`);
      assert.doesNotMatch(e.href, /^[{"'`\s]*[/#?](?!\/)/, `${ruta}: ${e.href} es interno: va con Enlace`);
      // La otra pestaña y el rel los pone el componente: nadie los escribe por su cuenta.
      assert.doesNotMatch(e.entera, /\starget=/, `${ruta}: ${e.href}`);
    }
    // Enlace y Link son para lo interno.
    for (const interno of ["Enlace", "Link"]) {
      for (const e of etiquetas(leer(ruta), interno)) {
        assert.doesNotMatch(e.href, /^[{"'`\s]*(https?:)?\/\//i, `${ruta}: ${e.href} sale del sitio: va con EnlaceAfuera`);
      }
    }
    // Abrir otra página desde el programa se saltaría el aviso. Xaman lo hace en lib/wallets, que no es esto.
    assert.doesNotMatch(fuente, /\bwindow\.open\(/, `${ruta} abre una ventana por su cuenta`);
  }
  // La otra pestaña y el rel se escriben una sola vez, en el componente.
  const unico = leer(EL_UNICO);
  assert.match(unico, /target="_blank"/);
  assert.match(unico, /rel=\{relDeAfuera\(rel\)\}/);
});
