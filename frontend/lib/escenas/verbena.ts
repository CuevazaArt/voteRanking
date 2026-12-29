// @ts-nocheck: el dibujo es JavaScript llano pasado tal cual del banco de contenido
// (banco-contenido/06-animaciones, 17 dic 2026), como lib/teatro/escenario.ts. Los
// tipos de lo que entra y sale viven en lib/escenas/index.ts.
// Animaciones elaboradas de voteRanking: borradores del banco de contenido
// (17 de diciembre de 2026).
//
// Cada animación es una función pura `dibuja(ctx, t, ancho, alto, opciones)`:
// el mismo segundo da siempre el mismo cuadro. Así se puede pausar, probar,
// grabar en video y mostrar una imagen fija (`quieto`) cuando la persona pide
// reducir movimiento.
//
// Estilo Verbena: papel recortado de colores planos sobre la noche de feria,
// los colores de frontend/lib/verbena.ts y las gemas del logo A (diamante del
// primer lugar, rubíes del segundo, esmeraldas del tercero). Todo se traza
// aquí: no hay imágenes ni audios de terceros. Las tarjetas de los candidatos
// son los dibujos propios del banco (public/scenes/).
//

import { escribirNumero } from "../numeros.ts";

// ------------------------------------------------------------ identidad

const V = {
  noche: "#1a1430", noche2: "#251d45", noche3: "#30265a", linea: "#40337a",
  papel: "#fff4e4", tenue: "#c4b9dd", tinta: "#120e22",
  cempasuchil: "#ffb52e", sombra: "#a86a00", rosa: "#ff5fa8", turquesa: "#2fd6c3",
  jacaranda: "#b794ff", lima: "#bde84a", mandarina: "#ff8a4c", base: "#b9b3c6",
};
const PAPELES = [V.rosa, V.cempasuchil, V.turquesa, V.jacaranda, V.lima, V.papel];
// Las letras se pueden cambiar con `usarLetras` (el sitio sirve las suyas con otro nombre).
let LETRA = '"Bricolage Grotesque", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
let LETRA_TEXTO = '"Atkinson Hyperlegible Next", "Segoe UI", Arial, sans-serif';

// ------------------------------------------------------------ utilidades

const TAU = Math.PI * 2;
const limita = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const avance = (t, a, b) => limita((t - a) / (b - a));
const mezcla = (a, b, p) => a + (b - a) * p;
const suave = (p) => 1 - (1 - p) ** 3;
const suave5 = (p) => 1 - (1 - p) ** 5;
const entraSale = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const acelera = (p) => p * p * p;
const rebote = (p) => { const c = 1.9; const q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; };
const elastico = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (-10 * p) * Math.sin((p * 10 - 0.75) * (TAU / 3)) + 1);
/** Un golpe que sube y baja: 0 → 1 → 0 entre a y b. */
const pulso = (t, a, b) => { const p = avance(t, a, b); return p <= 0 || p >= 1 ? 0 : Math.sin(p * Math.PI); };

function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const hexA = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
function mezclaColor(a, b, p) {
  const [x, y] = [hexA(a), hexA(b)];
  return `rgb(${x.map((v, i) => Math.round(mezcla(v, y[i], p))).join(",")})`;
}
const aclara = (c, p) => mezclaColor(c, "#ffffff", p);
const oscurece = (c, p) => mezclaColor(c, V.tinta, p);
function conAlfa(c, a) { const [r, g, b] = hexA(c); return `rgba(${r},${g},${b},${a})`; }

/** Medidas del escenario. `u` vale 1 en uno de 1600 por 900. */
function medidas(W, H) {
  const retrato = H > W * 1.1;
  const u = retrato ? Math.min(W / 1000, H / 1600) : Math.min(W / 1600, H / 900);
  return { W, H, u, retrato, cx: W / 2, suelo: H - (retrato ? 300 : 110) * u };
}

// ------------------------------------------------------------ formas

function rombo(ctx, x, y, rx, ry) {
  ctx.moveTo(x, y - ry); ctx.lineTo(x + rx, y); ctx.lineTo(x, y + ry); ctx.lineTo(x - rx, y); ctx.closePath();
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

function estrella(ctx, x, y, r1, r2, puntas, giro) {
  for (let i = 0; i < puntas * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = giro + (i * Math.PI) / puntas - Math.PI / 2;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}

/**
 * Una columna del podio con el tope de su lugar, como el logo A:
 * 1 = tres festones, 2 = tope redondo, 3 = muesca en V, otro = recta.
 */
function columna(ctx, x, base, w, h, color, tope) {
  if (h <= 0) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  const top = base - h;
  if (tope === 1) {
    const r = w / 6;
    ctx.moveTo(x, base); ctx.lineTo(x, top + r);
    for (let i = 0; i < 3; i++) ctx.arc(x + r + i * 2 * r, top + r, r, Math.PI, 0);
    ctx.lineTo(x + w, base);
  } else if (tope === 2) {
    const r = Math.min(w / 2, h);
    ctx.moveTo(x, base); ctx.lineTo(x, top + r);
    ctx.arc(x + w / 2, top + r, w / 2, Math.PI, 0);
    ctx.lineTo(x + w, base);
  } else if (tope === 3) {
    const r = Math.min(w * 0.12, h / 3);
    ctx.moveTo(x, base); ctx.lineTo(x, top + r); ctx.quadraticCurveTo(x, top, x + r, top);
    ctx.lineTo(x + w * 0.32, top); ctx.lineTo(x + w / 2, top + w * 0.12); ctx.lineTo(x + w * 0.68, top);
    ctx.lineTo(x + w - r, top); ctx.quadraticCurveTo(x + w, top, x + w, top + r); ctx.lineTo(x + w, base);
  } else {
    const r = Math.min(w * 0.14, h / 2);
    ctx.moveTo(x, base); ctx.lineTo(x, top + r); ctx.quadraticCurveTo(x, top, x + r, top);
    ctx.lineTo(x + w - r, top); ctx.quadraticCurveTo(x + w, top, x + w, top + r); ctx.lineTo(x + w, base);
  }
  ctx.closePath();
  ctx.fill();
}

const GEMAS = {
  diamante: { claro: "#f4fbff", medio: "#d7ecf7", oscuro: "#a7b6c2", borde: "#3b3046" },
  rubi: { claro: "#ff7aa6", medio: "#e91e63", oscuro: "#a8104a", borde: "#3d0d22" },
  esmeralda: { claro: "#6ff59a", medio: "#26c45a", oscuro: "#14853a", borde: "#0f2e1a" },
  zafiro: { claro: "#8fd0ff", medio: "#2f8bff", oscuro: "#1a4fb8", borde: "#101e44" },
};

/** Una gema tallada, como las del logo A. `giro` de 0 a 1 la hace girar sobre su eje. */
function gema(ctx, x, y, s, tipo = "diamante", giro = 0, brillo = 0) {
  const g = GEMAS[tipo] || GEMAS.diamante;
  const ancho = Math.cos(giro * TAU);
  const rx = s * 0.62 * Math.max(0.08, Math.abs(ancho));
  const ry = s;
  const b = s * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = g.borde;
  ctx.beginPath(); rombo(ctx, 0, 0, rx + b * Math.max(0.3, Math.abs(ancho)), ry + b); ctx.fill();
  ctx.fillStyle = g.medio;
  ctx.beginPath(); rombo(ctx, 0, 0, rx, ry); ctx.fill();
  // Facetas: la mitad derecha en sombra (se cambia de lado al girar), la corona clara.
  const lado = ancho >= 0 ? 1 : -1;
  ctx.fillStyle = g.oscuro;
  ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(lado * rx, 0); ctx.lineTo(lado * rx * 0.35, -ry * 0.15); ctx.closePath(); ctx.fill();
  ctx.fillStyle = g.claro;
  ctx.beginPath(); ctx.moveTo(0, -ry); ctx.lineTo(-lado * rx, 0); ctx.lineTo(-lado * rx * 0.2, -ry * 0.1); ctx.lineTo(lado * rx * 0.35, -ry * 0.15); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath(); ctx.arc(-lado * rx * 0.35, -ry * 0.42, s * 0.07, 0, TAU); ctx.fill();
  if (brillo > 0) {
    ctx.globalAlpha = brillo;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); estrella(ctx, -lado * rx * 0.45, -ry * 0.5, s * 0.55, s * 0.07, 4, 0); ctx.fill();
  }
  ctx.restore();
}

/** Rayos de luz que giran detrás de algo, en papel translúcido. */
function rayos(ctx, x, y, r, t, color, alfa, n = 14, ancho = 0.42) {
  if (alfa <= 0) return;
  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = t * 0.35 + (i * TAU) / n;
    const da = (TAU / n) * ancho * 0.5;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a - da) * r, y + Math.sin(a - da) * r);
    ctx.lineTo(x + Math.cos(a + da) * r, y + Math.sin(a + da) * r);
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

/** Un anillo que se abre: la onda de un golpe. */
function onda(ctx, x, y, t, t0, dura, rMax, color, grosor) {
  const p = avance(t, t0, t0 + dura);
  if (p <= 0 || p >= 1) return;
  ctx.save();
  ctx.globalAlpha = (1 - p) * 0.9;
  ctx.strokeStyle = color;
  ctx.lineWidth = grosor * (1 - p * 0.7);
  ctx.beginPath(); ctx.arc(x, y, rMax * suave(p), 0, TAU); ctx.stroke();
  ctx.restore();
}

/** Destellos de cuatro puntas que nacen y se apagan alrededor de un punto. */
function chispas(ctx, x, y, t, t0, r, n, semilla, colores = [V.papel, V.cempasuchil]) {
  const az = azar(semilla);
  for (let i = 0; i < n; i++) {
    const a = az() * TAU, d = r * (0.4 + az() * 0.8), ini = t0 + az() * 0.5, dura = 0.35 + az() * 0.4;
    const p = pulso(t, ini, ini + dura);
    if (p <= 0) continue;
    ctx.fillStyle = colores[i % colores.length];
    ctx.beginPath();
    estrella(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.16 * p, r * 0.03 * p, 4, 0);
    ctx.fill();
  }
}

// ------------------------------------------------------------ escenario

/** La noche de la feria: fondo plano, un halo suave y estrellas que titilan. */
function fondo(ctx, m, t, { halo = 0.5, haloColor = V.rosa, semilla = 7 } = {}) {
  const { W, H, u } = m;
  ctx.fillStyle = V.noche;
  ctx.fillRect(0, 0, W, H);
  // Halo de la plaza: círculos planos translúcidos, sin degradado.
  if (halo > 0) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = conAlfa(i % 2 ? V.jacaranda : haloColor, 0.035 * halo);
      ctx.beginPath(); ctx.arc(W / 2, H * 0.42, (380 + i * 150) * u, 0, TAU); ctx.fill();
    }
  }
  const az = azar(semilla);
  const n = Math.round((W * H) / (26000 * Math.max(0.6, u * u)));
  for (let i = 0; i < n; i++) {
    const x = az() * W, y = az() * H * 0.8, r = (0.8 + az() * 1.6) * u, f = az() * TAU, c = az();
    const tit = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * (1.2 + c * 2) + f));
    ctx.globalAlpha = tit * 0.7;
    ctx.fillStyle = c < 0.15 ? V.cempasuchil : c < 0.25 ? V.turquesa : V.papel;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Una bandera de papel picado: rectángulo con fleco de picos y calados. */
