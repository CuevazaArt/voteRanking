// Las fases de un voto, de elegir a celebrar (docs/FASES_DEL_VOTO.md).
//
// Esta lista manda en tres lugares, para que no puedan contradecirse: lo que ve
// el fan (VoteSheet, EsperaDeXaman, VotoEnCurso), las pruebas (recorrido.test.ts
// pide una por cada fase y cada falla) y los detalles que el fan puede copiar.

/** Quién tiene que hacer algo para que la fase termine. */
export type Quien = "fan" | "sitio" | "xaman" | "red" | "lector";

/** `en`: cómo se llama en los detalles que se copian, que van siempre en inglés. */
export const FASES = [
  { id: "elegir", quien: "fan", en: "choose" },
  { id: "preparar", quien: "sitio", en: "prepare" },
  { id: "aprobar", quien: "fan", en: "approve" },
  { id: "sesion", quien: "lector", en: "session" },
  { id: "edad", quien: "fan", en: "age" },
  { id: "revisar", quien: "sitio", en: "check" },
  { id: "pedir", quien: "sitio", en: "request" },
  { id: "firmar", quien: "fan", en: "sign" },
  { id: "enviar", quien: "xaman", en: "send" },
  { id: "entrar", quien: "red", en: "enter" },
  { id: "contar", quien: "lector", en: "count" },
  { id: "celebrar", quien: "sitio", en: "celebrate" },
] as const satisfies readonly { id: string; quien: Quien; en: string }[];
export type Fase = (typeof FASES)[number]["id"];

/** Lo que se le muestra al fan, en el orden del documento. `sigue`: todavía se
 * espera algo. `interrumpe`: el lector de pantalla lo dice en el momento. `vibra`:
 * milisegundos, vibra y calla (lib/tactoDelVoto.ts). `desde`: el número del estado de
 * donde se suele venir, para dibujar el viaje (0: la papeleta quieta en la página). */
export const ESTADOS = {
  cargando: { n: 1, sigue: true, interrumpe: false, vibra: [], desde: 0 },
  conectando: { n: 2, sigue: true, interrumpe: false, vibra: [12], desde: 0 },
  te_toca: { n: 3, sigue: false, interrumpe: false, vibra: [20, 60, 20], desde: 1 },
  abierto: { n: 4, sigue: true, interrumpe: false, vibra: [], desde: 3 },
  conectado: { n: 5, sigue: false, interrumpe: false, vibra: [20], desde: 2 },
  escribiendo: { n: 6, sigue: true, interrumpe: false, vibra: [20], desde: 4 },
  en_fila: { n: 7, sigue: true, interrumpe: false, vibra: [10], desde: 6 },
  tarda: { n: 8, sigue: true, interrumpe: false, vibra: [], desde: 6 },
  exito: { n: 9, sigue: false, interrumpe: false, vibra: [30, 50, 60], desde: 6 },
  cancelado: { n: 10, sigue: false, interrumpe: false, vibra: [8, 44, 8], desde: 4 },
  no_entro: { n: 11, sigue: false, interrumpe: true, vibra: [60, 80, 60], desde: 8 },
  falla: { n: 12, sigue: false, interrumpe: true, vibra: [60, 80, 60], desde: 2 },
  no_conto: { n: 13, sigue: false, interrumpe: true, vibra: [60, 80, 60], desde: 6 },
} as const satisfies Record<string, { n: number; sigue: boolean; interrumpe: boolean; vibra: readonly number[]; desde: number }>;
export type Estado = keyof typeof ESTADOS;

// ---- Después de firmar: qué se sabe del pago ----

/** Lo que contestó la red cuando Xaman le mandó el pago, y cómo va el lector. */
export type Camino = {
  /** El código de la red (`tesSUCCESS`, `terQUEUED`…), si Xaman ya lo dijo. */
  red?: string;
  /** Pasó un minuto y sigue sin saberse. */
  tarda?: boolean;
  /** El lector no avanza: no es la red la que tarda. */
  atrasado?: boolean;
};
export type Espera = "escribiendo" | "en_fila" | "tarda" | "atrasado" | "sin_internet" | "sin_fondos";

/** Con lo que XRPL contesta que a la wallet no le alcanza el XRP: no existe en esta red, o le falta
 * para el pago o para su comisión. `telINSUF_FEE_P` no: esa la pide más alta la red cuando está llena.
 * Le pasa a quien trae su cuenta de siempre y nunca pidió XRP de prueba (31 de diciembre de 2026). */
