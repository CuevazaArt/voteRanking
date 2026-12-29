// Cómo se acomodan las gráficas al ancho que les toca. En una pantalla angosta los
// nombres mandan: van enteros, en los renglones que pidan, y la gráfica crece hacia
// abajo en vez de cortarlos.
// Son cuentas puras, sin navegador ni ECharts: se prueban en graficas.test.ts.

/** Hasta este ancho, en pixeles, una gráfica se acomoda como en el celular. */
export const ANGOSTA = 520;
export const esAngosta = (ancho: number) => ancho <= ANGOSTA;

/** El tamaño de letra más chico que se usa en el celular, y el de los nombres. */
export const LETRA = { chica: 13, nombre: 14, titulo: 15 } as const;

const DOBLE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]|\p{Extended_Pictographic}/u;
const FINA = /[ iljtfrI.,:;!|'’‘()[\]]/;
const GRUESA = /[mwMWÆŒ@%“”«»—…]/;

/** Cuánto mide un texto, en pixeles. Es una cuenta un poco sobrada: mejor que sobre a que se corte. */
export function anchoDeTexto(texto: string, letra: number): number {
  let em = 0;
  for (const c of texto) em += DOBLE.test(c) ? 1 : FINA.test(c) ? 0.36 : GRUESA.test(c) ? 0.92 : /\p{Lu}/u.test(c) ? 0.72 : 0.59;
  return em * letra;
}

/** Signos que no pueden empezar un renglón. */
const CIERRA = /[?!.,;:)”»？！。、」）…ー]/;

/**
 * Un nombre en los renglones que pida para caber en `ancho`, sin perder una letra.
 * Corta en los espacios, después de un guion o antes de un paréntesis; el japonés, que
 * no usa espacios, donde se llena el renglón, y una palabra más ancha que el renglón,
 * con guion.
 */
export function enRenglones(texto: string, ancho: number, letra: number): string[] {
  const cabe = (s: string) => anchoDeTexto(s, letra) <= ancho;
  const salida: string[] = [];
  let actual = "";
  const cierra = () => { if (actual) salida.push(actual); actual = ""; };
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    for (const [i, trozo] of palabra.split(/(?<=[-/])|(?=\()/).entries()) {
      const junta = `${actual}${actual && i === 0 ? " " : ""}${trozo}`;
      if (cabe(junta)) { actual = junta; continue; }
      cierra();
      if (cabe(trozo)) { actual = trozo; continue; }
      for (const c of trozo) {
        const doble = DOBLE.test(c) || DOBLE.test(actual.slice(-1));
        if (actual && !CIERRA.test(c) && !cabe(doble ? actual + c : `${actual}${c}-`)) {
          if (!doble) actual += "-";
          cierra();
        }
        actual += c;
      }
    }
  }
  cierra();
  return salida;
}

// ---- Leyenda ----

const FICHA = { cuadro: 18, hueco: 5, entre: 14, letra: 18 };
/** Con más filas que estas, la leyenda se hojea; cada hoja enseña filas enteras. */
const FILAS_A_LA_VISTA = 6;
const FILAS_POR_HOJA = 4;

/** Las filas de una leyenda con esos nombres: de cada una, cuántos renglones de letra tiene. */
export function filasDeLeyenda(nombres: string[], ancho: number): number[] {
  const filas: number[] = [];
  let usado = 0;
  for (const nombre of nombres) {
    const renglones = nombre.split("\n");
    const mide = FICHA.cuadro + FICHA.hueco + Math.max(...renglones.map((r) => anchoDeTexto(r, LETRA.nombre)));
    if (!filas.length || usado + FICHA.entre + mide > ancho) { filas.push(renglones.length); usado = mide; }
    else { filas[filas.length - 1] = Math.max(filas[filas.length - 1], renglones.length); usado += FICHA.entre + mide; }
  }
  return filas;
}

/** La leyenda del celular: todos los nombres enteros, abajo, en los renglones que hagan falta. */
export function leyendaAngosta(nombres: string[], ancho: number, color: string) {
  const util = ancho - 16;
  // Un nombre más ancho que la pantalla sigue en otro renglón.
  const parte = (nombre: string) => enRenglones(nombre, util - FICHA.cuadro - FICHA.hueco, LETRA.nombre).join("\n");
  const base = {
    bottom: 0, left: 4, itemWidth: FICHA.cuadro, itemHeight: 12, itemGap: FICHA.entre, formatter: parte,
    textStyle: { color, fontSize: LETRA.nombre, lineHeight: FICHA.letra },
  };
  const filas = filasDeLeyenda(nombres.map(parte), util);
  if (filas.length <= FILAS_A_LA_VISTA) {
    return { alto: filas.reduce((n, r) => n + r * FICHA.letra + FICHA.entre, 0) - FICHA.entre + 10, leyenda: { ...base, width: util } };
  }
  const alto = FILAS_POR_HOJA * (FICHA.letra + FICHA.entre);
  return {
    alto: alto + 34,
    leyenda: { ...base, type: "scroll", orient: "vertical", height: alto + 24, pageIconSize: 16, pageTextStyle: { color, fontSize: LETRA.nombre } },
  };
}

