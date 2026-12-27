// @ts-nocheck: dibujo en JavaScript llano, como el resto del escenario.
// components/Teatro.tsx describe con sus tipos lo que entra y sale de aquí.
//
// El desfile: la escena del teatro cuando no hay duelo que contar (nadie ha
// votado, solo uno tiene votos, van tres o más empatados, o el primero va muy
// lejos; ver `escenaDe` en lib/teatro/disputa.ts).
//
//   1. Están todos en su lugar, con la luz baja. Se les nombra de uno en uno:
//      a cada quien le toca su nota, su luz y su nombre en grande.
//   2. La corona baja y va saltando de cabeza en cabeza, cada vez más aprisa.
//   3. Revienta la fiesta y la corona se posa en quien va arriba; si hay
//      empate, sale una para cada quien; si nadie ha votado, se queda en el
//      aire, sin dueño.
//
// Nada de lo que enseña es inventado: los votos salen de la contienda y la
// corona solo se posa en quien tiene votos. No dice quién gana hasta el final.
// Es pura, como el escenario: el mismo segundo da siempre el mismo cuadro.
import T from "./escenario.ts";

const V = T.V;
const {
  TAU, limita, avance, suave, rebote, mezcla, azar, rgba, letra, resplandor, chispa, corona, medidas, luzDelClimax,
  marimba, palma, sonaja, ambiente, adornos, focos, medallon, renglones,
} = T.taller;

const ultimo = (lista) => lista[lista.length - 1];

/** Los que van en primer lugar, con votos. Vacío: nadie ha votado. */
function deLaCima(contienda) {
  const votos = Math.max(0, ...contienda.candidatos.map((c) => ultimo(c.serie)));
  return votos > 0 ? contienda.candidatos.filter((c) => ultimo(c.serie) === votos) : [];
}

/** Las comillas de «To the moon» no lo mandan al principio. */
const SIN_COMILLAS = { ignorePunctuation: true };

/**
 * El orden en que salen: por nombre, no por votos, para no adelantar nada. Es
 * también su lugar en el escenario.
 */
const enOrden = (contienda) => contienda.candidatos.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, undefined, SIN_COMILLAS));

// ------------------------------------------------------------ el guion

function plan(calidad, contienda) {
  const ligera = calidad === "ligera";
  const n = contienda.candidatos.length;
  const desde = ligera ? 0.3 : 0.6;
  // Con pocos, medio segundo cada uno; con muchos, todos caben en el mismo rato.
  const paso = Math.min(ligera ? 0.24 : 0.52, (ligera ? 1.9 : 4.4) / n);
  const golpes = Array.from({ length: n }, (_, i) => desde + i * paso);
  const baja = desde + n * paso + (ligera ? 0.1 : 0.25);
  const saltos = ligera ? 3 : 7;
  // Los saltos se aprietan hacia el final.
  const dur = ligera ? 0.7 : 1.9;
  const pesos = Array.from({ length: saltos }, (_, i) => 0.84 ** i);
  const suma = pesos.reduce((a, b) => a + b, 0);
  let t = baja + 0.35;
  const cae = pesos.map((p) => (t += (dur * p) / suma));
  const c0 = t + 0.18;
  return {
    calidad: ligera ? "ligera" : "completa", presenta: [0, desde], golpes, paso, baja, cae,
    duelo: [desde, c0], climax: [c0, c0 + 0.7], fin: c0 + (ligera ? 1.3 : 4.2),
    chispas: ligera ? 0.35 : 1, luces: !ligera, temblor: false, respira: !ligera,
  };
}

/** Cuándo se posa la corona. */
const llega = (P) => P.climax[0] + 0.8;

// ------------------------------------------------------------ dónde va cada quien

/** Los renglones y el tamaño que mejor llenan el escenario. */
function lugares(M, n) {
  const arriba = (M.movil ? 74 : 104) * (M.movil ? 1 : M.u);
  const abajo = M.H - (M.movil ? 62 : 74);
  const ancho = M.W - M.margen * 2;
  const alto = abajo - arriba;
  let mejor = null;
  for (let filas = 1; filas <= 4; filas++) {
    const cols = Math.ceil(n / filas);
    const cx = ancho / cols;
    // Arriba de cada cabeza queda sitio para la corona, y en pantalla ancha, abajo, para el nombre.
    const conNombre = !M.movil && cx > 104;
    const r = Math.min(cx * 0.42, (alto / filas - (conNombre ? 38 : 6)) / 2.5, 64 * M.u);
    if (!mejor || r > mejor.r * 1.02) mejor = { filas, cols, cx, r, conNombre };
  }
  const { filas, cols, r, conNombre } = mejor;
  const paso = Math.min(mejor.cx, r * (conNombre ? 4.2 : 3));
  const fila = r * 2.5 + (conNombre ? 38 : 6);
  const y0 = arriba + (alto - fila * filas) / 2;
  const puntos = [];
  for (let i = 0; i < n; i++) {
    const f = Math.floor(i / cols);
    const enEsta = f === filas - 1 ? n - cols * (filas - 1) : cols;
    puntos.push({ x: M.W / 2 + (i - f * cols - (enEsta - 1) / 2) * paso, y: y0 + fila * f + r * 1.45 });
  }
  return { puntos, r, conNombre, paso };
}

