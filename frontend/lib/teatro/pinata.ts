// @ts-nocheck: dibujo en JavaScript llano, pasado tal cual de la muestra.
// La piñata del clímax: una pieza suelta para el teatro de la portada
// (muestra del 15 de diciembre de 2026).
//
// El teatro deja cambiar su clímax (ver "el clímax, que se cambia" en
// teatro.js). Este es uno: durante el duelo cuelga una piñata de siete picos
// sobre el punto donde chocan las barras. Cada golpe la sacude y la agrieta,
// y se le escapan unas piezas. Con el último golpe se hincha y revienta: de
// su corazón brota una cascada de piezas y sale volando la corona, que va a
// posarse en quien va arriba.
//
// Lo que brota sale de un set de piezas que se le pasa:
//
//   Pinata.climax({ piezas: PIEZAS_VOTO.concat(PIEZAS_SABORES, piezasDeContienda(contienda)) })
//
// Una pieza tiene la misma forma que las de la fiesta "La gran piñata":
// { id, nombre, valor, peso, dibuja(ctx, r, variante) }, con valor 1 (común)
// o 2 (rara, con estela). Las de valor 3 no entran al azar: aquí la única
// joya es la corona.
//
// Respeta las tres calidades de la fiesta:
//  - completa: se mece, gotea piezas, brilla, y revienta con destello y cascada.
//  - ligera: se mece poco, no gotea ni brilla, y revienta con pocas piezas y sin destello.
//  - quieta: no hay piñata; queda el reposo de siempre, con la corona puesta.
// Todo es puro (el mismo segundo da el mismo dibujo) y propio del proyecto.
import { canon, cohete, lluvia, reventon } from "../fiesta/piezas.ts";
import { celdasDe } from "../fiesta/catalogo.ts";
import T from "./escenario.ts";

const V = T.V;
const {
  TAU, PAPELES, avance, suave, rebote, mezcla, azar, rgba, redondeado, rombo, resplandor, chispa, corona,
  golpeActual, impulso, impulsoDeLuz, luzDelClimax, marimba, palma, sonaja,
} = T.taller;

// ------------------------------------------------------------ los sets de piezas

function estrella5(ctx, r, dentro) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radio = i % 2 ? r * (dentro || 0.45) : r;
    const a = (i / 10) * TAU - TAU / 4;
    ctx.lineTo(Math.cos(a) * radio, Math.sin(a) * radio);
  }
  ctx.closePath();
}

/** Las abstracciones de la votación: sirven para cualquier tema. */
const PIEZAS_VOTO = [
  {
    id: "moneda", nombre: "Moneda de rombo", familia: "Votación", valor: 1, peso: 10, voltea: true,
    dibuja(ctx, r, v) {
      const [cara, hueco] = v % 3 === 1 ? [V.papel, V.tenue] : [V.cempasuchil, V.sombra];
      ctx.fillStyle = cara;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      ctx.fillStyle = hueco;
      ctx.beginPath(); rombo(ctx, 0, 0, r * 0.36, r * 0.56); ctx.fill();
    },
  },
  {
    id: "papeleta", nombre: "Papeleta con palomita", familia: "Votación", valor: 1, peso: 7,
    dibuja(ctx, r, v) {
      ctx.fillStyle = V.papel;
      ctx.beginPath(); redondeado(ctx, -r * 0.8, -r, r * 1.6, r * 2, r * 0.22); ctx.fill();
      ctx.strokeStyle = [V.turquesa, V.rosa, V.jacaranda][v % 3];
      ctx.lineWidth = r * 0.32;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.05); ctx.lineTo(-r * 0.1, r * 0.38); ctx.lineTo(r * 0.42, -r * 0.36); ctx.stroke();
    },
  },
  {
    id: "rombo", nombre: "Rombo de papel picado", familia: "Votación", valor: 1, peso: 6,
    dibuja(ctx, r, v) {
      ctx.fillStyle = PAPELES[v % PAPELES.length];
      ctx.beginPath(); rombo(ctx, 0, 0, r * 0.66, r); ctx.fill();
      ctx.fillStyle = rgba(V.noche, 0.5);
      ctx.beginPath(); rombo(ctx, 0, 0, r * 0.2, r * 0.32); ctx.fill();
    },
  },
  {
    id: "gema", nombre: "Gema", familia: "Votación", valor: 2, peso: 6,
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
    },
  },
  {
    id: "estrella", nombre: "Estrella", familia: "Votación", valor: 2, peso: 4,
    dibuja(ctx, r, v) {
      ctx.fillStyle = v % 2 ? V.papel : V.cempasuchil;
      estrella5(ctx, r); ctx.fill();
    },
  },
  {
    id: "sube", nombre: "Sube un lugar", familia: "Votación", valor: 2, peso: 3,
    dibuja(ctx, r, v) {
      ctx.fillStyle = v % 2 ? V.turquesa : V.lima;
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.86, -r * 0.05); ctx.lineTo(r * 0.36, -r * 0.05); ctx.lineTo(r * 0.36, r);
      ctx.lineTo(-r * 0.36, r); ctx.lineTo(-r * 0.36, -r * 0.05); ctx.lineTo(-r * 0.86, -r * 0.05);
      ctx.closePath(); ctx.fill();
    },
  },
];

