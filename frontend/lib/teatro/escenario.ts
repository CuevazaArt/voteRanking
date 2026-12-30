// @ts-nocheck: el dibujo del escenario es JavaScript llano pasado tal cual de la
// muestra (portada-teatro, 15 dic 2026); los tipos de lo que entra y sale viven
// en lib/teatro/tipos.ts y lib/teatro/disputa.ts.
// El teatro de la portada (nació como muestra el 15 de diciembre de 2026).
//
// Al cargar la portada, el escenario cuenta en pocos segundos la contienda
// más reñida del periodo: pone frente a frente a los dos
// de arriba, que se empujan con chispas y luces según quién iba ganando cada
// día, llega a un clímax y se apacigua hasta el reposo, donde queda el
// marcador real y la invitación a votar.
//
// Todo es propio del proyecto: se dibuja aquí con los colores de la identidad
// "Verbena" (frontend/lib/verbena.ts) y suena con sus tres voces (marimba,
// palmas y sonaja, en sol mayor). No hay imágenes ni audios de terceros.
//
// Hecho para poder entrar después al repositorio sin rehacerse:
//  - `dibuja(ctx, t, ancho, alto, opciones)` es pura: el mismo segundo da
//    siempre el mismo cuadro. Así se puede probar, saltar al final y mostrar
//    una imagen quieta a quien pide reducir movimiento.
//  - Las notas tienen la misma forma que en frontend/lib/sound.ts.
//  - Los datos de la contienda llegan como un objeto: aquí son inventados.
//
// Tres cosas se le pasan desde fuera y se pueden cambiar sin tocar el teatro:
//  - La contienda (`opciones.contienda`). El teatro no elige cuál: la recibe.
//  - El clímax (`opciones.climax`): por omisión, el destello con papel picado
//    (`CLIMAX_DESTELLO`). `pinata.js` trae otro: la piñata que revienta.
//  - Los emblemas: cada candidato trae el suyo (`emblema`), y si no, cae en
//    el rombo con su inicial.
// Y lo que se lee en el lienzo (los días y los números) sale de
// `opciones.rotulos`, que se arma con `rotulosDe(contienda, lengua)`.

import { escribirNumero } from "../numeros.ts";

// ------------------------------------------------------------ identidad

const V = {
  noche: "#1a1430", noche2: "#251d45", noche3: "#30265a", linea: "#40337a",
  papel: "#fff4e4", tenue: "#c4b9dd",
  cempasuchil: "#ffb52e", sombra: "#a86a00", rosa: "#ff5fa8", turquesa: "#2fd6c3",
  jacaranda: "#b794ff", lima: "#bde84a", mandarina: "#ff8a4c",
  maiz: "#ffd24a", hoja: "#e9d8b4",
};
const PAPELES = [V.rosa, V.cempasuchil, V.turquesa, V.jacaranda, V.lima, V.papel];
const TITULOS = '"Bricolage Grotesque", "Arial Narrow", system-ui, sans-serif';
const CUERPO = '"Atkinson Hyperlegible Next", system-ui, -apple-system, "Segoe UI", sans-serif';

/** El tema de cada temporada: cambia las luces, las chispas y el adorno. */
const TEMAS = {
  invierno: {
    nombre: "Invierno: posadas",
    luces: [V.cempasuchil, V.rosa],
    chispas: [V.cempasuchil, V.papel, V.rosa, V.mandarina],
    forma: "estrella", adorno: "pinata",
  },
  primavera: {
    nombre: "Primavera: jacarandas",
    luces: [V.jacaranda, V.lima],
    chispas: [V.jacaranda, "#d3bdff", V.rosa, V.papel],
    forma: "petalo", adorno: "jacaranda",
  },
};

// ------------------------------------------------------------ datos de prueba

/**
 * Una contienda inventada, con candidatos sin dueño. `serie` son los votos
 * acumulados de cada candidato al inicio del periodo y al cierre de cada día;
 * `cierre` es el último día de la serie (hoy). No trae textos de ningún
 * idioma: los días se nombran con `rotulosDe`. `emblema` es el dibujo del
 * candidato: el nombre de uno de `EMBLEMAS` o una función `(ctx, r)`.
 */
const CONTIENDA = {
  galaxia: "Sabores",
  topic: "Antojitos de la verbena",
  cierre: "2026-12-15",
  candidatos: [
    { id: "tamal", nombre: "Tamal", color: V.cempasuchil, emblema: "tamal", serie: [820, 905, 968, 1040, 1098, 1171, 1236, 1284] },
    { id: "elote", nombre: "Elote", color: V.turquesa, emblema: "elote", serie: [842, 893, 981, 1027, 1110, 1160, 1243, 1279] },
    { id: "churro", nombre: "Churro", color: V.rosa, serie: [760, 801, 856, 902, 957, 1010, 1061, 1102] },
    { id: "bunuelo", nombre: "Buñuelo", color: V.jacaranda, serie: [430, 462, 495, 528, 561, 590, 617, 640] },
    { id: "esquite", nombre: "Esquite", color: V.lima, serie: [350, 371, 397, 425, 449, 470, 493, 512] },
  ],
};

const ultimo = (lista) => lista[lista.length - 1];

/** Lo que el teatro necesita saber de una contienda: quién va arriba, por cuánto y cuánto se pelearon. */
function resumen(c) {
  const orden = c.candidatos.slice().sort((a, b) => ultimo(b.serie) - ultimo(a.serie));
  const lider = orden[0];
  const retador = orden[1];
  let cambios = 0;
  let antes = 0;
  for (let i = 0; i < lider.serie.length; i++) {
    const signo = Math.sign(lider.serie[i] - retador.serie[i]);
    if (signo !== 0 && antes !== 0 && signo !== antes) cambios++;
    if (signo !== 0) antes = signo;
  }
  const votosDelPeriodo = c.candidatos.reduce((suma, x) => suma + ultimo(x.serie) - x.serie[0], 0);
  return { lider, retador, margen: ultimo(lider.serie) - ultimo(retador.serie), cambios, votosDelPeriodo };
}

/**
 * Qué tan reñida está una contienda (ejemplo, a ajustar): pesa el movimiento
 * del periodo, cuántas veces cambió el primer lugar y lo cerca que quedaron.
 * La portada mostraría el tema con el puntaje más alto.
 */
