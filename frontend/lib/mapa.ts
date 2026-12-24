// The Galaxy, el mapa de la red por niveles (docs/GALAXIA.md). La red entera puede tener miles
// de nodos; aquí se decide qué pedazo se mira cada vez y dónde va cada cosa.
//
// - Sin centro: las galaxias, cada una con sus temas alrededor.
// - Con centro: ese nodo en medio y lo que está unido a él.
//
// Lógica pura, sin red, sin React y sin ECharts: la página (servidor) arma la
// vista y el navegador solo recibe ese pedazo. Las posiciones se calculan aquí
// en milisegundos y siempre dan lo mismo, en vez de acomodarse a empujones.
import { coloresDeTema } from "./palette.ts";
import type { Network, NetworkEdge } from "./types";

/** Los tipos que se pueden mostrar u ocultar, con las palabras del lector. Así van también en la dirección. */
export const TIPOS = ["topic", "galaxy", "category", "class", "type", "dimension", "region", "candidate", "other"] as const;
export type Tipo = (typeof TIPOS)[number];
export const tipoDe = (kind: string): Tipo => (TIPOS.find((t) => t === kind) ?? "other");

/** Cuántas cosas caben en una vista sin que estorben. */
export const GALAXIAS_POR_PAGINA = 24;
export const VECINOS_POR_PAGINA = 36;
const TEMAS_POR_GALAXIA = 12;
/** Con pocos vecinos queda lugar para asomarse un nivel más. */
const CON_SEGUNDO_ANILLO = 14;
const HIJOS_EN_TOTAL = 60;

type Ficha = {
  id: string; kind: string; slug: string; nombre: string; galaxia?: string;
  /** Solo en temas: si hoy reciben votos (una propuesta todavía no). */
  seVota?: boolean;
};
export type RedPreparada = {
  fichas: Map<string, Ficha>;
  /** id -> sus relaciones (la misma relación está en sus dos extremos). */
  vecinos: Map<string, NetworkEdge[]>;
  galaxias: Ficha[];
  /** El color de cada galaxia (por su slug): vecinas en la lista, colores distintos. */
  colores: Record<string, string>;
  totales: { nodos: number; topics: number; relaciones: number };
};

export type NodoDeVista = {
  id: string; kind: string; slug: string; nombre: string;
  /** Solo en temas: el slug de su galaxia. */
  galaxia?: string;
  /** En galaxias y temas: el color de su galaxia. */
  color?: string;
  /** 0 el centro (o una galaxia en la vista general), 1 lo unido a él, 2 lo que sigue. */
  anillo: 0 | 1 | 2;
  /** De quién cuelga en el dibujo. */
  padre?: string;
  /** Cuántas relaciones tiene en toda la red. */
  enlaces: number;
  /** Votos de los últimos días, si es un tema con movimiento. */
  votos?: number;
  /** De 0 a 1: cuánto brilla un candidato por sus votos de los últimos días. */
  brillo?: number;
};
export type Vista = {
  centro: string | null;
  nodos: NodoDeVista[];
  lineas: NetworkEdge[];
  /** Qué hay para filtrar en esta vista y cuánto de cada tipo. */
  tipos: { tipo: Tipo; cuantos: number; visible: boolean }[];
  soloActivos: boolean;
  pagina: number;
  paginas: number;
  desde: number;
  hasta: number;
  total: number;
};
export type Pedido = {
  centro?: string | null;
  /** Los tipos que se muestran; null, los de siempre. */
  tipos?: Tipo[] | null;
  soloActivos?: boolean;
  pagina?: number;
  /** id de tema -> votos de los últimos días. */
  actividad?: ReadonlyMap<string, number>;
  /** id de candidato -> votos recientes, para que su estrella brille. */
  brillo?: ReadonlyMap<string, number>;
};

const SE_VOTA = new Set(["voting", "consolidated"]);