// ------------------------------------------------------------ la función

/**
 * Dibuja el cuadro del segundo `t`. Las mismas opciones que el escenario
 * (`T.dibuja`), y en `rotulos.lienzo` lo que se lee: `quien` ("¿Quién lleva la
 * corona?"), `libre` y `empate`. `climax.estampa(ctx, capa, t, escena)` pone la
 * fiesta que vuela.
 */
function dibuja(ctx, t, W, H, opciones) {
  const op = opciones;
  const c = op.contienda;
  const quieta = op.calidad === "quieta";
  const P = quieta ? plan("ligera", c) : op.plan || plan(op.calidad, c);
  const tema = T.TEMAS[op.tema] || T.TEMAS.invierno;
  const M = medidas(W, H);
  const reloj = !quieta && P.calidad === "completa" ? t : P.fin;
  if (quieta) t = P.fin;
  const orden = enOrden(c);
  const n = orden.length;
  const cima = deLaCima(c);
  const { puntos, r, conNombre, paso } = lugares(M, n);
  const c0 = P.climax[0];
  const posada = t - llega(P);
  const centro = { x: W / 2, y: (M.movil ? 60 : 84 * M.u) };
  const anchoCorona = Math.min(r * 1.05, 58 * M.u);
  const estampa = (capa) => op.climax?.estampa && P.calidad === "completa" && !quieta && t >= c0 && op.climax.estampa(ctx, capa, t, {
    W, H, u: M.u * (M.movil ? 0.62 : 1.35), ancla: { x: centro.x, y: centro.y + 30 * M.u }, alfa: 1 - avance(t, P.fin - 0.7, P.fin - 0.05),
  });

  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = V.noche;
  ctx.fillRect(0, 0, W, H);
  ambiente(ctx, M, tema, reloj);
  adornos(ctx, M, tema, reloj);

  // A quién se nombra ahora, y sobre quién va la corona.
  let nombrado = -1;
  while (nombrado + 1 < n && t >= P.golpes[nombrado + 1]) nombrado++;
  const nombrando = t < P.baja && nombrado >= 0;
  const rnd = azar(2027 + n * 7);
  const visitas = P.cae.map(() => Math.floor(rnd() * n));
  for (let i = 1; i < visitas.length; i++) if (visitas[i] === visitas[i - 1]) visitas[i] = (visitas[i] + 1 + Math.floor(n / 2)) % n;

  if (P.luces) {
    const mira = nombrando ? puntos[nombrado].x : W / 2;
    const antes = nombrando && nombrado > 0 ? puntos[nombrado - 1].x : mira;
    const x = nombrando ? mezcla(antes, mira, suave(avance(t, P.golpes[nombrado], P.golpes[nombrado] + 0.2))) : mira;
    focos(ctx, M, tema, t, x, t < c0 ? 0.9 : mezcla(1, 0.35, avance(t, P.climax[1], P.fin)), t < c0 ? 0 : 1 - avance(t, P.climax[1], P.fin));
    luzDelClimax(ctx, M, tema, t, P, centro.x, centro.y);
  }
  estampa("fondo");

  // Los que gana la corona se iluminan por detrás.
  if (posada >= 0) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const quien of cima) {
      const p = puntos[orden.indexOf(quien)];
      const respiro = P.respira && !quieta ? 0.06 * Math.sin((TAU * t) / 4.5) : 0;
      resplandor(ctx, p.x, p.y, r * 2.4, tema.luces[0], (0.42 + respiro) * suave(limita(posada / 0.4)));
    }
    ctx.restore();
  }

  orden.forEach((quien, i) => {
    const { x, y } = puntos[i];
    const sale = P.golpes[i];
    const luz = avance(t, sale - 0.02, sale + 0.12);
    const salto = t >= sale ? Math.exp(-(t - sale) * 5) : 0;
    // La cabeza que pisa la corona se hunde un poco.
    const pisada = P.cae.reduce((s, at, k) => (visitas[k] === i && t >= at ? Math.max(s, Math.exp(-(t - at) * 9)) : s), 0);
    const gana = posada >= 0 && cima.includes(quien);
    const mece = !quieta && P.respira && t > c0 ? Math.sin(t * 2.2 + i * 0.9) * 2 * M.u : 0;
    const escala = 1 + 0.24 * salto - 0.12 * pisada + (gana ? 0.12 * rebote(limita(posada / 0.4)) : 0);
    ctx.save();
    ctx.globalAlpha = mezcla(0.34, 1, luz) * (posada >= 0 && cima.length && !gana ? mezcla(1, 0.8, limita(posada / 0.5)) : 1);
    medallon(ctx, x, y - r * 0.3 * Math.sin(Math.PI * limita((t - sale) / 0.3)) + mece, r, quien, escala, op.emblemas);
    if (conNombre) {
      ctx.fillStyle = gana ? V.cempasuchil : V.papel;
      ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      letra(ctx, 14 * M.u, 700, '"Atkinson Hyperlegible Next", system-ui, sans-serif');
      renglones(ctx, quien.nombre, paso - 12).forEach((s, k) => ctx.fillText(s, x, y + r * 1.12 + 17 * M.u * (k + 1)));
    }
    ctx.restore();
    // Las chispas de su entrada.
    const edad = t - sale;
    if (edad >= 0 && edad < 0.5) {
      const az = azar(401 + i * 31);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let k = 0; k < Math.round(10 * P.chispas); k++) {
        const a = az() * TAU;
        const d = r * (1 + (1 + az()) * suave(edad / 0.5));
        chispa(ctx, tema.forma, x + Math.cos(a) * d, y + Math.sin(a) * d, (2.5 + az() * 3) * M.u, 1 - edad / 0.5, a + edad * 5, tema.chispas[k % tema.chispas.length]);
      }
      ctx.restore();
    }
  });

  // Las coronas. Mientras busca es una sola; al final, una por cada quien que va arriba.
  const encima = (i, escala = 1) => ({ x: puntos[i].x, y: puntos[i].y - r * 0.94 * escala });
  const enElAire = { x: centro.x, y: centro.y + anchoCorona * 0.3 };
  const flota = (quieta ? 0 : Math.sin(t * 2.4) * 3 * M.u);
  if (t < c0) {
    const aparece = rebote(avance(t, P.baja - 0.1, P.baja + 0.25));
    if (t >= P.baja - 0.1) {
      let k = -1;
      while (k + 1 < P.cae.length && t >= P.cae[k + 1]) k++;
      const de = k < 0 ? enElAire : encima(visitas[k]);
      const a = k + 1 < P.cae.length ? encima(visitas[k + 1]) : enElAire;
      const t0 = k < 0 ? P.baja + 0.35 : P.cae[k];
      const t1 = k + 1 < P.cae.length ? P.cae[k + 1] : c0;
      const p = avance(t, t0, t1);
      const alto = Math.min(46 * M.u, 14 * M.u + Math.abs(a.x - de.x) * 0.22);
      corona(ctx, mezcla(de.x, a.x, p), mezcla(de.y, a.y, p) - Math.sin(Math.PI * p) * alto, anchoCorona, aparece, Math.sin(p * TAU) * 0.22);
    }
  } else if (!cima.length) {
    // Sin dueño: se queda en el aire, más grande.
    const crece = 1 + 0.5 * rebote(avance(t, c0, c0 + 0.5));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    resplandor(ctx, enElAire.x, enElAire.y - anchoCorona * 0.4, anchoCorona * 2.2, V.cempasuchil, 0.34);
    ctx.restore();
    corona(ctx, enElAire.x, enElAire.y + flota, anchoCorona, crece, 0);
  } else {
    const p = avance(t, c0 + 0.06, llega(P));
    const e = p * p * (3 - 2 * p);
    for (const quien of cima) {
      const a = encima(orden.indexOf(quien), 1.1);
      const bota = posada >= 0 && posada < 0.5 ? 1 + 0.3 * Math.exp(-8 * posada) * Math.cos(16 * posada) * (1 - posada / 0.5) : 1;
      corona(ctx, mezcla(enElAire.x, a.x, e), mezcla(enElAire.y, a.y, e) - Math.sin(Math.PI * p) * 34 * M.u, anchoCorona,
        (posada >= 0 ? 1 : mezcla(0.8, 1, e) + 0.4 * Math.sin(Math.PI * p)) * bota, -(1 - e) * TAU);
      if (posada >= 0 && posada < 0.45) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 8; i++) {
          const g = (i / 8) * TAU;
          const d = suave(posada / 0.45) * anchoCorona * 1.5;
          chispa(ctx, tema.forma, a.x + Math.cos(g) * d, a.y - anchoCorona * 0.3 + Math.sin(g) * d * 0.8, (3 + 2 * (i % 2)) * M.u, 1 - posada / 0.45, g + posada * 6, tema.chispas[i % tema.chispas.length]);
        }
        ctx.restore();
      }
    }
  }

  // Lo que se lee arriba: a quién se nombra, la pregunta y la respuesta.
  const L = op.rotulos.lienzo;
  const dice = nombrando ? { s: orden[nombrado].nombre, color: orden[nombrado].color, desde: P.golpes[nombrado] }
    : t < P.golpes[0] || posada < 0 ? { s: L.quien, color: V.papel, desde: t < P.golpes[0] ? -1 : P.baja }
    : !cima.length ? { s: L.libre, color: V.cempasuchil, desde: llega(P) }
    : { s: cima.length === 1 ? cima[0].nombre : L.empate, color: cima.length === 1 ? cima[0].color : V.cempasuchil, desde: llega(P) };
  const late = 1 + 0.18 * Math.exp(-(t - dice.desde) * 9) * (t >= dice.desde ? 1 : 0);
  ctx.save();
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  // Entre las dos piñatas de las esquinas.
  const cabe = W - (M.movil ? 124 : 220 * M.u);
  let tam = M.movil ? 23 : 40 * M.u;
  letra(ctx, tam, 800);
  const mide = ctx.measureText(dice.s).width * 1.04;
  if (mide > cabe) { tam = Math.max(13, tam * (cabe / mide)); letra(ctx, tam, 800); }
  // La corona sin dueño ocupa el centro: lo escrito le deja su lugar.
  const y = !cima.length && posada >= 0 ? (M.movil ? 24 : 34 * M.u) : (M.movil ? 32 : 52 * M.u);
  ctx.translate(W / 2, y);
  ctx.scale(late, late);
  ctx.fillStyle = dice.color;
  ctx.fillText(dice.s, 0, 0, cabe);
  ctx.restore();
  if (posada >= 0 && cima.length) {
    ctx.save();
    ctx.globalAlpha = limita(posada / 0.3);
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = V.papel;
    letra(ctx, M.movil ? 15 : 22 * M.u, 700);
    ctx.fillText(L.votos(ultimo(cima[0].serie)), W / 2, y + (M.movil ? 19 : 28 * M.u));
    ctx.restore();
  }
  estampa("frente");
  ctx.restore();
}