function puntajeDeRina(c) {
  const r = resumen(c);
  const cercania = 1 - r.margen / Math.max(1, ultimo(r.lider.serie));
  return r.votosDelPeriodo * (1 + r.cambios) * cercania;
}

// ------------------------------------------------------------ utilidades

const TAU = Math.PI * 2;
const limita = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** Avance de 0 a 1 entre dos momentos. */
const avance = (t, a, b) => limita((t - a) / (b - a));
const suave = (p) => 1 - (1 - p) ** 3;
const entra = (p) => p * p;
const rebote = (p) => { const c = 1.70158; const q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; };
const mezcla = (a, b, p) => a + (b - a) * p;
const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

// ------------------------------------------------------------ lo que se lee en el lienzo

/** El español, que es como nació la muestra. Los demás idiomas viven en textos.js. */
const LENGUA_BASE = {
  localidad: "es-MX",
  lienzo: { hoy: "Hoy", hace: (dias) => (dias === 7 ? "Hace una semana" : `Hace ${dias} días`) },
};

/**
 * Los rótulos de una contienda en una lengua: el nombre de cada punto de la
 * serie (el inicio, cada día de la semana y hoy) y cómo se escriben los
 * números. Se arma una vez y se le pasa a `dibuja` en `opciones.rotulos`.
 */
function rotulosDe(contienda, lengua) {
  const L = lengua || LENGUA_BASE;
  const n = contienda.candidatos[0].serie.length;
  let numero = miles;
  let diaDeLaSemana = () => "";
  try {
    numero = (x) => escribirNumero(Math.round(x), L.localidad);
    const fechas = new Intl.DateTimeFormat(L.localidad, { weekday: "short", timeZone: "UTC" });
    const cierre = Date.parse(`${contienda.cierre}T00:00:00Z`);
    if (!Number.isNaN(cierre)) {
      diaDeLaSemana = (k) => {
        const corto = fechas.format(new Date(cierre - (n - 1 - k) * 86400000)).replace(/\.$/, "");
        return corto.slice(0, 1).toLocaleUpperCase(L.localidad) + corto.slice(1);
      };
    }
  } catch (e) { /* sin Intl: números con espacio y días sin nombre */ }
  const dias = [];
  for (let k = 0; k < n; k++) dias.push(k === 0 ? L.lienzo.hace(n - 1) : k === n - 1 ? L.lienzo.hoy : diaDeLaSemana(k));
  return { dias, numero, lienzo: L.lienzo };
}

const rotulosGuardados = new WeakMap();
/** Los rótulos de quien no pasa los suyos: en español, calculados una sola vez por contienda. */
function rotulosBase(contienda) {
  if (!rotulosGuardados.has(contienda)) rotulosGuardados.set(contienda, rotulosDe(contienda, LENGUA_BASE));
  return rotulosGuardados.get(contienda);
}