export function prepararRed(red: Network): RedPreparada {
  const fichas = new Map<string, Ficha>();
  for (const n of red.nodes) fichas.set(n.id, { id: n.id, kind: n.kind, slug: n.slug, nombre: n.name });
  for (const r of red.topics) fichas.set(r.id, { id: r.id, kind: "topic", slug: r.slug, nombre: r.title, galaxia: r.galaxy, seVota: SE_VOTA.has(r.status) });
  const vecinos = new Map<string, NetworkEdge[]>();
  const unir = (e: NetworkEdge) => {
    for (const id of [e.source, e.target]) {
      const lista = vecinos.get(id);
      if (lista) lista.push(e);
      else vecinos.set(id, [e]);
    }
  };
  let relaciones = 0;
  for (const e of red.edges) {
    if (e.source === e.target || !fichas.has(e.source) || !fichas.has(e.target)) continue;
    unir(e);
    relaciones++;
  }
  // Un tema puede anclarse a una categoría: su galaxia se une aparte,
  // para que siempre se llegue de una a otro.
  const galaxias = red.nodes.filter((n) => n.kind === "galaxy").map((n) => fichas.get(n.id)!);
  const porSlug = new Map(galaxias.map((c) => [c.slug, c.id]));
  for (const r of red.topics) {
    const c = porSlug.get(r.galaxy);
    if (c && !vecinos.get(r.id)?.some((e) => e.source === c || e.target === c)) {
      unir({ type: "in-galaxy", source: r.id, target: c });
    }
  }
  return {
    fichas, vecinos, galaxias, colores: coloresDeTema(galaxias.map((c) => c.slug)),
    // Los mismos temas que cuenta el botón del mapa: el Gran Ranking es de todo el
    // sitio, no cuelga de ninguna galaxia y no se dibuja.
    totales: { nodos: red.nodes.length, topics: red.topics.filter((r) => porSlug.has(r.galaxy)).length, relaciones },
  };
}

const otro = (e: NetworkEdge, id: string) => (e.source === id ? e.target : e.source);

/** Lo unido a un nodo, una vez cada cosa. */
export function unidosA(red: RedPreparada, id: string): string[] {
  return [...new Set((red.vecinos.get(id) ?? []).map((e) => otro(e, id)))];
}

/**
 * Dónde se vota por algo: los temas en los que compite y, si es un tema, él mismo.
 * No mira los filtros del mapa: votar está a la mano aunque los temas estén ocultos.
 */
export function dondeSeVota(red: RedPreparada, id: string, actividad: ReadonlyMap<string, number> = new Map()): Ficha[] {
  const temas = [id, ...(red.vecinos.get(id) ?? []).filter((e) => e.type === "competes-in" && e.source === id).map((e) => e.target)];
  return [...new Set(temas)].map((t) => red.fichas.get(t)).filter((f): f is Ficha => Boolean(f?.seVota))
    .sort((a, b) => (actividad.get(b.id) ?? 0) - (actividad.get(a.id) ?? 0) || (a.nombre < b.nombre ? -1 : 1));
}

