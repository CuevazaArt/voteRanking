// @ts-nocheck: dibujo en JavaScript llano, pasado tal cual de la muestra de
// las fiestas por hitos (fiestas-por-hitos, 15 dic 2026). Components/Teatro.tsx
// describe con sus tipos lo que entra y sale de aquí.
//
// La fiesta mediana: la 4 de las siete fiestas por hitos, "Sale la marimba".
// Aparece el barrio y sus ventanas se encienden, la marimba sube a la plaza y
// toca dos frases (cada nota enciende su tecla y suelta un rombito), cierra
// con escala, redoble, cohetes que se abren en rosetas de papel, aplauso y el
// cartel. En la portada sale después del teatro, cuando la disputa lo merece.
//
// Todo es propio del proyecto: se dibuja aquí con los colores de la identidad
// "Verbena" y suena con sus voces (marimba, palmas y sonaja, en sol mayor).
// `dibuja(ctx, t, ancho, alto)` es pura: el mismo segundo da el mismo cuadro.
// Las notas salen con la forma de las del teatro (lib/teatro/escenario.ts),
// así que el mismo `tocar` las toca.

import { colgantesDe, pintaEnElHilo } from "../fiesta/colgantes.ts";
import { canon, cohete as fuegos, lluvia } from "../fiesta/piezas.ts";

// ------------------------------------------------------------ identidad

const V = {
  noche: "#1a1430", noche2: "#251d45", noche3: "#30265a", linea: "#40337a",
  papel: "#fff4e4", tenue: "#c4b9dd",
  cempasuchil: "#ffb52e", sombra: "#a86a00", rosa: "#ff5fa8", turquesa: "#2fd6c3",
  jacaranda: "#b794ff", lima: "#bde84a", mandarina: "#ff8a4c",
};
const PAPELES = [V.rosa, V.cempasuchil, V.turquesa, V.jacaranda, V.lima, V.papel];

// ------------------------------------------------------------ utilidades

const TAU = Math.PI * 2;
const limita = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** Avance de 0 a 1 entre dos momentos. */
const avance = (t, a, b) => limita((t - a) / (b - a));
const suave = (p) => 1 - (1 - p) ** 3;
const rebote = (p) => { const c = 1.70158; const q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; };
const mezcla = (a, b, p) => a + (b - a) * p;

/** Azar con semilla: el mismo número da siempre la misma fiesta. */
function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function mezclaColor(a, b, p) {
  const n = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [n(a), n(b)];
  return `rgb(${x.map((v, i) => Math.round(mezcla(v, y[i], p))).join(",")})`;
}

/** Medidas del escenario. `u` es la unidad: 1 en un escenario de 1600 por 900. */
function medidas(W, H) {
  const retrato = W < H * 1.2;
  const u = Math.min((W / 1600) * (retrato ? 1.5 : 1), H / 900);
  return { W, H, u, retrato, suelo: H - 74 * u };
}

function rombo(ctx, x, y, rx, ry) {
  ctx.moveTo(x, y - ry); ctx.lineTo(x + rx, y); ctx.lineTo(x, y + ry); ctx.lineTo(x - rx, y); ctx.closePath();
}

function redondeado(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.arc(x + w - r, y + r, r, -TAU / 4, 0);
  ctx.lineTo(x + w, y + h - r); ctx.arc(x + w - r, y + h - r, r, 0, TAU / 4);
  ctx.lineTo(x + r, y + h); ctx.arc(x + r, y + h - r, r, TAU / 4, TAU / 2);
  ctx.lineTo(x, y + r); ctx.arc(x + r, y + r, r, TAU / 2, TAU * 0.75);
  ctx.closePath();
}

// ------------------------------------------------------------ piezas

function telon(ctx, M) {
  ctx.fillStyle = V.noche;
  ctx.fillRect(0, 0, M.W, M.H);
}

/** Un velo de noche encima de todo: así entra y se va cada fiesta. */
function velo(ctx, M, alfa) {
  if (alfa <= 0) return;
  ctx.save();
  ctx.globalAlpha = limita(alfa);
  ctx.fillStyle = V.noche;
  ctx.fillRect(0, 0, M.W, M.H);
  ctx.restore();
}

/** Banderita de papel picado (la de lib/fiesta/guirnalda.ts), con dos recortes: rombo o flor. */
function bandera(ctx, w, h, color, flor) {
  const cuerpo = h * 0.84;
  const ondas = 4;
  const r = w / (ondas * 2);
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.lineTo(w / 2, 0);
  ctx.lineTo(w / 2, cuerpo);
  for (let i = 0; i < ondas; i++) ctx.arc(w / 2 - r - i * 2 * r, cuerpo, r, 0, Math.PI, false);
  ctx.closePath();
  const hoyo = (x, y, radio) => { ctx.moveTo(x + radio, y); ctx.arc(x, y, radio, 0, TAU); };
  const cy = cuerpo * 0.52;
  if (flor) {
    hoyo(0, cy, w * 0.09);
    for (const [x, y] of [[0, -0.21], [0, 0.21], [-0.21, 0], [0.21, 0]]) hoyo(w * x, cy + w * y, w * 0.07);
    for (const [x, y] of [[-0.31, 0.14], [0.31, 0.14], [-0.31, 0.9], [0.31, 0.9]]) rombo(ctx, w * x, cuerpo * y, w * 0.05, w * 0.05);
  } else {
    rombo(ctx, 0, cy, w * 0.16, w * 0.16);
    for (const x of [-0.3, -0.1, 0.1, 0.3]) { hoyo(w * x, cuerpo * 0.14, w * 0.035); hoyo(w * x, cuerpo * 0.9, w * 0.035); }
    for (const [x, y] of [[-0.3, 0.36], [0.3, 0.36], [-0.3, 0.68], [0.3, 0.68]]) hoyo(w * x, cuerpo * y, w * 0.06);
  }
  ctx.fillStyle = color;
  ctx.fill("evenodd");
}

