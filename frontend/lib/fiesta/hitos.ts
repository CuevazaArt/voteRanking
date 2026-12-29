// @ts-nocheck: dibujo en JavaScript llano, como lib/teatro/marimba.ts. Los
// tipos de lo que entra y sale están al final, en FIESTAS.
//
// Las siete fiestas por hitos de votos, de menor a mayor. Nacieron como
// muestra privada el 15 de diciembre de 2026 y entraron al sitio, con diez
// veces más piezas, el 21 de diciembre (docs/VOTO_Y_FIESTA.md, sección 8).
// La 7, "La gran piñata", es la máxima, y la 6, "Verbena mayor", la penúltima
// (decisión del proyecto). A cuántos votos sale cada una queda por decidir: los números
// de aquí son de ejemplo.
//
// Cada fiesta tiene dos manos:
//  - el escenario (la plaza, la marimba, la piñata), dibujado en 2D aquí;
//  - lo que vuela (papel, listones, cohetes, premios): ráfagas que dibuja el
//    motor. `estampa(capa)` las pone en su sitio, entre el fondo y el cartel.
// Todo es propio: colores de "Verbena" y música en sol mayor.
import type { IdDeDisfraz } from "../disfraces.ts";
import Marimba from "../teatro/marimba.ts";
import { celdasDe } from "./catalogo.ts";
import { canon, cohete as fuegos, lluvia, reventon as estalla } from "./piezas.ts";
import { espaciaDestellos } from "./rafagas.ts";

const {
  V, PAPELES, TAU, limita, avance, suave, rebote, mezcla, azar, mezclaColor, medidas, rombo, redondeado, telon, velo,
  guirnalda, destello, estrellas, luna, casas, faroles, cohete, cartel, marimba, partitura, tiempos, grado,
  FRASE_A, FRASE_A2, FRASE_B, ACORDES_A, ACORDES_B, TERCERAS,
} = Marimba.taller;

const nada = () => {};
const IZQ = -1.2;
const DER = -1.94;

/** Un cañonazo desde cada orilla. */
const orillas = (t0, n, o = {}) => [
  ...canon({ t0, x: 0.03, n: n / 2, ang: IZQ, semilla: Math.round(t0 * 50) + 1, ...o }),
  ...canon({ t0: t0 + 0.05, x: 0.97, n: n / 2, ang: DER, semilla: Math.round(t0 * 50) + 2, ...o }),
];

const CIELO = [[0.18, 0.26], [0.82, 0.22], [0.5, 0.16], [0.08, 0.4], [0.68, 0.34], [0.32, 0.36], [0.93, 0.38], [0.42, 0.24], [0.6, 0.2], [0.25, 0.14]];
/** Una tanda de cohetes entre dos momentos, repartidos por el cielo y siempre a destiempo. */
const tanda = (desde, hasta, cuantos, o = {}) => Array.from({ length: cuantos }, (_, i) => {
  const [x, y] = CIELO[(i + (o.corre || 0)) % CIELO.length];
  return { t: desde + ((hasta - desde) * i) / Math.max(1, cuantos - 1), x, y, r: (o.r || 210) + 45 * (i % 3), n: o.n || 220, semilla: (o.semilla || 0) + i, papel: o.papel || 0, fulgor: o.fulgor ?? 0.32 };
});

/** Los truenos de los cohetes: graves, cortos y bajitos, detrás de la música. */
const truena = (P, cohetes) => cohetes.forEach((c, i) => {
  P.notas.push({ voz: "trueno", freq: 150 - (i % 3) * 18, at: c.t, gan: 0.1, dur: 0.4 });
  P.notas.push({ voz: "sonaja", freq: 6500, at: c.t + 0.18, gan: 0.02, dur: 0.08 });
});

/** La salva que cierra después del acorde: otro acorde, más quieto, con su palmada y su aplauso. */
const salva = (P, hora, aplausos = 6) => {
  const at = hora - P.t0;
  [0, 4, 7].forEach((g, i) => (i % 2 ? P.tercera(g, at, 0.11, 1.3) : P.nota(g, at, 0.12, 1.3)));
  P.palma(at, 0.13);
  for (let i = 0; i < aplausos; i++) P.palma(at + 0.25 + i * 0.12, Math.max(0.03, 0.09 - i * 0.006));
};

/** El rótulo del cartel: lo pone quien llama, en su idioma. */
const letrero = (o, votos) => ({ numero: o.numero ? o.numero(votos) : String(votos), rotulo: o.rotulo || "", disfraz: o.disfraz });

// ------------------------------------------------------------ lo que hay en la plaza