/** La parte de la red que se mira ahora. */
export function verRed(red: RedPreparada, pedido: Pedido = {}): Vista {
  const actividad = pedido.actividad ?? new Map<string, number>();
  const soloActivos = Boolean(pedido.soloActivos);
  const centro = pedido.centro && red.fichas.has(pedido.centro) ? pedido.centro : null;
  const enlaces = (id: string) => red.vecinos.get(id)?.length ?? 0;
  const votosDe = (id: string) => actividad.get(id) ?? 0;
  const luzDe = (id: string) => pedido.brillo?.get(id) ?? 0;
  const masLuz = Math.max(1, ...(pedido.brillo?.values() ?? []));
  const nodo = (id: string, anillo: 0 | 1 | 2, padre?: string): NodoDeVista => {
    const { seVota: _, ...f } = red.fichas.get(id)!;
    const color = red.colores[f.kind === "galaxy" ? f.slug : f.galaxia ?? ""];
    return {
      ...f, ...(color ? { color } : {}), anillo, enlaces: enlaces(id),
      ...(padre ? { padre } : {}), ...(votosDe(id) ? { votos: votosDe(id) } : {}),
      // En raíz: con un voto ya se nota, y el más votado no deja a oscuras a los demás.
      ...(luzDe(id) ? { brillo: Math.round(100 * Math.sqrt(luzDe(id) / masLuz)) / 100 } : {}),
    };
  };
  const tipo = (id: string) => tipoDe(red.fichas.get(id)!.kind);
  // Primero lo que tiene movimiento; luego, lo más conectado. El id desempata: siempre sale igual.
  const interes = (a: string, b: string) =>
    votosDe(b) - votosDe(a) || luzDe(b) - luzDe(a) || enlaces(b) - enlaces(a) || (a < b ? -1 : a > b ? 1 : 0);
  // "Con votos" deja los temas y candidatos que los tuvieron, y lo demás si toca un tema que los tuvo.
  const conVida = (id: string) => !soloActivos || (tipo(id) === "topic" ? votosDe(id) > 0
    : tipo(id) === "candidate" ? luzDe(id) > 0
      : unidosA(red, id).some((v) => votosDe(v) > 0));

  const disponibles = centro
    ? unidosA(red, centro)
    : [...new Set(red.galaxias.flatMap((c) => unidosA(red, c.id)))].filter((id) => tipo(id) !== "galaxy");
  const cuenta = new Map<Tipo, number>();
  for (const id of disponibles) cuenta.set(tipo(id), (cuenta.get(tipo(id)) ?? 0) + 1);
  // De entrada, la vista general solo enseña temas; al acercarse, todo.
  const visibles = new Set<Tipo>(pedido.tipos ?? (centro ? TIPOS : ["topic"]));
  const pasa = (id: string) => visibles.has(tipo(id)) && conVida(id);

  const nodos: NodoDeVista[] = [];
  const porPagina = centro ? VECINOS_POR_PAGINA : GALAXIAS_POR_PAGINA;
  const candidatos = centro
    ? disponibles.filter(pasa).sort((a, b) => TIPOS.indexOf(tipo(a)) - TIPOS.indexOf(tipo(b)) || interes(a, b))
    : red.galaxias.map((c) => c.id).filter(conVida).sort(interes);
  const total = candidatos.length;
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const pagina = Math.min(paginas, Math.max(1, Math.floor(pedido.pagina ?? 1) || 1));
  const desde = (pagina - 1) * porPagina;
  const elegidos = candidatos.slice(desde, desde + porPagina);

  const puestos = new Set<string>();
  const poner = (n: NodoDeVista) => { puestos.add(n.id); nodos.push(n); };
  if (centro) {
    poner(nodo(centro, 0));
    for (const id of elegidos) poner(nodo(id, 1, centro));
    if (elegidos.length <= CON_SEGUNDO_ANILLO) {
      const cada = Math.min(6, Math.floor(HIJOS_EN_TOTAL / Math.max(1, elegidos.length)));
      for (const id of elegidos) {
        for (const hijo of unidosA(red, id).filter((h) => !puestos.has(h) && pasa(h)).sort(interes).slice(0, cada)) {
          poner(nodo(hijo, 2, id));
        }
      }
    }
  } else {
    for (const id of elegidos) poner(nodo(id, 0));
    for (const id of elegidos) {
      for (const hijo of unidosA(red, id).filter((h) => !puestos.has(h) && pasa(h)).sort(interes).slice(0, TEMAS_POR_GALAXIA)) {
        poner(nodo(hijo, 1, id));
      }
    }
  }
  const lineas: NetworkEdge[] = [];
  const vistas = new Set<string>();
  for (const id of puestos) {
    for (const e of red.vecinos.get(id) ?? []) {
      const par = `${e.type}|${e.source}|${e.target}`;
      if (vistas.has(par) || !puestos.has(e.source) || !puestos.has(e.target)) continue;
      vistas.add(par);
      lineas.push(e);
    }
  }
  return {
    centro, nodos, lineas, soloActivos, pagina, paginas, total,
    desde: total ? desde + 1 : 0, hasta: Math.min(total, desde + porPagina),
    tipos: TIPOS.filter((t) => cuenta.has(t)).map((t) => ({ tipo: t, cuantos: cuenta.get(t)!, visible: visibles.has(t) })),
  };
}