/** Las del tema del tema de la muestra, "Antojitos de la verbena". Cada tema traería las suyas. */
const PIEZAS_SABORES = [
  {
    id: "dulce", nombre: "Dulce envuelto", familia: "Sabores", valor: 1, peso: 7,
    dibuja(ctx, r, v) {
      ctx.fillStyle = V.papel;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * r * 0.5, 0); ctx.lineTo(s * r * 1.1, -r * 0.46); ctx.lineTo(s * r * 1.1, r * 0.46); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = [V.rosa, V.turquesa, V.lima, V.mandarina][v % 4];
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.68, r * 0.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = V.papel;
      ctx.fillRect(-r * 0.12, -r * 0.48, r * 0.24, r * 0.96);
    },
  },
  {
    id: "chile", nombre: "Chile", familia: "Sabores", valor: 2, peso: 4,
    dibuja(ctx, r, v) {
      const k = r / 30;
      const p = (x, y) => [(x - 50) * k, (y - 50) * k];
      ctx.fillStyle = v % 2 ? V.lima : V.mandarina;
      ctx.beginPath();
      ctx.moveTo(...p(58, 30));
      ctx.bezierCurveTo(...p(80, 34), ...p(76, 62), ...p(52, 76));
      ctx.bezierCurveTo(...p(40, 82), ...p(28, 80), ...p(24, 74));
      ctx.bezierCurveTo(...p(40, 72), ...p(50, 60), ...p(52, 44));
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = v % 2 ? V.hoja : V.lima;
      ctx.lineWidth = Math.max(1.5, r * 0.2);
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(...p(57, 31)); ctx.quadraticCurveTo(...p(58, 21), ...p(68, 17)); ctx.stroke();
    },
  },
];

/**
 * Los dos de la contienda también caen: una medalla con el emblema de cada uno.
 */
function piezasDeContienda(contienda: any, emblemas: any = undefined) {
  const R = T.resumen(contienda);
  return [R.lider, R.retador].map((quien) => ({
    id: `medalla-${quien.id}`, nombre: `Medalla de ${quien.nombre}`, familia: "La contienda", valor: 2, peso: 5,
    dibuja(ctx, r) {
      ctx.fillStyle = quien.color;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      ctx.fillStyle = V.noche2;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, TAU); ctx.fill();
      T.emblemaDe(quien, emblemas)(ctx, r * 0.8);
    },
  }));
}

// ------------------------------------------------------------ la piñata

const PALETAS = {
  pinata: { cuerpo: V.rosa, picos: [V.cempasuchil, V.turquesa, V.lima], fleco: V.papel },
  jacaranda: { cuerpo: V.jacaranda, picos: [V.lima, V.rosa, V.papel], fleco: V.cempasuchil },
};
const paletaDe = (tema) => PALETAS[tema.adorno] || PALETAS.pinata;
/** Cuántas veces el radio del cuerpo mide la piñata hasta la punta de un pico. */
const PICO = 1.8;

/** Dónde cuelga: entre el rótulo del día y los medallones. `R` va del centro a la punta de un pico. */
function sitio(E) {
  const u = E.M.u;
  const techo = 40 * u;
  const piso = E.pista.y - E.pista.r * 1.2 - 4 * u;
  const R = Math.max(14 * u, Math.min(38 * u, (piso - techo - 10 * u) / 2));
  return { techo, R, cuerpo: R / PICO, cuelga: 8 * u + R, cy: techo + 8 * u + R };
}