// ------------------------------------------------------------ la música

const SOL4 = 392, LA4 = 440, SI4 = 493.88, RE5 = 587.33, MI5 = 659.25, SOL5 = 783.99, LA5 = 880, SI5 = 987.77, RE6 = 1174.66;

/** Una nota por nombre, que sube con cada quien, y una palmada con cada salto de la corona. */
function partitura(P, climaxElegido) {
  const escala = [SOL4, LA4, SI4, RE5, MI5, SOL5, LA5, SI5];
  const n = P.golpes.length;
  const notas = [];
  P.golpes.forEach((at, i) => {
    const k = n > 1 ? Math.round((i * (escala.length - 1)) / (n - 1)) : 0;
    notas.push(marimba(escala[k], at, 0.13, 0.4));
    if (P.paso > 0.2) { notas.push(marimba(escala[Math.max(0, k - 2)], at + P.paso / 2, 0.05, 0.25), sonaja(at + P.paso / 2, 0.035)); }
    if (i % 2 === 0) notas.push(palma(at, 0.08));
  });
  P.cae.forEach((at, i) => notas.push(marimba(i % 2 ? SI4 : SOL4, at, 0.09 + 0.008 * i, 0.16), palma(at, 0.07 + 0.012 * i)));
  for (const nota of (climaxElegido?.notas ?? CLIMAX.notas)(P)) notas.push(nota);
  [RE5, SI4, SOL4].forEach((f, i) => notas.push(marimba(f, P.climax[1] + 0.9 + i * 0.3, 0.06, 0.7)));
  return notas.sort((a, b) => a.at - b.at);
}

/** Las notas del remate, por si la pieza de la banda no llega. */
const CLIMAX = {
  notas(P) {
    const at = P.climax[0];
    const notas = [SOL4, RE5, SOL5, SI5].map((f) => marimba(f, at, 0.17, 1.3));
    notas.push(palma(at, 0.2));
    for (let i = 0; i < 4; i++) notas.push(sonaja(at + 0.05 + i * 0.07, 0.07 - i * 0.012));
    for (const f of [SOL5, SI5, RE6]) notas.push(marimba(f, llega(P), 0.1, 0.9));
    return notas;
  },
};

const Desfile = { plan, dibuja, partitura, deLaCima, enOrden, notas: CLIMAX.notas };
export default Desfile;