/** La rueda de la fortuna, de papel, girando despacio. */
function rueda(ctx, t, M, o) {
  if (t < o.t0) return;
  const { u, suelo } = M;
  const r = o.r;
  const entra = suave(avance(t, o.t0, o.t0 + 1.4));
  const a0 = t * (o.vel || 0.35);
  const cy = o.y;
  ctx.save();
  ctx.translate(0, (1 - entra) * (suelo - cy + r + 40 * u));
  ctx.lineCap = "round";
  ctx.strokeStyle = V.linea;
  ctx.lineWidth = 10 * u;
  ctx.beginPath();
  ctx.moveTo(o.x, cy); ctx.lineTo(o.x - r * 0.6, suelo);
  ctx.moveTo(o.x, cy); ctx.lineTo(o.x + r * 0.6, suelo);
  ctx.stroke();
  ctx.strokeStyle = V.jacaranda;
  ctx.lineWidth = 6 * u;
  ctx.beginPath(); ctx.arc(o.x, cy, r, 0, TAU); ctx.stroke();
  ctx.lineWidth = 3 * u;
  ctx.beginPath(); ctx.arc(o.x, cy, r * 0.7, 0, TAU); ctx.stroke();
  ctx.lineWidth = 2.5 * u;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = a0 + (i / 12) * TAU;
    ctx.moveTo(o.x, cy);
    ctx.lineTo(o.x + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.stroke();
  // Las luces del aro: se turnan despacio, tres por segundo.
  const turno = Math.floor(t * 3);
  for (let i = 0; i < 24; i++) {
    const a = a0 + (i / 24) * TAU + TAU / 48;
    ctx.globalAlpha = (i + turno) % 3 === 0 ? 1 : 0.4;
    ctx.fillStyle = V.papel;
    ctx.beginPath(); ctx.arc(o.x + Math.cos(a) * r, cy + Math.sin(a) * r, 3.5 * u, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Las canastillas cuelgan siempre derechas.
  for (let i = 0; i < 12; i++) {
    const a = a0 + (i / 12) * TAU;
    const x = o.x + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    const w = r * 0.2;
    ctx.fillStyle = PAPELES[i % 6];
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y + w * 0.25);
    ctx.arc(x, y + w * 0.25, w / 2, Math.PI, 0);
    ctx.lineTo(x + w / 2, y + w * 0.85);
    ctx.arc(x, y + w * 0.85, w / 2, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = V.noche;
    ctx.fillRect(x - w * 0.3, y + w * 0.3, w * 0.6, w * 0.22);
  }
  // El centro: una roseta.
  ctx.fillStyle = V.cempasuchil;
  ctx.beginPath(); ctx.arc(o.x, cy, r * 0.13, 0, TAU); ctx.fill();
  ctx.fillStyle = V.rosa;
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate(o.x, cy);
    ctx.rotate(a0 * 1.5 + (i / 8) * TAU);
    ctx.beginPath();
    rombo(ctx, 0, -r * 0.2, r * 0.035, r * 0.07);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** El kiosco de la plaza. */
function kiosko(ctx, t, M, o) {
  if (t < o.t0) return;
  const { u, suelo } = M;
  const w = o.w;
  const alto = 190 * u;
  const base = 30 * u;
  const entra = suave(avance(t, o.t0, o.t0 + 1.2));
  const techo = suelo - base - alto;
  ctx.save();
  ctx.translate(0, (1 - entra) * (alto + base + 160 * u));
  // El techo y su remate.
  ctx.fillStyle = V.jacaranda;
  ctx.beginPath();
  ctx.moveTo(o.x - w / 2 - 18 * u, techo);
  ctx.quadraticCurveTo(o.x - w * 0.22, techo - 30 * u, o.x, techo - 118 * u);
  ctx.quadraticCurveTo(o.x + w * 0.22, techo - 30 * u, o.x + w / 2 + 18 * u, techo);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = V.cempasuchil;
  ctx.beginPath(); ctx.arc(o.x, techo - 124 * u, 11 * u, 0, TAU); ctx.fill();
  // El fleco de papel picado bajo el techo.
  const ondas = 9;
  const rr = (w + 36 * u) / (ondas * 2);
  ctx.fillStyle = V.rosa;
  ctx.beginPath();
  for (let i = 0; i < ondas; i++) {
    const cx = o.x - w / 2 - 18 * u + rr * (2 * i + 1);
    ctx.moveTo(cx - rr, techo - 1);
    ctx.arc(cx, techo - 1, rr, Math.PI, 0, true);
  }
  ctx.fill();
  // Las columnas y el barandal.
  ctx.fillStyle = "#8f80bd";
  for (let i = 0; i < 5; i++) {
    const x = o.x - w / 2 + (w / 4) * i;
    ctx.fillRect(x - 5 * u, techo, 10 * u, alto);
  }
  ctx.fillStyle = V.linea;
  ctx.fillRect(o.x - w / 2 - 5 * u, suelo - base - 44 * u, w + 10 * u, 8 * u);
  // La base.
  ctx.fillStyle = "#4b3d8f";
  ctx.beginPath();
  redondeado(ctx, o.x - w / 2 - 26 * u, suelo - base, w + 52 * u, base + 2, 6 * u);
  ctx.fill();
  ctx.restore();
}

/** Globos de cantoya: suben despacio desde la plaza. */
function globos(ctx, t, M, o) {
  const { H, u, suelo } = M;
  const r = azar(o.semilla || 31);
  ctx.save();
  for (let i = 0; i < o.n; i++) {
    const nace = o.t0 + (i / o.n) * (o.dur || 3) + r() * 0.3;
    const x0 = mezcla(o.x0, o.x1, r());
    const v = (82 + r() * 52) * u;
    const fase = r() * TAU;
    const s = (36 + r() * 16) * u;
    const color = PAPELES[i % 5];
    const tau = t - nace;
    if (tau < 0) continue;
    const y = suelo - 60 * u - v * tau;
    if (y < -s * 2) continue;
    const x = x0 + Math.sin(tau * 0.8 + fase) * 24 * u;
    const alfa = avance(tau, 0, 0.6) * (o.t1 ? 1 - avance(t, o.t1 - 0.8, o.t1) : 1) * limita((y + s * 2) / (H * 0.12));
    ctx.globalAlpha = alfa * 0.14;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, s * 1.25, 0, TAU); ctx.fill();
    ctx.globalAlpha = alfa;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.5, y - s * 0.1);
    ctx.arc(x, y - s * 0.1, s * 0.5, Math.PI, 0);
    ctx.lineTo(x + s * 0.28, y + s * 0.62);
    ctx.lineTo(x - s * 0.28, y + s * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255, 244, 228, 0.35)";
    ctx.fillRect(x - s * 0.44, y + s * 0.06, s * 0.88, s * 0.1);
    ctx.fillStyle = V.cempasuchil;
    ctx.beginPath(); ctx.arc(x, y + s * 0.66, s * 0.11, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/**
 * El castillo: una torre con tres ruedas de chispas que prenden de abajo
 * hacia arriba, y una corona que salpica al final.
 */
function castillo(ctx, t, M, o) {
  if (t < o.t0) return;
  const { u, suelo } = M;
  const h = o.h;
  const entra = suave(avance(t, o.t0, o.t0 + 1.2));
  ctx.save();
  ctx.translate(0, (1 - entra) * (h + 80 * u));
  ctx.fillStyle = V.linea;
  ctx.fillRect(o.x - 6 * u, suelo - h, 12 * u, h);
  ctx.fillRect(o.x - 70 * u, suelo - 12 * u, 140 * u, 12 * u);
  const ruedas = [[0.34, 74, V.cempasuchil, 1], [0.62, 60, V.rosa, -1], [0.87, 46, V.turquesa, 1]];
  ruedas.forEach(([alto, radio, color, sentido], k) => {
    const cy = suelo - h * alto;
    const R = radio * u;
    const prende = o.enciende[k];
    const viva = t >= prende;
    const vel = 4.2 * sentido;
    const giro = viva ? (t - prende) * vel : 0;
    ctx.strokeStyle = viva ? V.jacaranda : V.linea;
    ctx.lineWidth = 4 * u;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = giro + (i / 6) * TAU;
      ctx.moveTo(o.x, cy);
      ctx.lineTo(o.x + Math.cos(a) * R, cy + Math.sin(a) * R);
    }
    ctx.stroke();
    ctx.fillStyle = viva ? color : V.linea;
    for (let i = 0; i < 6; i++) {
      const a = giro + (i / 6) * TAU;
      ctx.beginPath(); ctx.arc(o.x + Math.cos(a) * R, cy + Math.sin(a) * R, 6 * u, 0, TAU); ctx.fill();
    }
    if (!viva) return;
    // Las chispas salen de las puntas, de lado, y caen.
    const r = azar(50 + k);
    const vida = 0.75;
    const fuerza = avance(t, prende, prende + 0.5) * (o.apaga ? 1 - avance(t, o.apaga - 0.6, o.apaga) : 1);
    for (let j = 0; j < 54; j++) {
      const tau = ((t - prende) + r() * vida) % vida;
      const brazo = j % 6;
      const rapidez = (170 + r() * 150) * u;
      const fuera = (30 + r() * 60) * u;
      const tono = r();
      const tNace = t - tau;
      const a = (tNace - prende) * vel + (brazo / 6) * TAU;
      const x = o.x + Math.cos(a) * R + (-Math.sin(a) * sentido * rapidez + Math.cos(a) * fuera) * tau;
      const y = cy + Math.sin(a) * R + (Math.cos(a) * sentido * rapidez + Math.sin(a) * fuera) * tau + 420 * u * tau * tau;
      ctx.globalAlpha = (1 - tau / vida) * fuerza;
      ctx.fillStyle = tono < 0.5 ? color : tono < 0.8 ? V.papel : V.cempasuchil;
      ctx.beginPath(); ctx.arc(x, y, (4.2 - 2.6 * (tau / vida)) * u, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
  // La corona.
  if (o.corona && t >= o.corona) {
    const r = azar(77);
    const vida = 1.1;
    const fuerza = avance(t, o.corona, o.corona + 0.4) * (o.apaga ? 1 - avance(t, o.apaga - 0.6, o.apaga) : 1);
    for (let j = 0; j < 70; j++) {
      const tau = ((t - o.corona) + r() * vida) % vida;
      const a = -Math.PI / 2 + (r() - 0.5) * 1.1;
      const v = (330 + r() * 260) * u;
      const tono = r();
      const x = o.x + Math.cos(a) * v * tau;
      const y = suelo - h + Math.sin(a) * v * tau + 520 * u * tau * tau;
      ctx.globalAlpha = (1 - tau / vida) * fuerza;
      ctx.fillStyle = tono < 0.4 ? V.cempasuchil : tono < 0.7 ? V.papel : tono < 0.85 ? V.rosa : V.lima;
      ctx.beginPath(); ctx.arc(x, y, (4.4 - 2.4 * (tau / vida)) * u, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** Una cadena de muñecos de papel tomados de la mano, que brincan con el compás. */
function munecos(ctx, t, M, o) {
  if (t < o.t0) return;
  const { u, suelo } = M;
  const ancho = o.x1 - o.x0;
  const n = Math.max(2, Math.min(o.max || 7, Math.floor(ancho / (64 * u))));
  const paso = ancho / n;
  const puntos = [];
  for (let i = 0; i < n; i++) {
    const entra = rebote(avance(t, o.t0 + i * 0.12, o.t0 + i * 0.12 + 0.5));
    const fase = ((t - o.ref) / o.pulso) * Math.PI + (i % 2) * (Math.PI / 2);
    const brinco = (o.quieto && t > o.quieto ? 0 : Math.abs(Math.sin(fase))) * 16 * u;
    puntos.push({ x: o.x0 + paso * (i + 0.5), y: suelo - brinco + (1 - entra) * 170 * u, i });
  }
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineWidth = 8 * u;
  // Los brazos primero, para que queden detrás de los cuerpos.
  for (let k = 0; k < n - 1; k++) {
    const a = puntos[k];
    const b = puntos[k + 1];
    ctx.strokeStyle = V.papel;
    ctx.beginPath();
    ctx.moveTo(a.x + 12 * u, a.y - 80 * u);
    ctx.lineTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 64 * u);
    ctx.lineTo(b.x - 12 * u, b.y - 80 * u);
    ctx.stroke();
  }
  for (const { x, y, i } of puntos) {
    ctx.fillStyle = PAPELES[(i + (o.color || 0)) % 5];
    ctx.beginPath(); ctx.arc(x, y - 100 * u, 13 * u, 0, TAU); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 13 * u, y - 84 * u); ctx.lineTo(x + 13 * u, y - 84 * u);
    ctx.lineTo(x + 25 * u, y - 34 * u); ctx.lineTo(x - 25 * u, y - 34 * u);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 14 * u, y - 36 * u, 9 * u, 36 * u);
    ctx.fillRect(x + 5 * u, y - 36 * u, 9 * u, 36 * u);
    ctx.fillStyle = V.noche;
    ctx.beginPath(); rombo(ctx, x, y - 60 * u, 6 * u, 9 * u); ctx.fill();
  }
  ctx.restore();
}

/** El podio de la marca: tres barras de papel picado que crecen desde el suelo. */
function podio(ctx, t, M, o) {
  if (t < o.t0) return;
  const { suelo } = M;
  const k = o.k;
  const barras = [
    [-14, 18, V.turquesa, [[0.4]]],
    [-4, 27, V.cempasuchil, [[0.26], [0.62]]],
    [6, 12, V.rosa, [[0.45]]],
  ];
  ctx.save();
  barras.forEach(([x, alto, color, recortes], i) => {
    const p = rebote(avance(t, o.t0 + i * 0.16, o.t0 + i * 0.16 + 0.6));
    const h = alto * k * p;
    const x0 = o.x + x * k;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x0, suelo);
    ctx.lineTo(x0, suelo - h + 2 * k);
    ctx.arc(x0 + 2 * k, suelo - h + 2 * k, 2 * k, Math.PI, Math.PI * 1.5);
    ctx.lineTo(x0 + 6 * k, suelo - h);
    ctx.arc(x0 + 6 * k, suelo - h + 2 * k, 2 * k, Math.PI * 1.5, 0);
    ctx.lineTo(x0 + 8 * k, suelo);
    ctx.closePath();
    for (const [donde] of recortes) rombo(ctx, x0 + 4 * k, suelo - h + h * donde, 2.3 * k * p, 3 * k * p);
    ctx.fill("evenodd");
  });
  ctx.restore();
}

// ------------------------------------------------------------ la gran piñata

const estrella5 = (ctx, r, dentro = 0.45) => {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radio = i % 2 ? r * dentro : r;
    const a = (i / 10) * TAU - TAU / 4;
    ctx.lineTo(Math.cos(a) * radio, Math.sin(a) * radio);
  }
  ctx.closePath();
};

/** Lo que brota de la gran piñata: abstracciones de la votación. Cada tema puede sumar las suyas. */
export const PIEZAS_BASE = [
  {
    id: "moneda", nombre: "Moneda de rombo", valor: 1, peso: 10, voltea: true,
    dibuja(ctx, r, v) {
      const [cara, hueco] = [[V.cempasuchil, V.sombra], [V.jacaranda, V.papel], [V.cempasuchil, V.sombra]][v % 3];
      ctx.fillStyle = cara;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      ctx.fillStyle = hueco;
      ctx.beginPath(); rombo(ctx, 0, 0, r * 0.36, r * 0.56); ctx.fill();
    },
  },
  {
    id: "voto", nombre: "Voto", valor: 1, peso: 3,
    dibuja(ctx, r, v) {
      ctx.fillStyle = V.papel;
      ctx.beginPath(); redondeado(ctx, -r * 0.78, -r, r * 1.56, r * 2, r * 0.22); ctx.fill();
      ctx.strokeStyle = [V.turquesa, V.rosa, V.jacaranda][v % 3];
      ctx.lineWidth = r * 0.3;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.05); ctx.lineTo(-r * 0.1, r * 0.38); ctx.lineTo(r * 0.42, -r * 0.36); ctx.stroke();
    },
  },
  {
    id: "rombo", nombre: "Rombo de papel", valor: 1, peso: 6,
    dibuja(ctx, r, v) {
      ctx.fillStyle = PAPELES[v % PAPELES.length];
      ctx.beginPath(); rombo(ctx, 0, 0, r * 0.62, r); ctx.fill();
    },
  },
  {
    id: "dulce", nombre: "Dulce", valor: 1, peso: 5,
    dibuja(ctx, r, v) {
      const color = [V.rosa, V.turquesa, V.lima, V.mandarina][v % 4];
      ctx.fillStyle = V.papel;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * r * 0.5, 0); ctx.lineTo(s * r * 1.1, -r * 0.46); ctx.lineTo(s * r * 1.1, r * 0.46); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.68, r * 0.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = V.papel;
      ctx.fillRect(-r * 0.12, -r * 0.48, r * 0.24, r * 0.96);
    },
  },
  {
    id: "gema", nombre: "Gema", valor: 2, peso: 8,
    dibuja(ctx, r, v) {
      ctx.fillStyle = [V.turquesa, V.jacaranda, V.rosa, V.lima][v % 4];
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, -r * 0.7); ctx.lineTo(r * 0.56, -r * 0.7); ctx.lineTo(r, -r * 0.2); ctx.lineTo(0, r); ctx.lineTo(-r, -r * 0.2);
      ctx.closePath(); ctx.fill();
      // La faceta: un papel claro encima.
      ctx.fillStyle = V.papel;
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, -r * 0.7); ctx.lineTo(-r * 0.05, -r * 0.7); ctx.lineTo(-r * 0.3, -r * 0.2); ctx.lineTo(-r, -r * 0.2);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.2); ctx.lineTo(r * 0.36, -r * 0.2); ctx.lineTo(0, r); ctx.closePath();
      ctx.save(); ctx.globalAlpha *= 0.28; ctx.fill(); ctx.restore();
    },
  },
  {
    id: "estrella", nombre: "Estrella", valor: 2, peso: 5,
    dibuja(ctx, r, v) {
      ctx.fillStyle = v % 2 ? V.papel : V.cempasuchil;
      estrella5(ctx, r); ctx.fill();
    },
  },
  {
    id: "sube", nombre: "Sube un lugar", valor: 2, peso: 4,
    dibuja(ctx, r, v) {
      ctx.fillStyle = v % 2 ? V.turquesa : V.lima;
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.86, -r * 0.05); ctx.lineTo(r * 0.36, -r * 0.05); ctx.lineTo(r * 0.36, r);
      ctx.lineTo(-r * 0.36, r); ctx.lineTo(-r * 0.36, -r * 0.05); ctx.lineTo(-r * 0.86, -r * 0.05);
      ctx.closePath(); ctx.fill();
    },
  },
  {
    id: "barras", nombre: "Barras del ranking", valor: 2, peso: 4,
    dibuja(ctx, r) {
      const w = r * 0.56;
      [[-1, 0.62, V.turquesa], [0, 1, V.cempasuchil], [1, 0.42, V.rosa]].forEach(([i, alto, color]) => {
        ctx.fillStyle = color;
        ctx.beginPath(); redondeado(ctx, i * (w + r * 0.08) - w / 2, r - alto * r * 1.9, w, alto * r * 1.9, w * 0.3); ctx.fill();
      });
    },
  },
  {
    id: "corazon", nombre: "Corazón de fan", valor: 2, peso: 4,
    dibuja(ctx, r) {
      ctx.fillStyle = V.rosa;
      ctx.beginPath();
      ctx.arc(-r * 0.46, -r * 0.3, r * 0.54, Math.PI * 0.85, Math.PI * 1.95);
      ctx.arc(r * 0.46, -r * 0.3, r * 0.54, Math.PI * 1.05, Math.PI * 2.15);
      ctx.lineTo(0, r);
      ctx.closePath(); ctx.fill();
    },
  },
  {
    id: "corona", nombre: "Corona del primer lugar", valor: 3, peso: 4,
    dibuja(ctx, r) {
      ctx.fillStyle = V.cempasuchil;
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.7); ctx.lineTo(-r, -r * 0.4); ctx.lineTo(-r * 0.5, r * 0.08); ctx.lineTo(0, -r * 0.8);
      ctx.lineTo(r * 0.5, r * 0.08); ctx.lineTo(r, -r * 0.4); ctx.lineTo(r, r * 0.7);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = V.papel;
      for (const [x, y] of [[-r, -r * 0.4], [0, -r * 0.8], [r, -r * 0.4]]) { ctx.beginPath(); ctx.arc(x, y, r * 0.15, 0, TAU); ctx.fill(); }
      [[-0.55, V.rosa], [0, V.turquesa], [0.55, V.rosa]].forEach(([x, color]) => {
        ctx.fillStyle = color;
        ctx.beginPath(); rombo(ctx, x * r, r * 0.4, r * 0.13, r * 0.2); ctx.fill();
      });
    },
  },
  {
    id: "trofeo", nombre: "Trofeo", valor: 3, peso: 3,
    dibuja(ctx, r) {
      ctx.strokeStyle = V.cempasuchil;
      ctx.lineWidth = r * 0.16;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 0.62, -r * 0.45, r * 0.3, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = V.cempasuchil;
      ctx.beginPath();
      ctx.moveTo(-r * 0.66, -r); ctx.lineTo(r * 0.66, -r); ctx.lineTo(r * 0.5, -r * 0.1); ctx.lineTo(r * 0.14, r * 0.24);
      ctx.lineTo(r * 0.14, r * 0.6); ctx.lineTo(r * 0.56, r * 0.6); ctx.lineTo(r * 0.56, r); ctx.lineTo(-r * 0.56, r); ctx.lineTo(-r * 0.56, r * 0.6);
      ctx.lineTo(-r * 0.14, r * 0.6); ctx.lineTo(-r * 0.14, r * 0.24); ctx.lineTo(-r * 0.5, -r * 0.1);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = V.noche;
      ctx.beginPath(); rombo(ctx, 0, -r * 0.5, r * 0.16, r * 0.26); ctx.fill();
    },
  },
  {
    id: "medalla", nombre: "Medalla", valor: 3, peso: 3,
    dibuja(ctx, r) {
      [[-1, V.rosa], [1, V.turquesa]].forEach(([s, color]) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(s * r * 0.7, -r); ctx.lineTo(s * r * 0.28, -r); ctx.lineTo(-s * r * 0.1, -r * 0.05); ctx.lineTo(s * r * 0.34, -r * 0.05);
        ctx.closePath(); ctx.fill();
      });
      ctx.fillStyle = V.cempasuchil;
      ctx.beginPath(); ctx.arc(0, r * 0.36, r * 0.64, 0, TAU); ctx.fill();
      ctx.fillStyle = V.papel;
      ctx.save(); ctx.translate(0, r * 0.36); estrella5(ctx, r * 0.36); ctx.fill(); ctx.restore();
    },
  },
];

