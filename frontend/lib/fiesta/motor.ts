// El motor de las fiestas: dibuja miles de piezas a la vez. La tarjeta gráfica
// calcula el vuelo de cada una (WebGL, sin librerías) y el resultado se
// estampa sobre el lienzo de siempre, entre el fondo y los letreros. Si el
// navegador no tiene WebGL, las mismas ráfagas se dibujan en 2D con menos
// piezas. No decide nada: qué vuela lo dice lib/fiesta/rafagas.ts, y cuánto,
// lib/fiesta/ajustes.ts.
import { NIVELES, type Nivel } from "./ajustes.ts";
import { CLASES, POR_PIEZA, TAU, vuelo, type Capa, type Espectaculo, type Tramo } from "./rafagas.ts";

/** Un catálogo de dibujos ya pintados, en cuadrícula. */
export type Catalogo = { imagen: TexImageSource & CanvasImageSource; columnas: number; filas: number };

/** Dónde y a qué tamaño se dibuja. `u` es la unidad (1 en un escenario de 1600 por 900). */
export type Escena = { W: number; H: number; u: number; ancla?: { x: number; y: number }; alfa?: number };

const VERTICES = `
precision highp float;
attribute vec2 esquina;
attribute vec4 a0; attribute vec4 a1; attribute vec4 a2; attribute vec4 a3;
uniform float t; uniform mediump int clase; uniform vec2 lienzo; uniform vec2 campo; uniform float u; uniform vec2 ancla;
uniform vec4 aire; // gravedad, freno, cola, vaivén
uniform float alfa; uniform float talla; uniform vec2 celdas;
varying vec2 vUv; varying vec4 vColor; varying float vBrillo; varying float vAzar;
vec2 donde(float tau) {
  float f = (1.0 - exp(-aire.y * tau)) / aire.y;
  vec2 d = vec2(a1.x * f, a1.y * f + aire.x / aire.y * (tau - f));
  d.x += sin(tau * 2.1 + a2.y) * aire.w * min(tau, 1.0);
  return a0.xy * lienzo + ancla + d * campo;
}
void main() {
  float tau = t - a0.z;
  float p = tau / a0.w;
  if (tau < 0.0 || p >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float entra = smoothstep(0.0, 0.07, tau);
  float sale = 1.0 - smoothstep(0.72, 1.0, p);
  float r = a1.z * u * talla;
  vec2 pos;
  vUv = esquina; vColor = vec4(a3.rgb, alfa * sale); vBrillo = 0.0; vAzar = a3.w;
  if (clase == 4) { // listón: una tira que sigue el camino de su cabeza y se enrosca
    float s = esquina.y * 0.5 + 0.5;
    float atras = max(0.0, tau - s * aire.z);
    pos = donde(atras);
    float onda = s * 15.0 + a2.y - tau * 5.0;
    pos += vec2(cos(onda), sin(onda) * 0.55) * r * 3.2 * (0.25 + 0.75 * s) * entra;
    pos.y -= s * r * 9.0 * smoothstep(0.35, 1.2, tau);
    float tuerce = a1.w + s * 10.0 + tau * 3.5;
    pos += vec2(cos(tuerce), sin(tuerce)) * esquina.x * r;
    vBrillo = sin(tuerce) * 0.32;
    vColor.a *= 1.0 - 0.35 * s;
  } else if (clase == 5) { // chispa: una raya de luz que va dejando su rastro
    vec2 cabeza = donde(tau);
    vec2 cola = donde(max(0.0, tau - aire.z));
    vec2 eje = cabeza - cola;
    float largo = max(length(eje), 0.001);
    eje /= largo;
    float grueso = r * (1.0 - 0.55 * p);
    vec2 punta = mix(cola, cabeza, esquina.y * 0.5 + 0.5) + eje * esquina.y * grueso;
    pos = punta + vec2(-eje.y, eje.x) * esquina.x * grueso;
    float titila = p > 0.55 ? 0.65 + 0.35 * sin(a2.y * 9.0 + tau * 16.0) : 1.0;
    vColor.a = min(1.0, alfa * 1.25 * pow(1.0 - p, 0.85)) * titila;
    vBrillo = 0.9 * (1.0 - smoothstep(0.0, 0.2, p));
  } else if (clase >= 6) { // humo, anillo y fulgor: luz que se abre
    float abre = 1.0 - pow(1.0 - p, 3.0);
    float radio = r * (clase == 6 ? 0.35 + 0.65 * abre : clase == 7 ? abre : 0.75 + 0.25 * abre);
    pos = donde(tau) + esquina * radio;
    vColor.a = alfa * (clase == 6 ? smoothstep(0.0, 0.15, p) * (1.0 - p) : clase == 7 ? 1.0 - p : (1.0 - p) * (1.0 - p) * smoothstep(0.0, 0.12, p));
    vBrillo = p;
  } else { // papel, rombo, disco y piezas del catálogo: giran y se voltean
    float giro = a1.w + a2.x * tau;
    float volteo = cos(giro * 1.25 + a2.y);
    vec2 medio = vec2(r, r * abs(a2.w));
    if (clase == 3) { if (a2.w < 0.0) medio.x *= max(0.16, abs(volteo)); }
    else { medio.y *= max(0.12, abs(volteo)); vBrillo = volteo * 0.2 + 0.32 * pow(max(volteo, 0.0), 14.0); }
    vec2 e = esquina * medio * entra;
    float c = cos(giro), s = sin(giro);
    pos = donde(tau) + vec2(e.x * c - e.y * s, e.x * s + e.y * c);
    if (clase == 3) {
      float col = mod(a2.z, celdas.x);
      vUv = (vec2(col, floor(a2.z / celdas.x)) + esquina * 0.5 + 0.5) / celdas;
    }
  }
  gl_Position = vec4(pos.x / lienzo.x * 2.0 - 1.0, 1.0 - pos.y / lienzo.y * 2.0, 0.0, 1.0);
}`;