/** El punto donde chocan las barras a la hora `t` (el teatro lo da solo para el cuadro de ahora). */
const choque = (E, t) => E.pista.izq + (E.pista.der - E.pista.izq) * T.reparto(t, E.P, E);

/** Cuánto se mece: cada golpe la empuja hacia donde empujó quien ganó ese día, y se va calmando. */
function vaiven(E) {
  const { t, P } = E;
  const fuerza = P.calidad === "completa" ? 1 : 0.5;
  let giro = 0;
  P.golpes.forEach((g, k) => {
    const edad = t - g;
    if (edad < 0) return;
    const hacia = Math.sign(E.lider.serie[k] - E.retador.serie[k]) || 1;
    giro += hacia * (0.16 + 0.018 * k) * fuerza * Math.exp(-3.4 * edad) * Math.sin(11 * edad);
  });
  return giro;
}

/** La piñata de siete picos, con flecos, y las grietas que le van saliendo. */
function dibujaPinata(ctx, rb, paleta, grietas, luz) {
  const R = rb * PICO;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU - TAU / 4;
    ctx.fillStyle = paleta.picos[i % paleta.picos.length];
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.38) * rb * 0.92, Math.sin(a - 0.38) * rb * 0.92);
    ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R);
    ctx.lineTo(Math.cos(a + 0.38) * rb * 0.92, Math.sin(a + 0.38) * rb * 0.92);
    ctx.closePath();
    ctx.fill();
    // El fleco de la punta.
    ctx.strokeStyle = paleta.fleco;
    ctx.lineWidth = Math.max(1, rb * 0.07);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const d of [-0.5, 0, 0.5]) {
      ctx.moveTo(Math.cos(a) * R, Math.sin(a) * R);
      ctx.lineTo(Math.cos(a) * R + Math.cos(a + d) * rb * 0.34, Math.sin(a) * R + Math.sin(a + d) * rb * 0.34);
    }
    ctx.stroke();
  }
  ctx.fillStyle = paleta.cuerpo;
  ctx.beginPath(); ctx.arc(0, 0, rb, 0, TAU); ctx.fill();
  // Una cenefa de papel y la ventana del centro.
  ctx.strokeStyle = rgba(V.papel, 0.55);
  ctx.lineWidth = Math.max(1, rb * 0.09);
  ctx.setLineDash([rb * 0.2, rb * 0.16]);
  ctx.beginPath(); ctx.arc(0, 0, rb * 0.74, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = V.noche;
  ctx.beginPath(); rombo(ctx, 0, 0, rb * 0.36, rb * 0.36); ctx.fill();
  // Las grietas: una más con cada golpe. Por ellas asoma la luz de dentro.
  const rnd = azar(4711);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * TAU + 0.5 + (rnd() - 0.5) * 0.5;
    const quiebres = [0.48, 0.7, 0.98].map((d, i) => [d, a + (i === 1 ? (rnd() < 0.5 ? -0.32 : 0.32) : 0)]);
    if (j >= grietas) continue;
    const traza = () => {
      ctx.beginPath();
      quiebres.forEach(([d, b], i) => (i ? ctx.lineTo(Math.cos(b) * rb * d, Math.sin(b) * rb * d) : ctx.moveTo(Math.cos(b) * rb * d, Math.sin(b) * rb * d)));
      ctx.stroke();
    };
    if (luz > 0) { ctx.strokeStyle = rgba(V.maiz, 0.55 * luz); ctx.lineWidth = Math.max(3, rb * 0.24); traza(); }
    ctx.strokeStyle = V.noche; ctx.lineWidth = Math.max(1.2, rb * 0.075); traza();
  }
}

/** La trayectoria de lo que vuela: empuje, freno del aire y gravedad. Cerrada: no acumula. */
function vuelo(x0, y0, ang, v, tau, gravedad) {
  const k = 1.4;
  const f = (1 - Math.exp(-k * tau)) / k;
  return [x0 + Math.cos(ang) * v * f, y0 + Math.sin(ang) * v * f + (gravedad / k) * (tau - f)];
}

/**
 * Reparte lo que brota, con semilla: un goteo con cada golpe (solo en la
 * función completa), el reventón y la cascada, cada vez más rica. Las
 * medidas van sin escala: se multiplican al pintar.
 */