/** De la galaxia al nodo, para saber dónde se está: [galaxia, categoría, nodo]. */
export function caminoA(red: RedPreparada, id: string): { id: string; nombre: string }[] {
  const camino: string[] = [];
  let actual: string | undefined = id;
  while (actual && !camino.includes(actual) && camino.length < 6) {
    camino.unshift(actual);
    const aqui: string = actual;
    const suyas: NetworkEdge[] = (red.vecinos.get(aqui) ?? []).filter((e) => e.source === aqui);
    actual = (["belongs-to", "topic-of", "in-galaxy"])
      .map((t) => suyas.find((e) => e.type === t)?.target).find(Boolean);
  }
  return camino.map((c) => ({ id: c, nombre: red.fichas.get(c)!.nombre }));
}

/** Algo al azar para "Sorpréndeme": un tema, una galaxia o un candidato. */
export function alAzar(red: RedPreparada, azar: () => number = Math.random): string | null {
  const grupos = (["topic", "galaxy", "candidate"] as const)
    .map((k) => [...red.fichas.values()].filter((f) => f.kind === k)).filter((g) => g.length);
  if (!grupos.length) return null;
  const grupo = grupos[Math.floor(azar() * grupos.length)];
  return grupo[Math.floor(azar() * grupo.length)].id;
}

// ---- La dirección ----

export type DireccionDelMapa = { at?: string; show?: string; active?: string; page?: string };
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Un enlace compartido antes de las palabras del glosario sigue abriendo lo mismo. */
const DE_ANTES: Record<string, Tipo> = { ranking: "topic", community: "galaxy" };

/** Lee la dirección; lo que no se entiende se ignora. */
export function leerDireccion(p: Record<string, string | string[] | undefined>) {
  const at = (uno(p.at) ?? "").replace(/^ranking:/, "topic:");
  const show = uno(p.show);
  const pedidos = show?.split(",").map((t) => DE_ANTES[t] ?? t);
  const tipos = pedidos ? TIPOS.filter((t) => pedidos.includes(t)) : null;
  const pagina = Number(uno(p.page));
  return {
    centro: /^(node|topic):\d{1,18}$/.test(at) ? at : null,
    sorpresa: at === "random",
    tipos,
    soloActivos: uno(p.active) === "1",
    pagina: Number.isInteger(pagina) && pagina > 0 ? pagina : 1,
  };
}

/** Escribe la dirección de una vista, sin lo que ya es de siempre. */
export function direccion(v: { centro?: string | null; tipos?: Tipo[] | null; soloActivos?: boolean; pagina?: number }): string {
  const partes = [
    v.centro ? `at=${v.centro}` : "",
    v.tipos ? `show=${TIPOS.filter((t) => v.tipos!.includes(t)).join(",")}` : "",
    v.soloActivos ? "active=1" : "",
    v.pagina && v.pagina > 1 ? `page=${v.pagina}` : "",
  ].filter(Boolean);
  return `/galaxy${partes.length ? `?${partes.join("&")}` : ""}`;
}

// ---- Dónde va cada cosa ----

export type Punto = { x: number; y: number };
export type Acomodo = { puntos: Map<string, Punto>; ancho: number; alto: number };

/** El hueco que pide cada cosa, en unidades del mapa. */
const HUECO = 62;