function bandera(ctx, x, y, w, h, color, giro, vuelo) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(giro);
  ctx.transform(1, 0, vuelo, 1, 0, 0);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.lineTo(w / 2, h * 0.82);
  const picos = 5;
  for (let i = picos; i >= 0; i--) {
    const px = -w / 2 + (w * i) / picos;
    ctx.lineTo(px, i % 2 ? h : h * 0.82);
  }
  ctx.closePath();
  // Calados: un rombo al centro y cuatro puntos.
  rombo(ctx, 0, h * 0.42, w * 0.16, h * 0.17);
  for (const [dx, dy] of [[-0.28, 0.2], [0.28, 0.2], [-0.28, 0.62], [0.28, 0.62]]) {
    ctx.moveTo(dx * w + w * 0.05, dy * h); ctx.arc(dx * w, dy * h, w * 0.05, 0, TAU);
  }
  ctx.fill("evenodd");
  ctx.restore();
}

/**
 * Un cordel de banderines de papel picado de lado a lado.
 * `caida` de 0 a 1 lo hace bajar desde arriba; `viento` agita las banderas.
 */
function banderines(ctx, m, t, { y = 0, caida = 1, viento = 1, semilla = 3, colores = PAPELES, tam = 1 } = {}) {
  const { W, u } = m;
  const w = 64 * u * tam, h = 78 * u * tam, paso = w * 1.18;
  const n = Math.ceil(W / paso) + 2;
  const baja = (1 - suave(caida)) * -(h + 60 * u);
  const comba = 46 * u * tam;
  const yc = (x) => y + baja + 18 * u + comba * Math.sin((x / W) * Math.PI);
  ctx.strokeStyle = conAlfa(V.papel, 0.55);
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  for (let x = -10; x <= W + 10; x += 20) (x === -10 ? ctx.moveTo(x, yc(x)) : ctx.lineTo(x, yc(x)));
  ctx.stroke();
  const az = azar(semilla);
  for (let i = 0; i < n; i++) {
    const x = -paso / 2 + i * paso + paso * 0.5, f = az() * TAU;
    const col = colores[(i + Math.floor(az() * 2)) % colores.length];
    const vaiven = Math.sin(t * 2.3 + f + x * 0.004) * 0.09 * viento;
    bandera(ctx, x, yc(x), w, h, col, vaiven, Math.sin(t * 3.1 + f) * 0.12 * viento);
  }
}

/**
 * Confeti de papel con física cerrada: sale de (x, y) en el segundo t0 y cae
 * con resistencia del aire. El mismo t da el mismo cuadro.
 */