/** La trayectoria de todo lo que brota: empuje, freno del aire y gravedad. Cerrada: no acumula. */
function vuelo(o, b, tau, u) {
  const k = 1.2;
  const f = (1 - Math.exp(-k * tau)) / k;
  return [
    o.x + Math.cos(b.ang) * b.v * u * f,
    o.y + Math.sin(b.ang) * b.v * u * f + ((1300 * u) / k) * (tau - f),
  ];
}

/** De los golpes de la marcha, los que pueden llevar luz y sacudida: al final caen más de tres por segundo, y tantos destellos harían daño. */
function espaciados(golpes) {
  const van = [];
  golpes.forEach((tt, i) => { if (!van.length || tt - van[van.length - 1][0] >= 0.36) van.push([tt, i]); });
  return van;
}

/** Un pico de la piñata, con sus franjas y su fleco. Apunta hacia arriba desde el centro. */
function pico(ctx, R, color, t, i) {
  const base = R * 0.8, punta = R * 2.15, medio = R * 0.46;
  const ancho = (s) => medio * (1 - s);
  const en = (s) => -(base + (punta - base) * s);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(-medio, -base); ctx.lineTo(0, -punta); ctx.lineTo(medio, -base); ctx.closePath(); ctx.fill();
  ctx.fillStyle = V.papel;
  for (const [a, b] of [[0.22, 0.34], [0.56, 0.66]]) {
    ctx.beginPath();
    ctx.moveTo(-ancho(a), en(a)); ctx.lineTo(-ancho(b), en(b)); ctx.lineTo(ancho(b), en(b)); ctx.lineTo(ancho(a), en(a));
    ctx.closePath(); ctx.fill();
  }
  // El fleco de la punta, que se mece.
  ctx.lineWidth = Math.max(1, R * 0.05);
  ctx.lineCap = "round";
  [[-0.2, V.cempasuchil], [0, V.papel], [0.2, V.rosa]].forEach(([dx, tinte], j) => {
    ctx.strokeStyle = tinte;
    ctx.beginPath();
    ctx.moveTo(0, -punta);
    ctx.lineTo((dx + Math.sin(t * 5 + i + j) * 0.07) * R, -punta - R * 0.42);
    ctx.stroke();
  });
}