const FRAGMENTOS = `
precision mediump float;
uniform mediump int clase; uniform sampler2D dibujos;
varying vec2 vUv; varying vec4 vColor; varying float vBrillo; varying float vAzar;
void main() {
  float a = vColor.a;
  vec3 c = vColor.rgb;
  if (clase == 3) { gl_FragColor = texture2D(dibujos, vUv) * a; return; }
  if (clase == 5) {
    float lado = 1.0 - abs(vUv.x);
    a *= lado * smoothstep(-1.0, 0.9, vUv.y);
    c = mix(c, vec3(1.0, 0.96, 0.88), vBrillo);
  } else if (clase == 6) {
    float d = length(vUv); a *= (1.0 - smoothstep(0.0, 1.0, d));
  } else if (clase == 7) {
    float d = length(vUv); float g = 0.025 + 0.05 * (1.0 - vBrillo);
    a *= smoothstep(1.0 - g, 1.0 - g * 0.5, d) * (1.0 - smoothstep(1.0 - g * 0.4, 1.0, d));
  } else if (clase == 8) {
    float d = 1.0 - min(1.0, length(vUv)); a *= d * d;
  } else {
    if (clase == 1) {
      float d = abs(vUv.x) + abs(vUv.y);
      if (d > 1.0 || d < 0.3) discard;
    } else if (clase == 2) {
      float d = length(vUv);
      if (d > 1.0 || abs(vUv.x) * 1.5 + abs(vUv.y) < 0.5) discard;
    }
    c = vBrillo >= 0.0 ? mix(c, vec3(1.0), min(vBrillo, 0.75)) : c * (1.0 + vBrillo);
  }
  gl_FragColor = vec4(c * a, a);
}`;

/** Las dos mallas: un cuadro para casi todo y una tira larga para los listones. */
const CUADRO = [-1, -1, 1, -1, -1, 1, 1, 1];
const PASOS_DE_LISTON = 26;
const TIRA = Array.from({ length: PASOS_DE_LISTON + 1 }, (_, i) => {
  const y = (i / PASOS_DE_LISTON) * 2 - 1;
  return [-1, y, 1, y];
}).flat();

export type Motor = {
  /** Estampa en `ctx` las piezas de una capa a la hora `t`, o de las dos de un solo golpe, que cuesta la mitad. */
  pinta(ctx: CanvasRenderingContext2D, capa: Capa | "todo", t: number, escena: Escena, nivel: Nivel): void;
  /** Suelta la memoria de la tarjeta gráfica. */
  suelta(): void;
  /** Con qué dibuja, para contarlo en las pruebas y en la página de muestra. */
  readonly via: "webgl" | "2d";
};