/**
 * Una guirnalda de lado a lado: de papel picado o, con `disfraz`, la suya
 * (docs/DISFRACES.md).
 * modo "cae": baja entera desde arriba. modo "tiende": se tiende de izquierda
 * a derecha y cada bandera aparece cuando el cordón llega a ella.
 */
function guirnalda(ctx, t, M, o) {
  const { W, u } = M;
  const n = o.n || Math.max(5, Math.min(14, Math.round(W / (112 * u))));
  const paso = W / n;
  const w = Math.min(96 * u * (o.escala || 1), paso * 0.82);
  const h = w * 1.05;
  const comba = (o.comba ?? 52) * u;
  const y0 = (o.y ?? 14) * u;
  const yEn = (x) => y0 + comba * 4 * (x / W) * (1 - x / W);
  const tiende = o.modo === "tiende";
  const otra = o.disfraz ? colgantesDe(o.disfraz) : null;
  const dur = o.dur || 1.6;
  const p = tiende ? avance(t, o.t0, o.t0 + dur) : 1;
  if (t < o.t0) return;
  ctx.save();
  if (!tiende) ctx.translate(0, (suave(avance(t, o.t0, o.t0 + 0.52)) - 1) * (h + y0 + comba + 40 * u));
  ctx.strokeStyle = "rgba(255, 244, 228, 0.75)";
  ctx.lineWidth = Math.max(1, 2 * u);
  ctx.beginPath();
  const hasta = W * p;
  for (let x = 0; x <= hasta; x += 16) ctx.lineTo(x, yEn(x));
  ctx.lineTo(hasta, yEn(hasta));
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const x = paso * (i + 0.5);
    let escala = 1;
    if (tiende) {
      const ti = o.t0 + ((i + 0.5) / n) * dur;
      if (t < ti) continue;
      escala = rebote(avance(t, ti, ti + 0.3));
    }
    ctx.save();
    ctx.translate(x, yEn(x));
    if (otra) {
      ctx.scale(escala, escala);
      pintaEnElHilo(ctx, otra, i, t, w);
      ctx.restore();
      continue;
    }
    ctx.rotate(Math.sin(t * 2.4 + i * 1.3 + (o.fase || 0)) * 0.07);
    ctx.scale(escala, escala);
    bandera(ctx, w, h, PAPELES[(i + (o.color || 0)) % PAPELES.length], (i + (o.color || 0)) % 2 === 1);
    ctx.restore();
  }
  ctx.restore();
}

/** Destello de cuatro puntas: las estrellas de las imágenes propias. */
function destello(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const radio = i % 2 ? r * 0.28 : r;
    const a = (i / 8) * TAU - TAU / 4;
    ctx.lineTo(x + Math.cos(a) * radio, y + Math.sin(a) * radio);
  }
  ctx.closePath();
  ctx.fill();
}

/** Estrellas que se encienden una a una entre t0 y t1 y titilan. */
function estrellas(ctx, t, M, o) {
  const { W, H, u } = M;
  const r = azar(o.semilla || 11);
  ctx.save();
  for (let i = 0; i < o.n; i++) {
    const x = r() * W;
    const y = (0.04 + r() * (o.bajo ?? 0.5)) * H;
    const radio = (5 + r() * 7) * u;
    const nace = mezcla(o.t0, o.t1, r());
    const fase = r() * TAU;
    const color = r() < 0.7 ? V.papel : V.tenue;
    if (t < nace) continue;
    const entra = rebote(avance(t, nace, nace + 0.4));
    ctx.globalAlpha = 0.55 + 0.4 * Math.sin(t * 1.7 + fase);
    ctx.fillStyle = color;
    destello(ctx, x, y, radio * entra);
  }
  ctx.restore();
}