// ---- Barras ----

/**
 * Barras acostadas con el nombre encima de la suya, en vez de a un lado: la barra usa
 * todo el ancho y el nombre cabe entero, en los renglones que pida.
 */
export function barrasConNombreArriba(nombres: string[], ancho: number) {
  // Antes de partir un nombre se prueba con la letra un punto más chica.
  const parte = (letra: number) => nombres.map((n) => enRenglones(n, ancho - 16, letra));
  const letra = parte(LETRA.titulo).some((r) => r.length > 1) ? LETRA.nombre : LETRA.titulo;
  const partidos = parte(letra);
  const renglon = 20;
  const barra = 22;
  const arriba = Math.max(1, ...partidos.map((r) => r.length)) * renglon;
  return {
    barra,
    /** El alto de cada fila: el nombre y su aire de un lado de la barra, y lo mismo del otro. */
    fila: barra + 2 * arriba + 8,
    datos: partidos.map((r) => r.join("\n")),
    letrero: {
      inside: true, margin: 0, fontSize: letra, lineHeight: renglon, align: "left", verticalAlign: "bottom",
      padding: [0, 0, barra / 2 + 3, 0], interval: 0,
    },
  };
}

// ---- Radar ----

export type LetreroDeRadar = {
  texto: string; align: "left" | "center" | "right"; verticalAlign: "top" | "bottom"; padding: [number, number, number, number];
};

/**
 * El radar del celular: usa todo el ancho. Los nombres no van a los lados, donde no
 * caben, sino arriba o abajo de su punta, creciendo hacia el centro, y se separan lo
 * justo para no pisar el borde del dibujo.
 */
export function radarAngosto(ejes: string[], ancho: number) {
  const n = ejes.length;
  // Con un número par de ejes, un lado plano arriba; con uno impar, una punta.
  const inicio = n % 2 ? 90 : 90 + 180 / n;
  const puntas = ejes.map((_, i) => {
    const a = ((inicio + (360 / n) * i) * Math.PI) / 180;
    return { x: Math.cos(a), y: Math.sin(a) };
  });
  const masAncha = Math.max(...puntas.map((p) => Math.abs(p.x)));
  // Con un lado plano, los porcentajes van por fuera de la primera punta: se les deja lugar.
  const orilla = n % 2 ? 12 : 34;
  const radio = Math.floor(Math.min((ancho / 2 - orilla) / masAncha, 205));
  const renglon = 18;
  // Lo que ocupa, del centro hacia un lado, el nombre de la punta de arriba.
  const cima = n % 2 ? Math.min(ancho * 0.6, anchoDeTexto(ejes[0], LETRA.nombre)) / 2 + 10 : 0;
  const letreros: LetreroDeRadar[] = ejes.map((eje, i) => {
    const p = puntas[i];
    const alCentro = Math.abs(p.x) < 0.01;
    const arriba = p.y > -0.01;
    // La punta vecina, siguiendo el borde hacia donde crece el letrero.
    const vecina = [puntas[(i + 1) % n], puntas[(i + n - 1) % n]]
      .sort((a, b) => (arriba ? b.y - a.y : a.y - b.y))[0];
    const sube = alCentro ? 0 : Math.max(0, (arriba ? vecina.y - p.y : p.y - vecina.y) * radio);
    const corre = (Math.abs(p.x) - Math.abs(vecina.x) * Math.sign(vecina.x * p.x || 1)) * radio;
    const plano = sube < 1;
    const renglones = enRenglones(eje, alCentro ? ancho * 0.6 : plano ? Math.max(90, Math.abs(p.x) * radio - 8) : Math.min(118, Math.abs(p.x) * radio - cima), LETRA.nombre);
    const mide = Math.max(...renglones.map((r) => anchoDeTexto(r, LETRA.nombre)));
    const aire = 8 + (plano ? 0 : Math.min(1, mide / corre) * sube);
    return {
      texto: renglones.join("\n"),
      align: alCentro ? "center" : p.x < 0 ? "left" : "right",
      verticalAlign: arriba ? "bottom" : "top",
      padding: arriba ? [0, 0, Math.round(aire), 0] : [Math.round(aire), 0, 0, 0],
    };
  });
  // Lo que sobresale arriba y abajo del centro, con su letrero.
  const sobresale = (arriba: boolean) => Math.max(...puntas.map((p, i) => {
    const l = letreros[i];
    if ((l.verticalAlign === "bottom") !== arriba) return Math.max(0, (arriba ? p.y : -p.y) * radio);
    return (arriba ? p.y : -p.y) * radio + l.padding[arriba ? 2 : 0] + l.texto.split("\n").length * renglon;
  }));
  const [alto, bajo] = [sobresale(true) + 6, sobresale(false) + 6].map(Math.ceil);
  return { inicio, radio, renglon, letreros, centro: alto, alto: alto + bajo };
}

/** Hasta dónde llega una escala de porcentajes: el siguiente múltiplo de 20 que cubre lo más alto. */
export function topeDePorcentaje(valores: number[]): number {
  return Math.min(100, Math.max(40, Math.ceil(Math.max(0, ...valores) / 20) * 20));
}