const NO_ALCANZA = new Set(["terNO_ACCOUNT", "terINSUF_FEE_B", "tecINSUFF_FEE", "tecUNFUNDED_PAYMENT", "tecUNFUNDED"]);
export const sinFondos = (red?: string): boolean => NO_ALCANZA.has(red ?? "");

/** Qué se dice mientras se espera. Nunca da el voto por perdido: eso solo lo sabe
 * el lector, cuando ya leyó hasta el último ledger del pago (lib/veredicto.ts). */
export function esperaDe(c: Camino, enLinea: boolean): Espera {
  if (!enLinea) return "sin_internet";
  if (sinFondos(c.red)) return "sin_fondos"; // explica la espera mejor que el contador
  if (c.atrasado) return "atrasado";
  if (c.red === "terQUEUED") return "en_fila";
  return c.tarda ? "tarda" : "escribiendo";
}

/** El estado, y con él el dibujo, de cada espera. */
export const ESTADO_DE_ESPERA: Record<Espera, Estado> = {
  escribiendo: "escribiendo", en_fila: "en_fila", tarda: "tarda", atrasado: "tarda", sin_internet: "falla", sin_fondos: "tarda",
};

/** Cuánto puede estar quieto el lector antes de decirlo. Lee cada 5 segundos y la
 * red cierra un ledger cada 3 o 4. */
export const QUIETUD = { ms: 30_000, veces: 5 };

/** Vigila hasta qué ledger va el lector: true si lleva rato sin avanzar o sin
 * contestar. Pide también varias preguntas seguidas, porque un celular que
 * despierta trae mucho rato y una sola pregunta. */
export function vigilarLector(ahora: () => number = Date.now): (leido?: number | null) => boolean {
  let hasta = -1;
  let desde = ahora();
  let iguales = 0;
  return (leido) => {
    if (leido != null && leido > hasta) {
      hasta = leido;
      desde = ahora();
      iguales = 0;
      return false;
    }
    iguales += 1;
    return iguales >= QUIETUD.veces && ahora() - desde >= QUIETUD.ms;
  };
}

// ---- Los detalles que el fan puede copiar ----

export type Anotacion = { fase: Fase; que: string; at: number };
/** De qué voto son los detalles. */
export type Asunto = { topic?: string; candidate?: string; txid?: string; limite?: number | null; leido?: number | null; secuencia?: number; comision?: number };

const TOPE_DE_NOTAS = 60;
let notas: Anotacion[] = [];
let asunto: Asunto = {};

/** Apunta que algo pasó en una fase. Vive solo en la memoria de esta página: no se
 * guarda ni se manda a ningún lado (docs/MEDICION.md). `que` va en inglés y sin
 * datos de la persona. */
export function anotar(fase: Fase, que: string): void {
  const ultima = notas.at(-1);
  if (ultima?.fase === fase && ultima.que === que) return;
  notas = [...notas, { fase, que, at: Date.now() }].slice(-TOPE_DE_NOTAS);
}
export function apuntarAsunto(de: Asunto): void { asunto = { ...asunto, ...de }; }

/** Empieza otro voto: lo de conectar se queda, lo del voto anterior no. */
export function otroVoto(de: Asunto): void {
  const deConectar = new Set<Fase>(["preparar", "aprobar", "sesion", "edad"]);
  notas = notas.filter((n) => deConectar.has(n.fase));
  asunto = de;
}
/** Quien use este teléfono después no debe ver nada de esto. */
export function borrarNotas(): void { notas = []; asunto = {}; }
export const notasDelVoto = (): readonly Anotacion[] => notas;

const hora = (at: number) => `${new Date(at).toISOString().slice(0, 19).replace("T", " ")} UTC`;

/** El texto que se copia. No lleva la wallet; el número del pago es público. */
export function detalles(): string {
  const { topic, candidate, txid, limite, leido, secuencia, comision } = asunto;
  return [
    "voteRanking vote details",
    ...(topic ? [`Topic: ${topic}`] : []),
    ...(candidate ? [`Candidate: ${candidate}`] : []),
    `Payment: ${txid ?? "none"}`,
    ...(secuencia !== undefined ? [`Account sequence it was signed with: ${secuencia}`] : []),
    ...(comision !== undefined ? [`Network fee: ${comision} drops`] : []),
    ...(limite != null ? [`Last ledger it can enter: ${limite}`] : []),
    ...(leido != null ? [`Ledgers read up to: ${leido}`] : []),
    "",
    ...notas.map((n) => {
      const i = FASES.findIndex((f) => f.id === n.fase);
      return `${hora(n.at)}  ${i + 1} ${FASES[i].en}: ${n.que}`;
    }),
  ].join("\n");
}
