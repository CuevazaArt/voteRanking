// El manual del asistente invitado (docs/AGENTES.md, sección 8): a qué invitar a su persona, cómo
// explicarle el ledger y la wallet, y cómo se cuidan las reglas. Lo dicen igual la página /agents
// y el archivo de texto /llms.txt, que se escribe aquí con los mismos textos del diccionario.
// Lógica pura, con prueba (manual.test.ts).
import { escribirDia } from "./fechas.ts";
import type { Textos } from "./i18n/es.ts";
import { partes } from "./i18n/rico.ts";
import { RUTAS_LEGALES } from "./legales/index.ts";
import { AGENTES, GRAN_CINTA, MISIONES, rutaDelTema, SALA, TROVE } from "./rutas.ts";

/** El archivo de texto para asistentes, en la raíz del sitio y sin idioma delante. */
export const ARCHIVO_DEL_MANUAL = "/llms.txt";

/**
 * El día de la versión vigente de las reglas de cada página (docs/AGENTES.md, sección 9).
 * Quien cambia una regla cambia también su fecha.
 */
export const VERSION_DE_LAS_REGLAS = { agentes: "2026-12-28", liga: "2026-12-28" } as const;

type Parada = { clave: keyof Textos["manual"]["invitar"]["que"]; ruta: string; nombre: (t: Textos) => string };

/**
 * Las paradas del recorrido, en orden. El nombre de cada una es el del menú del sitio, así no se
 * aparta de él. Solo van páginas que están abiertas para todos: nada de lo que hoy está apagado.
 */
export const RECORRIDO: readonly Parada[] = [
  { clave: "temas", ruta: "/", nombre: (t) => t.cabecera.navegacion.topics },
  { clave: "buscar", ruta: "/search", nombre: (t) => t.cabecera.navegacion.buscar },
  { clave: "galaxia", ruta: "/galaxy", nombre: (t) => t.cabecera.navegacion.red },
  { clave: "sala", ruta: SALA, nombre: (t) => t.cabecera.navegacion.foro },
  { clave: "trove", ruta: TROVE, nombre: (t) => t.trove.nombre },
  { clave: "misiones", ruta: MISIONES, nombre: (t) => t.misiones.enlace },
  { clave: "cinta", ruta: GRAN_CINTA, nombre: (t) => t.todos.titulo },
  { clave: "fans", ruta: "/fans", nombre: (t) => t.fans.enlace },
  { clave: "archivo", ruta: "/archive", nombre: (t) => t.historico.enlace },
];

/** A dónde llevan las {marcas} de los textos del manual. */
export const ENLACES_DEL_MANUAL = { guia: "/guide/wallet", ayuda: RUTAS_LEGALES.soporte, contacto: "/contact", pagina: AGENTES } as const;

/** La línea de la versión, con el día escrito como se escribe en ese idioma: "Version of December 28, 2026." */
export const versionDeLasReglas = (t: Textos, dia: string) => t.manual.cambios.version(escribirDia(dia, t.localidad));

/** La petición con que se lee un pago en un servidor público de la red, tal como se manda. */
export const peticion = (servidor: string, id: string) => `POST ${servidor}
Content-Type: application/json

{"method": "tx", "params": [{"transaction": "${id}", "api_version": 2}]}`;

/** Una frase del diccionario en texto llano: `{c:x}` queda como código y un enlace lleva su dirección. */
function llano(frase: string, enlaces: Record<string, string> = {}): string {
  return partes(frase)
    .map((p) => {
      if (!("clave" in p)) return p.texto;
      const texto = p.texto ?? "";
      if (p.clave === "c") return `\`${texto}\``;
      return Object.hasOwn(enlaces, p.clave) ? `[${texto}](${enlaces[p.clave]})` : texto;
    })
    .join("");
}

/**
 * El manual entero como texto simple, en el idioma de `t` (el sitio lo sirve en inglés, su idioma
 * de partida). `sitio` es la dirección pública y `servidor`, el servidor público de la red, si lo hay.
 */
export function manualEnTexto(t: Textos, idioma: string, sitio: string, servidor: string | null): string {
  const a = t.agentes;
  const m = t.manual;
  const en = (ruta: string) => `${sitio.replace(/\/+$/, "")}/${idioma}${ruta === "/" ? "" : ruta}`;
  const enlaces = Object.fromEntries(Object.entries(ENLACES_DEL_MANUAL).map(([clave, ruta]) => [clave, en(ruta)]));
  const puntos = (lista: readonly string[]) => lista.map((x) => `- ${llano(x, enlaces)}`).join("\n");
  const pasos = a.leer.pasos.map((paso, i) => {
    const linea = `${i + 1}. ${llano(paso)}`;
    return i === 1 && servidor ? `${linea}\n\n${peticion(servidor, a.leer.identificador).replace(/^(?=.)/gm, "    ")}\n` : linea;
  });
  return [
    `# ${t.sitio.nombre}: ${m.titulo}`,
    `> ${t.sitio.descripcion}\n> ${t.pie.prototipoFuerte} ${t.pie.prototipo}`,
    m.entrada,
    `${m.cambios.texto} ${m.cambios.antes} ${versionDeLasReglas(t, VERSION_DE_LAS_REGLAS.agentes)}`,
    llano(m.pagina, enlaces),

    `## ${a.regla.titulo}`,
    a.regla.texto,

    `## ${a.asistente.titulo}`,
    puntos(a.asistente.lista),
    `### ${a.asistente.antes.titulo}`,
    puntos(a.asistente.antes.lista),
    a.asistente.antes.nota,

    `## ${m.invitar.titulo}`,
    m.invitar.entrada,
    RECORRIDO.map((x) => `- [${x.nombre(t)}](${en(x.ruta)}): ${m.invitar.que[x.clave]}`).join("\n"),
    m.invitar.nota,

    `## ${m.cadena.titulo}`,
    llano(m.cadena.entrada, enlaces),
    puntos(m.cadena.lista),

    `## ${m.cuidado.titulo}`,
    m.cuidado.entrada,
    puntos(m.cuidado.lista),

    `## ${a.preparado.titulo}`,
    a.preparado.texto,
    `    ${en(rutaDelTema(""))}${a.preparado.tema}?vote=${a.preparado.candidato}`,
    a.preparado.nota,

    ...(servidor ? [`## ${a.leer.titulo}`, a.leer.entrada, pasos.join("\n"), `### ${a.leer.ojo.titulo}`, puntos(a.leer.ojo.lista)] : []),
  ].join("\n\n").replace(/\n{3,}/g, "\n\n") + "\n";
}