/** Qué tanto se abre un cañón a lo ancho: en un teléfono de pie, más de lo que dice su ancho, para que el papel no caiga en dos columnas. */
const campoX = (W: number, u: number) => Math.max(W / 1600, u * 0.62);
const vivos = (e: Espectaculo, capa: Capa | "todo", t: number) => {
  const vuelan = e.tramos.filter((x) => (capa === "todo" || x.capa === capa) && t >= x.t0 && t <= x.t1);
  return capa === "todo" ? [...vuelan.filter((x) => x.capa === "fondo"), ...vuelan.filter((x) => x.capa === "frente")] : vuelan;
};
const cuantas = (tramo: Tramo, nivel: Nivel) =>
  tramo.clase === "humo" || tramo.clase === "anillo" || tramo.clase === "fulgor" ? tramo.n : Math.ceil(tramo.n * NIVELES[nivel].parte);

/** Un lienzo de WebGL y cómo leerlo. En el navegador es el mismo; en el banco de pruebas, no. */
export type Taller = { gl: WebGLRenderingContext; lienzo: () => CanvasImageSource; mide: (ancho: number, alto: number) => void };

type Equipo = Taller & {
  inst: ANGLE_instanced_arrays; programa: WebGLProgram; mallas: { cuadro: WebGLBuffer; tira: WebGLBuffer };
  u: Record<string, WebGLUniformLocation | null>; a: Record<string, number>; perdido: boolean;
};

let equipo: Equipo | null | undefined;

function tallerDelNavegador(): Taller | null {
  if (typeof document === "undefined") return null;
  const lienzo = document.createElement("canvas");
  const gl = lienzo.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl) return null;
  return {
    gl, lienzo: () => lienzo,
    mide: (ancho, alto) => { if (lienzo.width !== ancho || lienzo.height !== alto) { lienzo.width = ancho; lienzo.height = alto; } },
  };
}

function prepara(taller: Taller | null): Equipo | null {
  if (!taller) return null;
  const { gl } = taller;
  const inst = gl.getExtension("ANGLE_instanced_arrays");
  const programa = gl.createProgram();
  if (!inst || !programa) return null;
  for (const [tipo, texto] of [[gl.VERTEX_SHADER, VERTICES], [gl.FRAGMENT_SHADER, FRAGMENTOS]] as const) {
    const s = gl.createShader(tipo);
    if (!s) return null;
    gl.shaderSource(s, texto);
    gl.compileShader(s);
    gl.attachShader(programa, s);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
  const malla = (puntos: number[]) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(puntos), gl.STATIC_DRAW);
    return b as WebGLBuffer;
  };
  const u = Object.fromEntries(["t", "clase", "lienzo", "campo", "u", "ancla", "aire", "alfa", "talla", "celdas", "dibujos"]
    .map((n) => [n, gl.getUniformLocation(programa, n)]));
  const a = Object.fromEntries(["esquina", "a0", "a1", "a2", "a3"].map((n) => [n, gl.getAttribLocation(programa, n)]));
  const listo: Equipo = { ...taller, inst, programa, mallas: { cuadro: malla(CUADRO), tira: malla(TIRA) }, u, a, perdido: false };
  const lienzo = gl.canvas as HTMLCanvasElement | undefined;
  lienzo?.addEventListener?.("webglcontextlost", () => { listo.perdido = true; equipo = undefined; });
  return listo;
}