function siembra(P, piezas, semilla, E) {
  const r = azar(semilla);
  const completa = P.calidad === "completa";
  const c0 = P.climax[0];
  const bolsa = piezas.map((p, k) => ({ p, k })).filter((x) => x.p.valor < 3);
  const porValor = [1, 2].map((valor) => bolsa.filter((x) => x.p.valor === valor));
  const elige = (lista) => {
    let x = r() * lista.reduce((s, e) => s + (e.p.peso || 1), 0);
    for (const e of lista) { x -= e.p.peso || 1; if (x <= 0) return e.k; }
    return lista[lista.length - 1].k;
  };
  const brotes = [];
  const brota = (nace, ang, v, rico, goteo) => {
    const lista = r() < 0.12 + 0.4 * rico && porValor[1].length ? porValor[1] : porValor[0].length ? porValor[0] : porValor[1];
    const k = elige(lista);
    const valor = piezas[k].valor;
    brotes.push({
      nace, ang, v, k, valor, goteo: !!goteo, donde: goteo ? T.reparto(nace, P, E) : 0,
      tam: valor === 2 ? 11 + r() * 3 : 7 + r() * 2.5,
      fase: r() * TAU, giro: (r() - 0.5) * 7, variante: Math.floor(r() * 12), vuelta: 5 + r() * 7,
    });
  };
  if (bolsa.length) {
    if (completa) {
      P.golpes.forEach((g, k) => {
        if (k === 0) return;
        for (let j = 0; j < 1 + Math.floor(k / 3); j++) brota(g + 0.02, Math.PI / 2 + (r() - 0.5) * 2, 40 + r() * 110, 0, true);
      });
    }
    for (let i = 0; i < (completa ? 22 : 9); i++) {
      const arriba = r() < 0.7;
      brota(c0, arriba ? -Math.PI / 2 + (r() - 0.5) * 3.3 : r() * TAU, 230 + r() * 300, 0.3);
    }
    const dura = completa ? 0.7 : 0.3;
    const cuantas = completa ? 30 : 5;
    for (let i = 0; i < cuantas; i++) {
      const p = Math.sqrt(r());
      brota(c0 + 0.05 + p * dura, -Math.PI / 2 + (r() - 0.5) * 2.5, 300 + r() * 260, 0.3 + 0.7 * p);
    }
  }
  // Las raras al final de la lista: se pintan encima.
  return brotes.sort((a, b) => a.valor - b.valor);
}

/** La unidad en que vuelan las ráfagas del reventón: en pantalla ancha, más lejos; en el teléfono, más cerca. */
const unidadDe = (M) => M.u * (M.movil ? 0.62 : 1.35);

/**
 * Lo que revienta en la función completa: diez veces más piezas que cuando
 * nació la piñata (52 más 24 papeles) y en tres oleadas. Son ráfagas
 * (lib/fiesta/rafagas.ts) que dibuja el motor de quien pone el teatro en
 * escena; `ancla` es el corazón de la piñata, que se sabe al dibujar.
 */
function rafagasDelReventon(P, piezas) {
  const c0 = P.climax[0];
  const [comun, rara] = [celdasDe(piezas, 1), celdasDe(piezas, 2)];
  const brota = (t0, dura, n, v, abanico, semilla, parteRara) => {
    const base = { clase: "pieza", x: 0, y: 0, ancla: true, escala: "pareja", t0, dura, ang: -TAU / 4, abanico, v, vMin: 0.35, g: 560, k: 1.7, vida: 2.8, colores: [V.papel] };
    const raras = rara.length ? Math.round(n * parteRara) : 0;
    return [
      { ...base, n: n - raras, tam: [7, 9.5], celdas: comun, semilla },
      ...(raras ? [{ ...base, n: raras, tam: [11, 14], celdas: rara, semilla: semilla + 1 }] : []),
    ];
  };
  return [
    ...reventon({ t0: c0, n: 420, listones: 36, chispas: 240, r: 300, ancla: true, semilla: 91, vida: 3.2, fulgor: 0.3 }),
    ...brota(c0, 0.05, 240, 800, TAU, 95, 0.25),
    ...brota(c0 + 0.05, 1.2, 320, 900, 2.7, 97, 0.4),
    ...canon({ t0: c0 + 1, x: 0.03, n: 200, ang: -1.2, listones: 12, semilla: 101 }),
    ...canon({ t0: c0 + 1.06, x: 0.97, n: 200, ang: -1.94, listones: 12, semilla: 102 }),
    ...lluvia({ t0: c0 + 1.5, dura: 1.5, n: 320, listones: 14, vida: 3.4, semilla: 103 }),
    ...[[0.45, 0.16, 0.3], [0.95, 0.84, 0.26], [1.5, 0.3, 0.2], [2.05, 0.72, 0.36], [2.6, 0.12, 0.4]].flatMap(([dt, x, y], i) =>
      cohete({ t: c0 + dt, x, y, r: 150 + 25 * (i % 2), n: 150, semilla: 110 + i, fulgor: 0.3 })),
  ];
}