/**
 * Reparte `n` cosas en círculos alrededor de un centro. Con `libre`, deja ese
 * ángulo vacío abajo, para el nombre del centro. Devuelve los lugares y el radio.
 */
function enCirculos(n: number, primero: number, hueco: number, giro: number, aplastar = 1, libre = 0): { lugares: Punto[]; radio: number } {
  const lugares: Punto[] = [];
  let radio = primero;
  let faltan = n;
  let vuelta = 0;
  while (faltan > 0) {
    const arco = 2 * Math.PI - libre;
    const caben = Math.max(1, Math.floor((arco * radio) / hueco));
    const aqui = Math.min(caben, faltan);
    for (let i = 0; i < aqui; i++) {
      const a = libre
        ? Math.PI / 2 + libre / 2 + ((i + 0.5) / aqui) * arco
        : giro + vuelta * 0.4 + (i / aqui) * 2 * Math.PI;
      lugares.push({ x: Math.cos(a) * radio * aplastar, y: (Math.sin(a) * radio) / aplastar });
    }
    faltan -= aqui;
    if (faltan > 0) radio += hueco;
    vuelta++;
  }
  return { lugares, radio: n ? radio : 0 };
}

/** Cuánto se estira el mapa a lo ancho (> 1) o a lo alto (< 1). */
const ESTIRONES = [0.45, 0.55, 0.65, 0.75, 0.85, 1, 1.15, 1.3, 1.5];

/**
 * Los lugares de una vista en una pantalla de proporción `aspecto` (ancho entre
 * alto). Prueba varios estirones y se queda con el que deja todo más grande:
 * así llena lo mismo un monitor que un teléfono.
 */
export function acomodar(vista: Vista, aspecto: number): Acomodo {
  let mejor: Acomodo | null = null;
  const pide = (a: Acomodo) => Math.max(a.ancho, a.alto * aspecto);
  for (const estira of ESTIRONES) {
    // Con centro, muy aplastado se encimarían los vecinos.
    if (vista.centro && (estira < 0.75 || estira > 1.3)) continue;
    const a = acomodarCon(vista, estira);
    if (!mejor || pide(a) < pide(mejor)) mejor = a;
  }
  // En una pantalla alta y angosta, las galaxias van mejor en dos columnas:
  // cada nombre tiene su media pantalla y ninguno tapa a otro.
  if (!vista.centro && aspecto < 0.8) {
    const a = acomodarCon(vista, 1, 2);
    if (pide(a) < pide(mejor!) * 1.25) mejor = a;
  }
  return mejor!;
}