/** El motor en la tarjeta gráfica, o null si este navegador no puede. */
export function motorGrafico(e: Espectaculo, catalogo?: Catalogo | null, taller?: Taller): Motor | null {
  let q: Equipo | null;
  try {
    q = taller ? prepara(taller) : (equipo ??= prepara(tallerDelNavegador()));
  } catch {
    q = null;
  }
  if (!q || q.perdido) return null;
  const { gl, inst } = q;
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, e.datos, gl.STATIC_DRAW);
  let textura: WebGLTexture | null = null;
  if (catalogo) {
    textura = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, textura);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, catalogo.imagen);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  const respaldo = motorPlano(e, catalogo);
  const listo = q;
  const lado = POR_PIEZA * 4;
  return {
    via: "webgl",
    pinta(ctx, capa, t, escena, nivel) {
      // La tarjeta puede soltar el lienzo a media fiesta (cambio de pestaña, memoria): sigue en 2D.
      if (listo.perdido) return respaldo.pinta(ctx, capa, t, escena, 2);
      const tramos = vivos(e, capa, t);
      if (!tramos.length) return;
      const { W, H, u } = escena;
      const dpr = Math.min(NIVELES[nivel].puntos, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);
      const ancho = Math.max(2, Math.round(W * dpr));
      const alto = Math.max(2, Math.round(H * dpr));
      listo.mide(ancho, alto);
      gl.viewport(0, 0, ancho, alto);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(listo.programa);
      gl.enable(gl.BLEND);
      gl.uniform1f(listo.u.t, t);
      gl.uniform2f(listo.u.lienzo, W, H);
      gl.uniform1f(listo.u.u, u);
      gl.uniform2f(listo.u.celdas, catalogo?.columnas ?? 1, catalogo?.filas ?? 1);
      gl.uniform1i(listo.u.dibujos, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textura);
      for (const tramo of tramos) {
        const luz = tramo.clase === "chispa" || tramo.clase === "fulgor" || tramo.clase === "anillo";
        // La luz se suma; el papel tapa.
        if (luz) gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const suelta = tramo.clase === "humo" || tramo.clase === "anillo" || tramo.clase === "fulgor";
        gl.uniform1i(listo.u.clase, CLASES.indexOf(tramo.clase));
        gl.uniform2f(listo.u.campo, tramo.campo ? campoX(W, u) : u, tramo.campo ? H / 900 : u);
        gl.uniform2f(listo.u.ancla, tramo.ancla ? escena.ancla?.x ?? 0 : 0, tramo.ancla ? escena.ancla?.y ?? 0 : 0);
        gl.uniform4f(listo.u.aire, tramo.g, tramo.k, tramo.cola, tramo.ondea);
        gl.uniform1f(listo.u.alfa, tramo.alfa * (escena.alfa ?? 1));
        gl.uniform1f(listo.u.talla, suelta ? 1 : NIVELES[nivel].tamano);
        const tira = tramo.clase === "liston";
        gl.bindBuffer(gl.ARRAY_BUFFER, tira ? listo.mallas.tira : listo.mallas.cuadro);
        gl.enableVertexAttribArray(listo.a.esquina);
        gl.vertexAttribPointer(listo.a.esquina, 2, gl.FLOAT, false, 0, 0);
        inst.vertexAttribDivisorANGLE(listo.a.esquina, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        for (let i = 0; i < 4; i++) {
          const donde = listo.a[`a${i}`];
          if (donde < 0) continue;
          gl.enableVertexAttribArray(donde);
          gl.vertexAttribPointer(donde, 4, gl.FLOAT, false, lado, tramo.desde * lado + i * 16);
          inst.vertexAttribDivisorANGLE(donde, 1);
        }
        inst.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP, 0, tira ? (PASOS_DE_LISTON + 1) * 2 : 4, cuantas(tramo, nivel));
      }
      ctx.drawImage(listo.lienzo(), 0, 0, W, H);
    },
    suelta() {
      gl.deleteBuffer(buffer);
      if (textura) gl.deleteTexture(textura);
    },
  };
}

/** Tope de piezas por cuadro del respaldo: lo que un teléfono modesto dibuja en 2D sin trabarse. */
const TOPE_PLANO = 700;

const rgb = (d: Float32Array, p: number, a: number) =>
  `rgba(${Math.round(d[p + 12] * 255)},${Math.round(d[p + 13] * 255)},${Math.round(d[p + 14] * 255)},${a.toFixed(3)})`;