/** Por dónde viene la corona en el tramo `p` (de 0, saliendo de la piñata, a 1, puesta). */
function vueloDeCorona(p, desde, hasta, alto) {
  const e = p * p * (3 - 2 * p);
  return {
    x: mezcla(desde.x, hasta.x, e),
    y: mezcla(desde.y, hasta.y, e) - Math.sin(Math.PI * p) * alto,
    escala: mezcla(0.55, 1, e) + 0.45 * Math.sin(Math.PI * p),
    giro: -(1 - e) * TAU,
  };
}

/**
 * El clímax de la piñata. Opciones: `piezas` (el set que brota; por omisión,
 * las de la votación) y `semilla` (el mismo número da la misma cascada).
 */
function climax(opciones) {
  const op = opciones || {};
  const piezas = op.piezas || PIEZAS_VOTO;
  const semilla = op.semilla || 2026;
  // Si quien llama trae motor (`estampa`), el reventón de la función completa lo pone él.
  const conMotor = (P) => Boolean(op.estampa) && P.calidad === "completa";
  const estampa = (ctx, E, capa) => op.estampa(ctx, capa, E.t, {
    W: E.M.W, H: E.M.H, u: unidadDe(E.M), ancla: { x: choque(E, E.P.climax[0]), y: sitio(E).cy },
    alfa: 1 - avance(E.t, E.P.fin - 0.7, E.P.fin - 0.05),
  });
  // La siembra se guarda por contienda y calidad: el guion solo depende de eso.
  const guardadas = new WeakMap();
  const brotesDe = (E) => {
    let deEsta = guardadas.get(E.contienda);
    if (!deEsta) guardadas.set(E.contienda, (deEsta = {}));
    return deEsta[E.P.calidad] || (deEsta[E.P.calidad] = siembra(E.P, piezas, semilla, E));
  };
  const llega = (P) => P.climax[0] + 0.8;

  return {
    id: "pinata",
    piezas,
    rafagas: (P) => rafagasDelReventon(P, piezas),

    /** La luz: el brillo de la piñata, que crece con los golpes, y el único destello, al reventar. */
    fondo(ctx, E) {
      const { t, P, M, tema } = E;
      if (!P.luces) return;
      const S = sitio(E);
      const c0 = P.climax[0];
      if (t < c0) {
        const g = P.golpes;
        if (t < g[0]) return;
        const nivel = Math.max(0, golpeActual(t, P)) / (g.length - 1);
        const imp = impulsoDeLuz(t, P);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        resplandor(ctx, E.x, S.cy, S.R * (1.5 + 1.5 * nivel + 0.8 * imp), tema.luces[0], 0.08 + 0.2 * nivel + 0.2 * imp);
        ctx.restore();
        return;
      }
      luzDelClimax(ctx, M, tema, t, P, choque(E, c0), S.cy);
      if (conMotor(P)) estampa(ctx, E, "fondo");
    },

    /** Lo que cuelga: el lazo de lado a lado y la piñata, que baja, se mece, se agrieta y se hincha. */
    escena(ctx, E) {
      const { t, P, M, tema } = E;
      const g = P.golpes;
      const c0 = P.climax[0];
      if (t < P.duelo[0] || t > c0 + 0.5) return;
      const S = sitio(E);
      const u = M.u;
      const paleta = paletaDe(tema);
      const reventada = t >= c0;
      const x = reventada ? choque(E, c0) : E.x;
      const baja = rebote(avance(t, P.duelo[0] + 0.05, g[0]));
      // El vértice del lazo: de ahí cuelga. Al reventar, el lazo salta hacia arriba y se va.
      const vy = reventada
        ? mezcla(S.techo, -8, suave(avance(t, c0, c0 + 0.3)))
        : mezcla(-S.cuelga - S.R - 6, S.techo, baja);
      ctx.save();
      ctx.globalAlpha = reventada ? 1 - avance(t, c0 + 0.1, c0 + 0.5) : 1;
      ctx.strokeStyle = rgba(V.papel, 0.6);
      ctx.lineWidth = 1.5;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(M.W * 0.03, -2); ctx.lineTo(x, vy); ctx.lineTo(M.W * 0.97, -2);
      ctx.stroke();
      if (reventada) {
        // Lo que queda del cordón.
        ctx.beginPath(); ctx.moveTo(x, vy); ctx.lineTo(x + Math.sin(t * 9) * 2 * u, vy + 9 * u); ctx.stroke();
        ctx.restore();
        return;
      }
      const k = golpeActual(t, P);
      const imp = impulso(t, P);
      const completa = P.calidad === "completa";
      const hincha = suave(avance(t, g[g.length - 1], c0));
      const giro = vaiven(E) + (completa ? Math.sin(t * 75) * 0.05 * hincha : 0);
      ctx.translate(x, vy);
      ctx.rotate(giro);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, S.cuelga - S.cuerpo); ctx.stroke();
      ctx.translate(0, S.cuelga);
      const escala = 1 + 0.1 * imp + 0.2 * hincha;
      ctx.scale(escala, escala);
      dibujaPinata(ctx, S.cuerpo, paleta, Math.max(0, k - 1), completa ? 0.35 + 0.65 * Math.max(impulsoDeLuz(t, P), hincha) : 0);
      ctx.restore();
      // La marca de cada golpe, justo debajo.
      if (k >= 0 && imp > 0.3) {
        const edad = t - g[k];
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        chispa(ctx, tema.forma, x, vy + S.cuelga + S.cuerpo * 1.5, S.cuerpo * (0.5 + 3 * edad), 1 - edad / 0.16, edad * 5, V.papel);
        ctx.restore();
      }
    },

    /** Lo que vuela por delante: el goteo, el reventón, la cascada y la corona. */
    frente(ctx, E) {
      const { t, P, M, tema } = E;
      const g = P.golpes;
      const c0 = P.climax[0];
      if (t < g[0] || t >= P.fin - 0.05) return;
      const S = sitio(E);
      const u = M.u;
      // En pantalla ancha lo que brota vuela más lejos; en el teléfono, menos y más chico.
      const esc = unidadDe(M);
      const talla = u * (M.movil ? 0.78 : 1);
      const completa = P.calidad === "completa";
      const paleta = paletaDe(tema);
      const xb = choque(E, c0);
      const yb = S.cy;
      const edad = t - c0;
      const seVa = 1 - avance(t, P.fin - 0.6, P.fin - 0.05);
      const ancho = E.pista.der - E.pista.izq;

      if (edad >= 0) {
        // El anillo que se abre.
        const p = avance(t, P.climax[0], P.climax[1]);
        if (p < 1) {
          ctx.save();
          ctx.strokeStyle = rgba(V.papel, 1 - p);
          ctx.lineWidth = Math.max(1, 7 * u * (1 - p));
          ctx.beginPath(); ctx.arc(xb, yb, suave(p) * M.W * 0.42, 0, TAU); ctx.stroke();
          ctx.restore();
        }
        // El cascarón: los siete picos y los gajos del cuerpo salen dando vueltas.
        if (edad < 0.95) {
          const rnd = azar(semilla + 7);
          const rb = S.cuerpo * (M.movil ? 0.95 : 1.15);
          ctx.save();
          ctx.globalAlpha = 1 - avance(edad, 0.5, 0.95);
          for (let i = 0; i < 13; i++) {
            const pico = i < 7;
            const a = pico ? (i / 7) * TAU - TAU / 4 : ((i - 7) / 6) * TAU + 0.3;
            const v = (pico ? 250 + rnd() * 190 : 130 + rnd() * 170) * esc;
            const vuelta = (rnd() - 0.5) * (pico ? 9 : 14);
            const [px, py] = vuelo(xb + Math.cos(a) * rb * (pico ? 1.3 : 0.5), yb + Math.sin(a) * rb * (pico ? 1.3 : 0.5), a, v, edad, 760 * u);
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(a + vuelta * edad);
            if (pico) {
              ctx.fillStyle = paleta.picos[i % paleta.picos.length];
              ctx.beginPath(); ctx.moveTo(-rb * 0.5, -rb * 0.36); ctx.lineTo(rb * 0.72, 0); ctx.lineTo(-rb * 0.5, rb * 0.36); ctx.closePath(); ctx.fill();
            } else {
              // Un gajo de papel que se voltea y enseña su revés claro.
              const cara = Math.cos(edad * (7 + 5 * rnd()) + i);
              ctx.scale(1, Math.max(0.18, Math.abs(cara)));
              ctx.fillStyle = cara > 0 ? paleta.cuerpo : V.papel;
              ctx.beginPath(); ctx.moveTo(-rb * 0.3, 0); ctx.arc(-rb * 0.3, 0, rb * 0.9, -0.5, 0.5); ctx.closePath(); ctx.fill();
            }
            ctx.restore();
          }
          ctx.restore();
        }
        // El papel picado menudo, solo en la función completa y si no lo pone el motor.
        if (completa && !conMotor(P)) {
          const rnd = azar(semilla + 31);
          ctx.save();
          ctx.globalAlpha = seVa;
          for (let i = 0; i < 24; i++) {
            const ang = -TAU / 4 + (rnd() - 0.5) * TAU * 0.95;
            const v = (160 + rnd() * 380) * esc;
            const w = (4 + rnd() * 4) * u;
            const h = (3 + rnd() * 4) * u;
            const giro = rnd() * TAU + edad * (rnd() - 0.5) * 10;
            const color = PAPELES[Math.floor(rnd() * PAPELES.length)];
            const [px, py] = vuelo(xb, yb, ang, v, edad, 420 * u);
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(giro);
            ctx.fillStyle = color;
            ctx.fillRect(-w / 2, -h / 2, w, h);
            ctx.restore();
          }
          ctx.restore();
        }
      }

      // Las piezas: las del goteo salen de debajo de la piñata; las demás, de su corazón.
      ctx.save();
      for (const b of brotesDe(E)) {
        const tau = t - b.nace;
        if (tau < 0 || (conMotor(P) && !b.goteo)) continue;
        const x0 = b.goteo ? E.pista.izq + ancho * b.donde : xb;
        const y0 = b.goteo ? yb + S.cuerpo : yb;
        const [x, y] = vuelo(x0, y0, b.ang, b.v * esc, tau, 820 * u);
        if (y > M.H + 30 * u || x < -30 * u || x > M.W + 30 * u) continue;
        const pieza = piezas[b.k];
        const r = b.tam * talla * rebote(avance(tau, 0, 0.14));
        const alfa = b.goteo ? 1 : seVa;
        if (b.valor > 1) {
          // La estela de las raras: el rastro de por dónde pasaron.
          ctx.fillStyle = PAPELES[b.variante % PAPELES.length];
          for (let j = 4; j >= 1; j--) {
            const antes = tau - j * 0.03;
            if (antes < 0) continue;
            const [ex, ey] = vuelo(x0, y0, b.ang, b.v * esc, antes, 820 * u);
            ctx.globalAlpha = alfa * 0.6 * (1 - j / 5);
            ctx.beginPath(); ctx.arc(ex, ey, r * (0.6 - j * 0.07), 0, TAU); ctx.fill();
          }
        }
        ctx.globalAlpha = alfa;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(b.valor > 1 ? Math.sin(tau * 3 + b.fase) * 0.5 : b.fase + b.giro * tau);
        if (pieza.voltea) ctx.scale(Math.max(0.16, Math.abs(Math.cos(tau * b.vuelta + b.fase))), 1);
        pieza.dibuja(ctx, r, b.variante);
        ctx.restore();
      }
      ctx.restore();
      if (conMotor(P)) estampa(ctx, E, "frente");

      // La corona: sale del corazón de la piñata y va a posarse en quien va arriba.
      const sale = c0 + 0.06;
      const ta = llega(P);
      if (t >= sale && t < ta) {
        const destino = E.corona;
        const alto = Math.min(S.R, yb - 22 * u);
        const p = avance(t, sale, ta);
        const desde = { x: xb, y: yb + destino.w * 0.3 };
        ctx.save();
        ctx.fillStyle = V.papel;
        for (let j = 6; j >= 1; j--) {
          const pj = p - j * 0.035;
          if (pj < 0) continue;
          const q = vueloDeCorona(pj, desde, destino, alto);
          ctx.globalAlpha = 0.5 * (1 - j / 7);
          ctx.beginPath(); ctx.arc(q.x, q.y - destino.w * 0.3 * q.escala, destino.w * (0.26 - j * 0.03), 0, TAU); ctx.fill();
        }
        const q = vueloDeCorona(p, desde, destino, alto);
        // La roseta de la joya: rombos de papel que giran a su alrededor.
        ctx.globalAlpha = 0.95 * Math.sin(Math.PI * p);
        ctx.translate(q.x, q.y - destino.w * 0.3 * q.escala);
        ctx.rotate(t * 2.4);
        for (let i = 0; i < 8; i++) {
          ctx.rotate(TAU / 8);
          ctx.beginPath(); rombo(ctx, 0, -destino.w * 0.95 * q.escala, destino.w * 0.09, destino.w * 0.2); ctx.fill();
        }
        ctx.restore();
        corona(ctx, q.x, q.y, destino.w, q.escala, q.giro);
      }
      // El destello menudo de cuando se posa.
      const posada = t - ta;
      if (posada >= 0 && posada < 0.45) {
        const destino = E.corona;
        const n = completa ? 8 : 4;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU - TAU / 4;
          const d = suave(posada / 0.45) * destino.w * 1.5;
          chispa(ctx, tema.forma, destino.x + Math.cos(a) * d, destino.y - destino.w * 0.3 + Math.sin(a) * d * 0.8,
            (3 + 2 * (i % 2)) * u, 1 - posada / 0.45, a + posada * 6, tema.chispas[i % tema.chispas.length]);
        }
        ctx.restore();
      }
    },

    /** La corona no aparece sola: llega volando, se posa con un rebote y ahí se queda. */
    corona(t, P) {
      const dt = t - llega(P);
      if (dt < 0) return 0;
      if (dt >= 0.5) return 1;
      return 1 + 0.3 * Math.exp(-8 * dt) * Math.cos(16 * dt) * (1 - dt / 0.5);
    },

    /** Las notas: un golpe seco en cada sacudida, el reventón, la cascada que baja y la corona que se posa. Todo en sol mayor. */
    notas(P) {
      const SOL3 = 196, LA4 = 440, SI4 = 493.88, RE5 = 587.33, MI5 = 659.25, SOL4 = 392, SOL5 = 783.99, LA5 = 880, SI5 = 987.77, RE6 = 1174.66;
      const completa = P.calidad === "completa";
      const c0 = P.climax[0];
      const g = P.golpes;
      const notas = [];
      g.forEach((at, k) => { if (k > 0) notas.push(marimba(SOL3, at, 0.05 + 0.008 * k, 0.14)); });
      // Se hincha: la sonaja aprieta hasta el reventón.
      const ultimo = g[g.length - 1];
      for (let i = 0; i < 3; i++) notas.push(sonaja(ultimo + ((c0 - ultimo) * (i + 1)) / 4, 0.04 + 0.012 * i));
      // El reventón: el acorde abierto de siempre, con su golpe grave.
      for (const f of [SOL4, RE5, SOL5, SI5]) notas.push(marimba(f, c0, 0.17, 1.3));
      notas.push(marimba(SOL3, c0, 0.14, 0.5), palma(c0, 0.2));
      for (let i = 0; i < 4; i++) notas.push(sonaja(c0 + 0.05 + i * 0.07, 0.07 - i * 0.012));
      // La cascada: teclas que bajan mientras caen las piezas.
      const cascada = completa ? [RE6, SI5, LA5, SOL5, MI5, RE5, SI4, LA4] : [RE6, SI5, SOL5, RE5];
      cascada.forEach((f, i) => notas.push(marimba(f, c0 + 0.14 + i * (completa ? 0.07 : 0.09), 0.06, 0.35)));
      // La corona se posa.
      for (const f of [SOL5, SI5, RE6]) notas.push(marimba(f, llega(P), 0.1, 0.9));
      notas.push(palma(llega(P), 0.1));
      return notas;
    },
  };
}

const Pinata = { climax, PIEZAS_VOTO, PIEZAS_SABORES, piezasDeContienda, dibujaPinata, PALETAS };

export default Pinata;