function confeti(ctx, m, t, t0, { x, y, n = 80, fuerza = 1, angulo = -Math.PI / 2, abanico = 1.3, semilla = 11, colores = PAPELES, vida = 3.2, tam = 1 } = {}) {
  const dt = t - t0;
  if (dt <= 0) return;
  const { u } = m;
  const az = azar(semilla);
  const c = 1.6, g = 900 * u;
  for (let i = 0; i < n; i++) {
    const a = angulo + (az() - 0.5) * abanico, v = (700 + az() * 900) * u * fuerza;
    const forma = az(), w = (9 + az() * 10) * u * tam, h = (6 + az() * 12) * u * tam, f = az() * TAU, giro = (az() - 0.5) * 14;
    const vidaI = vida * (0.7 + az() * 0.5), col = colores[Math.floor(az() * colores.length)];
    const retraso = az() * 0.08;
    const d = dt - retraso;
    if (d <= 0 || d > vidaI) continue;
    const k = (1 - Math.exp(-c * d)) / c, vt = g / c;
    const px = x + Math.cos(a) * v * k + Math.sin(d * 4 + f) * 14 * u * Math.min(1, d);
    const py = y + vt * d + (Math.sin(a) * v - vt) * k;
    ctx.save();
    ctx.globalAlpha = limita((vidaI - d) / 0.5);
    ctx.translate(px, py);
    ctx.rotate(f + giro * d);
    ctx.scale(1, Math.cos(d * 9 + f));
    ctx.fillStyle = col;
    ctx.beginPath();
    if (forma < 0.5) ctx.rect(-w / 2, -h / 2, w, h);
    else if (forma < 0.75) rombo(ctx, 0, 0, w * 0.5, w * 0.7);
    else ctx.arc(0, 0, w * 0.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

/** Texto con letra de cartel. Devuelve el ancho dibujado. */
function texto(ctx, str, x, y, tam, color, { peso = 800, alinea = "center", base = "alphabetic", letra = LETRA, sombra = null, max = 0 } = {}) {
  ctx.save();
  try { ctx.fontStretch = "condensed"; } catch { /* sin letra apretada */ }
  ctx.font = `${peso} ${tam}px ${letra}`;
  if (max > 0) {
    const w = ctx.measureText(str).width;
    if (w > max) { tam *= max / w; ctx.font = `${peso} ${tam}px ${letra}`; }
  }
  ctx.textAlign = alinea;
  ctx.textBaseline = base;
  if (sombra) { ctx.fillStyle = sombra; ctx.fillText(str, x + tam * 0.05, y + tam * 0.07); }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  const w = ctx.measureText(str).width;
  ctx.restore();
  return w;
}

/**
 * La tarjeta de un candidato: su dibujo del banco, o un papel de su color
 * con la inicial si el dibujo no llegó.
 */
function tarjeta(ctx, cand, x, y, s, { giro = 0, escala = 1, opciones = {} } = {}) {
  const img = opciones.imagenes && opciones.imagenes[cand.id];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(giro);
  ctx.scale(escala, escala);
  // Sombra plana de papel.
  ctx.fillStyle = "rgba(10,6,24,0.45)";
  ctx.beginPath(); redondeado(ctx, -s / 2 + s * 0.04, -s / 2 + s * 0.06, s, s, s * 0.07); ctx.fill();
  if (img) {
    ctx.drawImage(img, -s / 2, -s / 2, s, s);
  } else {
    ctx.fillStyle = cand.color;
    ctx.beginPath(); redondeado(ctx, -s / 2, -s / 2, s, s, s * 0.07); ctx.fill();
    ctx.fillStyle = V.noche;
    ctx.beginPath(); ctx.arc(0, -s * 0.04, s * 0.36, 0, TAU); ctx.fill();
    texto(ctx, (cand.nombre || "?").slice(0, 1).toUpperCase(), 0, s * 0.1, s * 0.42, cand.color);
  }
  ctx.restore();
}

/** Medallón con el número de lugar. `vuelta` de 0 a 1 lo voltea para cambiar de número. */
function medallon(ctx, x, y, r, numero, vuelta = 0, nuevo = numero) {
  const sy = Math.cos(vuelta * Math.PI);
  const n = vuelta < 0.5 ? numero : nuevo;
  const col = n === 1 ? V.cempasuchil : n === 2 ? V.turquesa : n === 3 ? V.rosa : V.tenue;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, Math.max(0.04, Math.abs(sy)));
  ctx.fillStyle = oscurece(col, 0.45);
  ctx.beginPath(); ctx.arc(0, r * 0.1, r, 0, TAU); ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.fillStyle = aclara(col, 0.35);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, TAU); ctx.fill();
  texto(ctx, String(n), 0, r * 0.36, r * 1.05, V.noche);
  ctx.restore();
}

/** Un listón de cartel con texto, que cae con resorte. */
function liston(ctx, m, x, y, str, p, { color = V.rosa, tam = 64, sub = "", max = 0 } = {}) {
  if (p <= 0) return;
  const { u } = m;
  const caida = elastico(limita(p));
  ctx.save();
  ctx.translate(x, y - (1 - caida) * 140 * u);
  ctx.rotate((1 - caida) * -0.12 + Math.sin(p * 9) * 0.006);
  ctx.globalAlpha = limita(p * 4);
  ctx.font = `800 ${tam * u}px ${LETRA}`;
  let w = ctx.measureText(str).width + 80 * u;
  if (max && w > max) w = max;
  const h = tam * u * 1.45;
  // Colas dobladas del listón.
  ctx.fillStyle = oscurece(color, 0.35);
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(lado * (w / 2 - 10 * u), -h * 0.2);
    ctx.lineTo(lado * (w / 2 + 70 * u), -h * 0.05);
    ctx.lineTo(lado * (w / 2 + 44 * u), h * 0.4);
    ctx.lineTo(lado * (w / 2 + 70 * u), h * 0.85);
    ctx.lineTo(lado * (w / 2 - 10 * u), h * 0.7);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath(); redondeado(ctx, -w / 2, -h / 2, w, h, 10 * u); ctx.fill();
  ctx.fillStyle = aclara(color, 0.25);
  ctx.fillRect(-w / 2 + 12 * u, -h / 2 + 8 * u, w - 24 * u, 4 * u);
  texto(ctx, str, 0, tam * u * 0.36, tam * u, V.noche, { max: w - 50 * u });
  if (sub) texto(ctx, sub, 0, h / 2 + tam * u * 1.0, tam * u * 0.8, V.papel, { sombra: "rgba(10,6,24,0.6)", max: w + 100 * u });
  ctx.restore();
}

/** Número que corre con suavidad (contador de votos). */
const cifra = (n, op) => escribirNumero(Math.round(n), (op && op.idioma) || "en");

// ------------------------------------------------------------ textos

const TEXTOS = {
  en: {
    nuevoPrimero: "NEW No. 1!", entraPodio: "ON THE PODIUM!", votoListo: "Vote counted!", votoPagado: "Boost!",
    votos: "votes", lema: "Rank what you love. Together, live.", nuevoCandidato: "NEW CANDIDATE", llega: "joins the ranking",
    carrera: "Most majestic tree", carreraSub: "Fans set the order", vota: "Cast your vote",
  },
  es: {
    nuevoPrimero: "¡NUEVO PRIMER LUGAR!", entraPodio: "¡AL PODIO!", votoListo: "¡Voto contado!", votoPagado: "¡Empujón!",
    votos: "votos", lema: "Ordena lo que amas. Entre todos, en vivo.", nuevoCandidato: "NUEVO CANDIDATO", llega: "entra al ranking",
    carrera: "El árbol más majestuoso", carreraSub: "Los fans deciden el orden", vota: "Emite tu voto",
  },
};
// `op.textos` deja pasar los textos de otro idioma (el sitio los trae de su diccionario).
const tx = (op) => (op && op.textos) || TEXTOS[(op && op.idioma) || "en"] || TEXTOS.en;

// Candidatos de ejemplo: los árboles del banco (tema arbol-mas-majestuoso).
const ARBOLES = [
  { id: "ceiba", nombre: "Ceiba", color: V.rosa },
  { id: "baobab", nombre: "Baobab", color: V.turquesa },
  { id: "sequoia", nombre: "Sequoia", nombreEs: "Secuoya", color: V.lima },
  { id: "jacaranda", nombre: "Jacaranda", color: V.jacaranda },
  { id: "montezuma-cypress", nombre: "Ahuehuete", color: V.cempasuchil },
  { id: "oak", nombre: "Oak", nombreEs: "Roble", color: V.cempasuchil },
  { id: "weeping-willow", nombre: "Weeping willow", nombreEs: "Sauce llorón", color: V.lima },
  { id: "olive-tree", nombre: "Olive tree", nombreEs: "Olivo", color: V.rosa },
];
const nombreDe = (c, op) => ((op && op.nombres && op.nombres[c.id]) || (op && op.idioma === "es" && c.nombreEs) || c.nombre);

// ================================================================ 1. RELEVO EN LA CIMA
//
// Cambio de primer lugar. Llueven votos sobre el segundo, que se acerca,
// empata y rebasa. Un instante quieto; las columnas cambian de sitio, el
// diamante salta del líder viejo al nuevo, cae con su onda y estalla la
// fiesta con rayos, confeti y el listón. El viejo líder hace una reverencia.

const RELEVO = {
  id: "relevo",
  titulo: "Relevo en la cima",
  descripcion: "Cambio de primer lugar: el segundo rebasa, el diamante salta de columna y estalla la fiesta.",
  uso: "Cuando un candidato pasa al primer lugar (con el sonido podio-lider).",
  dura: 6.4,
  quieto: 5.9,
  sonido: { archivo: "interfaz/podio-lider-a", en: 4.05 },
  dibuja(ctx, t, W, H, op = {}) {
    const m = medidas(W, H);
    const { u } = m;
    const T = tx(op);
    const cands = (op.candidatos || ARBOLES).slice(0, 5);
    // Votos: el retador (índice 1) persigue al líder (índice 0).
    const rebasa = 3.05;
    const base = [1840, 1710, 1190, 860, 540];
    const lider = base[0] + 35 * suave(avance(t, 0.7, rebasa));
    // El retador cierra la distancia justo hasta el rebase y luego se despega.
    const reto = lider - 130 * (1 - entraSale(avance(t, 0.7, rebasa))) + 175 * suave(avance(t, rebasa, 3.8));
    const votos = [lider, reto, base[2] + 40 * suave(avance(t, 1, 3)), base[3] + 20 * suave(avance(t, 1.2, 3)), base[4]];
    // Orden en pantalla: hasta el rebase, 0 a la izquierda; después cambian.
    const cambio = entraSale(avance(t, rebasa + 0.08, rebasa + 0.75));
    const lugarX = (i) => (i === 0 ? mezcla(0, 1, cambio) : i === 1 ? mezcla(1, 0, cambio) : i);

    // Cámara: se acerca a la cima durante la tensión y retrocede en la fiesta.
    const zoom = 1 + 0.07 * entraSale(avance(t, 0.6, 3.0)) - 0.07 * suave(avance(t, 3.3, 4.6));
    const sacude = pulso(t, rebasa, rebasa + 0.25) * 6 * u;
    const parpadeo = pulso(t, rebasa, rebasa + 0.18);

    fondo(ctx, m, t, { halo: 0.6 + 0.6 * suave(avance(t, 4, 4.6)), haloColor: cands[1].color });

    ctx.save();
    const fx = m.cx, fy = m.H * 0.42;
    ctx.translate(fx + Math.sin(t * 61) * sacude, fy + Math.cos(t * 47) * sacude);
    ctx.scale(zoom, zoom);
    ctx.translate(-fx, -fy);

    // Geometría de las columnas.
    const n = cands.length;
    const anchoZona = m.retrato ? m.W * 0.9 : Math.min(m.W * 0.74, 1300 * u);
    const paso = anchoZona / n, w = paso * 0.64;
    const x0 = m.cx - anchoZona / 2 + (paso - w) / 2;
    const suelo = m.suelo;
    const alturaMax = (m.retrato ? 820 : 470) * u;
    const maxVotos = 2300;
    const xDe = (i) => x0 + lugarX(i) * paso;

    // Rayos detrás del nuevo líder.
    const fiesta = avance(t, 4.05, 4.5);
    const xN = xDe(1) + w / 2;
    const hN = (votos[1] / maxVotos) * alturaMax;
    rayos(ctx, xN, suelo - hN - w * 0.7, 900 * u, t, cands[1].color, 0.14 * suave(fiesta), 16);
    rayos(ctx, xN, suelo - hN - w * 0.7, 900 * u, -t * 0.7, V.papel, 0.06 * suave(fiesta), 9, 0.25);

    // Lluvia de votos: rombitos que vuelan desde abajo hacia la cima del retador.
    const azv = azar(77);
    for (let k = 0; k < 64; k++) {
      const ini = 0.7 + acelera(azv()) * 2.2, dura = 0.55 + azv() * 0.2;
      const p = avance(t, ini, ini + dura);
      if (p <= 0 || p >= 1) continue;
      const sx = m.cx + (azv() - 0.5) * m.W * 0.9, sy = m.H + 40 * u;
      const hx = xDe(1) + w / 2, hy = suelo - (votos[1] / maxVotos) * alturaMax - 10 * u;
      for (let e = 3; e >= 0; e--) {
        const qe = suave(Math.max(0, p - e * 0.035));
        const ex = mezcla(sx, hx, qe), ey = mezcla(sy, hy, qe) - Math.sin(qe * Math.PI) * 180 * u;
        ctx.fillStyle = k % 3 ? cands[1].color : V.papel;
        ctx.globalAlpha = (1 - e * 0.27) * (1 - p * 0.25);
        ctx.beginPath(); rombo(ctx, ex, ey, (13 - e * 2.5) * u, (18 - e * 3) * u); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Columnas: primero las de atrás; durante el cambio, el retador va al frente.
    const orden = [4, 3, 2, 0, 1];
    for (const i of orden) {
      const c = cands[i];
      const x = xDe(i);
      let h = (votos[i] / maxVotos) * alturaMax;
      // Golpecitos de la columna al recibir votos (estirar y aplastar).
      let sx = 1, sy = 1;
      if (i === 1) {
        const lat = Math.max(0, Math.sin(t * 22)) * avance(t, 0.8, 3.0) * (1 - avance(t, 3.0, 3.1));
        sy = 1 + lat * 0.025; sx = 1 - lat * 0.02;
      }
      if (i === 0) {
        // La reverencia del viejo líder.
        const rev = pulso(t, 4.6, 5.3);
        sy = 1 - rev * 0.07; sx = 1 + rev * 0.04;
      }
      const enFrente = i === 1 ? 1 + 0.05 * pulso(t, rebasa + 0.08, rebasa + 0.75) : i === 0 ? 1 - 0.05 * pulso(t, rebasa + 0.08, rebasa + 0.75) : 1;
      ctx.save();
      ctx.translate(x + w / 2, suelo);
      ctx.scale(sx * enFrente, sy * enFrente);
      ctx.translate(-(x + w / 2), -suelo);
      const lugar = i <= 1 ? (cambio < 0.5 ? i + 1 : 2 - i) : i + 1;
      const tope = lugar <= 3 ? lugar : 0;
      // Sombra trasera, luego la columna, luego una franja clara.
      columna(ctx, x + 8 * u, suelo, w, h, "rgba(10,6,24,0.35)", tope);
      columna(ctx, x, suelo, w, h, c.color, tope);
      ctx.save();
      ctx.beginPath(); ctx.rect(x, suelo - h, w * 0.16, h); ctx.clip();
      columna(ctx, x, suelo, w, h, aclara(c.color, 0.28), tope);
      ctx.restore();
      // Gemas de la columna según su lugar (como el logo): rubíes y esmeraldas.
      const gy = suelo - h * 0.45;
      let escRubi = 1;
      if (i === 1) escRubi = 1 - suave(avance(t, rebasa + 0.3, rebasa + 0.45));
      if (i === 0) escRubi = rebote(avance(t, 4.1, 4.5));
      if (lugar === 2 && h > 120 * u && escRubi > 0.01) { gema(ctx, x + w / 2, gy - 38 * u, 24 * u * escRubi, "rubi"); gema(ctx, x + w / 2, gy + 38 * u, 24 * u * escRubi, "rubi"); }
      if (i === 1 && cambio < 0.5 && escRubi > 0.01) { gema(ctx, x + w / 2, gy - 38 * u, 24 * u * escRubi, "rubi"); gema(ctx, x + w / 2, gy + 38 * u, 24 * u * escRubi, "rubi"); }
      if (lugar === 3 && h > 120 * u) { gema(ctx, x + w / 2, gy - 28 * u, 18 * u, "esmeralda"); gema(ctx, x + w / 2 - 24 * u, gy + 22 * u, 18 * u, "esmeralda"); gema(ctx, x + w / 2 + 24 * u, gy + 22 * u, 18 * u, "esmeralda"); }
      // Tarjeta del candidato sobre la columna y el contador.
      const ts = w * 0.92;
      const ty = suelo - h - ts * 0.62;
      const salto = i === 1 ? rebote(avance(t, 4.05, 4.5)) * 0 - pulso(t, 4.05, 4.4) * 18 * u : 0;
      tarjeta(ctx, c, x + w / 2, ty + salto, ts, { giro: i === 1 ? Math.sin(t * 3) * 0.02 : 0, opciones: op });
      // Número de lugar (se voltea al cambiar).
      const vuelta = i <= 1 ? avance(t, rebasa + 0.2, rebasa + 0.7) : 0;
      medallon(ctx, x + w / 2, suelo + 46 * u, 26 * u, i + 1, vuelta, lugar);
      texto(ctx, cifra(votos[i], op), x + w / 2, suelo - 14 * u, 30 * u, V.noche, { max: w - 12 * u });
      ctx.restore();
    }

    // Suelo: la base gris del logo.
    ctx.fillStyle = "rgba(10,6,24,0.4)";
    ctx.beginPath(); redondeado(ctx, x0 - paso * 0.25, suelo + 6 * u, anchoZona + paso * 0.1 - (paso - w), 16 * u, 8 * u); ctx.fill();
    ctx.fillStyle = V.base;
    ctx.beginPath(); redondeado(ctx, x0 - paso * 0.3, suelo, anchoZona + paso * 0.1 - (paso - w) + paso * 0.1, 12 * u, 6 * u); ctx.fill();

    // El diamante: arriba del líder viejo, salta en arco al nuevo.
    // El diamante vive dentro de la columna del primer lugar, como en el logo.
    const yG = (i) => suelo - (votos[i] / maxVotos) * alturaMax * 0.45;
    const xa = xDe(0) + w / 2, ya = yG(0), xb = xDe(1) + w / 2, yb = yG(1);
    const sale = avance(t, rebasa + 0.25, rebasa + 0.5);
    const vuelo = avance(t, rebasa + 0.5, 4.05);
    const cima = Math.max(m.retrato ? 260 * u : 190 * u, Math.min(ya, yb) - 330 * u);
    let gx, gy, giro = 0, esc = 1;
    if (vuelo <= 0) {
      gx = xa + Math.sin(t * 70) * 3 * u * avance(t, 2.4, rebasa);
      gy = ya - rebote(sale) * 150 * u + Math.sin(t * 2.4) * 4 * u;
      esc = 1 + 0.25 * suave(sale);
    } else {
      const q = entraSale(vuelo);
      const y0 = ya - 150 * u;
      gx = mezcla(xa, xb, q);
      gy = mezcla(y0, yb, q) - Math.sin(q * Math.PI) * (Math.min(y0, yb) - cima);
      giro = q * 2;
      esc = 1.25 + Math.sin(q * Math.PI) * 0.35 - 0.25 * q;
    }
    const aterriza = avance(t, 4.05, 4.45);
    if (aterriza > 0) { esc = 0.6 + 0.4 * rebote(aterriza); gy = yb + Math.sin(t * 2.4) * 4 * u * aterriza; }
    rayos(ctx, gx, gy, 140 * u * esc, t * 2, V.papel, vuelo > 0 && aterriza <= 0 ? 0.3 : 0.07 + 0.2 * pulso(t, rebasa + 0.3, rebasa + 0.6), 8, 0.3);
    gema(ctx, gx, gy, 50 * u * esc, "diamante", giro, 0.6 + 0.4 * Math.sin(t * 5));
    onda(ctx, xb, yb, t, 4.05, 0.7, 260 * u, V.papel, 10 * u);
    onda(ctx, xb, yb, t, 4.15, 0.8, 380 * u, cands[1].color, 8 * u);
    chispas(ctx, xb, yb, t, 4.05, 120 * u, 14, 5);

    ctx.restore();

    // Destello del rebase (pantalla completa, muy breve).
    if (parpadeo > 0) { ctx.fillStyle = conAlfa(V.papel, 0.22 * parpadeo); ctx.fillRect(0, 0, W, H); }

    // Fiesta: confeti de los dos lados, banderines y listón.
    const cols = [cands[1].color, V.papel, V.cempasuchil, aclara(cands[1].color, 0.4)];
    confeti(ctx, m, t, 4.08, { x: 0, y: m.H * 0.78, angulo: -Math.PI / 3.2, abanico: 0.8, n: 90, colores: cols, semilla: 21, fuerza: 1.15 });
    confeti(ctx, m, t, 4.08, { x: m.W, y: m.H * 0.78, angulo: -Math.PI + Math.PI / 3.2, abanico: 0.8, n: 90, colores: cols, semilla: 22, fuerza: 1.15 });
    confeti(ctx, m, t, 4.25, { x: xN, y: m.H * 0.3, angulo: -Math.PI / 2, abanico: 2.6, n: 60, colores: PAPELES, semilla: 23, fuerza: 0.7 });
    banderines(ctx, m, t, { y: 0, caida: 1, viento: 1 + 2.5 * pulso(t, 4.05, 5.2) });
    const nombre = nombreDe(cands[1], op);
    liston(ctx, m, m.cx, m.retrato ? m.H * 0.16 : m.H * 0.2, T.nuevoPrimero, avance(t, 4.25, 5.3),
      { color: V.cempasuchil, tam: m.retrato ? 74 : 66, sub: nombre, max: m.W * 0.86 });
  },
};

// ------------------------------------------------------------ piezas comunes de la tanda

/** Una moneda de feria: disco con canto, rombo calado y brillo. `giro` la hace voltear. */
function moneda(ctx, x, y, r, giro = 0, color = V.cempasuchil) {
  const sx = Math.max(0.1, Math.abs(Math.cos(giro * TAU)));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, 1);
  ctx.fillStyle = V.sombra;
  ctx.beginPath(); ctx.arc(0, r * 0.12, r, 0, TAU); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.fillStyle = aclara(color, 0.4);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.74, 0, TAU); ctx.fill();
  ctx.fillStyle = V.sombra;
  ctx.beginPath(); rombo(ctx, 0, 0, r * 0.3, r * 0.44); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath(); ctx.arc(-r * 0.38, -r * 0.4, r * 0.12, 0, TAU); ctx.fill();
  ctx.restore();
}

/** La papeleta del voto: papel picado chico con palomita, que se dobla hasta volverse rombo. */
function papeleta(ctx, x, y, s, doblez, color, giro = 0) {
  // Ocho puntos que van del rectángulo al rombo.
  const rect = [[-1, -1.25], [0, -1.25], [1, -1.25], [1, 0], [1, 1.25], [0, 1.25], [-1, 1.25], [-1, 0]];
  const romb = [[-0.35, -0.8], [0, -1.4], [0.35, -0.8], [0.85, 0], [0.35, 0.8], [0, 1.4], [-0.35, 0.8], [-0.85, 0]];
  const q = entraSale(limita(doblez));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(giro);
  ctx.fillStyle = "rgba(10,6,24,0.4)";
  ctx.beginPath();
  rect.forEach(([a, b], i) => { const px = mezcla(a, romb[i][0], q) * s + s * 0.08, py = mezcla(b, romb[i][1], q) * s + s * 0.1; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mezclaColor(V.papel, color, q);
  ctx.beginPath();
  rect.forEach(([a, b], i) => { const px = mezcla(a, romb[i][0], q) * s, py = mezcla(b, romb[i][1], q) * s; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
  ctx.closePath(); ctx.fill();
  if (q < 0.6) {
    // Palomita y calados mientras sigue siendo papeleta.
    ctx.globalAlpha = 1 - q / 0.6;
    ctx.strokeStyle = color; ctx.lineWidth = s * 0.22; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(-s * 0.45, s * 0.05); ctx.lineTo(-s * 0.1, s * 0.42); ctx.lineTo(s * 0.5, -s * 0.38); ctx.stroke();
    ctx.fillStyle = color;
    for (const dx of [-0.6, -0.2, 0.2, 0.6]) { ctx.beginPath(); ctx.arc(dx * s, -s * 0.95, s * 0.07, 0, TAU); ctx.fill(); }
  } else {
    // Ya es rombo: faceta clara como las gemas.
    ctx.globalAlpha = (q - 0.6) / 0.4;
    ctx.fillStyle = aclara(color, 0.45);
    ctx.beginPath(); ctx.moveTo(0, -1.4 * s); ctx.lineTo(-0.85 * s, 0); ctx.lineTo(-0.2 * s, -0.1 * s); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/** Un cohete: estela que sube y estalla en estrella de papel con chispas que caen. */
function cohete(ctx, m, t, t0, { x0, x1, y1, color = V.cempasuchil, n = 34, semilla = 1, tam = 1 }) {
  tam *= 1.35;
  const { u, H } = m;
  const sube = 0.7;
  const d = t - t0;
  if (d <= 0) return;
  if (d < sube) {
    const p = suave(d / sube);
    const x = mezcla(x0, x1, p), y = mezcla(H + 20 * u, y1, p);
    ctx.strokeStyle = conAlfa(V.papel, 0.6); ctx.lineWidth = 3 * u; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(mezcla(x0, x1, Math.max(0, p - 0.12)), mezcla(H + 20 * u, y1, Math.max(0, p - 0.12))); ctx.stroke();
    ctx.fillStyle = V.papel; ctx.beginPath(); ctx.arc(x, y, 4 * u, 0, TAU); ctx.fill();
    return;
  }
  const e = d - sube;
  if (e > 2.2) return;
  if (e < 0.15) { ctx.fillStyle = conAlfa(V.papel, 0.9 * (1 - e / 0.15)); ctx.beginPath(); ctx.arc(x1, y1, 60 * u * tam * (e / 0.15 + 0.3), 0, TAU); ctx.fill(); }
  const az = azar(semilla);
  const R = 210 * u * tam;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + az() * 0.2, v = R * (0.75 + az() * 0.35);
    const k = 1 - Math.exp(-3.2 * e);
    const px = x1 + Math.cos(a) * v * k, py = y1 + Math.sin(a) * v * k + 70 * u * e * e;
    const vivo = limita((2.0 - e) / 0.8);
    ctx.globalAlpha = vivo;
    ctx.fillStyle = i % 3 === 0 ? V.papel : color;
    ctx.beginPath(); estrella(ctx, px, py, 12 * u * tam, 4 * u * tam, 4, a); ctx.fill();
    // Rastro corto.
    ctx.strokeStyle = conAlfa(color, 0.6 * vivo); ctx.lineWidth = 3.5 * u * tam;
    const k2 = 1 - Math.exp(-3.2 * Math.max(0, e - 0.16));
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x1 + Math.cos(a) * v * k2, y1 + Math.sin(a) * v * k2 + 70 * u * Math.max(0, e - 0.16) ** 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Un farol de papel redondo, con costillas, tapas y luz por dentro. `abre` lo parte en gajos que salen volando. */
function farol(ctx, x, y, r, color, luz = 1, abre = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (luz > 0 && abre < 1) {
    for (let i = 3; i >= 1; i--) { ctx.fillStyle = conAlfa(V.cempasuchil, 0.07 * luz * (1 - abre)); ctx.beginPath(); ctx.arc(0, 0, r * (1 + i * 0.45), 0, TAU); ctx.fill(); }
  }
  const rx = r * 0.92, ry = r;
  const gajos = 6;
  for (let g = 0; g < gajos; g++) {
    const xa = -rx + (2 * rx * g) / gajos, xb = -rx + (2 * rx * (g + 1)) / gajos;
    const centro = (xa + xb) / 2;
    const dir = centro / rx;
    ctx.save();
    // Al abrir, cada gajo se va hacia su lado, gira y se desvanece.
    ctx.translate(dir * abre * r * 2.2, -abre * r * (0.6 + Math.abs(dir)) + abre * abre * r * 1.6);
    ctx.rotate(abre * dir * 1.4);
    ctx.globalAlpha = 1 - abre * abre;
    ctx.beginPath(); ctx.rect(xa, -ry, xb - xa, 2 * ry); ctx.clip();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fill();
    // Luz de adentro: un óvalo claro al centro.
    ctx.fillStyle = conAlfa(V.cempasuchil, 0.55 * luz);
    ctx.beginPath(); ctx.ellipse(0, r * 0.05, rx * 0.55, ry * 0.7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = conAlfa(V.papel, 0.5 * luz);
    ctx.beginPath(); ctx.ellipse(0, r * 0.08, rx * 0.25, ry * 0.4, 0, 0, TAU); ctx.fill();
    // Costillas: óvalos cada vez más angostos.
    ctx.strokeStyle = oscurece(color, 0.3); ctx.lineWidth = r * 0.035;
    for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.ellipse(0, 0, rx * (1 - k * 0.27), ry, 0, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle = aclara(color, 0.35); ctx.lineWidth = r * 0.025;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry * 0.98, 0, Math.PI * 0.62, Math.PI * 1.25); ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1 - abre;
  ctx.fillStyle = V.noche3;
  ctx.beginPath(); redondeado(ctx, -r * 0.38, -r * 1.06, r * 0.76, r * 0.18, r * 0.05); ctx.fill();
  ctx.beginPath(); redondeado(ctx, -r * 0.34, r * 0.9, r * 0.68, r * 0.16, r * 0.05); ctx.fill();
  ctx.strokeStyle = V.noche3; ctx.lineWidth = r * 0.05;
  ctx.beginPath(); ctx.arc(0, -r * 1.14, r * 0.1, 0, TAU); ctx.stroke();
  ctx.fillStyle = color;
  for (let i = 0; i < 7; i++) ctx.fillRect(-r * 0.27 + i * r * 0.085, r * 1.06, r * 0.04, r * 0.34 + (i % 2) * r * 0.1);
  ctx.restore();
}

// ================================================================ 2 y 3. EL VOTO VUELA

function hazVoto({ pagado }) {
  return {
    id: pagado ? "voto-pagado" : "voto",
    titulo: pagado ? "El voto con fuerza" : "El voto vuela",
    descripcion: pagado
      ? "Voto pagado: la papeleta se vuelve rombo dorado, vuela con estela de monedas y la columna crece con onda dorada."
      : "Voto gratis: la papeleta se dobla en rombo, vuela a la columna, que crece, y el contador suma uno.",
    uso: pagado ? "Al confirmarse un voto pagado (con el sonido voto-pagado)." : "Al confirmarse un voto gratis (con el sonido votar).",
    dura: pagado ? 3.8 : 3.4,
    quieto: pagado ? 3.4 : 3.0,
    sonido: { archivo: pagado ? "interfaz/voto-pagado-a" : "interfaz/votar-a", en: 1.45 },
    dibuja(ctx, t, W, H, op = {}) {
      const m = medidas(W, H);
      const { u } = m;
      const T = tx(op);
      const cand = (op.candidatos || ARBOLES)[pagado ? 3 : 1];
      const col = pagado ? V.cempasuchil : cand.color;
      const golpe = 1.45;
      const cuantos = pagado ? 0 : 1;
      fondo(ctx, m, t, { halo: 0.5 + 0.7 * suave(avance(t, golpe, golpe + 0.4)), haloColor: col, semilla: pagado ? 9 : 8 });

      // La columna del candidato y su tarjeta.
      const cx = m.retrato ? m.cx : m.W * 0.62;
      const w = (m.retrato ? 300 : 230) * u;
      const suelo = m.suelo;
      const crece = rebote(avance(t, golpe, golpe + 0.55));
      const h0 = (m.retrato ? 560 : 330) * u;
      // Un Empujón no da votos: la columna y su cuenta se quedan igual.
      const h = h0 + (pagado ? 0 : 34) * u * crece;
      const aplasta = pulso(t, golpe, golpe + 0.22);
      rayos(ctx, cx, suelo - h - w * 0.5, 800 * u, t, col, 0.13 * suave(avance(t, golpe, golpe + 0.3)), 14);
      // Las vecinas del tema, en penumbra, para que se lea que es una carrera.
      const vecinas = (op.candidatos || ARBOLES).filter((c) => c !== cand).slice(0, 4);
      vecinas.forEach((c, k) => {
        const lado = k % 2 ? 1 : -1, d = Math.floor(k / 2) + 1;
        const vx = cx + lado * d * w * 1.25 - w * 0.4, vh = h0 * (0.9 - d * 0.22 + (k % 2) * 0.12);
        if (vx < -w || vx > m.W || (!m.retrato && lado < 0 && d > 1)) return;
        ctx.globalAlpha = 0.32 - d * 0.08;
        columna(ctx, vx, suelo, w * 0.8, vh, c.color, 0);
        tarjeta(ctx, c, vx + w * 0.4, suelo - vh - w * 0.48, w * 0.72, { opciones: op });
        ctx.globalAlpha = 1;
      });
      ctx.save();
      ctx.translate(cx, suelo); ctx.scale(1 + aplasta * 0.06, 1 - aplasta * 0.05); ctx.translate(-cx, -suelo);
      columna(ctx, cx - w / 2 + 10 * u, suelo, w, h, "rgba(10,6,24,0.35)", 2);
      columna(ctx, cx - w / 2, suelo, w, h, cand.color, 2);
      ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2, suelo - h, w * 0.16, h); ctx.clip();
      columna(ctx, cx - w / 2, suelo, w, h, aclara(cand.color, 0.28), 2); ctx.restore();
      // Relleno que sube con el voto (franja clara que recorre la columna).
      const barrido = avance(t, golpe, golpe + 0.6);
      if (barrido > 0 && barrido < 1) {
        ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2, suelo - h, w, h); ctx.clip();
        ctx.fillStyle = conAlfa(V.papel, 0.35 * (1 - barrido));
        ctx.fillRect(cx - w / 2, suelo - h * suave(barrido) - 30 * u, w, 60 * u);
        ctx.restore();
      }
      gema(ctx, cx, suelo - h * 0.42 - 40 * u, 28 * u, "rubi");
      gema(ctx, cx, suelo - h * 0.42 + 40 * u, 28 * u, "rubi");
      const base = pagado ? 3417 : 1243;
      const cuenta = base + cuantos * suave(avance(t, golpe, golpe + 0.5));
      const tarjS = w * 0.95;
      tarjeta(ctx, cand, cx, suelo - h - tarjS * 0.62 - pulso(t, golpe, golpe + 0.35) * 26 * u, tarjS, { opciones: op });
      ctx.restore();
      ctx.fillStyle = V.base;
      ctx.beginPath(); redondeado(ctx, cx - w * 0.9, suelo, w * 1.8, 12 * u, 6 * u); ctx.fill();

      // Contador con números que ruedan.
      const cyC = suelo + (m.retrato ? 90 : 62) * u;
      const ent = Math.floor(cuenta), frac = cuenta - ent;
      const tamC = (m.retrato ? 64 : 48) * u;
      ctx.save();
      ctx.beginPath(); ctx.rect(cx - 300 * u, cyC - tamC * 1.05, 600 * u, tamC * 1.35); ctx.clip();
      texto(ctx, `${cifra(ent, op)} ${T.votos}`, cx, cyC - frac * tamC * 1.2, tamC, V.papel);
      if (frac > 0) texto(ctx, `${cifra(ent + 1, op)} ${T.votos}`, cx, cyC + (1 - frac) * tamC * 1.2, tamC, col);
      ctx.restore();

      // La papeleta: sube, se dobla, vuela.
      const sx0 = m.retrato ? m.cx : m.W * 0.17, sy0 = m.retrato ? m.H * 0.8 : m.H * 0.62;
      const aparece = rebote(avance(t, 0.0, 0.4));
      const doblez = avance(t, 0.45, 0.9);
      const vuelo = avance(t, 0.95, golpe);
      const s = (m.retrato ? 70 : 56) * u;
      if (vuelo < 1) {
        let px = sx0, py = mezcla(m.H + 120 * u, sy0, aparece), giro = (1 - aparece) * 0.6 + Math.sin(t * 3) * 0.05, esc = 1;
        if (vuelo > 0) {
          const q = entraSale(vuelo);
          const tx2 = cx, ty2 = suelo - h0 - w * 0.2;
          px = mezcla(sx0, tx2, q);
          py = mezcla(sy0, ty2, q) - Math.sin(q * Math.PI) * 260 * u;
          giro = q * TAU * 1.5;
          esc = 1 - q * 0.45;
          // Estela.
          for (let e = 1; e <= 10; e++) {
            const qe = entraSale(Math.max(0, vuelo - e * 0.03));
            const ex = mezcla(sx0, tx2, qe), ey = mezcla(sy0, ty2, qe) - Math.sin(qe * Math.PI) * 260 * u;
            if (pagado && e % 3 === 0) moneda(ctx, ex, ey + Math.sin(e * 2.1) * 14 * u, 16 * u * (1 - e * 0.06), t * 2 + e * 0.13);
            else { ctx.globalAlpha = 0.5 * (1 - e / 11); ctx.fillStyle = e % 2 ? col : V.papel; ctx.beginPath(); estrella(ctx, ex, ey, 9 * u * (1 - e / 12), 3 * u, 4, t * 3 + e); ctx.fill(); ctx.globalAlpha = 1; }
          }
        }
        // Brillo mientras se dobla.
        if (doblez > 0) rayos(ctx, px, py, 120 * u * esc, t * 3, col, 0.25 * pulso(t, 0.6, 1.2), 10, 0.3);
        papeleta(ctx, px, py, s * esc * (1 + pulso(t, 0.85, 1.0) * 0.15), doblez, col, giro);
        if (pagado && doblez > 0.5) {
          // Las monedas que se juntan alrededor antes de salir.
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * TAU + t * 4, rr = mezcla(130, 60, suave(avance(t, 0.5, 0.95))) * u;
            if (vuelo <= 0) moneda(ctx, px + Math.cos(a) * rr, py + Math.sin(a) * rr * 0.6, 14 * u, t + k * 0.2);
          }
        }
      }

      // Golpe: ondas, chispas, confeti y el sello.
      const yTope = suelo - h0 - w * 0.2;
      onda(ctx, cx, yTope, t, golpe, 0.6, 220 * u, V.papel, 9 * u);
      onda(ctx, cx, yTope, t, golpe + 0.08, 0.7, pagado ? 420 * u : 300 * u, col, 7 * u);
      if (pagado) onda(ctx, cx, yTope, t, golpe + 0.18, 0.8, 560 * u, V.cempasuchil, 5 * u);
      chispas(ctx, cx, yTope, t, golpe, 140 * u, pagado ? 18 : 10, 31, pagado ? [V.papel, V.cempasuchil] : [V.papel, col]);
      confeti(ctx, m, t, golpe, { x: cx, y: yTope, n: pagado ? 70 : 34, fuerza: pagado ? 0.75 : 0.5, abanico: 2.4, colores: pagado ? [V.cempasuchil, V.papel, aclara(V.cempasuchil, 0.4), V.rosa] : [col, V.papel, aclara(col, 0.4)], semilla: 41, vida: 2.2 });
      if (pagado) {
        // Lluvia de monedas que caen desde arriba.
        const az = azar(55);
        for (let k = 0; k < 14; k++) {
          const ini = golpe + az() * 0.4, x = cx + (az() - 0.5) * 520 * u, d = t - ini;
          if (d <= 0 || d > 1.6) continue;
          const y = -40 * u + 900 * u * d * d * 0.7 + az() * 80 * u;
          ctx.globalAlpha = limita((1.6 - d) / 0.4);
          moneda(ctx, x, y, 18 * u, t * 1.5 + k * 0.3);
          ctx.globalAlpha = 1;
        }
      }
      // El sello: círculo con palomita y el texto.
      const sello = avance(t, golpe + 0.15, golpe + 0.65);
      if (sello > 0) {
        const sxS = m.retrato ? m.cx : m.W * 0.2, syS = m.retrato ? m.H * 0.16 : m.H * 0.32;
        const e = elastico(sello);
        ctx.save();
        ctx.translate(sxS, syS); ctx.scale(e, e); ctx.rotate((1 - e) * -0.4);
        const R = (m.retrato ? 92 : 78) * u;
        ctx.fillStyle = oscurece(col, 0.4); ctx.beginPath(); ctx.arc(0, R * 0.1, R, 0, TAU); ctx.fill();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
        ctx.strokeStyle = V.noche; ctx.lineWidth = R * 0.2; ctx.lineCap = "round"; ctx.lineJoin = "round";
        const pal = avance(t, golpe + 0.3, golpe + 0.6);
        ctx.beginPath(); ctx.moveTo(-R * 0.42, R * 0.02);
        if (pal < 0.4) ctx.lineTo(mezcla(-R * 0.42, -R * 0.1, pal / 0.4), mezcla(R * 0.02, R * 0.34, pal / 0.4));
        else { ctx.lineTo(-R * 0.1, R * 0.34); ctx.lineTo(mezcla(-R * 0.1, R * 0.46, (pal - 0.4) / 0.6), mezcla(R * 0.34, -R * 0.36, (pal - 0.4) / 0.6)); }
        ctx.stroke();
        ctx.restore();
        ctx.globalAlpha = limita(sello * 2);
        texto(ctx, pagado ? `${T.votoPagado} ×${cuantos}` : T.votoListo, sxS, syS + (m.retrato ? 175 : 150) * u, (m.retrato ? 66 : 62) * u, V.papel, { sombra: "rgba(10,6,24,0.6)", max: m.retrato ? m.W * 0.9 : m.W * 0.36 });
        ctx.globalAlpha = 1;
      }
    },
  };
}
const VOTO = hazVoto({ pagado: false });
const VOTO_PAGADO = hazVoto({ pagado: true });

// ================================================================ 4. TELÓN DE LA PREMIACIÓN
//
// Presentación de la marca: baja el cordel de banderines, se tiende la base
// gris, suben las tres columnas del logo A con su tope, brotan sus gemas, cae
// el nombre letra por letra, aparece el lema y truenan los cohetes.

const TELON = {
  id: "telon",
  titulo: "Telón de la premiación",
  descripcion: "Presentación de la marca: el logo A se arma columna por columna, brotan sus gemas, cae el nombre letra por letra y truenan los cohetes.",
  uso: "Entrada del sitio o de una temporada, y cortinilla de los videos para redes (con la fanfarria 3).",
  dura: 7.2,
  quieto: 6.8,
  sonido: { archivo: "fanfarrias/fiesta-3-faroles-y-cohetes", en: 2.3 },
  dibuja(ctx, t, W, H, op = {}) {
    const m = medidas(W, H);
    const { u } = m;
    const T = tx(op);
    fondo(ctx, m, t, { halo: 0.9 * suave(avance(t, 0.2, 1.6)), haloColor: V.cempasuchil, semilla: 12 });
    // Reflector que barre.
    const luz = suave(avance(t, 0.1, 1.0));
    ctx.save();
    ctx.globalAlpha = 0.08 * luz;
    ctx.fillStyle = V.papel;
    for (const lado of [-1, 1]) {
      const a = lado * (0.35 - 0.25 * entraSale(avance(t, 0.2, 2.6))) + Math.sin(t * 0.9) * 0.05 * lado;
      ctx.save(); ctx.translate(m.cx + lado * m.W * 0.42, -40 * u); ctx.rotate(-a * 1.4);
      ctx.beginPath(); ctx.moveTo(-20 * u, 0); ctx.lineTo(20 * u, 0); ctx.lineTo(260 * u, m.H * 1.3); ctx.lineTo(-260 * u, m.H * 1.3); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Logo: posición y tamaño (se achica y sube cuando llega el nombre).
    const sube = entraSale(avance(t, 3.5, 4.3));
    const L = (m.retrato ? 1.4 : 0.86) * u * mezcla(1, 0.72, sube);
    const ly = (m.retrato ? m.H * 0.56 : m.H * 0.74) - sube * (m.retrato ? 120 : 150) * u;
    const lx = m.cx;
    const anchoCol = 150 * L, sep = 26 * L;
    const cols = [
      { x: lx - anchoCol * 1.5 - sep, h: 290 * L, color: "#00e8c8", tope: 2, ini: 1.55, gemas: [["rubi", 0, -55], ["rubi", 0, 55]] },
      { x: lx - anchoCol / 2, h: 420 * L, color: "#ffb300", tope: 1, ini: 1.9, gemas: [["diamante", 0, 0]] },
      { x: lx + anchoCol / 2 + sep, h: 200 * L, color: "#a64dff", tope: 3, ini: 1.2, gemas: [["esmeralda", 0, -46], ["esmeralda", -30, 14], ["esmeralda", 30, 14]] },
    ];
    // Base gris.
    const base = suave5(avance(t, 0.8, 1.25));
    const bw = (anchoCol * 3 + sep * 2 + 90 * L) * base;
    ctx.fillStyle = "rgba(10,6,24,0.5)";
    ctx.beginPath(); redondeado(ctx, lx - bw / 2 + 8 * L, ly + 12 * L, bw, 44 * L, 22 * L); ctx.fill();
    ctx.fillStyle = V.base;
    ctx.beginPath(); redondeado(ctx, lx - bw / 2, ly + 8 * L, bw, 40 * L, 20 * L); ctx.fill();
    for (const c of cols) {
      const p = avance(t, c.ini, c.ini + 0.55);
      if (p <= 0) continue;
      const hh = c.h * rebote(p);
      const aterr = pulso(t, c.ini + 0.42, c.ini + 0.7);
      ctx.save();
      ctx.translate(c.x + anchoCol / 2, ly); ctx.scale(1 + aterr * 0.08, 1 - aterr * 0.06); ctx.translate(-(c.x + anchoCol / 2), -ly);
      columna(ctx, c.x + 10 * L, ly, anchoCol, hh, "rgba(10,6,24,0.4)", c.tope);
      columna(ctx, c.x, ly, anchoCol, hh, c.color, c.tope);
      ctx.save(); ctx.beginPath(); ctx.rect(c.x, ly - hh, anchoCol * 0.14, hh); ctx.clip();
      columna(ctx, c.x, ly, anchoCol, hh, aclara(c.color, 0.25), c.tope); ctx.restore();
      ctx.restore();
      // Polvo de papel al tocar.
      confeti(ctx, m, t, c.ini + 0.45, { x: c.x + anchoCol / 2, y: ly, n: 16, fuerza: 0.35, abanico: 2.2, colores: [c.color, V.papel], semilla: Math.round(c.ini * 100), vida: 1.2, tam: 0.8 });
    }
    // Gemas que brotan: esmeraldas, rubíes, diamante.
    const tiempos = { esmeralda: 2.55, rubi: 2.85, diamante: 3.2 };
    for (const c of cols) {
      c.gemas.forEach(([tipo, dx, dy], k) => {
        const ini = tiempos[tipo] + k * 0.08;
        const p = avance(t, ini, ini + 0.45);
        if (p <= 0) return;
        const gx = c.x + anchoCol / 2 + dx * L, gy = ly - c.h * 0.45 + dy * L;
        const s = (tipo === "diamante" ? 70 : 34) * L * rebote(p);
        if (tipo === "diamante") rayos(ctx, gx, gy, 260 * L, t * 1.5, V.papel, 0.18 * suave(p), 10, 0.3);
        gema(ctx, gx, gy, s, tipo, (1 - suave(p)) * 1.5, tipo === "diamante" ? 0.5 + 0.5 * Math.sin(t * 4) : 0);
        onda(ctx, gx, gy, t, ini + 0.15, 0.55, (tipo === "diamante" ? 200 : 90) * L, V.papel, 6 * L);
        chispas(ctx, gx, gy, t, ini + 0.1, (tipo === "diamante" ? 120 : 60) * L, tipo === "diamante" ? 12 : 5, Math.round(ini * 100) + k);
      });
    }

    // El nombre cae letra por letra.
    const nombre = "voteRanking";
    const tamN = (m.retrato ? 170 : 130) * u;
    const yN = ly + (m.retrato ? 240 : 165) * u;
    ctx.save();
    try { ctx.fontStretch = "condensed"; } catch { /* sin letra apretada */ }
    ctx.font = `800 ${tamN}px ${LETRA}`;
    const anchos = [...nombre].map((ch) => ctx.measureText(ch).width);
    const total = anchos.reduce((a, b) => a + b, 0);
    ctx.restore();
    let xL = m.cx - total / 2;
    [...nombre].forEach((ch, i) => {
      const ini = 3.75 + i * 0.06;
      const p = avance(t, ini, ini + 0.5);
      const colL = i < 4 ? V.papel : V.cempasuchil;
      if (p > 0) {
        const y = yN - (1 - rebote(p)) * 160 * u;
        ctx.save();
        ctx.globalAlpha = limita(p * 3);
        ctx.translate(xL + anchos[i] / 2, y);
        ctx.rotate((1 - suave(p)) * (i % 2 ? 0.4 : -0.4));
        texto(ctx, ch, 0, 0, tamN, colL, { sombra: "rgba(10,6,24,0.55)" });
        ctx.restore();
      }
      xL += anchos[i];
    });
    // El lema y un subrayado arcoíris que se tiende.
    const lema = avance(t, 4.6, 5.2);
    if (lema > 0) {
      ctx.globalAlpha = suave(lema);
      texto(ctx, T.lema, m.cx, yN + (m.retrato ? 100 : 78) * u + (1 - suave(lema)) * 20 * u, (m.retrato ? 52 : 40) * u, V.tenue, { peso: 700, letra: LETRA_TEXTO, max: m.W * 0.9 });
      ctx.globalAlpha = 1;
      const tiende = suave(avance(t, 4.7, 5.5));
      const bw2 = Math.min(total, m.W * 0.8) * tiende;
      PAPELES.slice(0, 5).forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(m.cx - bw2 / 2 + (bw2 / 5) * i, yN + 22 * u, bw2 / 5, 8 * u); });
    }
    // Banderines y cohetes.
    banderines(ctx, m, t, { caida: avance(t, 0.4, 1.3), viento: 1 + pulso(t, 4.6, 6) * 1.5 });
    cohete(ctx, m, t, 4.0, { x0: m.W * 0.15, x1: m.W * 0.2, y1: m.H * (m.retrato ? 0.17 : 0.24), color: V.rosa, semilla: 2 });
    cohete(ctx, m, t, 4.25, { x0: m.W * 0.88, x1: m.W * 0.8, y1: m.H * (m.retrato ? 0.13 : 0.2), color: V.turquesa, semilla: 3 });
    cohete(ctx, m, t, 4.6, { x0: m.W * 0.5, x1: m.W * (m.retrato ? 0.5 : 0.62), y1: m.H * (m.retrato ? 0.1 : 0.14), color: V.cempasuchil, semilla: 4, tam: 1.2 });
    cohete(ctx, m, t, 5.1, { x0: m.W * 0.3, x1: m.W * 0.36, y1: m.H * (m.retrato ? 0.2 : 0.12), color: V.lima, semilla: 5, tam: 0.8 });
    cohete(ctx, m, t, 5.4, { x0: m.W * 0.7, x1: m.W * 0.86, y1: m.H * (m.retrato ? 0.28 : 0.3), color: V.jacaranda, semilla: 6, tam: 0.9 });
    // Fundido de entrada.
    const negro = 1 - avance(t, 0, 0.5);
    if (negro > 0) { ctx.fillStyle = conAlfa(V.noche, negro); ctx.fillRect(0, 0, W, H); }
  },
};

// ================================================================ 5. SUBE AL PODIO
//
// Un candidato entra entre los tres primeros: el tercero de antes cae del
// escalón, el nuevo sube desde abajo en un chorro de papel, aterriza, sus
// esmeraldas brillan y cae el listón.

const PODIO = {
  id: "podio",
  titulo: "Sube al podio",
  descripcion: "Entrada al podio: el tercero de antes cae del escalón, el nuevo sube en un chorro de papel y aterriza bajo los reflectores.",
  uso: "Cuando un candidato entra a los tres primeros lugares (con el sonido podio-entra).",
  dura: 5.4,
  quieto: 5.0,
  sonido: { archivo: "interfaz/podio-entra-a", en: 2.0 },
  dibuja(ctx, t, W, H, op = {}) {
    const m = medidas(W, H);
    const { u } = m;
    const T = tx(op);
    const cs = op.candidatos || ARBOLES;
    const [primero, segundo, viejo, nuevo] = [cs[0], cs[1], cs[2], cs[3]];
    const llega = 2.0;
    fondo(ctx, m, t, { halo: 0.5 + 0.6 * suave(avance(t, llega, llega + 0.5)), haloColor: nuevo.color, semilla: 14 });
    const anch = (m.retrato ? 300 : 250) * u;
    const suelo = m.suelo;
    const esc = [
      { lugar: 2, x: m.cx - anch * 1.5, h: (m.retrato ? 330 : 185) * u, color: "#00e8c8", cand: segundo },
      { lugar: 1, x: m.cx - anch * 0.5, h: (m.retrato ? 460 : 255) * u, color: "#ffb300", cand: primero },
      { lugar: 3, x: m.cx + anch * 0.5, h: (m.retrato ? 230 : 130) * u, color: "#a64dff", cand: null },
    ];
    // Reflectores: dos conos que buscan y se clavan en el tercer escalón.
    const xt = esc[2].x + anch / 2, yt = suelo - esc[2].h;
    const busca = entraSale(avance(t, 0.3, llega));
    ctx.save();
    for (const [lado, colR] of [[-1, V.papel], [1, nuevo.color]]) {
      const ox = m.cx + lado * m.W * 0.45, oy = -30 * u;
      const objX = mezcla(m.cx + lado * 200 * u + Math.sin(t * 2 + lado) * 260 * u, xt, busca);
      const a = Math.atan2(yt - oy, objX - ox);
      const largo = Math.hypot(yt - oy, objX - ox) + 160 * u;
      ctx.globalAlpha = 0.09 + 0.06 * suave(avance(t, llega, llega + 0.4));
      ctx.fillStyle = colR;
      ctx.save(); ctx.translate(ox, oy); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(0, -14 * u); ctx.lineTo(largo, -150 * u); ctx.lineTo(largo, 150 * u); ctx.lineTo(0, 14 * u); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    rayos(ctx, xt, yt - anch * 0.6, 760 * u, t, nuevo.color, 0.14 * suave(avance(t, llega, llega + 0.4)), 14);
    // Escalones.
    for (const e of esc) {
      const aterr = e.lugar === 3 ? pulso(t, llega, llega + 0.25) : 0;
      ctx.save();
      ctx.translate(e.x + anch / 2, suelo); ctx.scale(1 + aterr * 0.04, 1 - aterr * 0.05); ctx.translate(-(e.x + anch / 2), -suelo);
      columna(ctx, e.x + 10 * u, suelo, anch - 12 * u, e.h, "rgba(10,6,24,0.4)", 0);
      columna(ctx, e.x, suelo, anch - 12 * u, e.h, e.color, 0);
      ctx.fillStyle = aclara(e.color, 0.3);
      ctx.fillRect(e.x, suelo - e.h, anch - 12 * u, 14 * u);
      texto(ctx, String(e.lugar), e.x + (anch - 12 * u) / 2, suelo - e.h + 100 * u, 90 * u, oscurece(e.color, 0.35));
      const gx = e.x + (anch - 12 * u) / 2, gy = suelo - e.h * 0.32;
      if (e.lugar === 1) gema(ctx, gx, gy + 10 * u, 32 * u, "diamante", 0, 0.4 + 0.3 * Math.sin(t * 4));
      if (e.lugar === 2) { gema(ctx, gx - 26 * u, gy + 10 * u, 20 * u, "rubi"); gema(ctx, gx + 26 * u, gy + 10 * u, 20 * u, "rubi"); }
      if (e.lugar === 3) {
        const brilla = pulso(t, llega + 0.2, llega + 0.9);
        [[-34, 18], [0, 18], [34, 18]].forEach(([dx, dy], k) => gema(ctx, gx + dx * u, gy + dy * u - (e.h > 200 * u ? 0 : 0), 17 * u * (1 + brilla * 0.35), "esmeralda", brilla * (k + 1) * 0.5, brilla));
      }
      ctx.restore();
    }
    ctx.fillStyle = V.base;
    ctx.beginPath(); redondeado(ctx, m.cx - anch * 1.75, suelo, anch * 3.5, 14 * u, 7 * u); ctx.fill();
    // Tarjetas de primero y segundo (respiran).
    const ts = anch * 0.74;
    tarjeta(ctx, esc[0].cand, esc[0].x + anch / 2 - 6 * u, suelo - esc[0].h - ts * 0.6 + Math.sin(t * 2) * 3 * u, ts, { opciones: op });
    tarjeta(ctx, esc[1].cand, esc[1].x + anch / 2 - 6 * u, suelo - esc[1].h - ts * 0.6 + Math.sin(t * 2 + 1) * 3 * u, ts, { opciones: op });
    // El viejo tercero: tiembla, se resbala y cae fuera.
    const cae = avance(t, 1.0, 1.9);
    const xt3 = esc[2].x + anch / 2 - 6 * u;
    if (cae < 1) {
      const tiembla = avance(t, 0.4, 1.0);
      const x = xt3 + Math.sin(t * 50) * 4 * u * tiembla + cae * 260 * u;
      const y = suelo - esc[2].h - ts * 0.6 + acelera(cae) * 520 * u;
      ctx.globalAlpha = 1 - acelera(cae);
      tarjeta(ctx, viejo, x, y, ts, { giro: cae * 1.6, opciones: op });
      ctx.globalAlpha = 1;
    }
    // El nuevo: sube desde abajo de la pantalla con un chorro de papel.
    const sube = avance(t, 1.25, llega);
    if (sube > 0) {
      const yF = suelo - esc[2].h - ts * 0.6;
      const y = mezcla(m.H + ts, yF - 140 * u, suave(sube));
      const asienta = avance(t, llega - 0.2, llega + 0.35);
      const yy = asienta > 0 ? mezcla(yF - 140 * u, yF, rebote(asienta)) : y;
      const estira = sube < 1 ? 1 + 0.12 * (1 - sube) : 1 - pulso(t, llega, llega + 0.25) * 0.12;
      // Chorro.
      if (sube < 1) {
        const az = azar(61);
        for (let k = 0; k < 30; k++) {
          const off = az() * 0.5, d = sube * 1.8 - off;
          if (d <= 0 || d > 1) continue;
          const px = xt3 + (az() - 0.5) * 120 * u, py = y + ts * 0.5 + d * 300 * u;
          ctx.globalAlpha = 1 - d;
          ctx.fillStyle = PAPELES[k % PAPELES.length];
          ctx.beginPath(); rombo(ctx, px, py, 8 * u, 12 * u); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      ctx.save(); ctx.translate(xt3, yy); ctx.scale(1 / Math.sqrt(estira), estira);
      tarjeta(ctx, nuevo, 0, 0, ts, { giro: (1 - suave(sube)) * 0.3, opciones: op });
      ctx.restore();
    }
    onda(ctx, xt3, suelo - esc[2].h, t, llega + 0.05, 0.6, 300 * u, V.papel, 8 * u);
    onda(ctx, xt3, suelo - esc[2].h, t, llega + 0.12, 0.7, 440 * u, nuevo.color, 6 * u);
    chispas(ctx, xt3, suelo - esc[2].h - ts * 0.6, t, llega, 170 * u, 14, 71);
    const colsC = [nuevo.color, V.papel, aclara(nuevo.color, 0.4), V.lima];
    confeti(ctx, m, t, llega + 0.05, { x: xt3, y: suelo - esc[2].h - ts, n: 80, fuerza: 0.9, abanico: 1.8, colores: colsC, semilla: 72 });
    confeti(ctx, m, t, llega + 0.3, { x: m.W * 0.08, y: m.H * 0.9, angulo: -1.1, abanico: 0.7, n: 50, colores: PAPELES, semilla: 73 });
    confeti(ctx, m, t, llega + 0.3, { x: m.W * 0.92, y: m.H * 0.9, angulo: -Math.PI + 1.1, abanico: 0.7, n: 50, colores: PAPELES, semilla: 74 });
    banderines(ctx, m, t, { viento: 1 + 2 * pulso(t, llega, llega + 1.2), semilla: 8 });
    liston(ctx, m, m.cx, m.retrato ? m.H * 0.15 : m.H * 0.17, T.entraPodio, avance(t, llega + 0.3, llega + 1.3),
      { color: nuevo.color, tam: m.retrato ? 76 : 66, sub: nombreDe(nuevo, op), max: m.W * 0.86 });
  },
};

// ================================================================ 6. LLEGA UN CANDIDATO
//
// Un farol de papel baja meciéndose, tiembla, se abre en gajos y deja ver la
// tarjeta del candidato nuevo, que se despliega. Empieza en cero votos, como
// todos.

const NUEVO = {
  id: "nuevo",
  titulo: "Llega un candidato",
  descripcion: "Candidato nuevo: un farol de papel baja, se abre en gajos y la tarjeta se despliega; arranca en cero votos.",
  uso: "En la ronda de nuevos candidatos de cada temporada o al aprobarse una postulación (con el sonido podio-entra).",
  dura: 5.6,
  quieto: 5.2,
  sonido: { archivo: "interfaz/podio-entra-a", en: 2.15 },
  dibuja(ctx, t, W, H, op = {}) {
    const m = medidas(W, H);
    const { u } = m;
    const T = tx(op);
    const cand = (op.candidatos || ARBOLES)[6];
    const abre = 2.15;
    fondo(ctx, m, t, { halo: 0.4 + 0.7 * suave(avance(t, abre, abre + 0.5)), haloColor: cand.color, semilla: 16 });
    const cx = m.cx, cy = m.retrato ? m.H * 0.45 : m.H * 0.5;
    const R = (m.retrato ? 170 : 135) * u;
    // Bajada con vaivén amortiguado.
    const baja = suave(avance(t, 0.1, 1.6));
    const vaiven = Math.sin(t * 3.2) * 0.22 * Math.exp(-t * 0.9) * (t < abre ? 1 : 0);
    const tiembla = avance(t, 1.6, abre) * (t < abre ? 1 : 0);
    const yF = mezcla(-R * 2, cy, baja);
    const piv = -20 * u;
    const fx = cx + Math.sin(vaiven) * (yF - piv) + Math.sin(t * 60) * 5 * u * tiembla;
    const fy = piv + Math.cos(vaiven) * (yF - piv);
    // Hilo.
    const hilo = 1 - avance(t, abre, abre + 0.5);
    if (hilo > 0) { ctx.strokeStyle = conAlfa(V.papel, 0.5 * hilo); ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.moveTo(cx, piv); ctx.lineTo(fx, fy - R * 1.08); ctx.stroke(); }
    // Rayos al abrir.
    const fiesta = suave(avance(t, abre, abre + 0.5));
    rayos(ctx, cx, cy, 900 * u, t, cand.color, 0.15 * fiesta, 16);
    rayos(ctx, cx, cy, 900 * u, -t * 0.6, V.cempasuchil, 0.06 * fiesta, 8, 0.3);
    // La tarjeta se despliega como un abanico de papel (giro en Y con resorte).
    const desp = avance(t, abre + 0.05, abre + 0.85);
    if (desp > 0) {
      const ts = (m.retrato ? 440 : 330) * u;
      const ex = elastico(desp);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(Math.max(0.02, ex), 0.6 + 0.4 * suave(desp));
      tarjeta(ctx, cand, 0, Math.sin(t * 2) * 4 * u * (desp >= 1 ? 1 : 0), ts, { opciones: op });
      ctx.restore();
      // Marco de luz que recorre el borde.
      const marco = avance(t, abre + 0.6, abre + 1.4);
      if (marco > 0 && marco < 1) {
        ctx.save(); ctx.strokeStyle = conAlfa(V.papel, 0.8 * (1 - marco)); ctx.lineWidth = 8 * u;
        ctx.setLineDash([60 * u, 2000 * u]); ctx.lineDashOffset = -marco * 4 * ts;
        ctx.beginPath(); redondeado(ctx, cx - ts / 2 - 10 * u, cy - ts / 2 - 10 * u, ts + 20 * u, ts + 20 * u, 22 * u); ctx.stroke();
        ctx.restore();
      }
    }
    // El farol (se abre en gajos que salen volando).
    const gajos = avance(t, abre, abre + 0.6);
    if (gajos < 1) farol(ctx, fx, fy, R, V.rosa, 0.6 + 0.4 * Math.sin(t * 6) * 0.5 + tiembla * 0.6, suave(gajos));
    onda(ctx, cx, cy, t, abre, 0.6, 330 * u, V.papel, 9 * u);
    onda(ctx, cx, cy, t, abre + 0.1, 0.8, 520 * u, cand.color, 7 * u);
    chispas(ctx, cx, cy, t, abre, 260 * u, 16, 81, [V.papel, V.cempasuchil, cand.color]);
    confeti(ctx, m, t, abre, { x: cx, y: cy, n: 110, fuerza: 0.95, abanico: TAU, colores: [V.rosa, aclara(V.rosa, 0.3), V.papel, V.cempasuchil, cand.color], semilla: 82 });
    // Textos.
    const ts = (m.retrato ? 440 : 330) * u;
    liston(ctx, m, cx, cy - ts / 2 - (m.retrato ? 130 : 95) * u, T.nuevoCandidato, avance(t, abre + 0.4, abre + 1.4), { color: V.turquesa, tam: m.retrato ? 70 : 54, max: m.W * 0.86 });
    const nom = avance(t, abre + 0.7, abre + 1.2);
    if (nom > 0) {
      ctx.globalAlpha = suave(nom);
      const yN = cy + ts / 2 + (m.retrato ? 110 : 80) * u + (1 - suave(nom)) * 20 * u;
      texto(ctx, nombreDe(cand, op), cx, yN, (m.retrato ? 90 : 66) * u, V.papel, { sombra: "rgba(10,6,24,0.6)", max: m.W * 0.9 });
      texto(ctx, T.llega, cx, yN + (m.retrato ? 62 : 46) * u, (m.retrato ? 44 : 32) * u, V.tenue, { peso: 700, letra: LETRA_TEXTO });
      // Pastilla de cero votos.
      const pw = (m.retrato ? 220 : 170) * u, ph = (m.retrato ? 60 : 46) * u;
      const py = yN + (m.retrato ? 100 : 76) * u;
      ctx.fillStyle = conAlfa(V.cempasuchil, 0.18); ctx.beginPath(); redondeado(ctx, cx - pw / 2, py, pw, ph, ph / 2); ctx.fill();
      texto(ctx, `0 ${T.votos}`, cx, py + ph * 0.7, ph * 0.62, V.cempasuchil);
      ctx.globalAlpha = 1;
    }
    banderines(ctx, m, t, { caida: avance(t, 0, 0.8), viento: 1 + 2 * pulso(t, abre, abre + 1.2), semilla: 9 });
  },
};

// ================================================================ 7. CARRERA DEL RANKING
//
// Pieza para redes (vertical, 9:16): ocho árboles corren en barras con sus
// tarjetas; los lugares se cruzan con suavidad (rango continuo), hay
// rebases, y al final las barras se recogen en el podio con el llamado a votar.

const CARRERA = {
  id: "carrera",
  titulo: "Carrera del ranking",
  descripcion: "Para redes: carrera de barras de un ranking con rebases suaves que termina en el podio y el llamado a votar.",
  uso: "Video corto para redes (vertical 9:16, también apaisado), uno por ranking, con sus candidatos.",
  dura: 14,
  quieto: 13.4,
  formato: "retrato",
  sonido: { archivo: "fanfarrias/fiesta-4-sale-la-marimba", en: 10.4 },
  dibuja(ctx, t, W, H, op = {}) {
    const m = medidas(W, H);
    const { u } = m;
    const T = tx(op);
    const cs = (op.candidatos || ARBOLES).slice(0, 8);
    const n = cs.length;
    fondo(ctx, m, t, { halo: 0.7, haloColor: V.jacaranda, semilla: 18 });
    // Votos sintéticos con rebases: cada uno con su ritmo y un empujón propio.
    const R = [
      [900, 500, 0.75, 650], [1300, 120, 0.2, 260], [500, 900, 0.55, 300], [700, 200, 0.4, 950],
      [1100, -50, 0.3, 120], [420, 380, 0.85, 900], [650, 260, 0.62, 220], [300, 420, 0.1, 160],
    ];
    const votosEn = (tt) => {
      const corre = limita((tt - 1.2) / 8.6);
      const tc = entraSale(corre) * 0.15 + corre * 0.85;
      return cs.map((_, i) => {
        const [a, b, c, d] = R[i];
        return 40 + a * tc + b * tc * tc + d / (1 + Math.exp(-(tc - c) * 18)) + i * 0.01;
      });
    };
    const corre = limita((t - 1.2) / 8.6);
    const votos = votosEn(t);
    const maxV = Math.max(...votos);
    // Rango suave: promedio del lugar exacto en los últimos 0.45 s, con más peso a lo reciente.
    // Quieto, cada barra queda en su renglón; al rebasar, se cruzan en un deslizamiento corto.
    const rango = new Array(n).fill(0);
    let pesoTotal = 0;
    for (let k = 0; k < 12; k++) {
      const vs = votosEn(t - k * 0.04);
      const peso = 12 - k;
      const ord = vs.map((v, i) => i).sort((a, b) => vs[b] - vs[a]);
      ord.forEach((i, lugar) => { rango[i] += lugar * peso; });
      pesoTotal += peso;
    }
    for (let i = 0; i < n; i++) rango[i] = suave(rango[i] / pesoTotal - Math.floor(rango[i] / pesoTotal)) + Math.floor(rango[i] / pesoTotal);
    const orden = votos.map((v, i) => i).sort((a, b) => votos[b] - votos[a]);
    // Encabezado.
    const ent = suave(avance(t, 0.1, 0.9));
    const yT = (m.retrato ? 285 : 178) * u;
    const recoge = entraSale(avance(t, 10.2, 11.0));
    ctx.globalAlpha = ent * (m.retrato ? 1 : 1 - recoge);
    texto(ctx, T.carrera, m.cx, yT - (1 - ent) * 30 * u, (m.retrato ? 92 : 70) * u, V.papel, { sombra: "rgba(10,6,24,0.6)", max: m.W * 0.9 });
    texto(ctx, T.carreraSub, m.cx, yT + (m.retrato ? 66 : 50) * u, (m.retrato ? 42 : 32) * u, V.tenue, { peso: 700, letra: LETRA_TEXTO });
    ctx.globalAlpha = 1;
    // Final: las barras se recogen y sube el podio.
    const podio = avance(t, 10.8, 11.7);
    // Barras.
    const x0 = (m.retrato ? 70 : 340) * u, ancho = m.W - x0 - (m.retrato ? 70 : 340) * u;
    const top = yT + (m.retrato ? 150 : 100) * u;
    const alto = (m.retrato ? 150 : 68) * u;
    const ts = alto * 0.82;
    const largoMax = ancho - ts - 40 * u;
    if (recoge < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - recoge;
      for (let i = 0; i < n; i++) {
        const c = cs[i];
        const entra = avance(t, 0.4 + rango[i] * 0.07, 1.0 + rango[i] * 0.07);
        if (entra <= 0) continue;
        const y = top + rango[i] * alto + (1 - suave(entra)) * 40 * u;
        const largo = (votos[i] / maxV) * largoMax * suave(entra) * (1 - recoge * 0.6);
        const xB = x0 + ts + 20 * u;
        const hB = alto * 0.62;
        ctx.fillStyle = "rgba(10,6,24,0.35)";
        ctx.beginPath(); redondeado(ctx, xB + 6 * u, y - hB / 2 + 6 * u, largo, hB, hB / 2); ctx.fill();
        ctx.fillStyle = c.color;
        ctx.beginPath(); redondeado(ctx, xB, y - hB / 2, largo, hB, hB / 2); ctx.fill();
        ctx.fillStyle = aclara(c.color, 0.3);
        ctx.beginPath(); redondeado(ctx, xB, y - hB / 2, largo, hB * 0.22, hB * 0.11); ctx.fill();
        // Nombre dentro de la barra y cifra al final.
        const nom = nombreDe(c, op);
        const anchoCifra = texto(ctx, cifra(votos[i], op), xB + largo - 18 * u, y + hB * 0.2, hB * 0.5, V.noche, { alinea: "right" });
        // El nombre va dentro si cabe completo; si la barra es corta, sale a su derecha en papel.
        ctx.save(); try { ctx.fontStretch = "condensed"; } catch { /* nada */ }
        ctx.font = `800 ${hB * 0.55}px ${LETRA}`;
        const anchoNom = ctx.measureText(nom).width; ctx.restore();
        if (anchoNom + anchoCifra + 60 * u <= largo) texto(ctx, nom, xB + 22 * u, y + hB * 0.2, hB * 0.55, V.noche, { alinea: "left" });
        else texto(ctx, nom, xB + largo + 18 * u, y + hB * 0.2, hB * 0.55, V.papel, { alinea: "left", sombra: "rgba(10,6,24,0.6)" });
        // Brillo en la punta de quien sube más rápido.
        const lugar = orden.indexOf(i);
        if (lugar === 0) gema(ctx, xB + largo + 30 * u, y, hB * 0.42, "diamante", 0, 0.4 + 0.4 * Math.sin(t * 5));
        tarjeta(ctx, c, x0 + ts / 2, y, ts, { opciones: op });
      }
      ctx.restore();
      // Rebases: un destello cuando dos barras se cruzan cerca del primer lugar.
    }
    // Contador de días.
    if (recoge < 1) {
      const dia = Math.max(1, Math.ceil(corre * 30));
      ctx.globalAlpha = 0.85 * (1 - recoge) * ent;
      texto(ctx, op.idioma === "es" ? `Día ${dia}` : `Day ${dia}`, m.W - (m.retrato ? 70 : 340) * u, top + n * alto + (m.retrato ? 40 : 10) * u, (m.retrato ? 46 : 34) * u, V.cempasuchil, { alinea: "right" });
      ctx.globalAlpha = 1;
    }
    // Podio final con los tres primeros.
    if (podio > 0) {
      const suelo = m.retrato ? m.H * 0.72 : m.H * 0.7;
      const an = (m.retrato ? 270 : 210) * u;
      const pasos = [
        { lugar: 2, x: m.cx - an * 1.5, h: (m.retrato ? 300 : 160) * u, color: "#00e8c8", tope: 2, c: cs[orden[1]], ini: 0.15 },
        { lugar: 1, x: m.cx - an * 0.5, h: (m.retrato ? 420 : 220) * u, color: "#ffb300", tope: 1, c: cs[orden[0]], ini: 0.35 },
        { lugar: 3, x: m.cx + an * 0.5, h: (m.retrato ? 210 : 110) * u, color: "#a64dff", tope: 3, c: cs[orden[2]], ini: 0 },
      ];
      ctx.fillStyle = V.base;
      ctx.beginPath(); redondeado(ctx, m.cx - an * 1.7 * suave(podio), suelo, an * 3.4 * suave(podio), 14 * u, 7 * u); ctx.fill();
      for (const p of pasos) {
        const q = avance(t, 10.8 + p.ini, 11.4 + p.ini);
        if (q <= 0) continue;
        const hh = p.h * rebote(q);
        columna(ctx, p.x + 10 * u, suelo, an - 14 * u, hh, "rgba(10,6,24,0.4)", p.tope);
        columna(ctx, p.x, suelo, an - 14 * u, hh, p.color, p.tope);
        texto(ctx, String(p.lugar), p.x + (an - 14 * u) / 2, suelo - hh * 0.35, 96 * u, oscurece(p.color, 0.35));
        const tq = avance(t, 11.2 + p.ini, 11.7 + p.ini);
        if (tq > 0) tarjeta(ctx, p.c, p.x + (an - 14 * u) / 2, suelo - hh - an * 0.48 - (1 - rebote(tq)) * 120 * u, an * 0.78, { opciones: op, escala: suave(tq) });
        if (p.lugar === 1 && tq > 0) {
          gema(ctx, p.x + (an - 14 * u) / 2, suelo - hh - an * 1.05 + Math.sin(t * 2.4) * 5 * u, 34 * u * rebote(tq), "diamante", 0, 0.5 + 0.4 * Math.sin(t * 4));
          confeti(ctx, m, t, 11.6, { x: m.cx, y: suelo - hh - an * 0.5, n: 110, fuerza: 1, abanico: 2.2, semilla: 91 });
        }
      }
      // Llamado a votar con la marca.
      const cta = avance(t, 12.0, 12.6);
      if (cta > 0) {
        const yC = suelo + (m.retrato ? 200 : 85) * u;
        ctx.save(); ctx.globalAlpha = suave(cta); ctx.translate(m.cx, yC); const e = rebote(cta); ctx.scale(e, e);
        const pw = (m.retrato ? 640 : 520) * u, ph = (m.retrato ? 120 : 90) * u;
        ctx.fillStyle = oscurece(V.cempasuchil, 0.4); ctx.beginPath(); redondeado(ctx, -pw / 2, -ph / 2 + 8 * u, pw, ph, ph / 2); ctx.fill();
        ctx.fillStyle = V.cempasuchil; ctx.beginPath(); redondeado(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
        texto(ctx, T.vota, 0, ph * 0.2, ph * 0.52, V.noche, { max: pw - 60 * u });
        ctx.restore();
        ctx.globalAlpha = suave(cta);
        texto(ctx, "voteRanking", m.cx, yC + (m.retrato ? 160 : 100) * u, (m.retrato ? 76 : 50) * u, V.papel, { sombra: "rgba(10,6,24,0.6)" });
        ctx.globalAlpha = 1;
      }
    }
    banderines(ctx, m, t, { viento: 1 + 2 * pulso(t, 11.5, 13), semilla: 10, tam: m.retrato ? 1.2 : 1 });
  },
};

// ------------------------------------------------------------ registro

const LISTA = [TELON, VOTO, VOTO_PAGADO, RELEVO, PODIO, NUEVO, CARRERA];

const api = {
  V, PAPELES, TEXTOS, ARBOLES, LISTA,
  porId: (id) => LISTA.find((a) => a.id === id),
  usarLetras(titulos, texto) { if (titulos) LETRA = titulos; if (texto) LETRA_TEXTO = texto; },
  util: { medidas, avance, suave, rebote, elastico, entraSale, pulso, azar, fondo, banderines, confeti, gema, columna, tarjeta, texto, liston, medallon, rayos, onda, chispas },
};

export default api;