/** El respaldo sin tarjeta gráfica: el mismo vuelo, con un tope de piezas. */
export function motorPlano(e: Espectaculo, catalogo?: Catalogo | null): Motor {
  return {
    via: "2d",
    pinta(ctx, capa, t, escena, nivel) {
      const tramos = vivos(e, capa, t);
      const pedidas = tramos.reduce((s, x) => s + cuantas(x, nivel), 0);
      const parte = Math.min(1, TOPE_PLANO / Math.max(1, pedidas));
      const talla = NIVELES[nivel].tamano * Math.min(1.5, 1 / Math.sqrt(parte));
      const { W, H, u } = escena;
      const d = e.datos;
      ctx.save();
      for (const x of tramos) {
        const suelta = x.clase === "humo" || x.clase === "anillo" || x.clase === "fulgor";
        const n = suelta ? x.n : Math.ceil(cuantas(x, nivel) * parte);
        const cx = x.campo ? campoX(W, u) : u;
        const cy = x.campo ? H / 900 : u;
        const ax = x.ancla ? escena.ancla?.x ?? 0 : 0;
        const ay = x.ancla ? escena.ancla?.y ?? 0 : 0;
        for (let j = 0; j < n; j++) {
          const p = (x.desde + j) * POR_PIEZA;
          const tau = t - d[p + 2];
          const q = tau / d[p + 3];
          if (tau < 0 || q >= 1) continue;
          const en = (s: number): [number, number] => {
            const [dx, dy] = vuelo(d[p + 4], d[p + 5], x.g, x.k, s);
            return [d[p] * W + ax + (dx + Math.sin(s * 2.1 + d[p + 9]) * x.ondea * Math.min(s, 1)) * cx, d[p + 1] * H + ay + dy * cy];
          };
          const [px, py] = en(tau);
          const r = d[p + 6] * u * (suelta ? 1 : talla);
          const alfa = x.alfa * (escena.alfa ?? 1) * (1 - Math.max(0, (q - 0.72) / 0.28));
          if (x.clase === "chispa" || x.clase === "liston") {
            const [ox, oy] = en(Math.max(0, tau - x.cola));
            ctx.strokeStyle = rgb(d, p, x.clase === "chispa" ? x.alfa * (1 - q) : alfa);
            ctx.lineWidth = Math.max(1, r * (x.clase === "chispa" ? 1.4 : 1));
            ctx.beginPath();
            ctx.moveTo(px, py);
            if (x.clase === "liston") ctx.quadraticCurveTo((px + ox) / 2 + Math.sin(tau * 5 + d[p + 9]) * r * 6, (py + oy) / 2, ox, oy - r * 4);
            else ctx.lineTo(ox, oy);
            ctx.stroke();
          } else if (suelta) {
            const abre = 1 - (1 - q) ** 3;
            if (x.clase === "anillo") {
              ctx.strokeStyle = rgb(d, p, x.alfa * (1 - q));
              ctx.lineWidth = Math.max(1, r * 0.02);
              ctx.beginPath(); ctx.arc(px, py, Math.max(0, r * abre), 0, TAU); ctx.stroke();
            } else {
              const radio = Math.max(1, r * (0.4 + 0.6 * abre));
              const g = ctx.createRadialGradient(px, py, 0, px, py, radio);
              g.addColorStop(0, rgb(d, p, x.alfa * (1 - q) * 0.8));
              g.addColorStop(1, rgb(d, p, 0));
              ctx.fillStyle = g;
              ctx.fillRect(px - radio, py - radio, radio * 2, radio * 2);
            }
          } else {
            const giro = d[p + 7] + d[p + 8] * tau;
            const volteo = Math.cos(giro * 1.25 + d[p + 9]);
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(giro);
            ctx.globalAlpha = Math.max(0, alfa);
            if (x.clase === "pieza" && catalogo && d[p + 10] >= 0) {
              if (d[p + 11] < 0) ctx.scale(Math.max(0.16, Math.abs(volteo)), 1);
              const lado = (catalogo.imagen as HTMLCanvasElement).width / catalogo.columnas;
              ctx.drawImage(catalogo.imagen, (d[p + 10] % catalogo.columnas) * lado, Math.floor(d[p + 10] / catalogo.columnas) * lado, lado, lado, -r, -r, r * 2, r * 2);
            } else {
              const h = r * Math.abs(d[p + 11]) * Math.max(0.12, Math.abs(volteo));
              ctx.fillStyle = rgb(d, p, 1);
              if (x.clase === "papel") ctx.fillRect(-r, -h, r * 2, h * 2);
              else {
                ctx.beginPath();
                ctx.moveTo(0, -h); ctx.lineTo(r, 0); ctx.lineTo(0, h); ctx.lineTo(-r, 0);
                ctx.fill();
              }
            }
            ctx.restore();
          }
        }
      }
      ctx.restore();
    },
    suelta() {},
  };
}

/** El mejor motor que este navegador puede: la tarjeta gráfica o, si no hay, el plano. */
export function creaMotor(e: Espectaculo, catalogo?: Catalogo | null): Motor {
  return motorGrafico(e, catalogo) ?? motorPlano(e, catalogo);
}