const PICOS = [V.rosa, V.cempasuchil, V.turquesa, V.jacaranda, V.lima, V.mandarina, V.papel];

const GRIETAS = [
  [[-0.5, -0.62], [-0.22, -0.3], [-0.42, -0.02], [-0.12, 0.3], [-0.3, 0.62]],
  [[0.34, -0.74], [0.16, -0.4], [0.42, -0.12], [0.2, 0.22]],
  [[0.04, 0.02], [0.3, 0.34], [0.12, 0.6], [0.36, 0.84]],
];

/**
 * La piñata de siete picos. Cuelga y se mece; cada golpe de la marcha la
 * sacude y le abre grietas por donde sale luz; en la retención se hincha y
 * se queda quieta; al reventar, los picos salen volando y queda el corazón
 * de luz de donde brota la fuente.
 */
function pinata(ctx, t, M, o) {
  const { u } = M;
  const R = o.R;
  const m = o.marcas;
  const n = m.golpes.length;
  const tension = avance(t, m.golpes[0], m.retenB) ** 1.4;
  const hincha = avance(t, m.retenA, m.retenB);
  const quieta = t >= m.retenB;
  // El vaivén: se mece sola y cada golpe la empuja para un lado.
  let angulo = quieta ? 0 : 0.05 * Math.sin(t * 2.1) * (1 - hincha);
  if (!quieta) {
    espaciados(m.golpes).forEach(([tt, i]) => {
      const tau = t - tt;
      if (tau < 0 || tau > 0.7) return;
      angulo += (i % 2 ? -1 : 1) * (0.06 + 0.16 * (i / n)) * Math.exp(-7 * tau) * Math.sin(13 * tau);
    });
    angulo += 0.022 * Math.sin(t * 17) * hincha;
  }
  const tauE = t - m.estalla;
  ctx.save();
  if (tauE < 0) {
    // La luz que se le escapa: un resplandor y rayos que crecen con la tensión.
    ctx.fillStyle = V.papel;
    ctx.globalAlpha = 0.04 + 0.14 * tension;
    ctx.beginPath(); ctx.arc(o.x, o.y, R * (2.3 + 1.1 * tension + 0.5 * hincha), 0, TAU); ctx.fill();
    const largo = R * (1.3 + 2.7 * tension * tension + 0.9 * hincha);
    ctx.translate(o.x, o.y);
    for (let i = 0; i < 14; i++) {
      ctx.save();
      ctx.rotate((i / 14) * TAU + t * 0.3);
      ctx.globalAlpha = (0.2 + 0.55 * tension) * (i % 2 ? 0.7 : 1);
      ctx.fillStyle = i % 2 ? V.papel : V.cempasuchil;
      ctx.beginPath(); ctx.moveTo(-R * 0.1, 0); ctx.lineTo(0, -largo); ctx.lineTo(R * 0.1, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.save();
    // Cada golpe suelta una onda.
    espaciados(m.golpes).forEach(([tt, i]) => {
      const tau = t - tt;
      if (tau < 0 || tau > 0.36) return;
      ctx.globalAlpha = 0.5 * (1 - tau / 0.36);
      ctx.strokeStyle = V.papel;
      ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.arc(o.x, o.y, R * (1.5 + (1.6 + 2.6 * (i / n)) * suave(tau / 0.36)), 0, TAU); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }
  // El cordón.
  ctx.translate(o.x, 0);
  ctx.rotate(angulo);
  ctx.strokeStyle = V.tenue;
  ctx.lineWidth = Math.max(1, 3 * u);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, o.y - R * (tauE < 0 ? 2 : 1.5)); ctx.stroke();
  if (tauE >= 0) {
    ctx.fillStyle = V.rosa;
    ctx.save();
    ctx.translate(0, o.y - R * 1.5);
    ctx.rotate(0.4 * Math.sin(t * 4) * Math.exp(-tauE * 0.6));
    ctx.fillRect(-4 * u, 0, 8 * u, R * 0.5);
    ctx.restore();
    ctx.restore();
    return;
  }
  ctx.translate(0, o.y);
  const escala = 1 + 0.05 * tension + 0.13 * suave(hincha);
  ctx.scale(escala, escala);
  for (let i = 0; i < 7; i++) {
    ctx.save();
    ctx.rotate((i / 7) * TAU);
    pico(ctx, R, PICOS[i], t, i);
    ctx.restore();
  }
  // La olla, forrada de papel de china en tiras con fleco.
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.clip();
  const tira = (2 * R) / 5;
  for (let j = 0; j < 5; j++) {
    ctx.fillStyle = PAPELES[(j + 1) % PAPELES.length];
    ctx.fillRect(-R, -R + j * tira, 2 * R, tira + 1);
  }
  for (let j = 0; j < 4; j++) {
    ctx.fillStyle = PAPELES[(j + 1) % PAPELES.length];
    for (let x = -R; x < R; x += tira * 0.5) {
      ctx.beginPath(); ctx.arc(x + tira * 0.25, -R + (j + 1) * tira, tira * 0.25, 0, Math.PI); ctx.fill();
    }
  }
  ctx.restore();
  // Las grietas: se abren con la tensión y dejan ver la luz.
  if (tension > 0.25) {
    const abre = avance(tension, 0.25, 1);
    ctx.strokeStyle = V.papel;
    ctx.lineWidth = R * (0.04 + 0.05 * abre);
    ctx.lineJoin = "miter"; ctx.lineCap = "round";
    GRIETAS.forEach((linea, g) => {
      const hasta = limita(abre * 1.4 - g * 0.2) * (linea.length - 1);
      if (hasta <= 0) return;
      ctx.beginPath();
      ctx.moveTo(linea[0][0] * R, linea[0][1] * R);
      for (let i = 1; i < linea.length; i++) {
        const p = limita(hasta - (i - 1));
        if (p <= 0) break;
        ctx.lineTo(mezcla(linea[i - 1][0], linea[i][0], p) * R, mezcla(linea[i - 1][1], linea[i][1], p) * R);
      }
      ctx.stroke();
    });
  }
  // El golpe: un destello donde le pegan.
  ctx.fillStyle = V.papel;
  espaciados(m.golpes).forEach(([tt, i]) => {
    const tau = t - tt;
    if (tau < 0 || tau > 0.16) return;
    destello(ctx, (i % 2 ? 1 : -1) * R * 1.02, ((i % 3) - 1) * R * 0.3, (20 + 24 * (i / n)) * u * Math.sin((Math.PI * tau) / 0.16));
  });
  ctx.restore();
}

/** Lo que queda al reventar: los picos que salen volando, el anillo y el corazón de luz. */
function corazon(ctx, t, M, o) {
  const { u, H } = M;
  const m = o.marcas;
  const tau = t - m.estalla;
  if (tau < 0) return;
  const R = o.R;
  ctx.save();
  // Los siete picos, cada uno por su lado.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU - TAU / 4;
    const [x, y] = vuelo(o, { ang: a, v: 620 + ((i * 37) % 5) * 90 }, tau, u);
    if (y > H + R * 3) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + TAU / 4 + (i % 2 ? -1 : 1) * (2.2 + i * 0.3) * tau);
    pico(ctx, R, PICOS[i], t, i);
    ctx.restore();
  }
  // El anillo del reventón: una raya que se abre, no un fogonazo.
  if (tau < 0.5) {
    ctx.globalAlpha = 1 - tau / 0.5;
    ctx.strokeStyle = V.papel;
    ctx.lineWidth = mezcla(12, 2, tau / 0.5) * u;
    ctx.beginPath(); ctx.arc(o.x, o.y, R * mezcla(1, 9, suave(tau / 0.5)), 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // El corazón de luz: una roseta que gira y late con cada golpe del remate.
  let late = 1 + 0.6 * Math.exp(-6 * tau);
  m.punches.forEach((tt) => { if (t >= tt) late += 0.5 * Math.exp(-8 * (t - tt)); });
  const k = rebote(avance(tau, 0, 0.3)) * late * (1 - 0.35 * avance(t, m.fin + 0.9, m.fin + 2));
  ctx.translate(o.x, o.y);
  ctx.fillStyle = V.papel;
  ctx.globalAlpha = 0.16;
  ctx.beginPath(); ctx.arc(0, 0, R * 2.3 * k, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.rotate(tau * 0.9);
  ctx.fillStyle = V.cempasuchil;
  for (let i = 0; i < 12; i++) {
    ctx.rotate(TAU / 12);
    ctx.beginPath(); rombo(ctx, 0, -R * 1.05 * k, R * 0.15 * k, R * 0.44 * k); ctx.fill();
  }
  ctx.rotate(-tau * 2.1);
  ctx.fillStyle = V.rosa;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(TAU / 8);
    ctx.beginPath(); rombo(ctx, 0, -R * 0.56 * k, R * 0.12 * k, R * 0.26 * k); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = V.papel;
  ctx.beginPath(); ctx.arc(0, 0, R * 0.36 * k, 0, TAU); ctx.fill();
  ctx.restore();
}

/**
 * El cielo de la abundancia: al reventar la piñata, la noche se vuelve un
 * cielo de papeles de colores que se abren en anillos desde el corazón y
 * van cambiando. Los anillos avanzan despacio: cada punto cambia de color
 * poco más de una vez por segundo, sin parpadeos.
 */
function cieloAbundancia(ctx, t, M, o) {
  const { W, H, u } = M;
  const tau = t - o.t0;
  if (tau < 0) return;
  const lejos = Math.hypot(Math.max(o.x, W - o.x), Math.max(o.y, H - o.y)) + 10 * u;
  const ancho = 150 * u;
  const corre = tau * 190 * u;
  const paso = Math.floor(corre / ancho);
  const resto = corre - paso * ancho;
  const limite = suave(avance(tau, 0, 0.7)) * lejos;
  ctx.save();
  ctx.globalAlpha = 1 - avance(t, o.t1 - 1.1, o.t1);
  ctx.beginPath(); ctx.arc(o.x, o.y, limite, 0, TAU); ctx.clip();
  for (let i = Math.ceil(lejos / ancho) + 1; i >= 0; i--) {
    const radio = i * ancho + resto;
    if (radio <= 0) continue;
    ctx.fillStyle = o.colores[(((i - paso) % o.colores.length) + o.colores.length) % o.colores.length];
    ctx.beginPath(); ctx.arc(o.x, o.y, radio, 0, TAU); ctx.fill();
  }
  // Rayos de papel claro que giran despacio.
  ctx.translate(o.x, o.y);
  ctx.rotate(tau * 0.22);
  ctx.fillStyle = V.papel;
  ctx.globalAlpha *= 0.075;
  for (let i = 0; i < 12; i++) {
    ctx.rotate(TAU / 12);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-lejos * 0.1, -lejos); ctx.lineTo(lejos * 0.1, -lejos); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/** Destellos sueltos por el cielo, que nacen y se van. */
function chispas(ctx, t, M, o) {
  const { W, H, u } = M;
  const r = azar(o.semilla || 5);
  ctx.save();
  ctx.fillStyle = V.papel;
  for (let i = 0; i < o.n; i++) {
    const nace = mezcla(o.t0, o.t1, r());
    const x = r() * W, y = (0.05 + r() * 0.72) * H, radio = (10 + r() * 16) * u;
    const tau = t - nace;
    if (tau < 0 || tau > 0.34) continue;
    destello(ctx, x, y, radio * Math.sin((Math.PI * tau) / 0.34));
  }
  ctx.restore();
}

/** La corona de destellos de cada golpe del remate. */
function coronaDestellos(ctx, t, M, o) {
  const { u } = M;
  o.punches.forEach((tt, j) => {
    const tau = t - tt;
    if (tau < 0 || tau > 0.42) return;
    const ultimo = j === o.punches.length - 1;
    const cuantos = ultimo ? 14 : 10;
    const p = tau / 0.42;
    ctx.save();
    for (let i = 0; i < cuantos; i++) {
      const a = (i / cuantos) * TAU + j * 0.33;
      const d = (230 + j * 62) * u * (0.82 + 0.18 * suave(p));
      ctx.fillStyle = i % 2 ? V.cempasuchil : V.papel;
      destello(ctx, o.x + Math.cos(a) * d, o.y + Math.sin(a) * d * 0.86, (ultimo ? 46 : 32) * u * Math.sin(Math.PI * p));
    }
    ctx.restore();
  });
}

/**
 * La música de la gran piñata, en sol mayor como toda la fiesta:
 *  1. Marcha tensa: bombo, caja y un pulso electrónico sobre el acorde de
 *     re con séptima, que sube un escalón cada dos golpes. Empieza lenta y
 *     cada golpe llega antes que el anterior.
 *  2. Retención: un redoble que sube y un instante de silencio.
 *  3. Reventón: el acorde de sol con campanas, y una cascada de campanitas
 *     y cascabeles cada vez más rápida sobre el bombo.
 *  4. Remate: cuatro golpes secos y graves, cada uno con su campanita.
 */
function marchaAbundancia(t0) {
  const P = partitura(0.12, t0);
  const voz = (nombre, freq, at, gan, dur, extra) => P.notas.push(Object.assign({ voz: nombre, freq, at: t0 + at, gan, dur }, extra));
  const SUBE = [-3, -3, -2, -2, -1, -1, 1, 1, 3, 3, 4, 4, 5, 6, 8, 10];
  const golpes = [];
  let at = 0;
  SUBE.forEach((g, i) => {
    const p = i / (SUBE.length - 1);
    golpes.push(t0 + at);
    voz("bombo", 120, at, 0.16 + 0.1 * p, 0.2);
    if (i % 2 || i >= 10) voz("caja", 1900, at, 0.05 + 0.06 * p, 0.09);
    voz("pulso", grado(g) / 2, at, 0.1 + 0.07 * p, Math.max(0.07, 0.2 - 0.13 * p));
    if (i >= 6) voz("marimba", grado(g), at, 0.07 + 0.05 * p, 0.2);
    at += 0.52 * 0.88 ** i;
  });
  const retenA = at;
  for (let i = 0; i < 10; i++) {
    voz("pulso", grado(i % 2 ? 10 : 6), at + i * 0.045, 0.06 + 0.005 * i, 0.05);
    voz("caja", 1900, at + i * 0.045, 0.05 + 0.006 * i, 0.05);
  }
  voz("subida", 500, at, 0.1, 0.45, { hasta: 7000 });
  const retenB = at + 0.45;
  const estalla = retenB + 0.2;
  // El reventón.
  at = estalla;
  voz("bombo", 150, at, 0.3, 0.32);
  voz("palma", 1500, at, 0.14, 0.09);
  voz("pulso", 98, at, 0.14, 0.5);
  voz("cascabel", 8000, at, 0.07, 0.06);
  [0, 4, 7].forEach((g) => voz("marimba", grado(g), at, 0.12, 1.2));
  [7, 9, 11, 14].forEach((g) => voz("campana", grado(g), at, 0.07, 1.8));
  // La cascada: el acorde de sol que sube en olas, cada vez más de prisa.
  const punch1 = estalla + 2.5;
  const OLA = [7, 9, 11, 14, 9, 11, 14, 16, 11, 14, 16, 18, 14, 16, 18, 21];
  let paso = 0.15, i = 0;
  for (let tt = estalla + 0.2; tt < punch1 - 0.12; tt += paso, paso = Math.max(0.062, paso * 0.955), i++) {
    voz("campana", grado(OLA[i % OLA.length]), tt, 0.06, 0.5);
    if (i % 2) voz("cascabel", 8000, tt, 0.035, 0.05);
    if (i % 4 === 0) voz("pulso", grado(OLA[i % OLA.length] - 14), tt, 0.07, 0.1);
  }
  for (let k = 1; estalla + k * 0.3 < punch1 - 0.2; k++) {
    voz("bombo", 130, estalla + k * 0.3, 0.2, 0.18);
    voz("pulso", k % 2 ? 146.83 : 98, estalla + k * 0.3, 0.1, 0.14);
  }
  // El remate: golpes secos y graves, cada uno con su destello.
  const punches = [punch1, punch1 + 0.42, punch1 + 0.84, punch1 + 1.4];
  const BRILLOS = [[20], [22], [24], [21, 23, 25]];
  punches.forEach((tt, j) => {
    const ultimo = j === punches.length - 1;
    voz("bombo", 150, tt, 0.32, 0.16);
    voz("pulso", ultimo ? 98 : 146.83, tt, 0.17, 0.11);
    voz("caja", 1900, tt, 0.1, 0.07);
    voz("cascabel", 8000, tt, 0.06, 0.06);
    BRILLOS[j].forEach((g) => voz("campana", grado(g), tt, ultimo ? 0.06 : 0.07, ultimo ? 1.6 : 0.34));
    if (ultimo) {
      voz("palma", 1500, tt, 0.1, 0.09);
      [0, 2, 4, 7].forEach((g) => voz("marimba", grado(g), tt, 0.09, 1.3));
      [0.3, 0.55, 0.85].forEach((d, n) => voz("cascabel", 8000, tt + d, 0.04 - n * 0.01, 0.05));
    }
  });
  P.marcas = { golpes, retenA: t0 + retenA, retenB: t0 + retenB, estalla: t0 + estalla, punches: punches.map((x) => t0 + x), fin: t0 + punches[punches.length - 1] };
  return P;
}

// ------------------------------------------------------------ las siete fiestas

// 1 ── Primera guirnalda ────────────────────────────────────────────
const VOTOS = [100, 1000, 10000, 100000, 500000, 750000, 1000000];

function primeraGuirnalda(o = {}) {
  const P = partitura(0.12, 0.35);
  TERCERAS.slice(0, 3).forEach(([bajo, alto], i) => { P.tercera(bajo, i * 0.12, 0.2); P.nota(alto, i * 0.12, 0.14); });
  P.palma(0.24);
  const golpe = P.t0 + 0.24;
  salva(P, golpe + 1.2, 4);
  P.listo();
  const dur = 6;
  const rafagas = [
    ...canon({ t0: golpe, x: 0.5, n: 520, abanico: 1.3, v: 2700, listones: 22, semilla: 3 }),
    ...orillas(golpe + 1.2, 560, { listones: 14 }),
    ...lluvia({ t0: golpe + 1.3, dura: 1.4, n: 280, vida: 3, semilla: 4 }),
  ];
  const L = letrero(o, VOTOS[0]);
  return {
    dur, postal: 1.5, P, rafagas,
    dibuja(ctx, t, W, H, estampa = nada) {
      const M = medidas(W, H);
      telon(ctx, M);
      estampa("fondo");
      guirnalda(ctx, t, M, { t0: 0, modo: "cae" });
      estampa("frente");
      cartel(ctx, t, M, { t0: P.t0, x: W / 2, y: H * 0.5, ...L });
      velo(ctx, M, avance(t, dur - 0.9, dur - 0.05));
    },
  };
}

// 2 ── Redoble ──────────────────────────────────────────────────────
function redoble(o = {}) {
  const P = partitura(0.12, 0.4);
  const fin = P.cierre(0, { pasos: 4, golpes: 3, aplausos: 3 });
  salva(P, fin.acorde + 1.3, 5);
  P.listo();
  const dur = 8.4;
  const rafagas = [
    ...fin.redobles.flatMap((tt, i) => canon({ t0: tt, x: i % 2 ? 0.96 : 0.04, n: 260, ang: i % 2 ? DER : IZQ, listones: 8, semilla: 20 + i })),
    ...estalla({ t0: fin.acorde, x: 0.5, y: 0.42, n: 420, chispas: 260, listones: 14, r: 460, semilla: 31 }),
    ...orillas(fin.acorde, 900, { listones: 22 }),
    ...orillas(fin.acorde + 1.3, 620, { listones: 14 }),
    ...lluvia({ t0: fin.acorde + 1.2, dura: 2, n: 460, listones: 14, vida: 3.6, semilla: 32 }),
  ];
  const L = letrero(o, VOTOS[1]);
  return {
    dur, postal: 2.1, P, rafagas,
    dibuja(ctx, t, W, H, estampa = nada) {
      const M = medidas(W, H);
      telon(ctx, M);
      estrellas(ctx, t, M, { n: 14, t0: 0, t1: 1.2, bajo: 0.55, semilla: 12 });
      estampa("fondo");
      guirnalda(ctx, t, M, { t0: 0, modo: "cae" });
      estampa("frente");
      cartel(ctx, t, M, { t0: P.t0, x: W / 2, y: H * 0.5, ...L });
      velo(ctx, M, avance(t, dur - 0.9, dur - 0.05));
    },
  };
}

// 3 ── Faroles y cohetes ────────────────────────────────────────────
function farolesYCohetes(o = {}) {
  const P = partitura(0.15, 0.7);
  P.frase(0, FRASE_A2);
  P.sonajas(2, 2);
  const fin = P.cierre(4 * P.compas - 0.15, { golpes: 3, aplausos: 5 });
  const cohetes = [...tanda(P.t0 + 2 * P.compas, fin.acorde - 0.6, 3, { semilla: 100 }), ...tanda(fin.acorde, fin.acorde + 3.4, 8, { semilla: 110, corre: 3, papel: 30 })];
  salva(P, fin.acorde + 1.5, 6);
  truena(P, cohetes);
  P.listo();
  const prende = tiempos(P, 0, 8);
  const dur = 12;
  const rafagas = [
    ...cohetes.flatMap(fuegos),
    ...fin.redobles.flatMap((tt, i) => canon({ t0: tt, x: i % 2 ? 0.96 : 0.04, n: 240, ang: i % 2 ? DER : IZQ, listones: 8, semilla: 20 + i })),
    ...canon({ t0: fin.acorde, x: 0.5, n: 640, abanico: 1.4, listones: 26, semilla: 33 }),
    ...orillas(fin.acorde + 1.5, 900, { listones: 22 }),
    ...lluvia({ t0: fin.acorde + 1.6, dura: 2.6, n: 620, listones: 20, vida: 3.8, semilla: 34 }),
  ];
  const L = letrero(o, VOTOS[2]);
  return {
    dur, postal: 6.3, P, rafagas,
    dibuja(ctx, t, W, H, estampa = nada) {
      const M = medidas(W, H);
      telon(ctx, M);
      estrellas(ctx, t, M, { n: 18, t0: 0, t1: 2, bajo: 0.6, semilla: 12 });
      luna(ctx, t, M, { t0: 0.2, dur: 3.2, x: W * 0.82, y: H * 0.42 });
      cohete(ctx, t, M, { t0: fin.acorde, x: W * 0.18, y: H * 0.46, r: 130, colores: [V.rosa, V.cempasuchil, V.papel] });
      cohete(ctx, t, M, { t0: fin.acorde + 0.3, x: W * 0.8, y: H * 0.72, r: 105, colores: [V.turquesa, V.lima, V.papel], giro: -0.2 });
      estampa("fondo");
      faroles(ctx, t, M, { t0: 0.2, y: 150, comba: 44, enciende: prende });
      guirnalda(ctx, t, M, { t0: 0, modo: "cae" });
      estampa("frente");
      cartel(ctx, t, M, { t0: fin.acorde, x: W / 2, y: H * 0.56, ...L });
      velo(ctx, M, avance(t, dur - 0.9, dur - 0.05));
    },
  };
}

// 4 ── Sale la marimba (vive en lib/teatro/marimba.ts: también cierra el teatro de la portada) ──
const saleLaMarimba = (o = {}) => Marimba.saleLaMarimba(letrero(o, VOTOS[3]));

// 5 ── Feria ────────────────────────────────────────────────────────
function feria(o = {}) {
  const P = partitura(0.15, 1.2);
  P.frase(0, FRASE_A);
  P.frase(4, FRASE_A2);
  P.frase(8, FRASE_B);
  P.frase(12, FRASE_A2);
  P.bajos(0, [...ACORDES_A, ...ACORDES_A, ...ACORDES_B, ...ACORDES_A]);
  P.sonajas(4, 12);
  P.palmas(8, 8);
  const fin = P.cierre(16 * P.compas, { pasos: 5, golpes: 3, aplausos: 11, grande: true });
  const frase = (n) => P.t0 + n * 4 * P.compas;
  const cohetes = [
    ...[1, 2, 3, 4].flatMap((n) => tanda(frase(n), frase(n) + 0.9, 3, { semilla: 200 + n * 7, corre: n * 2 })),
    ...tanda(fin.acorde, fin.acorde + 4.4, 14, { semilla: 240, corre: 1, r: 240, papel: 40 }),
  ];
  salva(P, fin.acorde + 1.6, 6);
  salva(P, fin.acorde + 3.2, 10);
  truena(P, cohetes);
  P.listo();
  const prende = tiempos(P, 0, 8, 6);
  const dur = 25;
  const rafagas = [
    ...cohetes.flatMap(fuegos),
    ...fin.redobles.flatMap((tt, i) => canon({ t0: tt, x: i % 2 ? 0.96 : 0.04, n: 300, ang: i % 2 ? DER : IZQ, listones: 10, semilla: 20 + i })),
    ...estalla({ t0: fin.acorde, x: 0.5, y: 0.4, n: 500, chispas: 320, listones: 24, r: 520, semilla: 35 }),
    ...orillas(fin.acorde, 1300, { listones: 40 }),
    ...orillas(fin.acorde + 1.6, 1100, { listones: 30 }),
    ...orillas(fin.acorde + 3.2, 900, { listones: 24 }),
    ...lluvia({ t0: fin.acorde + 1.4, dura: 3.6, n: 1200, listones: 40, vida: 4.2, semilla: 36 }),
  ];
  const L = letrero(o, VOTOS[4]);
  return {
    dur, postal: 18, P, rafagas,
    dibuja(ctx, t, W, H, estampa = nada) {
      const M = medidas(W, H);
      const { u, suelo } = M;
      telon(ctx, M);
      estrellas(ctx, t, M, { n: 26, t0: 0, t1: 2.5, bajo: 0.5, semilla: 12 });
      luna(ctx, t, M, { t0: 0.2, dur: 3.4, x: W * 0.25, y: H * 0.4, r: 54 });
      cohete(ctx, t, M, { t0: frase(1), x: W * 0.42, y: H * 0.42, r: 100, colores: [V.jacaranda, V.papel, V.cempasuchil] });
      cohete(ctx, t, M, { t0: frase(2), x: W * 0.86, y: H * 0.38, r: 110, colores: [V.turquesa, V.lima, V.papel], giro: -0.2 });
      cohete(ctx, t, M, { t0: frase(3), x: W * 0.4, y: H * 0.36, r: 115, colores: [V.rosa, V.cempasuchil, V.papel] });
      cohete(ctx, t, M, { t0: frase(4), x: W * 0.9, y: H * 0.5, r: 100, colores: [V.lima, V.turquesa, V.papel] });
      [[0.9, 0.36, 130, 0], [0.36, 0.62, 110, 1], [0.8, 0.62, 100, 2], [0.08, 0.36, 100, 3]].forEach(([x, y, r, i]) => cohete(ctx, t, M, {
        t0: fin.acorde + i * 0.26, x: W * x, y: H * y, r, giro: i % 2 ? -0.2 : 0.2,
        colores: [[V.rosa, V.cempasuchil, V.papel], [V.turquesa, V.lima, V.papel], [V.cempasuchil, V.rosa, V.papel], [V.jacaranda, V.papel, V.lima]][i],
      }));
      estampa("fondo");
      casas(ctx, t, M, { semilla: 21, luz: (i, n) => 0.3 + (i / n) * 2.4 });
      rueda(ctx, t, M, { t0: 0.1, x: W * 0.17, y: suelo - 232 * u, r: 176 * u });
      kiosko(ctx, t, M, { t0: 0.3, x: W * 0.56, w: 400 * u });
      globos(ctx, t, M, { t0: frase(2), dur: 3.2, n: 9, x0: W * 0.28, x1: W * 0.95, semilla: 31, t1: dur - 0.6 });
      faroles(ctx, t, M, { t0: 0.3, y: 150, comba: 44, enciende: prende });
      guirnalda(ctx, t, M, { t0: 0, modo: "cae" });
      marimba(ctx, t, M, { t0: 0.45, x: W * 0.56, y: suelo, w: 380 * u, golpes: P.golpes, terceras: P.terceras });
      munecos(ctx, t, M, { t0: frase(1) - 0.4, x0: W * 0.76, x1: W * 0.99, ref: P.t0, pulso: 3 * P.c, quieto: fin.acorde + 1.4, max: 5 });
      estampa("frente");
      cartel(ctx, t, M, { t0: fin.acorde, x: W * 0.56, y: H * 0.45, ...L, tam: 106 });
      velo(ctx, M, avance(t, dur - 0.9, dur - 0.05));
    },
  };
}

// 6 ── Verbena mayor ────────────────────────────────────────────────
function verbenaMayor(o = {}) {
  const P = partitura(0.15, 0.6);
  // Primer acto: la noche. Cuatro teclas solas, una por compás.
  [0, 2, 4, 7].forEach((g, i) => P.nota(g, i * P.compas, 0.13, 1.1));
  [0, 2, 4, 7].forEach((g, i) => (i % 2 ? P.tercera(g, 4 * P.compas + i * 0.05, 0.1, 1.2) : P.nota(g, 4 * P.compas + i * 0.05, 0.1, 1.2)));
  P.sonaja(4 * P.compas, 0.04);
  // Segundo acto: la plaza se viste. La frase, bajito.
  P.frase(5, FRASE_A, { gan: 0.12 });
  P.bajos(5, ACORDES_A, 0.1);
  // Tercer acto: la fiesta.
  P.frase(9, FRASE_A2);
  P.frase(13, FRASE_B);
  P.frase(17, FRASE_A);
  P.frase(21, FRASE_A2);
  P.bajos(9, [...ACORDES_A, ...ACORDES_B, ...ACORDES_A, ...ACORDES_A]);
  P.sonajas(9, 16);
  P.palmas(13, 12);
  // Cuarto acto: el cierre grande.
  const fin = P.cierre(25 * P.compas, { pasos: 5, golpes: 6, aplausos: 16, grande: true });
  const compas = (n) => P.t0 + n * P.compas;
  const cohetes = [
    ...[13, 17, 21].flatMap((n, i) => tanda(compas(n), compas(n) + 1.4, 5, { semilla: 300 + i * 9, corre: i * 3 })),
    ...tanda(fin.redobles[0], fin.redobles[fin.redobles.length - 1], 6, { semilla: 340, corre: 2, n: 260 }),
    ...tanda(fin.acorde, fin.acorde + 6.2, 20, { semilla: 360, corre: 4, r: 260, n: 270, papel: 50 }),
  ];
  salva(P, fin.acorde + 1.6, 6);
  salva(P, fin.acorde + 3.2, 6);
  salva(P, fin.acorde + 4.9, 14);
  truena(P, cohetes);
  P.listo();
  const prende1 = tiempos(P, 5, 10, 2);
  const dur = 37;
  const rafagas = [
    ...cohetes.flatMap(fuegos),
    ...fin.redobles.flatMap((tt, i) => canon({ t0: tt, x: i % 2 ? 0.96 : 0.04, n: 320, ang: i % 2 ? DER : IZQ, listones: 12, semilla: 20 + i })),
    ...estalla({ t0: fin.acorde, x: 0.5, y: 0.4, n: 700, chispas: 420, listones: 30, r: 600, semilla: 35 }),
    ...orillas(fin.acorde, 1700, { listones: 60 }),
    ...orillas(fin.acorde + 1.6, 1400, { listones: 40 }),
    ...orillas(fin.acorde + 3.2, 1400, { listones: 40 }),
    ...orillas(fin.acorde + 4.9, 1200, { listones: 40 }),
    ...lluvia({ t0: fin.acorde + 0.6, dura: 6, n: 2300, listones: 80, vida: 4.4, semilla: 41 }),
  ];
  const L = letrero(o, VOTOS[5]);
  return {
    dur, postal: 27.9, P, rafagas,
    dibuja(ctx, t, W, H, estampa = nada) {
      const M = medidas(W, H);
      const { u, suelo } = M;
      telon(ctx, M);
      estrellas(ctx, t, M, { n: 34, t0: 0.2, t1: compas(4), bajo: 0.5, semilla: 12 });
      luna(ctx, t, M, { t0: 0.6, dur: 4.2, x: W * 0.21, y: H * 0.4, r: 54 });
      // Cohetes al final de cada frase y una tanda con el redoble.
      cohete(ctx, t, M, { t0: compas(13), x: W * 0.62, y: H * 0.42, r: 100, colores: [V.jacaranda, V.papel, V.cempasuchil] });
      cohete(ctx, t, M, { t0: compas(17), x: W * 0.72, y: H * 0.36, r: 110, colores: [V.turquesa, V.lima, V.papel], giro: -0.2 });
      cohete(ctx, t, M, { t0: compas(21), x: W * 0.56, y: H * 0.4, r: 115, colores: [V.rosa, V.cempasuchil, V.papel] });
      const cielo = [[0.08, 0.38], [0.76, 0.36], [0.34, 0.36], [0.94, 0.34], [0.62, 0.62], [0.24, 0.62]];
      fin.redobles.forEach((tt, i) => cohete(ctx, t, M, {
        t0: tt, x: W * cielo[i][0], y: H * cielo[i][1], r: 96 + (i % 3) * 14, giro: i % 2 ? -0.2 : 0.2,
        colores: [[V.rosa, V.cempasuchil, V.papel], [V.turquesa, V.lima, V.papel], [V.cempasuchil, V.rosa, V.papel], [V.jacaranda, V.papel, V.lima], [V.lima, V.turquesa, V.papel], [V.rosa, V.papel, V.cempasuchil]][i],
      }));
      [[0.1, 0.36, 140], [0.78, 0.36, 140], [0.52, 0.66, 120]].forEach(([x, y, r], i) => cohete(ctx, t, M, {
        t0: fin.acorde + i * 0.3, x: W * x, y: H * y, r, giro: i % 2 ? -0.2 : 0.2,
        colores: [[V.cempasuchil, V.rosa, V.papel], [V.turquesa, V.lima, V.papel], [V.rosa, V.jacaranda, V.papel]][i],
      }));
      // Primer acto: las ventanas se encienden con cada tecla.
      estampa("fondo");
      casas(ctx, t, M, { semilla: 21, luz: (i, n) => compas(Math.floor((i / n) * 5)) + ((i * 7) % 5) * 0.09 });
      rueda(ctx, t, M, { t0: compas(5), x: W * 0.15, y: suelo - 232 * u, r: 176 * u });
      kiosko(ctx, t, M, { t0: compas(6), x: W * 0.41, w: 390 * u });
      castillo(ctx, t, M, {
        t0: compas(7), x: W * 0.89, h: 430 * u,
        enciende: [compas(17), compas(19), compas(21)], corona: compas(25), apaga: fin.acorde + 4.6,
      });
      globos(ctx, t, M, { t0: compas(13), dur: 3.4, n: 11, x0: W * 0.2, x1: W * 0.82, semilla: 31, t1: dur - 0.6 });
      globos(ctx, t, M, { t0: fin.acorde + 0.4, dur: 2.4, n: 9, x0: W * 0.05, x1: W * 0.95, semilla: 37, t1: dur - 0.6 });
      // Segundo acto: dos guirnaldas se tienden y los faroles prenden con el compás.
      faroles(ctx, t, M, { t0: compas(5), y: 196, comba: 40, enciende: prende1 });
      guirnalda(ctx, t, M, { t0: compas(7), modo: "tiende", dur: 1.7, y: 92, comba: 40, escala: 0.72, color: 3, fase: 1.4, n: 17 });
      guirnalda(ctx, t, M, { t0: compas(5), modo: "tiende", dur: 1.7 });
      marimba(ctx, t, M, { t0: compas(8) - 0.3, x: W * 0.41, y: suelo, w: 370 * u, golpes: P.golpes.filter((g) => g.t >= compas(9) - 0.01), terceras: P.terceras.filter((g) => g.t >= compas(9) - 0.01) });
      munecos(ctx, t, M, { t0: compas(9) - 0.4, x0: W * 0.02, x1: W * 0.27, ref: P.t0, pulso: 3 * P.c, quieto: fin.acorde + 1.4, max: 5, color: 2 });
      munecos(ctx, t, M, { t0: compas(13) - 0.4, x0: W * 0.725, x1: W * 0.835, ref: P.t0, pulso: 3 * P.c, quieto: fin.acorde + 1.4, max: 2 });
      // Cuarto acto: el podio de la marca sube al centro, con su cartel y la lluvia de papel.
      podio(ctx, t, M, { t0: fin.acorde, x: W * 0.655, k: 9.6 * u });
      estampa("frente");
      cartel(ctx, t, M, { t0: fin.acorde + 0.5, x: W * 0.5, y: H * 0.47, ...L, tam: 104 });
      // Entra desde la noche cerrada y se va igual.
      velo(ctx, M, 1 - avance(t, 0, 0.8));
      velo(ctx, M, avance(t, dur - 1.2, dur - 0.05));
    },
  };
}

// 7 ── La gran piñata ───────────────────────────────────────────────
function granPinata(o = {}) {
  const piezas = o.piezas || PIEZAS_BASE;
  const votos = VOTOS[6];
  const numero = o.numero || String;
  const P = marchaAbundancia(0.5);
  const m = P.marcas;
  // La cuarta y última salva llega después del remate: la fiesta se queda un poco más.
  const eco = m.fin + 1.5;
  const cohetes = [
    ...tanda(m.estalla + 0.2, m.punches[0] - 0.15, 9, { semilla: 400, r: 220, n: 260 }),
    ...m.punches.slice(0, 3).flatMap((tt, j) => tanda(tt, tt + 0.28, 2, { semilla: 420 + j * 5, corre: j * 2, n: 280 })),
    ...tanda(m.fin, m.fin + 3.2, 16, { semilla: 450, corre: 1, r: 270, n: 300, papel: 60 }),
  ];
  salva(P, eco, 14);
  truena(P, cohetes);
  P.listo();
  const dur = Math.round((m.fin + 6) * 10) / 10;
  const comun = celdasDe(piezas, 1);
  const rara = celdasDe(piezas, 2);
  const joya = celdasDe(piezas, 3);
  const [cx, cy] = [0.5, 0.37];
  /** Un brote de premios desde el corazón de la piñata: comunes, raros y joyas, cada cual a su tamaño. */
  const premios = (t0, dura, n, semilla, rico, b = {}) => {
    const base = { x: cx, y: cy, t0, dura, ang: -Math.PI / 2, abanico: 3.5, v: 2300, vMin: 0.3, g: 680, k: 1.9, vida: 3.4, vidaMin: 0.85, colores: [V.papel], escala: "pareja", ...b };
    const raros = Math.round(n * (0.1 + 0.2 * rico));
    const joyas = Math.round(n * 0.03 * rico);
    return [
      { ...base, clase: "pieza", n: n - raros - joyas, tam: [11, 16], celdas: comun, semilla },
      { ...base, clase: "pieza", n: raros, tam: [18, 24], celdas: rara, semilla: semilla + 1 },
      ...(joyas ? [{ ...base, clase: "pieza", n: joyas, tam: [34, 42], celdas: joya, semilla: semilla + 2 }] : []),
    ];
  };
  const rafagas = [
    ...cohetes.flatMap(fuegos),
    // Con cada golpe de la marcha se le escapan unas cuantas piezas.
    ...m.golpes.flatMap((tt, i) => premios(tt, 0.05, 8 + 3 * i, 500 + i * 3, 0, { ang: Math.PI / 2, abanico: 2.4, v: 520 })),
    ...estalla({ t0: m.estalla, x: cx, y: cy, n: 1100, chispas: 600, listones: 60, r: 640, semilla: 61 }),
    ...premios(m.estalla, 0.08, 800, 560, 0.3, { abanico: TAU, v: 2600, vMin: 0.35 }),
    ...premios(m.estalla + 0.08, m.punches[0] - m.estalla, 1900, 570, 0.7),
    ...m.punches.flatMap((tt, j) => [
      ...premios(tt, 0.06, j === 3 ? 700 : 300, 600 + j * 5, 1, { abanico: TAU, v: 2600, vMin: 0.35 }),
      ...canon({ t0: tt, x: j % 2 ? 0.96 : 0.04, n: 600, ang: j % 2 ? DER : IZQ, listones: 24, semilla: 70 + j }),
    ]),
    ...orillas(m.fin + 0.2, 1500, { listones: 70 }),
    ...premios(m.fin + 0.2, 2.6, 1300, 650, 1),
    ...orillas(eco, 1700, { listones: 70 }),
    ...lluvia({ t0: m.fin + 0.5, dura: 3.4, n: 2200, listones: 90, vida: 4.2, semilla: 81 }),
  ];
  const CIELO = [[V.jacaranda, 0.34], [V.rosa, 0.3], [V.mandarina, 0.26], [V.cempasuchil, 0.2], [V.turquesa, 0.34]].map(([c, p]) => mezclaColor(c, V.noche, p));
  const COHETES = [
    [0.25, 0.14, 0.3, 105, [V.rosa, V.cempasuchil, V.papel]], [0.75, 0.86, 0.28, 110, [V.turquesa, V.lima, V.papel]],
    [1.15, 0.3, 0.6, 95, [V.cempasuchil, V.rosa, V.papel]], [1.5, 0.72, 0.58, 100, [V.jacaranda, V.papel, V.lima]],
    [1.8, 0.06, 0.52, 90, [V.lima, V.turquesa, V.papel]], [2.05, 0.94, 0.5, 95, [V.rosa, V.papel, V.cempasuchil]],
    [2.25, 0.2, 0.2, 100, [V.turquesa, V.papel, V.rosa]],
  ];
  return {
    dur, postal: Math.round((m.fin + 0.24) * 100) / 100, P, piezas, rafagas,
    dibuja(ctx, t, W, H, estampa = nada) {
      const M = medidas(W, H);
      const { u } = M;
      const centro = { x: W / 2, y: H * 0.37, R: 84 * u, marcas: m };
      telon(ctx, M);
      estrellas(ctx, t, M, { n: 30, t0: -2, t1: -1, bajo: 0.6, semilla: 12 });
      cieloAbundancia(ctx, t, M, { t0: m.estalla, t1: dur - 0.6, x: centro.x, y: centro.y, colores: CIELO });
      chispas(ctx, t, M, { n: 60, t0: m.estalla + 0.1, t1: m.fin + 0.8, semilla: 5 });
      COHETES.forEach(([dt, x, y, r, colores], i) => cohete(ctx, t, M, { t0: m.estalla + dt, x: W * x, y: H * y, r, colores, giro: i % 2 ? -0.2 : 0.2 }));
      m.punches.forEach((tt, j) => {
        const ultimo = j === m.punches.length - 1;
        const lados = ultimo ? [[0.12, 0.3], [0.88, 0.3], [0.5, 0.64]] : [[j % 2 ? 0.84 : 0.16, 0.36 + (j % 3) * 0.08]];
        lados.forEach(([x, y], i) => cohete(ctx, t, M, {
          t0: tt, x: W * x, y: H * y, r: ultimo ? 135 : 112, giro: (i + j) % 2 ? -0.2 : 0.2,
          colores: [[V.cempasuchil, V.rosa, V.papel], [V.turquesa, V.lima, V.papel], [V.rosa, V.jacaranda, V.papel]][(i + j) % 3],
        }));
      });
      estampa("fondo");
      casas(ctx, t, M, { semilla: 21, luz: (i, n) => -1 + (i / n) * 0.3 });
      guirnalda(ctx, t, M, { t0: -3, modo: "cae" });
      pinata(ctx, t, M, centro);
      corazon(ctx, t, M, centro);
      estampa("frente");
      coronaDestellos(ctx, t, M, { x: centro.x, y: centro.y, punches: m.punches });
      // El cartel cuenta los votos mientras brota la fuente y cae en el número con el último golpe.
      const cuenta = avance(t, m.estalla + 0.3, m.fin);
      const brinco = t >= m.fin ? 1 + 0.16 * Math.exp(-7 * (t - m.fin)) * Math.cos(16 * (t - m.fin)) : 1;
      ctx.save();
      ctx.translate(W / 2, H * 0.75);
      ctx.scale(brinco, brinco);
      cartel(ctx, t, M, { t0: m.estalla + 0.3, x: 0, y: 0, numero: numero(Math.round(votos * cuenta ** 2.2)), molde: numero(votos), rotulo: o.rotulo || "", tam: 100 });
      ctx.restore();
      velo(ctx, M, 1 - avance(t, 0, 0.45));
      velo(ctx, M, avance(t, dur - 1.1, dur - 0.05));
    },
  };
}

/** Lo que hace falta para poner una fiesta en escena. */
export type FiestaArmada = {
  dur: number;
  /** El segundo que mejor la resume, para la imagen quieta. */
  postal: number;
  P: { notas: import("./musica.ts").Nota[] };
  rafagas: import("./rafagas.ts").Rafaga[];
  /** Las piezas del catálogo que brotan, si brotan. */
  piezas?: import("./catalogo.ts").Pieza[];
  dibuja(ctx: CanvasRenderingContext2D, t: number, W: number, H: number, estampa?: (capa: import("./rafagas.ts").Capa) => void): void;
};

export type FichaDeFiesta = {
  n: number;
  clave: "primeraGuirnalda" | "redoble" | "farolesYCohetes" | "saleLaMarimba" | "feria" | "verbenaMayor" | "granPinata";
  votos: number;
  maxima?: boolean;
  /** Cuántas piezas y segundos traía antes de crecer; las pruebas comparan contra esto. */
  antes: { piezas: number; dura: number };
  /** La arma con el cartel en el idioma de la página. Solo la 4, que también cierra el teatro, sigue al disfraz. */
  arma(o?: { numero?: (n: number) => string; rotulo?: string; disfraz?: IdDeDisfraz }): FiestaArmada;
};

/** Ninguna fiesta se arma sin separar antes sus destellos. */
const sinParpadeo = (arma: FichaDeFiesta["arma"]): FichaDeFiesta["arma"] => (o) => {
  const f = arma(o);
  f.rafagas = espaciaDestellos(f.rafagas);
  return f;
};

/** Las siete, en orden. */
export const FIESTAS: FichaDeFiesta[] = [
  { n: 1, clave: "primeraGuirnalda", votos: VOTOS[0], antes: { piezas: 130, dura: 4 }, arma: sinParpadeo(primeraGuirnalda) },
  { n: 2, clave: "redoble", votos: VOTOS[1], antes: { piezas: 298, dura: 6 }, arma: sinParpadeo(redoble) },
  { n: 3, clave: "farolesYCohetes", votos: VOTOS[2], antes: { piezas: 318, dura: 9 }, arma: sinParpadeo(farolesYCohetes) },
  { n: 4, clave: "saleLaMarimba", votos: VOTOS[3], antes: { piezas: 476, dura: 13.6 }, arma: sinParpadeo(saleLaMarimba) },
  { n: 5, clave: "feria", votos: VOTOS[4], antes: { piezas: 704, dura: 20.6 }, arma: sinParpadeo(feria) },
  { n: 6, clave: "verbenaMayor", votos: VOTOS[5], antes: { piezas: 1158, dura: 31.5 }, arma: sinParpadeo(verbenaMayor) },
  { n: 7, clave: "granPinata", votos: VOTOS[6], maxima: true, antes: { piezas: 1742, dura: 11.2 }, arma: sinParpadeo(granPinata) },
];