/** La luna de papel: sale desde detrás de las casas. */
function luna(ctx, t, M, o) {
  const { u, suelo } = M;
  const p = suave(avance(t, o.t0, o.t0 + (o.dur || 2.4)));
  if (t < o.t0) return;
  const r = (o.r || 62) * u;
  const y = mezcla(suelo - 20 * u, o.y, p);
  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = V.papel;
  ctx.beginPath(); ctx.arc(o.x, y, r * 1.55, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(o.x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = "#f1dcc0";
  for (const [dx, dy, k] of [[-0.3, -0.25, 0.2], [0.28, 0.1, 0.26], [-0.1, 0.42, 0.14], [0.4, -0.42, 0.1]]) {
    ctx.beginPath(); ctx.arc(o.x + dx * r, y + dy * r, k * r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/**
 * Las casas del barrio, en dos filas de papel, con ventanas que se
 * encienden. `luz(i, total)` dice cuándo se enciende la ventana i.
 */
function casas(ctx, t, M, o) {
  const { W, u, suelo } = M;
  const r = azar(o.semilla || 21);
  const ventanas = [];
  ctx.save();
  for (const [fila, color, alto] of [[0, V.noche2, 1], [1, V.noche3, 0.62]]) {
    let x = -30 * u - r() * 60 * u;
    while (x < W + 20) {
      const w = (90 + r() * 90) * u;
      const h = (100 + r() * 130) * u * alto;
      const techo = r();
      ctx.fillStyle = color;
      ctx.beginPath();
      if (techo < 0.34) {
        ctx.moveTo(x, suelo); ctx.lineTo(x, suelo - h); ctx.lineTo(x + w / 2, suelo - h - 34 * u); ctx.lineTo(x + w, suelo - h); ctx.lineTo(x + w, suelo);
      } else if (techo < 0.5) {
        ctx.moveTo(x, suelo); ctx.lineTo(x, suelo - h); ctx.arc(x + w / 2, suelo - h, w / 2, Math.PI, 0); ctx.lineTo(x + w, suelo);
      } else {
        ctx.rect(x, suelo - h, w, h);
        if (techo > 0.8) ctx.rect(x + w * 0.2, suelo - h - 22 * u, w * 0.22, 22 * u); // un tinaco
      }
      ctx.fill();
      const columnas = w > 130 * u ? 3 : 2;
      const filas = h > 120 * u ? 2 : 1;
      for (let c = 0; c < columnas; c++) {
        for (let f = 0; f < filas; f++) {
          if (r() < 0.25) continue;
          ventanas.push({
            x: x + (w / (columnas + 1)) * (c + 1) - 9 * u,
            y: suelo - h + 22 * u + f * 46 * u,
            fila,
          });
        }
      }
      x += w + (fila ? r() * 70 * u : -r() * 12 * u);
    }
    // Las ventanas de esta fila se pintan antes de que la fila de enfrente las tape.
    const total = ventanas.length;
    ventanas.forEach((v, i) => {
      if (v.fila !== fila) return;
      const cuando = o.luz ? o.luz(i, total) : 0;
      const encendida = avance(t, cuando, cuando + 0.25);
      ctx.fillStyle = mezclaColor(V.linea, V.cempasuchil, encendida);
      ctx.fillRect(v.x, v.y, 18 * u, 22 * u);
    });
  }
  // El suelo de la plaza.
  ctx.fillStyle = V.noche3;
  ctx.fillRect(0, suelo, W, M.H - suelo);
  ctx.fillStyle = V.linea;
  ctx.fillRect(0, suelo, W, Math.max(1, 3 * u));
  ctx.restore();
}

/** Una hilera de faroles de papel. `enciende[i]` es el momento en que prende cada uno. */
function faroles(ctx, t, M, o) {
  const { W, u } = M;
  const n = o.enciende.length;
  const y0 = o.y * u;
  const comba = (o.comba ?? 40) * u;
  const yEn = (x) => y0 + comba * 4 * (x / W) * (1 - x / W);
  if (t < o.t0) return;
  const entra = avance(t, o.t0, o.t0 + 0.6);
  ctx.save();
  ctx.globalAlpha = entra;
  ctx.strokeStyle = "rgba(196, 185, 221, 0.6)";
  ctx.lineWidth = Math.max(1, 1.6 * u);
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) ctx.lineTo(x, yEn(x));
  ctx.lineTo(W, yEn(W));
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const x = (W / n) * (i + 0.5);
    const y = yEn(x);
    const cuando = o.enciende[i];
    const luz = avance(t, cuando, cuando + 0.18);
    const salto = t >= cuando ? 1 + 0.25 * (1 - avance(t, cuando, cuando + 0.35)) : 1;
    const w = 34 * u * salto;
    const h = 44 * u * salto;
    const color = PAPELES[(i + (o.color || 0)) % 5];
    const cy = y + 14 * u + h / 2;
    ctx.save();
    ctx.translate(x, 0);
    ctx.rotate(Math.sin(t * 1.6 + i) * 0.03);
    ctx.translate(-x, 0);
    if (luz > 0) {
      ctx.globalAlpha = entra * 0.16 * luz;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, cy, w * 1.5, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = entra;
    ctx.fillStyle = mezclaColor(V.linea, color, luz);
    ctx.beginPath(); ctx.ellipse(x, cy, w / 2, h / 2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(26, 20, 48, 0.2)";
    ctx.fillRect(x - w / 2, cy - h * 0.2, w, h * 0.09);
    ctx.fillRect(x - w / 2, cy + h * 0.1, w, h * 0.09);
    ctx.fillStyle = mezclaColor(V.noche3, V.papel, luz);
    ctx.fillRect(x - w * 0.22, cy - h / 2 - 4 * u, w * 0.44, 7 * u);
    ctx.fillRect(x - w * 0.22, cy + h / 2 - 3 * u, w * 0.44, 7 * u);
    ctx.fillRect(x - 1.5 * u, cy + h / 2 + 4 * u, 3 * u, 14 * u);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Un cohete de papel: sube una chispa desde el suelo y arriba se abre una
 * roseta de papel picado, que se abre despacio y se desvanece. Sin destellos
 * de pantalla: nada parpadea.
 */
function cohete(ctx, t, M, o) {
  const { u, suelo } = M;
  const sube = 0.55;
  const tau = t - o.t0;
  if (tau < -sube || tau > 2) return;
  const R = (o.r || 120) * u;
  ctx.save();
  if (tau < 0) {
    const p = suave((tau + sube) / sube);
    const y = mezcla(suelo, o.y, p);
    ctx.fillStyle = V.papel;
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(o.x, y, 4 * u, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.35;
    ctx.fillRect(o.x - 1.5 * u, y, 3 * u, Math.min(70 * u, suelo - y));
    ctx.restore();
    return;
  }
  const p = suave(avance(tau, 0, 0.6));
  const alfa = 1 - avance(tau, 0.95, 1.9);
  const cae = 26 * u * tau * tau;
  ctx.globalAlpha = alfa;
  ctx.translate(o.x, o.y + cae);
  ctx.rotate((o.giro || 0.2) * tau);
  const [c1, c2, c3] = o.colores || [V.rosa, V.cempasuchil, V.papel];
  const petalos = o.petalos || 12;
  ctx.fillStyle = c1;
  // Los rombos giran con el lienzo: se trazan uno por uno.
  for (let i = 0; i < petalos; i++) {
    const a = (i / petalos) * TAU;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    rombo(ctx, 0, -R * 0.62 * p, R * 0.085 * p, R * 0.26 * p);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = c2;
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i / 8) * TAU + TAU / 16);
    ctx.beginPath();
    rombo(ctx, 0, -R * 0.3 * p, R * 0.07 * p, R * 0.15 * p);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = c3;
  for (let i = 0; i < petalos * 2; i++) {
    const a = (i / (petalos * 2)) * TAU;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * R * p, Math.sin(a) * R * p, R * 0.035, 0, TAU);
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, R * 0.08 * p, 0, TAU); ctx.fill();
  ctx.restore();
}

/** El cartel del hito: el número de votos, con la letra de títulos. */
function cartel(ctx, t, M, o) {
  if (t < o.t0) return;
  const { u } = M;
  const p = rebote(avance(t, o.t0, o.t0 + 0.45));
  const tam = (o.tam || 120) * u;
  ctx.save();
  ctx.globalAlpha = avance(t, o.t0, o.t0 + 0.2);
  ctx.translate(o.x, o.y);
  ctx.scale(p, p);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  try { ctx.fontStretch = "condensed"; } catch { /* sin letra apretada: se queda la normal */ }
  ctx.font = `800 ${tam}px "Bricolage Grotesque", "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
  // La placa: un papel de noche detrás, para que el número se lea sobre la fiesta.
  const anchoNumero = ctx.measureText(o.molde || o.numero).width;
  ctx.font = `700 ${tam * 0.34}px "Bricolage Grotesque", "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
  const anchoRotulo = ctx.measureText(o.rotulo).width;
  ctx.font = `800 ${tam}px "Bricolage Grotesque", "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
  const ancho = Math.max(anchoNumero, anchoRotulo, tam * 1.5) + tam * 0.7;
  ctx.fillStyle = "rgba(26, 20, 48, 0.86)";
  ctx.beginPath();
  redondeado(ctx, -ancho / 2, -tam * 0.98, ancho, tam * 1.62, tam * 0.3);
  ctx.fill();
  ctx.strokeStyle = V.linea;
  ctx.lineWidth = Math.max(1, tam * 0.025);
  ctx.stroke();
  ctx.fillStyle = V.noche;
  ctx.fillText(o.numero, tam * 0.045, tam * 0.045);
  ctx.fillStyle = V.cempasuchil;
  ctx.fillText(o.numero, 0, 0);
  ctx.font = `700 ${tam * 0.34}px "Bricolage Grotesque", "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
  ctx.fillStyle = V.noche;
  ctx.fillText(o.rotulo, tam * 0.02, tam * 0.4 + tam * 0.02);
  ctx.fillStyle = V.papel;
  ctx.fillText(o.rotulo, 0, tam * 0.4);
  ctx.restore();
}

const TECLAS = 12;

/**
 * La marimba: doce teclas de papel. Cada nota de la música enciende su
 * tecla, mueve las baquetas y suelta un rombito que sube.
 * `golpes` son las notas de la melodía y `terceras` las de la segunda voz.
 */
function marimba(ctx, t, M, o) {
  if (t < o.t0) return;
  const { u } = M;
  const w = o.w;
  const sube = (1 - suave(avance(t, o.t0, o.t0 + 0.7))) * 320 * u;
  const paso = w / TECLAS;
  const kw = paso * 0.8;
  const yc = o.y - 196 * u;
  const xTecla = (i) => o.x - w / 2 + paso * (i + 0.5);
  const largo = (i) => mezcla(112, 56, i / (TECLAS - 1)) * u;
  const tecla = (g) => Math.max(0, Math.min(TECLAS - 1, g));
  ctx.save();
  ctx.translate(0, sube);
  // Patas y travesaño.
  ctx.strokeStyle = V.linea;
  ctx.lineCap = "round";
  ctx.lineWidth = 10 * u;
  ctx.beginPath();
  ctx.moveTo(o.x - w / 2 - 6 * u, yc + 20 * u); ctx.lineTo(o.x - w / 2 - 20 * u, o.y);
  ctx.moveTo(o.x + w / 2 + 6 * u, yc + 10 * u); ctx.lineTo(o.x + w / 2 + 20 * u, o.y);
  ctx.moveTo(o.x - w / 2 - 16 * u, o.y - 40 * u); ctx.lineTo(o.x + w / 2 + 16 * u, o.y - 40 * u);
  ctx.stroke();
  // El bastidor: un papel de noche que separa la marimba de lo que hay detrás.
  ctx.fillStyle = V.noche;
  ctx.strokeStyle = V.linea;
  ctx.lineWidth = 4 * u;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(o.x - w / 2 - 14 * u, yc - largo(0) / 2 - 12 * u);
  ctx.lineTo(o.x + w / 2 + 14 * u, yc - largo(TECLAS - 1) / 2 - 12 * u);
  ctx.lineTo(o.x + w / 2 + 14 * u, yc + largo(TECLAS - 1) / 2 + 44 * u);
  ctx.lineTo(o.x - w / 2 - 14 * u, yc + largo(0) / 2 + 92 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Resonadores.
  ctx.fillStyle = V.jacaranda;
  for (let i = 0; i < TECLAS; i++) {
    const alto = mezcla(78, 30, i / (TECLAS - 1)) * u;
    ctx.beginPath();
    redondeado(ctx, xTecla(i) - kw * 0.3, yc + largo(i) / 2 + 4 * u, kw * 0.6, alto, kw * 0.3);
    ctx.fill();
  }
  // Las teclas: se encienden con su nota.
  const brillo = new Array(TECLAS).fill(0);
  const chispas = [];
  for (const lista of [o.golpes, o.terceras]) {
    for (const golpe of lista) {
      const tau = t - golpe.t;
      if (tau < 0) break;
      if (tau < 0.9) {
        const i = tecla(golpe.g);
        brillo[i] = Math.max(brillo[i], 1 - tau / 0.38);
        chispas.push({ i, tau });
      }
    }
  }
  for (let i = 0; i < TECLAS; i++) {
    const b = Math.max(0, brillo[i]);
    ctx.fillStyle = mezclaColor(i % 2 ? "#ffa51a" : V.cempasuchil, V.papel, b);
    ctx.beginPath();
    redondeado(ctx, xTecla(i) - kw / 2, yc - largo(i) / 2 + 4 * u * b, kw, largo(i), kw * 0.28);
    ctx.fill();
    ctx.fillStyle = V.sombra;
    ctx.beginPath(); ctx.arc(xTecla(i), yc - largo(i) * 0.32 + 4 * u * b, 3 * u, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(xTecla(i), yc + largo(i) * 0.32 + 4 * u * b, 3 * u, 0, TAU); ctx.fill();
  }
  // Los rombitos que suelta cada nota.
  for (const { i, tau } of chispas) {
    ctx.globalAlpha = 1 - tau / 0.9;
    ctx.fillStyle = PAPELES[i % 5];
    ctx.beginPath();
    rombo(ctx, xTecla(i), yc - largo(i) / 2 - 22 * u - 120 * u * tau, 8 * u, 11 * u);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Las baquetas: van de una nota a la siguiente y bajan justo a tiempo.
  const baqueta = (lista, color, lado) => {
    if (!lista.length) return;
    let previo = null;
    let proximo = null;
    for (const golpe of lista) {
      if (golpe.t <= t) previo = golpe; else { proximo = golpe; break; }
    }
    const desde = previo || proximo;
    const hacia = proximo || previo;
    const espera = proximo && previo ? Math.min(proximo.t - previo.t, 1.2) : 1;
    const p = proximo ? limita(1 - (proximo.t - t) / espera) : 1;
    const x = mezcla(xTecla(tecla(desde.g)), xTecla(tecla(hacia.g)), suave(p));
    const reposo = previo ? Math.min(1, (t - previo.t) / 0.1) : 1;
    const alto = (proximo ? Math.sin(Math.PI * p) : 0) * 54 * u + (proximo ? 0 : 30 * u * Math.min(1, (t - previo.t) / 0.4)) + 8 * u * reposo;
    const y = yc - alto;
    ctx.strokeStyle = V.papel;
    ctx.lineWidth = 5 * u;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + lado * 34 * u, y + 150 * u);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, 12 * u, 0, TAU); ctx.fill();
  };
  baqueta(o.terceras, V.turquesa, -1);
  baqueta(o.golpes, V.rosa, 1);
  ctx.restore();
}

/** La rueda de la fortuna, de papel, girando despacio. */

// ------------------------------------------------------------ música

// Sol mayor, la tonalidad de la fiesta. El grado 0 es sol4; cada 7 grados, una octava.
const ESCALA = [392, 440, 493.88, 523.25, 587.33, 659.25, 739.99];
const grado = (g) => ESCALA[((g % 7) + 7) % 7] * 2 ** Math.floor(g / 7);
// Bajos: la tónica y la quinta de cada acorde, una octava abajo.
const BAJOS = { sol: [196, 293.66], do: [261.63, 196], re: [293.66, 220] };
// Las terceras paralelas de la fanfarria de lib/sound.ts, en grados.
const TERCERAS = [[0, 2], [2, 4], [4, 7], [7, 9], [9, 11]];

// Tres frases propias en 6/8. Cada compás: [corchea en que entra, grado, corcheas que dura].
const FRASE_A = [
  [[0, 4, 2], [2, 4, 1], [3, 5, 2], [5, 4, 1]],
  [[0, 7, 2], [2, 5, 1], [3, 4, 3]],
  [[0, 3, 2], [2, 3, 1], [3, 4, 2], [5, 3, 1]],
  [[0, 2, 3], [3, 4, 3]],
];
const FRASE_A2 = [
  FRASE_A[0],
  FRASE_A[1],
  [[0, 6, 2], [2, 5, 1], [3, 4, 2], [5, 3, 1]],
  [[0, 2, 2], [2, 4, 2], [4, 7, 2]], // cierra en hemiola
];
const FRASE_B = [
  [[0, 5, 2], [2, 7, 1], [3, 5, 2], [5, 3, 1]],
  [[0, 4, 2], [2, 7, 1], [3, 4, 2], [5, 2, 1]],
  [[0, 8, 2], [2, 6, 1], [3, 4, 2], [5, 6, 1]],
  [[0, 8, 2], [2, 6, 2], [4, 4, 2]], // baja en hemiola
];
const ACORDES_A = ["sol", "sol", "re", "sol"];
const ACORDES_B = ["do", "sol", "re", "re"];

/**
 * Una partitura: junta las notas que suenan (`notas`, con la forma de
 * lib/sound.ts) y lo que la escena necesita para moverse con ellas
 * (`golpes` y `terceras` de la marimba, y los momentos marcados).
 */
function partitura(c, t0) {
  const P = { c, t0, compas: 6 * c, notas: [], golpes: [], terceras: [] };
  const tecla = (freq, at, gan, dur) => P.notas.push({ voz: "marimba", freq, at: t0 + at, gan, dur });
  P.nota = (g, at, gan = 0.16, dur = 0.42) => { tecla(grado(g), at, gan, dur); P.golpes.push({ t: t0 + at, g }); };
  P.tercera = (g, at, gan = 0.1, dur = 0.42) => { tecla(grado(g), at, gan, dur); P.terceras.push({ t: t0 + at, g }); };
  P.palma = (at, gan = 0.16) => P.notas.push({ voz: "palma", freq: 1500, at: t0 + at, gan, dur: 0.09 });
  P.sonaja = (at, gan = 0.07) => P.notas.push({ voz: "sonaja", freq: 6500, at: t0 + at, gan, dur: 0.08 });
  P.frase = (compas, frase, o = {}) => {
    const gan = o.gan || 0.16;
    frase.forEach((notas, b) => notas.forEach(([pos, g, largo]) => {
      const at = (compas + b) * P.compas + pos * c;
      const dur = Math.max(0.34, largo * c * 1.7);
      P.nota(g, at, gan, dur);
      if (o.terceras !== false) P.tercera(g - 2, at, gan * 0.62, dur);
    }));
  };
  P.bajos = (compas, acordes, gan = 0.13) => acordes.forEach((acorde, b) => {
    const at = (compas + b) * P.compas;
    tecla(BAJOS[acorde][0], at, gan, 0.75);
    tecla(BAJOS[acorde][1], at + 3 * c, gan * 0.75, 0.6);
  });
  P.sonajas = (compas, cuantos, gan = 0.035) => {
    for (let b = 0; b < cuantos; b++) {
      P.sonaja((compas + b) * P.compas + 2 * c, gan);
      P.sonaja((compas + b) * P.compas + 5 * c, gan);
    }
  };
  P.palmas = (compas, cuantos, gan = 0.085) => {
    for (let b = 0; b < cuantos; b++) P.palma((compas + b) * P.compas + 3 * c, gan);
  };
  /** El cierre de toda fiesta: terceras que suben, redoble en hemiola, palmada y acorde, y aplauso. */
  P.cierre = (at, o = {}) => {
    const pasos = o.pasos || 0;
    for (let i = 0; i < pasos; i++) {
      const [bajo, alto] = TERCERAS[i];
      P.nota(alto, at + i * c, 0.15);
      P.tercera(bajo, at + i * c, 0.19);
    }
    let fin = at + Math.max(0, pasos - 1) * c;
    const [bajo, alto] = TERCERAS[Math.max(0, pasos - 1)] || TERCERAS[3];
    const redobles = [];
    for (let k = 1; k <= (o.golpes || 0); k++) {
      const tt = fin + k * c * 1.5;
      if (k % 2) P.nota(alto, tt, 0.16, 0.3); else P.tercera(bajo, tt, 0.16, 0.3);
      P.sonaja(tt);
      redobles.push(t0 + tt);
    }
    fin += (o.golpes || 0) * c * 1.5 + c;
    P.palma(fin, 0.2);
    const acorde = o.grande ? [0, 4, 7, 9] : [0, 4, 7];
    acorde.forEach((g, i) => (i % 2 ? P.tercera(g, fin, 0.16, 1.3) : P.nota(g, fin, 0.17, 1.3)));
    if (o.grande) tecla(196, fin, 0.14, 1.4);
    for (let i = 0; i < (o.aplausos || 0); i++) P.palma(fin + 0.22 + i * 0.11, Math.max(0.045, 0.13 - i * 0.006));
    return { redobles, acorde: t0 + fin };
  };
  P.listo = () => {
    // En orden de tiempo: quien las toca las va agendando conforme llegan.
    P.notas.sort((a, b) => a.at - b.at);
    P.golpes.sort((a, b) => a.t - b.t);
    P.terceras.sort((a, b) => a.t - b.t);
    return P;
  };
  return P;
}

// ------------------------------------------------------------ las seis fiestas

/** Momentos en que caen los tiempos fuertes de unos compases (para prender faroles con la música). */
const tiempos = (P, compas, cuantos, cada = 3) => {
  const lista = [];
  for (let i = 0; i < cuantos; i++) lista.push(P.t0 + compas * P.compas + i * cada * P.c);
  return lista;
};


/**
 * El rincón de la marimba cuando acompaña al marcador y a la cinta: chica, a la
 * derecha y parada en la orilla de la plaza, debajo de la guirnalda. Todo se
 * mide desde arriba, para que siga en su lugar aunque el escenario crezca.
 * `ancho`, `x` (su centro) y `suelo`, en pixeles. app/globals.css le guarda ese
 * lugar (.teatro[data-marimba]): si cambia aquí, cambia allá.
 */
function rincon(W) {
  const ancho = Math.min(300, 60 + W * 0.26);
  const u = ancho / 620;
  return { ancho, u, x: W - ancho / 2 - 30 * u - 8, suelo: Math.round(W < 640 ? 52 + 262 * u : 72 + 270 * u) };
}

// 4 ── Sale la marimba ──────────────────────────────────────────────
/**
 * La fiesta 4 de la escalera, "Sale la marimba", con el cartel que pida quien
 * la llama (`numero` grande y `rotulo` debajo, ya en el idioma de la página) y
 * la guirnalda del `disfraz` que lleve la página; sin decirlo, la de la base.
 * El papel, los listones y los cohetes son ráfagas (lib/fiesta/rafagas.ts):
 * las dibuja el motor de quien la pone en escena, con `estampa(capa)`.
 */
function saleLaMarimba(o = {}) {
  const disfraz = o.disfraz ?? "base";
  const numero = o.numero ?? "";
  const rotulo = o.rotulo ?? "";
  const P = partitura(0.15, 1.1);
  P.frase(0, FRASE_A);
  P.frase(4, FRASE_A2);
  P.bajos(0, [...ACORDES_A, ...ACORDES_A]);
  P.sonajas(4, 4);
  const fin = P.cierre(8 * P.compas, { pasos: 4, golpes: 3, aplausos: 8 });
  // La salva que cierra: otro acorde, más quieto, con su aplauso.
  const eco = fin.acorde + 1.6;
  [0, 4, 7].forEach((g, i) => (i % 2 ? P.tercera(g, eco - P.t0, 0.11, 1.3) : P.nota(g, eco - P.t0, 0.12, 1.3)));
  for (let i = 0; i < 8; i++) P.palma(eco - P.t0 + 0.02 + i * 0.13, Math.max(0.03, 0.12 - i * 0.012));
  P.listo();
  const prende = tiempos(P, 0, 8, 6);
  const dur = 17;
  const cielo = [[0.16, 0.24], [0.84, 0.2], [0.5, 0.16], [0.08, 0.42], [0.7, 0.32], [0.3, 0.34], [0.93, 0.4]];
  const cohetes = [
    ...[0, 1, 2].map((i) => P.t0 + 4 * P.compas + i * 0.42),
    ...Array.from({ length: 11 }, (_, i) => fin.acorde + i * 0.38),
  ].map((t, i) => ({ t, x: cielo[i % 7][0], y: cielo[i % 7][1], r: 215 + 45 * (i % 3), n: 210, semilla: 140 + i, papel: i > 2 ? 30 : 0, fulgor: 0.32 }));
  const rafagas = [
    ...cohetes.flatMap(fuegos),
    ...fin.redobles.flatMap((tt, i) => canon({ t0: tt, x: i % 2 ? 0.96 : 0.04, n: 260, ang: i % 2 ? -1.94 : -1.2, listones: 9, semilla: 20 + i })),
    ...[fin.acorde, eco].flatMap((tt, i) => [
      ...canon({ t0: tt, x: 0.03, n: 560, ang: -1.2, listones: 20, semilla: 33 + i * 2 }),
      ...canon({ t0: tt + 0.05, x: 0.97, n: 560, ang: -1.94, listones: 20, semilla: 34 + i * 2 }),
    ]),
    ...lluvia({ t0: fin.acorde + 1.2, dura: 3, n: 900, listones: 30, vida: 4, semilla: 38 }),
  ];
  return {
    dur, postal: 10.9, P, rafagas, disfraz, rincon,
    /** Cuándo termina la versión corta: suena el acorde final y ya. */
    corta: fin.acorde + 1.2,
    /**
     * La misma fiesta, de fondo del marcador y de la cinta (docs/CINTA.md,
     * sección 6): arriba la guirnalda y el barrio, con la marimba chica en su
     * esquina; abajo la plaza, donde va lo demás. Sin cartel: la diferencia ya
     * está escrita. En `dur` queda el cuadro de reposo.
     */
    acompana(ctx, t, W, H, estampa = (_capa) => {}) {
      const R = rincon(W);
      const M = { W, H, u: R.u, retrato: W < 640, suelo: R.suelo };
      telon(ctx, M);
      estrellas(ctx, t, { ...M, H: R.suelo }, { n: W < 640 ? 10 : 20, t0: 0, t1: 2.5, bajo: 0.8, semilla: 12 });
      if (W >= 760) luna(ctx, t, M, { t0: 0.2, dur: 3.4, x: W * 0.63, y: R.suelo - 78, r: 60 });
      casas(ctx, t, M, { semilla: 21, luz: (i, n) => 0.3 + (i / n) * 2.4 });
      estampa("fondo");
      cohete(ctx, t, { ...M, suelo: H }, { t0: P.t0 + 4 * P.compas, x: W * 0.1, y: R.suelo * 0.7, r: 150, colores: [V.jacaranda, V.papel, V.cempasuchil] });
      cohete(ctx, t, { ...M, suelo: H }, { t0: fin.acorde, x: W * 0.46, y: R.suelo * 0.6, r: 190, colores: [V.rosa, V.cempasuchil, V.papel] });
      cohete(ctx, t, { ...M, suelo: H }, { t0: fin.acorde + 0.28, x: W * 0.9, y: H * 0.72, r: 170, colores: [V.lima, V.turquesa, V.papel], giro: -0.2 });
      cohete(ctx, t, { ...M, suelo: H }, { t0: fin.acorde + 0.56, x: W * 0.24, y: H * 0.8, r: 150, colores: [V.cempasuchil, V.rosa, V.papel] });
      const g = Math.max(0.36, Math.min(0.56, W / 2000));
      guirnalda(ctx, t, { W, u: g }, { t0: 0, modo: "cae", disfraz, y: 10, comba: 24 });
      marimba(ctx, t, M, { t0: 0.25, x: R.x, y: M.suelo, w: R.ancho, golpes: P.golpes, terceras: P.terceras });
      estampa("frente");
      velo(ctx, M, 1 - avance(t, 0, 0.5));
    },
    dibuja(ctx, t, W, H, estampa = (_capa) => {}) {
      const M = medidas(W, H);
      const { u, suelo } = M;
      telon(ctx, M);
      estrellas(ctx, t, M, { n: 22, t0: 0, t1: 2.5, bajo: 0.5, semilla: 12 });
      luna(ctx, t, M, { t0: 0.2, dur: 3.4, x: W * 0.8, y: H * 0.38 });
      cohete(ctx, t, M, { t0: P.t0 + 4 * P.compas, x: W * 0.16, y: H * 0.36, r: 100, colores: [V.jacaranda, V.papel, V.cempasuchil] });
      cohete(ctx, t, M, { t0: fin.acorde, x: W * 0.17, y: H * 0.42, r: 135, colores: [V.rosa, V.cempasuchil, V.papel] });
      cohete(ctx, t, M, { t0: fin.acorde + 0.28, x: W * 0.86, y: H * 0.62, r: 110, colores: [V.lima, V.turquesa, V.papel], giro: -0.2 });
      cohete(ctx, t, M, { t0: fin.acorde + 0.56, x: W * 0.3, y: H * 0.66, r: 90, colores: [V.cempasuchil, V.rosa, V.papel] });
      estampa("fondo");
      casas(ctx, t, M, { semilla: 21, luz: (i, n) => 0.3 + (i / n) * 2.4 });
      faroles(ctx, t, M, { t0: 0.3, y: 150, comba: 44, enciende: prende });
      guirnalda(ctx, t, M, { t0: 0, modo: "cae", disfraz });
      marimba(ctx, t, M, { t0: 0.25, x: W / 2, y: suelo, w: Math.min(W * 0.86, 620 * u), golpes: P.golpes, terceras: P.terceras });
      estampa("frente");
      cartel(ctx, t, M, { t0: fin.acorde, x: W / 2, y: H * 0.46, numero, rotulo });
      velo(ctx, M, avance(t, dur - 0.9, dur - 0.05));
    },
  };
}

/** Las notas de la fiesta con la forma del teatro (`voice`, `gain`, `length`), corridas `desde` segundos. */
function notasDeTeatro(P, desde = 0) {
  return P.notas.map((n) => ({ freq: n.freq, at: desde + n.at, gain: n.gan, length: n.dur, wave: "sine", voice: n.voz }));
}

/** Las herramientas con que se dibujan las demás fiestas de la escalera (lib/fiesta/hitos.ts). */
const taller = {
  V, PAPELES, TAU, limita, avance, suave, rebote, mezcla, azar, mezclaColor, medidas, rombo, redondeado, telon, velo,
  guirnalda, destello, estrellas, luna, casas, faroles, cohete, cartel, marimba, partitura, tiempos, grado,
  FRASE_A, FRASE_A2, FRASE_B, ACORDES_A, ACORDES_B, TERCERAS,
};

const Marimba = { saleLaMarimba, notasDeTeatro, medidas, V, taller };
export default Marimba;
export { saleLaMarimba, notasDeTeatro };