/** Azar con semilla: el mismo número da siempre la misma función. */
function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function rgba(hex, alfa) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${limita(alfa)})`;
}

function redondeado(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.arc(x + w - r, y + r, r, -TAU / 4, 0);
  ctx.lineTo(x + w, y + h - r); ctx.arc(x + w - r, y + h - r, r, 0, TAU / 4);
  ctx.lineTo(x + r, y + h); ctx.arc(x + r, y + h - r, r, TAU / 4, TAU / 2);
  ctx.lineTo(x, y + r); ctx.arc(x + r, y + r, r, TAU / 2, TAU * 0.75);
  ctx.closePath();
}

function rombo(ctx, x, y, rx, ry) {
  ctx.moveTo(x, y - ry); ctx.lineTo(x + rx, y); ctx.lineTo(x, y + ry); ctx.lineTo(x - rx, y); ctx.closePath();
}

function letra(ctx, px, peso, familia) {
  ctx.font = `${peso} ${Math.round(px)}px ${familia || TITULOS}`;
  if ("fontStretch" in ctx) ctx.fontStretch = familia ? "normal" : "condensed";
}

// ------------------------------------------------------------ el guion

/**
 * Los tiempos de la función, en segundos, según la calidad de la fiesta:
 *  - "completa": duelo, clímax y reposo con luces, chispas y temblor.
 *  - "ligera": lo mismo en la mitad del tiempo, con pocas chispas, sin focos ni temblor.
 * La calidad "quieta" no tiene guion: muestra el último cuadro, sin moverse.
 */
function plan(calidad, contienda) {
  const ligera = calidad === "ligera";
  const p = ligera
    ? { calidad: "ligera", presenta: [0, 0.3], duelo: [0.3, 3.0], climax: [3.0, 3.5], fin: 4.3,
        chispas: 0.35, luces: false, temblor: false, respira: false }
    : { calidad: "completa", presenta: [0, 0.6], duelo: [0.6, 5.8], climax: [5.8, 6.5], fin: 10.2,
        chispas: 1, luces: true, temblor: true, respira: true };
  // Un golpe por cada punto de la serie: el choque inicial y uno por día.
  // En la función completa los golpes se aprietan hacia el final.
  const n = (contienda || CONTIENDA).candidatos[0].serie.length;
  const primero = p.duelo[0] + (ligera ? 0.35 : 0.5);
  const final = p.duelo[1] - 0.12;
  const razon = ligera ? 1 : 0.86;
  const pesos = [];
  let suma = 0;
  for (let k = 0; k < n - 1; k++) { pesos.push(razon ** k); suma += pesos[k]; }
  p.golpes = [primero];
  let t = primero;
  for (const w of pesos) { t += ((final - primero) * w) / suma; p.golpes.push(t); }
  return p;
}

/** El golpe más reciente a la hora `t` (o -1 si aún no chocan). */
function golpeActual(t, P) {
  let k = -1;
  while (k + 1 < P.golpes.length && t >= P.golpes[k + 1]) k++;
  return k;
}

/** Qué tan fresco está el último golpe: 1 en el instante del choque, 0 poco después. */
function impulso(t, P) {
  const k = golpeActual(t, P);
  if (k < 0 || t >= P.climax[1]) return 0;
  return Math.exp(-(t - P.golpes[k]) * 8);
}

/** Lo que deben separarse dos golpes de luz: menos de tres por segundo (WCAG 2.3.1). */
const ENTRE_LUCES = 0.36;

/**
 * El mismo impulso, pero para lo que brilla. Los golpes se aprietan hacia el
 * final y suenan todos; la luz se salta los que llegan demasiado pronto, para
 * no parpadear.
 */
function impulsoDeLuz(t, P) {
  if (t >= P.climax[1]) return 0;
  let ultimo = -Infinity;
  for (const g of P.golpes) {
    if (g > t) break;
    if (g - ultimo >= ENTRE_LUCES) ultimo = g;
  }
  return Math.exp(-(t - ultimo) * 8);
}

/**
 * Dónde se encuentran las dos barras, de 0 (todo del retador) a 1 (todo del
 * líder). Durante el duelo el empujón se exagera para que se vea: cada día
 * empuja quien iba ganando. En el reposo queda la proporción real de votos.
 */
function reparto(t, P, R) {
  const L = R.lider.serie;
  const D = R.retador.serie;
  const g = P.golpes;
  const n = g.length;
  const real = ultimo(L) / (ultimo(L) + ultimo(D));
  const lugar = (k) => (k < 0 ? 0.5 : 0.5 + Math.sign(L[k] - D[k]) * (0.05 + 0.015 * k));
  if (t < g[0]) return 0.5;
  if (t >= P.duelo[1]) return mezcla(lugar(n - 1), real, suave(avance(t, P.climax[0], P.climax[1] + 0.5)));
  const k = golpeActual(t, P);
  const hasta = k + 1 < n ? g[k + 1] : P.duelo[1];
  const dura = Math.min(0.42, (hasta - g[k]) * 0.85);
  return mezcla(lugar(k - 1), lugar(k), rebote(avance(t, g[k], g[k] + dura)));
}

/** Los votos que marca el contador de un candidato a la hora `t`. */
function cuenta(t, P, serie) {
  const g = P.golpes;
  const n = g.length;
  if (t <= g[0]) return serie[0];
  if (t >= g[n - 1]) return serie[n - 1];
  const k = golpeActual(t, P);
  return Math.round(mezcla(serie[k], serie[k + 1], avance(t, g[k], g[k + 1])));
}

// ------------------------------------------------------------ piezas

function medidas(W, H) {
  const movil = W < 560;
  const u = movil ? Math.max(0.78, Math.min(1, W / 400)) : Math.max(0.85, Math.min(1.2, W / 1000));
  return { W, H, u, movil, margen: movil ? 14 : 28 };
}

function resplandor(ctx, x, y, radio, color, alfa) {
  if (alfa <= 0 || radio <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radio);
  g.addColorStop(0, rgba(color, alfa));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - radio, y - radio, radio * 2, radio * 2);
}

/** Una chispa: estrella de cuatro puntas en invierno, pétalo en primavera. */
function chispa(ctx, forma, x, y, tam, alfa, giro, color) {
  if (alfa <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(giro);
  ctx.globalAlpha = limita(alfa);
  ctx.fillStyle = color;
  ctx.beginPath();
  if (forma === "petalo") {
    ctx.ellipse(0, 0, tam * 1.1, tam * 0.55, 0, 0, TAU);
  } else {
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? tam * 0.36 : tam * 1.15;
      const a = (i / 8) * TAU;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

/** El tamal: una hoja de maíz atada por los dos extremos. */
function tamal(ctx, r) {
  ctx.save();
  ctx.rotate(-0.32);
  ctx.fillStyle = V.hoja;
  ctx.beginPath();
  for (const lado of [-1, 1]) {
    ctx.moveTo(lado * r * 0.46, -r * 0.2);
    ctx.lineTo(lado * r * 0.9, -r * 0.34);
    ctx.lineTo(lado * r * 0.78, 0);
    ctx.lineTo(lado * r * 0.9, r * 0.34);
    ctx.lineTo(lado * r * 0.46, r * 0.2);
    ctx.closePath();
  }
  ctx.fill();
  ctx.fillStyle = V.papel;
  ctx.beginPath();
  redondeado(ctx, -r * 0.56, -r * 0.33, r * 1.12, r * 0.66, r * 0.26);
  ctx.fill();
  ctx.fillStyle = V.hoja;
  for (const dy of [-0.12, 0.1]) ctx.fillRect(-r * 0.4, r * dy, r * 0.8, r * 0.05);
  ctx.fillStyle = V.rosa;
  for (const lado of [-1, 1]) ctx.fillRect(lado * r * 0.5 - r * 0.05, -r * 0.3, r * 0.1, r * 0.6);
  ctx.restore();
}

/** El elote: la mazorca en su palito, con dos hojas. */
function elote(ctx, r) {
  ctx.save();
  ctx.rotate(0.3);
  ctx.fillStyle = V.papel;
  ctx.fillRect(-r * 0.05, r * 0.3, r * 0.1, r * 0.55);
  ctx.fillStyle = V.lima;
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.52);
    ctx.quadraticCurveTo(lado * r * 0.62, r * 0.42, lado * r * 0.48, -r * 0.12);
    ctx.quadraticCurveTo(lado * r * 0.2, r * 0.2, 0, r * 0.52);
    ctx.fill();
  }
  ctx.fillStyle = V.maiz;
  ctx.beginPath();
  redondeado(ctx, -r * 0.27, -r * 0.74, r * 0.54, r * 1.12, r * 0.27);
  ctx.fill();
  ctx.fillStyle = rgba(V.sombra, 0.55);
  ctx.beginPath();
  for (let fila = 0; fila < 5; fila++) {
    for (let col = -1; col <= 1; col++) {
      const x = col * r * 0.15;
      const y = -r * 0.56 + fila * r * 0.19;
      ctx.moveTo(x + r * 0.045, y); ctx.arc(x, y, r * 0.045, 0, TAU);
    }
  }
  ctx.fill();
  ctx.restore();
}

/** El emblema de un candidato sin dibujo propio: un rombo de papel picado con su inicial. */
function inicial(ctx, r, candidato) {
  ctx.fillStyle = candidato.color;
  ctx.beginPath();
  rombo(ctx, 0, 0, r * 0.72, r * 0.72);
  ctx.fill();
  ctx.fillStyle = V.noche;
  letra(ctx, r * 0.8, 800);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(candidato.nombre.slice(0, 1), 0, r * 0.04);
}

/** Los emblemas dibujados a mano que el teatro trae de casa. */
const EMBLEMAS = { tamal, elote };

/**
 * El dibujo de un candidato, como función `(ctx, r)`. Por orden: el dibujo
 * que el candidato trae puesto (`emblema` como función); el que lleva ese
 * nombre entre los `propios` de quien llama o entre los de casa; y si no
 * hay ninguno, el rombo con su inicial.
 */
function emblemaDe(candidato, propios) {
  const e = candidato.emblema;
  if (typeof e === "function") return e;
  const clave = e || candidato.id;
  return (propios && propios[clave]) || EMBLEMAS[clave] || ((ctx, r) => inicial(ctx, r, candidato));
}

/** El medallón de un candidato: su emblema en un círculo de noche con borde de su color. */
function medallon(ctx, x, y, r, candidato, escala, emblemas) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(escala, escala);
  ctx.fillStyle = V.noche2;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.1);
  ctx.strokeStyle = candidato.color;
  ctx.stroke();
  emblemaDe(candidato, emblemas)(ctx, r * 0.86);
  ctx.restore();
}

/** La corona de quien va arriba, apoyada en (x, y). `giro` la inclina (para cuando viene volando). */
function corona(ctx, x, y, w, escala, giro) {
  if (escala <= 0) return;
  const h = w * 0.62;
  ctx.save();
  ctx.translate(x, y);
  if (giro) ctx.rotate(giro);
  ctx.scale(escala, escala);
  ctx.fillStyle = V.cempasuchil;
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -h * 0.72); ctx.lineTo(-w / 4, -h * 0.34); ctx.lineTo(0, -h);
  ctx.lineTo(w / 4, -h * 0.34); ctx.lineTo(w / 2, -h * 0.72); ctx.lineTo(w / 2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = V.rosa;
  ctx.beginPath();
  rombo(ctx, 0, -h * 0.3, w * 0.08, w * 0.1);
  ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------ el adorno de la temporada

/** Una piñata de siete picos que cuelga y se mece. */
function pinata(ctx, x, u, giro, cuerpo, picos) {
  const cuerda = 30 * u;
  const r = 12 * u;
  ctx.save();
  ctx.translate(x, 0);
  ctx.rotate(giro);
  ctx.strokeStyle = rgba(V.papel, 0.7);
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, cuerda); ctx.stroke();
  ctx.translate(0, cuerda + r);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU - TAU / 4;
    ctx.fillStyle = picos[i % picos.length];
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.36) * r * 0.9, Math.sin(a - 0.36) * r * 0.9);
    ctx.lineTo(Math.cos(a) * r * 2.1, Math.sin(a) * r * 2.1);
    ctx.lineTo(Math.cos(a + 0.36) * r * 0.9, Math.sin(a + 0.36) * r * 0.9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = cuerpo;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.fillStyle = V.noche;
  ctx.beginPath(); rombo(ctx, 0, 0, r * 0.4, r * 0.4); ctx.fill();
  ctx.restore();
}

/** Una rama de jacaranda en flor que asoma desde una esquina. */
function rama(ctx, x, u, lado, semilla) {
  const rnd = azar(semilla);
  ctx.save();
  ctx.translate(x, 0);
  ctx.strokeStyle = "#5b4a8f";
  ctx.lineWidth = 3 * u;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-lado * 30 * u, -4);
  ctx.quadraticCurveTo(lado * 6 * u, 8 * u, lado * 34 * u, 26 * u);
  ctx.stroke();
  const tonos = [V.jacaranda, "#9d7cf0", "#d3bdff"];
  for (let i = 0; i < 16; i++) {
    const p = rnd();
    const cx = lado * (-18 + p * 56) * u + (rnd() - 0.5) * 16 * u;
    const cy = (4 + p * 24) * u + (rnd() - 0.2) * 14 * u;
    ctx.fillStyle = tonos[i % tonos.length];
    ctx.beginPath(); ctx.arc(cx, cy, (4 + rnd() * 4) * u, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = V.lima;
  ctx.beginPath(); ctx.ellipse(lado * 8 * u, 4 * u, 9 * u, 3.5 * u, lado * 0.5, 0, TAU); ctx.fill();
  ctx.restore();
}

function adornos(ctx, M, tema, tiempo) {
  const x1 = M.margen + 24 * M.u;
  const x2 = M.W - M.margen - 24 * M.u;
  if (tema.adorno === "jacaranda") {
    rama(ctx, x1, M.u, 1, 31);
    rama(ctx, x2, M.u, -1, 47);
  } else {
    pinata(ctx, x1, M.u, Math.sin(tiempo * 1.4) * 0.1, V.rosa, [V.cempasuchil, V.turquesa]);
    pinata(ctx, x2, M.u, Math.sin(tiempo * 1.2 + 2) * 0.1, V.turquesa, [V.rosa, V.lima]);
  }
}

/** Lo que flota en el aire del escenario: estrellas que titilan o pétalos que caen. */
function ambiente(ctx, M, tema, tiempo) {
  const rnd = azar(tema.forma === "petalo" ? 77 : 55);
  for (let i = 0; i < 12; i++) {
    const x0 = rnd() * M.W;
    const y0 = rnd() * M.H;
    const fase = rnd() * TAU;
    const tam = (2 + rnd() * 2.5) * M.u;
    if (tema.forma === "petalo") {
      const y = (y0 + tiempo * (10 + 8 * rnd()) * M.u) % (M.H + 20) - 10;
      const x = x0 + Math.sin(tiempo * 0.8 + fase) * 12 * M.u;
      chispa(ctx, "petalo", x, y, tam * 1.3, 0.5, fase + tiempo * 0.6, i % 2 ? V.jacaranda : "#d3bdff");
    } else {
      chispa(ctx, "estrella", x0, y0 * 0.62, tam, 0.22 + 0.2 * Math.sin(tiempo * 1.2 + fase), fase, V.papel);
    }
  }
}

// ------------------------------------------------------------ el marcador

/** Parte un nombre en dos renglones, si no cabe en uno, y lo que sobre lo corta. */
function renglones(ctx, texto, ancho) {
  if (ctx.measureText(texto).width <= ancho) return [texto];
  const partes = texto.split(" ");
  let uno = "";
  while (partes.length && ctx.measureText(uno ? `${uno} ${partes[0]}` : partes[0]).width <= ancho) uno = uno ? `${uno} ${partes.shift()}` : partes.shift();
  if (!uno) { // una sola palabra larga, o una lengua sin espacios
    let corta = partes.join(" ");
    while (corta.length > 1 && ctx.measureText(corta).width > ancho) corta = corta.slice(0, -1);
    uno = corta;
    partes.splice(0, partes.length, texto.slice(corta.length).trim());
  }
  let dos = partes.join(" ");
  if (dos && ctx.measureText(dos).width > ancho) {
    while (dos.length > 1 && ctx.measureText(`${dos}…`).width > ancho) dos = dos.slice(0, -1);
    dos = `${dos.trim()}…`;
  }
  return dos ? [uno, dos] : [uno];
}

/**
 * El tema con los votos de hoy, en barras: el segundo momento de la función
 * (components/Teatro.tsx), después de que el duelo dice quién gana y con la
 * marimba tocando a un lado. Antes abría la función y adelantaba el final.
 * Las barras crecen de abajo hacia arriba; la primera llega al último, con su
 * corona. Con más de ocho salen los ocho primeros: los demás esperan en la
 * cinta. `caja`: de qué renglón a qué renglón (`arriba`, `abajo`). `t`, en
 * segundos desde que sale.
 */
function marcador(ctx, t, W, H, caja, contienda, rotulos, alfa = 1) {
  if (alfa <= 0) return;
  const M = medidas(W, H);
  const filas = contienda.candidatos.slice().sort((a, b) => ultimo(b.serie) - ultimo(a.serie)).slice(0, 8);
  const cima = ultimo(filas[0].serie);
  const tope = Math.max(1, cima);
  const altoFila = (caja.abajo - caja.arriba) / filas.length;
  const barra = Math.min(34 * M.u, altoFila * 0.6);
  const etiqueta = M.movil ? 104 : 190;
  // Sitio para el número y para el botón de saltar, que va en la esquina.
  const valor = M.movil ? 96 : 116;
  const x0 = M.margen + etiqueta;
  const largo = W - M.margen - valor - x0;
  ctx.save();
  filas.forEach((f, i) => {
    const sale = 0.35 + 0.34 * (filas.length - 1 - i);
    const p = suave(avance(t, sale, sale + 0.55));
    if (p <= 0) return;
    const y = caja.arriba + altoFila * (i + 0.5);
    const w = Math.max(largo * (ultimo(f.serie) / tope) * p, barra);
    ctx.globalAlpha = alfa * Math.min(1, p * 2);
    ctx.fillStyle = V.papel;
    const px = Math.min(M.movil ? 16 : 22, altoFila * 0.6);
    letra(ctx, px, 800);
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    // Un nombre largo va en dos renglones más chicos, no apretado en uno.
    if (ctx.measureText(f.nombre).width <= etiqueta - 4) ctx.fillText(f.nombre, x0 - 10, y);
    else {
      const chica = Math.max(10, Math.min(px * 0.78, altoFila * 0.46));
      letra(ctx, chica, 800);
      const dos = renglones(ctx, f.nombre, etiqueta - 4);
      dos.forEach((s, k) => ctx.fillText(s, x0 - 10, y + (k - (dos.length - 1) / 2) * chica * 1.02));
    }
    ctx.fillStyle = f.color;
    ctx.beginPath(); redondeado(ctx, x0, y - barra / 2, w, barra, barra / 2); ctx.fill();
    ctx.fillStyle = V.papel;
    letra(ctx, Math.min(M.movil ? 14 : 18, altoFila * 0.55), 700, CUERPO);
    ctx.textAlign = "left";
    ctx.fillText(rotulos.numero(Math.round(ultimo(f.serie) * p)), x0 + w + 8, y);
    // La corona es de quien va arriba, o de cada quien si van empatados. Sin votos no hay corona.
    if (ultimo(f.serie) === cima && cima > 0) corona(ctx, x0 + w - barra * 0.6, y - barra * 0.42, barra * 1.1, rebote(avance(t, sale + 0.5, sale + 0.9)), 0);
  });
  ctx.restore();
}

// ------------------------------------------------------------ el duelo

function focos(ctx, M, tema, t, x, fuerza, barrido) {
  if (fuerza <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const lista = [[M.W * 0.06, tema.luces[0], 0], [M.W * 0.94, tema.luces[1], 1.7]];
  for (const [fx, color, fase] of lista) {
    const cx = x + Math.sin(t * 2.1 + fase) * M.W * 0.1 * barrido;
    const medio = Math.max(40, M.W * 0.075);
    ctx.beginPath();
    ctx.moveTo(fx - 5, -10); ctx.lineTo(fx + 5, -10);
    ctx.lineTo(cx + medio, M.H + 10); ctx.lineTo(cx - medio, M.H + 10);
    ctx.closePath();
    ctx.fillStyle = rgba(color, 0.13 * fuerza);
    ctx.fill();
  }
  ctx.restore();
}

function chispas(ctx, M, tema, t, P, x, y) {
  const g = P.golpes;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // Las de cada golpe: un abanico hacia arriba, mayor con cada día.
  for (let k = 0; k < g.length; k++) {
    const edad = t - g[k];
    if (edad < 0 || edad > 0.95) continue;
    const rnd = azar(1009 + k * 97);
    const n = Math.round((9 + 3 * k) * P.chispas);
    for (let i = 0; i < n; i++) {
      const ang = -TAU / 4 + (rnd() - 0.5) * 2.5;
      const v = (140 + rnd() * 300) * M.u;
      const vida = 0.5 + rnd() * 0.4;
      const tam = (3 + rnd() * 4) * M.u;
      if (edad > vida) continue;
      const px = x + Math.cos(ang) * v * edad;
      const py = y + Math.sin(ang) * v * edad + 310 * M.u * edad * edad;
      chispa(ctx, tema.forma, px, py, tam, 1 - edad / vida, ang + edad * 6, tema.chispas[i % tema.chispas.length]);
    }
  }
  // Las del roce: saltan todo el duelo, más seguidas hacia el final.
  const ritmo = 26 * P.chispas;
  const desde = Math.max(0, Math.ceil((t - 0.45 - g[0]) * ritmo));
  const hasta = Math.floor((t - g[0]) * ritmo);
  for (let i = desde; i <= hasta; i++) {
    const nace = g[0] + i / ritmo;
    if (nace > P.duelo[1]) break;
    const rnd = azar(5003 + i);
    const sale = rnd() < 0.3 + 0.7 * avance(nace, g[0], P.duelo[1]);
    const ang = -TAU / 4 + (rnd() - 0.5) * 1.6;
    const v = (70 + rnd() * 150) * M.u;
    const tam = (2 + rnd() * 2.5) * M.u;
    if (!sale) continue;
    const edad = t - nace;
    const px = x + Math.cos(ang) * v * edad;
    const py = y + Math.sin(ang) * v * edad + 260 * M.u * edad * edad;
    chispa(ctx, tema.forma, px, py, tam, 1 - edad / 0.45, ang + edad * 5, tema.chispas[i % tema.chispas.length]);
  }
  ctx.restore();
}

// ------------------------------------------------------------ el clímax, que se cambia
//
// El clímax es una pieza suelta: un objeto con estas partes, todas puras
// (el mismo segundo da el mismo dibujo) y todas opcionales:
//  - fondo(ctx, E): su luz. Va detrás de las barras, que conservan su color.
//  - escena(ctx, E): lo que cuelga sobre el duelo. Va delante de las barras
//    y detrás del rótulo del día y de las chispas.
//  - frente(ctx, E): lo que vuela por delante de todo.
//  - corona(t, P): el tamaño de la corona de quien va arriba (0, no está; 1, puesta).
//  - notas(P): las notas del clímax, con la forma de las de sound.ts.
// Las tres primeras se llaman durante todo el duelo: cada una decide cuándo
// pinta. `E` es la escena de ese cuadro:
//   { t, P, M, tema, x, y, pista: { izq, der, y, alto, r }, corona: { x, y, w }, contienda, lider, retador, emblemas }
// donde (x, y) es el punto donde chocan las barras y `corona` es dónde
// descansa la corona de quien va arriba.

/** La luz del clímax: un solo destello y rayos que giran. Va detrás de las barras, que conservan su color. */
function luzDelClimax(ctx, M, tema, t, P, x, y) {
  const p = avance(t, P.climax[0], P.climax[1]);
  if (!P.luces || t < P.climax[0] || p >= 1) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = rgba(V.papel, 0.3 * (1 - p) ** 3);
  ctx.fillRect(0, 0, M.W, M.H);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + t * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a - 0.06) * M.W, y + Math.sin(a - 0.06) * M.W);
    ctx.lineTo(x + Math.cos(a + 0.06) * M.W, y + Math.sin(a + 0.06) * M.W);
    ctx.closePath();
    ctx.fillStyle = rgba(tema.luces[i % 2], 0.26 * (1 - p));
    ctx.fill();
  }
  ctx.restore();
}

/** El clímax por delante: un anillo que se abre y el papel picado que sale volando. */
function climax(ctx, M, tema, t, P, x, y) {
  const edad = t - P.climax[0];
  if (edad < 0) return;
  const p = avance(t, P.climax[0], P.climax[1]);
  if (p < 1) {
    ctx.save();
    ctx.strokeStyle = rgba(V.papel, 1 - p);
    ctx.lineWidth = Math.max(1, 7 * M.u * (1 - p));
    ctx.beginPath(); ctx.arc(x, y, suave(p) * M.W * 0.42, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // El papel picado que sale volando y cae mientras todo se calma.
  if (t >= P.fin - 0.05) return;
  const rnd = azar(9001);
  const n = Math.round(64 * P.chispas);
  const freno = (1 - Math.exp(-2.2 * edad)) / 2.2;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const ang = -TAU / 4 + (rnd() - 0.5) * TAU * 0.9;
    const v = (180 + rnd() * 440) * M.u;
    const w = (6 + rnd() * 6) * M.u;
    const h = (4 + rnd() * 6) * M.u;
    const giro = rnd() * TAU + edad * (rnd() - 0.5) * 10;
    const color = PAPELES[Math.floor(rnd() * PAPELES.length)];
    ctx.save();
    ctx.translate(x + Math.cos(ang) * v * freno, y + Math.sin(ang) * v * freno + 150 * M.u * edad * edad);
    ctx.rotate(giro);
    ctx.globalAlpha = 1 - avance(t, P.fin - 0.7, P.fin - 0.05);
    ctx.fillStyle = color;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.restore();
}

/** El clímax de siempre: destello, rayos, anillo y papel picado, con el acorde abierto. */
const CLIMAX_DESTELLO = {
  id: "destello",
  fondo: (ctx, E) => luzDelClimax(ctx, E.M, E.tema, E.t, E.P, E.x, E.y),
  frente: (ctx, E) => climax(ctx, E.M, E.tema, E.t, E.P, E.x, E.y),
  corona: (t, P) => rebote(avance(t, P.climax[0] + 0.3, P.climax[0] + 0.8)),
  notas(P) {
    const c = P.climax[0];
    const notas = [];
    for (const f of [392, 587.33, 783.99, 987.77]) notas.push(marimba(f, c, 0.17, 1.3));
    notas.push(palma(c, 0.2));
    for (let i = 0; i < 4; i++) notas.push(sonaja(c + 0.05 + i * 0.07, 0.07 - i * 0.012));
    return notas;
  },
};

function duelo(ctx, M, tema, c, R, t, P, tiempoQuieto, op) {
  const C = op.climax || CLIMAX_DESTELLO;
  const rotulos = op.rotulos;
  const g = P.golpes;
  const izq = M.margen;
  const der = M.W - M.margen;
  const ancho = der - izq;
  const alto = Math.round(Math.min(58 * M.u, M.H * 0.2));
  const y = Math.round(M.H * 0.64);
  const r = alto * 0.8;
  const s = reparto(t, P, R);
  const xm = izq + ancho * s;
  const entrada = entra(avance(t, P.duelo[0], g[0]));
  const centro = izq + ancho / 2;
  // Abren enteros, cada uno en su esquina de la pista.
  const orilla = r * 2.1;
  const cabezaL = t < g[0] ? mezcla(izq + orilla, centro, entrada) : xm;
  const cabezaR = t < g[0] ? mezcla(der - orilla, centro, entrada) : xm;
  const imp = impulso(t, P);
  const luz = impulsoDeLuz(t, P);
  const calma = avance(t, P.climax[1], P.fin);
  const pelea = avance(t, g[0], P.duelo[1]) * (1 - calma);
  // Los dos están en su esquina desde el primer cuadro; los votos y el día llegan con el primer choque.
  const aparece = 1;
  const cuentan = avance(t, g[0], g[0] + 0.3);
  // Los medallones chocan en el punto de encuentro y rebotan un poco.
  const hueco = r * 0.28 * imp;
  const golpe = 1 + 0.16 * imp;
  const xL = cabezaL - r * 0.92 - hueco;
  const xR = cabezaR + r * 0.92 + hueco;
  // La escena de este cuadro, para el clímax que toque.
  const E = {
    t, P, M, tema, x: xm, y, pista: { izq, der, y, alto, r },
    // Con empate la corona no es de ninguno: se posa entre los dos.
    corona: { x: R.margen === 0 ? xm : xL, y: y - r * 0.92, w: r * 0.9 },
    contienda: c, lider: R.lider, retador: R.retador, emblemas: op.emblemas,
  };

  // Las luces: dos focos y el resplandor del choque.
  const respiro = P.respira && t > P.fin ? 0.06 * Math.sin((TAU * (tiempoQuieto - P.fin)) / 4.5) : 0;
  if (P.luces) focos(ctx, M, tema, t, xm, aparece * mezcla(0.35 + 0.65 * pelea, 0.3, calma), 1 - calma);
  if (t >= g[0]) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    resplandor(ctx, xm, y, (70 + 130 * pelea + 90 * luz) * M.u, tema.luces[0], 0.2 + 0.25 * pelea + 0.35 * luz + respiro);
    ctx.restore();
  }
  if (C.fondo) C.fondo(ctx, E);

  ctx.save();
  ctx.globalAlpha = aparece;
  if (P.temblor && imp > 0.02) ctx.translate(Math.sin(t * 90) * imp * 3 * M.u, Math.cos(t * 70) * imp * 2 * M.u);

  // La pista y las dos barras de papel.
  ctx.save();
  ctx.beginPath(); redondeado(ctx, izq, y - alto / 2, ancho, alto, alto / 2); ctx.clip();
  ctx.fillStyle = V.noche3;
  ctx.fillRect(izq, y - alto / 2, ancho, alto);
  ctx.fillStyle = R.lider.color;
  ctx.fillRect(izq, y - alto / 2, cabezaL - izq, alto);
  ctx.fillStyle = R.retador.color;
  ctx.fillRect(cabezaR, y - alto / 2, der - cabezaR, alto);
  // Los rombos recortados viajan con cada barra: así se nota el empujón.
  ctx.fillStyle = rgba(V.noche, 0.26);
  ctx.beginPath();
  const paso = 30 * M.u;
  for (let i = 3; i * paso < ancho; i++) {
    rombo(ctx, cabezaL - i * paso, y, 6 * M.u, 6 * M.u);
    rombo(ctx, cabezaR + i * paso, y, 6 * M.u, 6 * M.u);
  }
  ctx.fill();
  ctx.restore();

  // Nombres y contadores, cada uno en su orilla.
  const tamNombre = M.movil ? 22 : 30;
  const tamCuenta = M.movil ? 18 : 24;
  const yCuenta = y - r - 10 * M.u;
  const yNombre = yCuenta - tamCuenta - 4;
  ctx.textBaseline = "alphabetic";
  for (const [quien, x, lado] of [[R.lider, izq, "left"], [R.retador, der, "right"]]) {
    ctx.textAlign = lado;
    ctx.fillStyle = V.papel;
    letra(ctx, tamNombre, 800);
    // Cada nombre cabe en su mitad: uno largo va en dos renglones, o en un celular se enciman.
    const lineas = renglones(ctx, quien.nombre, ancho / 2 - 36 * M.u);
    if (lineas.length > 1) letra(ctx, tamNombre * 0.86, 800);
    lineas.forEach((s, k) => ctx.fillText(s, x, yNombre - (lineas.length - 1 - k) * tamNombre * 0.9));
    ctx.globalAlpha = cuentan;
    ctx.fillStyle = quien.color;
    letra(ctx, tamCuenta, 800);
    ctx.fillText(rotulos.numero(cuenta(t, P, quien.serie)), x, yCuenta);
    ctx.globalAlpha = aparece;
  }

  medallon(ctx, xL, y, r, R.lider, golpe, op.emblemas);
  medallon(ctx, xR, y, r, R.retador, golpe, op.emblemas);
  corona(ctx, E.corona.x, E.corona.y, E.corona.w, (C.corona || CLIMAX_DESTELLO.corona)(t, P));
  ctx.restore();

  if (C.escena) C.escena(ctx, E);

  // La etiqueta del día, arriba y al centro.
  const k = Math.max(0, golpeActual(t, P));
  const texto = rotulos.dias[Math.min(k, rotulos.dias.length - 1)] || "";
  letra(ctx, M.movil ? 13 : 15, 700, CUERPO);
  const anchoTexto = ctx.measureText(texto).width + 22;
  const yDia = 24 * M.u;
  ctx.save();
  ctx.globalAlpha = cuentan;
  ctx.translate(M.W / 2, yDia);
  const latido = 1 + 0.12 * imp;
  ctx.scale(latido, latido);
  ctx.fillStyle = V.papel;
  ctx.beginPath(); redondeado(ctx, -anchoTexto / 2, -13, anchoTexto, 26, 13); ctx.fill();
  ctx.fillStyle = V.noche;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(texto, 0, 1);
  ctx.restore();

  if (t >= g[0] && t < P.climax[1] + 0.2) chispas(ctx, M, tema, t, P, xm, y - alto * 0.1);
  if (C.frente) C.frente(ctx, E);
}

// ------------------------------------------------------------ la función

/**
 * Dibuja el cuadro del segundo `t`. Opciones: `calidad` ("completa",
 * "ligera" o "quieta"), `tema` ("invierno" o "primavera"), `contienda`,
 * `climax` (por omisión, `CLIMAX_DESTELLO`), `rotulos` (por omisión, en
 * español), `emblemas` (dibujos por nombre, además de los de casa) y, para
 * no recalcularlo en cada cuadro, `plan`.
 */
function dibuja(ctx, t, W, H, opciones) {
  const c = (opciones && opciones.contienda) || CONTIENDA;
  const op = Object.assign({}, opciones, { rotulos: (opciones && opciones.rotulos) || rotulosBase(c) });
  const quieta = op.calidad === "quieta";
  // "Quieta" enseña el reposo más sereno: el de la función ligera, sin focos.
  const P = quieta ? plan("ligera", c) : op.plan || plan(op.calidad, c);
  const tema = TEMAS[op.tema] || TEMAS.invierno;
  const R = resumen(c);
  const M = medidas(W, H);
  // Lo que se mece o flota solo se mueve en la función completa.
  const vivo = !quieta && P.calidad === "completa";
  const reloj = vivo ? t : P.fin;
  if (quieta) t = P.fin;

  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = V.noche;
  ctx.fillRect(0, 0, W, H);
  ambiente(ctx, M, tema, reloj);
  duelo(ctx, M, tema, c, R, t, P, reloj, op);
  adornos(ctx, M, tema, reloj);
  ctx.restore();
}

// ------------------------------------------------------------ la música

const marimba = (freq, at, gain, length) => ({ freq, at, length: length || 0.4, gain, wave: "sine", voice: "marimba" });
const palma = (at, gain) => ({ freq: 1500, at, length: 0.09, gain: gain || 0.14, wave: "sine", voice: "palma" });
const sonaja = (at, gain) => ({ freq: 6500, at, length: 0.08, gain: gain || 0.06, wave: "sine", voice: "sonaja" });

/**
 * Las notas de la función, con la forma de las de frontend/lib/sound.ts
 * (`at` en segundos desde el inicio). Las del clímax las pone el clímax
 * que toque (por omisión, el destello).
 */
function partitura(P, climaxElegido) {
  const SOL4 = 392, LA4 = 440, SI4 = 493.88, DO5 = 523.25, RE5 = 587.33, MI5 = 659.25, FA5 = 739.99;
  const SOL5 = 783.99, LA5 = 880, SI5 = 987.77;
  const escala = [SOL4, LA4, SI4, DO5, RE5, MI5, FA5, SOL5, LA5, SI5];
  const notas = [];
  // Tres teclas que abren el telón.
  [SOL4, SI4, RE5].forEach((f, i) => notas.push(marimba(f, P.presenta[0] + 0.1 + i * 0.16, 0.07, 0.3)));
  // Duelo: cada golpe sube un escalón, en terceras, con una palmada.
  P.golpes.forEach((at, k) => {
    const i = Math.min(k, escala.length - 3);
    notas.push(marimba(escala[i], at, 0.1 + 0.01 * k, 0.3), marimba(escala[i + 2], at, 0.07 + 0.008 * k, 0.3));
    notas.push(palma(at, 0.09 + 0.012 * k));
    if (P.calidad === "completa" && k + 1 < P.golpes.length) notas.push(sonaja((at + P.golpes[k + 1]) / 2, 0.04 + 0.004 * k));
  });
  // Clímax: lo que traiga el clímax elegido (el de siempre: acorde abierto, palmas y sonaja).
  const climaxDeHoy = climaxElegido && climaxElegido.notas ? climaxElegido : CLIMAX_DESTELLO;
  for (const n of climaxDeHoy.notas(P)) notas.push(n);
  // Reposo: la marimba baja despacio y descansa.
  [RE5, SI4, SOL4].forEach((f, i) => notas.push(marimba(f, P.climax[1] + 0.15 + i * 0.3, 0.06, 0.7)));
  return notas;
}

/**
 * Toca las notas en un AudioContext que ya puede sonar. `sale`: por dónde, si no
 * es directo a la bocina (en el sitio, la salida de la música: lib/sound.ts).
 * Devuelve una función que calla todo (para "Saltar").
 */
function tocar(audio, notas, sale = audio.destination) {
  const salida = audio.createGain();
  salida.gain.value = 1;
  const compresor = audio.createDynamicsCompressor();
  compresor.threshold.value = -14;
  compresor.ratio.value = 4;
  salida.connect(compresor);
  compresor.connect(sale);
  const ruido = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  const datos = ruido.getChannelData(0);
  for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
  const ahora = audio.currentTime + 0.03;
  for (const n of notas) {
    const t0 = ahora + n.at;
    const g = audio.createGain();
    g.connect(salida);
    if (n.voice === "marimba") {
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(n.gain, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.length);
      for (const [multiplo, parte] of [[1, 1], [4, 0.22]]) {
        const o = audio.createOscillator();
        const parcial = audio.createGain();
        parcial.gain.value = parte;
        o.type = "sine";
        o.frequency.value = n.freq * multiplo;
        o.connect(parcial); parcial.connect(g);
        o.start(t0); o.stop(t0 + n.length + 0.05);
      }
    } else {
      const fuente = audio.createBufferSource();
      fuente.buffer = ruido;
      const filtro = audio.createBiquadFilter();
      filtro.type = n.voice === "palma" ? "bandpass" : "highpass";
      filtro.frequency.value = n.freq;
      g.gain.setValueAtTime(n.gain, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.length);
      fuente.connect(filtro); filtro.connect(g);
      fuente.start(t0, Math.random() * 0.5); fuente.stop(t0 + n.length + 0.05);
    }
  }
  return () => {
    try {
      salida.gain.cancelScheduledValues(audio.currentTime);
      salida.gain.setTargetAtTime(0.0001, audio.currentTime, 0.03);
    } catch (e) { /* ya no hay nada que callar */ }
  };
}

/** Lo que usa una pieza de fuera (otro clímax, otro set) para dibujar con la misma mano que el teatro. */
const taller = {
  TAU, PAPELES, limita, avance, suave, entra, rebote, mezcla, azar, rgba, redondeado, rombo, letra,
  resplandor, chispa, corona, medidas, golpeActual, impulso, impulsoDeLuz, luzDelClimax, marimba, palma, sonaja,
  ambiente, adornos, focos, medallon, renglones,
};

const Teatro = {
  V, TEMAS, CONTIENDA, EMBLEMAS, CLIMAX_DESTELLO, LENGUA_BASE, resumen, puntajeDeRina, plan, reparto, cuenta,
  dibuja, marcador, partitura, tocar, miles, rotulosDe, emblemaDe, taller,
};

export default Teatro;
export { V, TEMAS, CONTIENDA, CLIMAX_DESTELLO, resumen, puntajeDeRina, plan, dibuja, partitura, tocar, rotulosDe, taller };