function acomodarCon(vista: Vista, estira: number, columnas = 0): Acomodo {
  const puntos = new Map<string, Punto>();
  const hijos = new Map<string, NodoDeVista[]>();
  for (const n of vista.nodos) if (n.padre) hijos.set(n.padre, [...(hijos.get(n.padre) ?? []), n]);

  if (vista.centro) {
    puntos.set(vista.centro, { x: 0, y: 0 });
    const primeros = hijos.get(vista.centro) ?? [];
    const conNietos = primeros.some((n) => hijos.has(n.id));
    const { lugares } = enCirculos(primeros.length, conNietos ? 150 : 130, conNietos ? 66 : 84, -Math.PI / 2, estira);
    primeros.forEach((n, i) => {
      const p = lugares[i];
      puntos.set(n.id, p);
      // Los hijos se abren en abanico hacia afuera, dentro de la rebanada de su padre.
      const suyos = hijos.get(n.id) ?? [];
      const angulo = Math.atan2(p.y * estira, p.x / estira);
      const rebanada = Math.min(Math.PI * 0.6, (2 * Math.PI) / primeros.length) * 0.8;
      suyos.forEach((h, j) => {
        const a = angulo + (suyos.length > 1 ? (j / (suyos.length - 1) - 0.5) * rebanada : 0);
        const r = 265 + (j % 2) * 62;
        puntos.set(h.id, { x: Math.cos(a) * r * estira, y: (Math.sin(a) * r) / estira });
      });
    });
  } else {
    // Cada galaxia es un disco con sus temas; los discos se acomodan en
    // espiral, los grandes primero, sin encimarse.
    const discos = vista.nodos.filter((n) => n.anillo === 0).map((n) => {
      const suyos = hijos.get(n.id) ?? [];
      const { lugares, radio } = enCirculos(suyos.length, 72, HUECO, 0, 1, 1.5);
      return { n, suyos, lugares, radio: Math.max(48, radio + 34) };
    }).sort((a, b) => b.radio - a.radio);
    const puestos: { x: number; y: number; radio: number }[] = [];
    const lado = Math.max(0, ...discos.map((d) => d.radio));
    let fondo = 0;
    for (const [i, d] of discos.entries()) {
      let x = 0;
      let y = 0;
      if (columnas) {
        // Por filas; abajo de cada galaxia solo va su nombre, así que pide menos que arriba.
        const fila = discos.slice(i - (i % columnas), i - (i % columnas) + columnas);
        const arriba = Math.max(...fila.map((f) => f.radio));
        if (i % columnas === 0) fondo += arriba;
        x = (i % columnas - (fila.length - 1) / 2) * 2 * lado;
        y = fondo;
        if (i % columnas === fila.length - 1) fondo += 78;
      } else for (let paso = 0; paso < 4000; paso++) {
        const a = paso * 0.35;
        const r = 5 * a;
        x = Math.cos(a) * r * estira;
        y = (Math.sin(a) * r) / estira;
        if (puestos.every((p) => Math.hypot(p.x - x, p.y - y) >= p.radio + d.radio)) break;
      }
      puestos.push({ x, y, radio: d.radio });
      puntos.set(d.n.id, { x, y });
      d.suyos.forEach((h, i) => puntos.set(h.id, { x: x + d.lugares[i].x, y: y + d.lugares[i].y }));
    }
  }
  // Se centra y se mide.
  const xs = [...puntos.values()].map((p) => p.x);
  const ys = [...puntos.values()].map((p) => p.y);
  if (!xs.length) return { puntos, ancho: 1, alto: 1 };
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (const [id, p] of puntos) puntos.set(id, { x: p.x - (x0 + x1) / 2, y: p.y - (y0 + y1) / 2 });
  return { puntos, ancho: Math.max(1, x1 - x0), alto: Math.max(1, y1 - y0) };
}

const ANCHA = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uff00-\uff60]/;
/** El largo de un texto en letras latinas: las japonesas y coreanas ocupan casi el doble. */
export const largoDe = (texto: string) => [...texto].reduce((n, c) => n + (ANCHA.test(c) ? 1.75 : 1), 0);

/**
 * Un nombre en renglones cortos para ponerlo bajo su dibujo. Corta en los
 * espacios; el japonés, que no los usa, donde se llena el renglón.
 */
export function renglones(nombre: string, largo = 18, maximo = 3): string {
  const salida: string[] = [];
  let actual = "";
  for (const palabra of nombre.split(/\s+/).filter(Boolean)) {
    const junta = actual ? `${actual} ${palabra}` : palabra;
    if (largoDe(junta) <= largo) { actual = junta; continue; }
    if (actual) salida.push(actual);
    actual = "";
    // Una palabra apenas más larga que el renglón se queda entera.
    if (!ANCHA.test(palabra) && palabra.length <= largo + 6) { actual = palabra; continue; }
    for (const c of palabra) {
      // Un signo de cierre no empieza renglón.
      if (largoDe(actual + c) > largo && !/[?!.,;:)？！。、」）…]/.test(c)) { salida.push(actual); actual = ""; }
      actual += c;
    }
  }
  if (actual) salida.push(actual);
  if (salida.length <= maximo) return salida.join("\n");
  return `${salida.slice(0, maximo).join("\n")}…`;
}
