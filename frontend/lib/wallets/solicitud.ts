// Una solicitud de firma en Xaman, de principio a fin (docs/FIRMA_EN_XAMAN.md).
// Se prueba en solicitud.test.ts con un Xaman de mentira.
//
// Tres reglas:
// 1. Ninguna espera es infinita: preparar y firmar tienen tope, y la persona
//    puede cancelar desde el primer momento.
// 2. El aviso de Xaman (un WebSocket) puede perderse mientras la pestaña
//    duerme: al volver, y cada pocos segundos, se pregunta cómo va. Si la firma la
//    pidió nuestro servidor, él contesta de memoria: Xaman le avisa cuando algo pasa, y
//    solo mira en Xaman cuando hay motivo (docs/AVISOS_DE_XAMAN.md).
// 3. Nunca hay dos solicitudes vivas del mismo pago. La que está en camino se
//    apunta en el navegador; antes de crear otra se mira qué pasó con ella: si
//    ya se firmó, ese es el pago, y si sigue abierta, se retoma o se cancela.
import { alVolver, Cancelada, conTope } from "../espera.ts";
import { NO_ENTRO, type Resultado } from "../veredicto.ts";
import { formaDelQr } from "../qrDelVoto.ts";
import { ultimoLedger } from "./limite.ts";
import { WalletProblem, type SignPrompt, type SignResult, type VoteTarget } from "./types.ts";

/** Lo que tarda como mucho cada paso, en milisegundos. */
export const TOPES = {
  /** Descargar la librería o crear la solicitud. */
  preparar: 20_000,
  /** Una pregunta corta a Xaman: cómo va, o cancélala. */
  pregunta: 8_000,
  /** Cada cuánto se pregunta mientras la página se ve. */
  cada: 5_000,
  /** Lo que una creación sin respuesta impide crear otra. Después se deja pasar, para
   * no atrapar a nadie; si aquella llega al fin, se cancela igual. */
  abandono: 60_000,
  /** Ya firmada: cada cuánto, y cuántas veces, se pregunta qué contestó la red. */
  red: 2_000,
  vecesRed: 8,
  /** Al retomar, cada cuánto y cuántas veces más se pregunta antes de enseñar otra vez la solicitud. */
  retomar: 1_500,
  vecesRetomar: 3,
  /** Lo que se espera de más cuando la solicitud ya venció. */
  gracia: 30_000,
};
/** Lo que vive una solicitud en Xaman, en minutos. Sin esto dura un día. */
export const MINUTOS_DE_VIDA = 10;

type Creada = {
  uuid?: string; pushed?: boolean; next?: { always?: string }; refs?: { qr_png?: string };
  /** El número que abre la sesión, si al firmarla también se entra (servidor.ts). */
  entrada?: string;
  /** Solo lo manda nuestro servidor: la forma del QR hacia la web que lleva el voto (docs/QR_DEL_VOTO.md). */
  vote_qr?: string;
  /** La única cuenta que puede firmarla, si nuestro servidor la pidió así. */
  only?: string;
} | null;
type Detalle = {
  meta?: { signed?: boolean; resolved?: boolean; cancelled?: boolean; expired?: boolean; app_opened?: boolean };
  response?: { txid?: string | null; hex?: string | null; dispatched_result?: string | null; dispatched_to?: string | null };
} | null;
/** Las partes de `xumm-sdk` que se usan. */
export type Payloads = {
  create(cuerpo: unknown, conErrores?: boolean): Promise<unknown>;
  get(uuid: string): Promise<unknown>;
  /** Lo mismo, cuando hay motivo para no fiarse de la memoria de nuestro servidor: algo se
   * movió, la persona acaba de volver, o de la respuesta depende pedir otro pago. Preguntando
   * directo a Xaman no hace falta. */
  getNow?(uuid: string): Promise<unknown>;
  cancel(uuid: string): Promise<unknown>;
  subscribe(uuid: string, aviso: (e: { data: Record<string, unknown> }) => unknown): Promise<{ resolve(v?: unknown): void }>;
};

export type Estado =
  /** `red`: lo que contestó la red al recibir el pago, si Xaman ya lo sabe.
   * `servidor`: a cuál se lo mandó. */
  | { estado: "firmada"; txid?: string; hex?: string; red?: string; servidor?: string }
  /** Rechazada, cancelada o vencida: ya nadie la puede firmar. `vencida`: se le acabó el tiempo sin que nadie la rechazara. */
  | { estado: "cerrada"; vencida?: true }
  /** `vista`: la persona la abrió en su Xaman. */
  | { estado: "abierta"; vista?: true }
  /** Xaman no contestó, y por qué si se sabe: va en los detalles que la persona puede copiar. */
  | { estado: "no_se_sabe"; porque?: string };

/** Solo el nombre del servidor: el resto de una dirección propia puede llevar una clave. */
function nombreDelServidor(direccion: string | null | undefined): string | undefined {
  try {
    return direccion ? new URL(direccion).hostname || undefined : undefined;
  } catch {
    return undefined;
  }
}

export function leerEstado(d: Detalle): Estado {
  if (!d?.meta) return { estado: "no_se_sabe" };
  if (d.meta.signed) {
    const red = d.response?.dispatched_result;
    const servidor = nombreDelServidor(d.response?.dispatched_to);
    return {
      estado: "firmada", txid: d.response?.txid ?? undefined, hex: d.response?.hex ?? undefined,
      ...(red ? { red } : {}), ...(red && servidor ? { servidor } : {}),
    };
  }
  if (d.meta.cancelled || d.meta.resolved) return { estado: "cerrada" };
  if (d.meta.expired) return { estado: "cerrada", vencida: true };
  return { estado: "abierta", ...(d.meta.app_opened ? { vista: true } : {}) };
}

const nadie = () => new Error("sin respuesta");

export async function mirar(p: Payloads, uuid: string, ya = false): Promise<Estado> {
  try {
    return leerEstado((await conTope(ya && p.getNow ? p.getNow(uuid) : p.get(uuid), TOPES.pregunta, nadie)) as Detalle);
  } catch (err) {
    const codigo = (err as { code?: unknown } | null)?.code;
    return { estado: "no_se_sabe", ...(typeof codigo === "string" ? { porque: codigo } : {}) };
  }
}

/** Cancela la solicitud y dice cómo quedó. Xaman no cancela la que la persona ya
 * tiene abierta en su teléfono: esa sigue abierta. */
export async function anular(p: Payloads, uuid: string): Promise<Estado> {
  try {
    const r = (await conTope(p.cancel(uuid), TOPES.pregunta, nadie)) as { result?: { cancelled?: boolean } } | null;
    if (r?.result?.cancelled) return { estado: "cerrada" };
  } catch {
    // Se mira igual: pudo llegar, o estar ya firmada.
  }
  return mirar(p, uuid, true);
}

// ---- El apunte de la solicitud en camino ----

/** Un pago a la vez de cada clase. */
export type Ranura = "voto" | "apoyo";
export type EnCamino = {
  uuid: string;
  cuenta: string;
  /** La transacción pedida, para saber si es la misma. */
  tx: string;
  aviso: SignPrompt;
  /** Cuándo se creó, en milisegundos. */
  desde: number;
  /** De qué voto es, para retomarlo si la página se recarga. */
  voto?: VoteTarget;
  /** Cuánto se paga, en la unidad mínima. */
  monto: number;
  /** El voto que además abre la cuenta: el número con que se pregunta por él. */
  entrada?: string;
};
/** De quién es el voto de quien todavía no ha entrado: se sabe hasta que lo firma. */
export const POR_ENTRAR = "?";

const clave = (r: Ranura) => `vr-solicitud:${r}`;
const memoria = new Map<Ranura, EnCamino>(); // si el navegador no deja guardar

export function enCamino(r: Ranura): EnCamino | null {
  try {
    const e = JSON.parse(localStorage.getItem(clave(r)) ?? "null") as EnCamino | null;
    return e && typeof e.uuid === "string" && typeof e.tx === "string" && typeof e.desde === "number" ? e : null;
  } catch {
    return memoria.get(r) ?? null;
  }
}

function apuntar(r: Ranura, e: EnCamino): void {
  memoria.set(r, e);
  try {
    localStorage.setItem(clave(r), JSON.stringify(e));
  } catch {
    // Queda en la memoria de la página.
  }
}

export function olvidar(r: Ranura): void {
  memoria.delete(r);
  try {
    localStorage.removeItem(clave(r));
  } catch {
    // No había dónde.
  }
}

/** Cuánto importa un apunte. Pasada una hora el lector ya contó lo que se firmó, y
 * un voto de otro día no debe pasar por el de hoy. */
const VIGENCIA = 60 * 60_000;
export const sigueViva = (e: EnCamino) => Date.now() < vence(e);
const vence = (e: EnCamino) => e.desde + MINUTOS_DE_VIDA * 60_000 + TOPES.gracia;

// ---- Lo que no debe quedar en un teléfono compartido ----

const RANURAS: readonly Ranura[] = ["voto", "apoyo"];
const esAnonima = (e: EnCamino) => e.cuenta === "";
/** El mismo apunte sin decir de quién es ni por quién vota. Queda solo el número de
 * la solicitud y el monto, lo justo para no pedir dos pagos si todavía se puede firmar. */
const anonima = (e: EnCamino): EnCamino =>
  ({ uuid: e.uuid, cuenta: "", tx: "", aviso: { link: "", pushed: false }, desde: e.desde, monto: e.monto });

/** Quita los apuntes que no son de `cuenta` (null: de nadie, al salir). Los que ya no
 * se pueden firmar se borran; los demás quedan sin datos y se devuelven. */
export function soltarApuntes(cuenta: string | null): { ranura: Ranura; uuid: string }[] {
  return RANURAS.flatMap((ranura) => {
    const e = enCamino(ranura);
    // La de quien está por entrar sigue siendo de este navegador, salvo al salir.
    if (!e || e.cuenta === cuenta || (cuenta !== null && e.cuenta === POR_ENTRAR)) return [];
    if (!sigueViva(e)) {
      olvidar(ranura);
      return [];
    }
    apuntar(ranura, anonima(e));
    return [{ ranura, uuid: e.uuid }];
  });
}

/** Ya se sabe qué wallet firmó el voto de quien estaba por entrar: desde aquí es suyo. */
export function ponerDueno(uuid: string, cuenta: string): void {
  const e = enCamino("voto");
  if (e?.uuid === uuid && e.cuenta === POR_ENTRAR) apuntar("voto", { ...e, cuenta });
}

const olvidarEsta = (ranura: Ranura, uuid: string) => { if (enCamino(ranura)?.uuid === uuid) olvidar(ranura); };

/** Cancela en Xaman lo que quedó suelto al salir. Lo cancelado se borra; lo firmado, o
 * lo que sigue abierto en el teléfono, conserva su apunte sin datos hasta que venza. */
export async function cancelarSueltas(p: Payloads, sueltas: { ranura: Ranura; uuid: string }[]): Promise<void> {
  await Promise.all(sueltas.map(async ({ ranura, uuid }) => {
    if ((await anular(p, uuid)).estado === "cerrada") olvidarEsta(ranura, uuid);
  }));
}

/** Al cargar el sitio: borra lo vencido que no necesita preguntar nada, y devuelve lo
 * vencido que pudo firmarse sin que esta página lo viera. */
export function vencidasPorRevisar(cuenta: string | null): { ranura: Ranura; uuid: string }[] {
  return RANURAS.flatMap((ranura) => {
    const e = enCamino(ranura);
    if (!e || sigueViva(e)) return [];
    if (e.cuenta === cuenta && Date.now() - e.desde < VIGENCIA) return [{ ranura, uuid: e.uuid }];
    olvidar(ranura);
    return [];
  });
}

/** Borra una vencida cuando ya se sabe qué fue de ella. Si se firmó, espera a que el
 * lector la cuente o a que ya no pueda entrar (`resuelto`); un apoyo no pasa por el
 * lector y espera su hora. */
export async function revisarVencidas(
  p: Payloads, vencidas: { ranura: Ranura; uuid: string }[], resuelto: (txid: string, limite: number | null) => Promise<boolean>,
): Promise<void> {
  await Promise.all(vencidas.map(async ({ ranura, uuid }) => {
    const como = await mirar(p, uuid, true);
    const lista = como.estado === "cerrada"
      || (como.estado === "firmada" && ranura === "voto" && Boolean(como.txid) && await resuelto(como.txid!, ultimoLedger(como.hex)).catch(() => false));
    if (lista) olvidarEsta(ranura, uuid);
  }));
}

// ---- Pedir y esperar ----

export type Pedido = {
  tx: Record<string, unknown>;
  red: string;
  cuenta: string;
  /** false: firma sin enviar. */
  enviar?: boolean;
  /** Los pagos llevan ranura; lo que no paga nada (entrar al foro), no. */
  ranura?: Ranura;
  voto?: VoteTarget;
  monto?: number;
  /** Adónde vuelve la persona al terminar en Xaman (regreso.ts). */
  regreso?: { app: string; web: string };
};
export type Opciones = {
  alPedir?: (aviso: SignPrompt) => void;
  /** La persona la abrió en su Xaman. Se avisa una vez. */
  alAbrir?: () => void;
  /** Qué contestó la red al recibir el pago firmado, y qué servidor. Se avisa una vez, si se llega a saber. */
  alEnviar?: (codigo: string, servidor?: string) => void;
  corte?: AbortSignal;
  /** Otra forma de saber que el pago entró: el lector ya lo ve. */
  visto?: () => Promise<string | null>;
  /** En qué terminó un pago firmado antes, si ya se sabe (`SignExtras.settled`). */
  resuelto?: (txid: string, limite: number | null) => Promise<Resultado | null>;
  /** Solo sigue con la que está en camino: no crea otra. */
  soloRetomar?: boolean;
  /** Xaman no dijo cómo va la que está en camino, y por qué. */
  alNoSaber?: (porque: string) => void;
};
export type Firmada = SignResult;

// Una creación que se dejó de esperar. Hasta saber en qué quedó no se crea otra.
let abandonada: Promise<unknown> | null = null;

function limpiarCuandoLlegue(p: Payloads, creando: Promise<unknown>, apunte: (c: Creada) => EnCamino | null, ranura?: Ranura): void {
  const limpieza = creando.then(async (c) => {
    const e = apunte(c as Creada);
    if (!e) return;
    // Pudo salir el aviso al teléfono: si no se deja cancelar, queda apuntada.
    const libre = ranura && !enCamino(ranura) ? ranura : undefined;
    if (libre) apuntar(libre, e);
    if ((await anular(p, e.uuid)).estado === "cerrada" && libre && enCamino(libre)?.uuid === e.uuid) olvidar(libre);
  }).catch(() => {}).finally(soltar);
  const reloj = setTimeout(soltar, TOPES.abandono);
  function soltar() {
    clearTimeout(reloj);
    if (abandonada === limpieza) abandonada = null;
  }
  abandonada = limpieza;
}

/** Ya firmada: Xaman manda el pago y tarda un momento en saber qué contestó la red.
 * Nadie espera por esto: si no se sabe, la hoja sigue con lo que diga el lector. */
async function preguntarPorLaRed(
  p: Payloads, uuid: string, sabido: { red?: string; servidor?: string }, alEnviar: NonNullable<Opciones["alEnviar"]>,
): Promise<void> {
  let { red, servidor } = sabido;
  for (let i = 0; !red && i < TOPES.vecesRed; i++) {
    await new Promise((listo) => setTimeout(listo, TOPES.red));
    const como = await mirar(p, uuid);
    if (como.estado === "firmada") ({ red, servidor } = como);
  }
  if (red) alEnviar(red, servidor);
}

const tarda = () => new WalletProblem("tarda");

/** Lo que se firma, sin la página desde la que se pidió: el mismo voto pedido desde otra
 * página, o en otro idioma, es el mismo voto y no uno anterior. */
function loQueFirma(tx: string): string {
  try {
    return JSON.stringify({ ...(JSON.parse(tx) as object), back: undefined });
  } catch {
    return tx;
  }
}

/** Pide una firma y espera a que la persona firme, rechace o cancele. */
export async function pedirFirma(p: Payloads, que: Pedido, { alPedir, alAbrir, alEnviar, corte, visto, resuelto, soloRetomar, alNoSaber }: Opciones = {}): Promise<Firmada> {
  const tx = JSON.stringify(que.tx);
  const { ranura } = que;
  try {
    if (abandonada) await conTope(abandonada, TOPES.preparar, tarda, corte);
    const previa = ranura ? enCamino(ranura) : null;
    // La de quien entraba votando cuenta también si ya se sabe quién la firmó pero su sesión no
    // se abrió aquí. No se da por el voto de quien pide ahora, que puede ser otra persona: es
    // un voto anterior, y se espera a saber de él.
    const cuentaTodavia = previa
      && (esAnonima(previa) || previa.cuenta === POR_ENTRAR || (que.cuenta === POR_ENTRAR && previa.entrada) ? sigueViva(previa)
        : previa.cuenta === que.cuenta && Date.now() - previa.desde < VIGENCIA);
    if (ranura && cuentaTodavia) {
      const igual = loQueFirma(previa.tx) === loQueFirma(tx) && (que.cuenta !== POR_ENTRAR || previa.cuenta === POR_ENTRAR);
      const preguntar = async () => {
        const e = await conTope(mirar(p, previa.uuid, true), TOPES.preparar, tarda, corte);
        if (e.estado === "no_se_sabe") alNoSaber?.(e.porque ?? "no answer");
        return e;
      };
      const alLector = () => (igual && visto ? conTope(visto().catch(() => null), TOPES.pregunta, nadie, corte).catch((err) => {
        if (err instanceof Cancelada) throw err;
        return null;
      }) : Promise.resolve(null));
      let como = await preguntar();
      // Se volvió de Xaman a una página recién abierta: que Xaman no conteste una vez no es
      // una falla del voto. Se le pregunta al lector, que ya puede contarlo, y otra vez a Xaman.
      for (let i = 0; soloRetomar && como.estado === "no_se_sabe" && !esAnonima(previa); i++) {
        const txid = await alLector();
        if (txid) return { signed: true, txid };
        if (i >= TOPES.vecesRetomar) break;
        await conTope(new Promise((listo) => setTimeout(listo, TOPES.retomar)), TOPES.preparar, tarda, corte);
        como = await preguntar();
      }
      const ya = (e: Extract<Estado, { estado: "firmada" }>): Firmada =>
        ({ signed: true, txid: e.txid, hex: e.hex, ...(igual ? {} : { before: { target: previa.voto, amount: previa.monto } }) });
      if (como.estado === "firmada") {
        // Firmada antes. Solo se pide otra si aquella ya no puede entrar en la
        // cadena, o si ya se contó y esta es para otro tema: nunca se paga dos veces.
        const fin = !soloRetomar && como.txid && resuelto
          ? await conTope(resuelto(como.txid, ultimoLedger(como.hex)), TOPES.pregunta, nadie, corte).catch((err) => {
            if (err instanceof Cancelada) throw err;
            return null;
          }) : null;
        const otroTema = previa.voto && que.voto
          && (previa.voto.galaxy !== que.voto.galaxy || previa.voto.topic !== que.voto.topic);
        if (fin !== NO_ENTRO && !(fin && otroTema)) {
          if (alEnviar) void preguntarPorLaRed(p, previa.uuid, como, alEnviar);
          return ya(como);
        }
      }
      if (como.estado === "abierta" && igual) {
        alPedir?.(previa.aviso);
        return await esperar(p, previa, ranura, { alAbrir, alEnviar, corte, visto });
      }
      if (como.estado === "abierta") {
        const quedo = await anular(p, previa.uuid);
        if (quedo.estado === "firmada") return ya(quedo);
        if (quedo.estado !== "cerrada") throw new WalletProblem("sigue_abierta");
      }
      // Sin datos y sin respuesta, la solicitud era de otra persona: no bloquea a esta.
      if (como.estado === "no_se_sabe" && !esAnonima(previa) && Date.now() < vence(previa)) {
        // Al retomar no se pide nada nuevo: se sigue esperando esa misma, sin dar un error.
        if (soloRetomar && igual) {
          alPedir?.(previa.aviso);
          return await esperar(p, previa, ranura, { alAbrir, alEnviar, corte, visto });
        }
        const txid = await alLector();
        if (txid) return { signed: true, txid };
        throw new WalletProblem("sin_revisar");
      }
      olvidar(ranura);
    }
    if (soloRetomar) return previa ? { signed: false } : { signed: false, nothing: true };

    const apunte = (c: Creada): EnCamino | null => (c?.uuid && c.next?.always ? {
      uuid: c.uuid, cuenta: que.cuenta, tx, desde: Date.now(), voto: que.voto, monto: que.monto ?? 0,
      aviso: { link: c.next.always, qr: c.refs?.qr_png, pushed: Boolean(c.pushed), ...(formaDelQr(c.vote_qr) ? { qrDelVoto: formaDelQr(c.vote_qr)! } : {}),
        ...(c.only ? { solo: c.only } : {}) },
      ...(c.entrada ? { entrada: c.entrada } : {}),
    } : null);
    const creando = p.create({
      txjson: que.tx,
      options: { force_network: que.red, expire: MINUTOS_DE_VIDA, ...(que.enviar === false ? { submit: false } : {}),
        ...(que.regreso ? { return_url: que.regreso } : {}) },
    }, true);
    let creada: Creada;
    let llego = false;
    creando.then(() => { llego = true; }, () => { llego = true; });
    try {
      creada = (await conTope(creando, TOPES.preparar, tarda, corte)) as Creada;
    } catch (err) {
      if (!llego) limpiarCuandoLlegue(p, creando, apunte, ranura);
      throw err;
    }
    const nueva = apunte(creada);
    if (!nueva) throw new WalletProblem("sin_solicitud");
    if (ranura) apuntar(ranura, nueva);
    alPedir?.(nueva.aviso);
    return await esperar(p, nueva, ranura, { alAbrir, alEnviar, corte, visto });
  } catch (err) {
    if (err instanceof Cancelada) return { signed: false };
    throw err;
  }
}

function esperar(p: Payloads, e: EnCamino, ranura: Ranura | undefined, { alAbrir, alEnviar, corte, visto }: Opciones): Promise<Firmada> {
  return new Promise<Firmada>((resolve, reject) => {
    let fin = false;
    let mirando = false;
    let pendiente = false;
    let vista = false;
    let canal: { resolve(v?: unknown): void } | null = null;
    const cerrar = (hacer: () => void) => {
      if (fin) return;
      fin = true;
      dejarDeMirar();
      clearTimeout(reloj);
      corte?.removeEventListener("abort", cancelar);
      canal?.resolve({}); // cierra el WebSocket
      hacer();
    };
    const terminar = (r: Firmada) => cerrar(() => {
      // Solo la suya: mientras tanto pudo empezar otra, aquí o en otra pestaña.
      if (ranura && !r.signed && !r.open) olvidarEsta(ranura, e.uuid);
      resolve(r);
    });
    /** true si ya se sabe en qué terminó. */
    const segun = (s: Estado) => {
      if (s.estado === "firmada") {
        if (!fin && alEnviar) void preguntarPorLaRed(p, e.uuid, s, alEnviar);
        terminar({ signed: true, txid: s.txid, hex: s.hex });
      }
      else if (s.estado === "cerrada") terminar({ signed: false, ...(s.vencida && !corte?.aborted ? { expired: true } : {}) });
      else {
        if (s.estado === "abierta" && s.vista) alVista();
        return false;
      }
      return true;
    };
    const alVista = () => {
      if (vista || fin) return;
      vista = true;
      alAbrir?.();
    };
    /** Con `ya`, algo se movió y conviene mirar en Xaman; sin él, es la vuelta de siempre. */
    const revisar = async (ya: boolean) => {
      if (fin) return;
      if (mirando) {
        pendiente ||= ya; // se movió a media pregunta: esa respuesta pudo salir antes
        return;
      }
      mirando = true;
      try {
        if (segun(await mirar(p, e.uuid, ya)) || fin) return;
        const txid = await visto?.().catch(() => null);
        if (txid) terminar({ signed: true, txid });
      } finally {
        mirando = false;
        if (pendiente) {
          pendiente = false;
          void revisar(true);
        }
      }
    };
    const cancelar = () => {
      void anular(p, e.uuid).then((s) => { if (!segun(s)) terminar({ signed: false, open: true }); });
    };
    const dejarDeMirar = alVolver((volvio) => void revisar(volvio), TOPES.cada);
    const reloj = setTimeout(() => {
      void mirar(p, e.uuid, true).then((s) => { if (!segun(s)) cerrar(() => reject(new WalletProblem("tarda_firma"))); });
    }, Math.max(0, vence(e) - Date.now()));
    if (corte?.aborted) cancelar();
    else corte?.addEventListener("abort", cancelar, { once: true });

    // El aviso inmediato, cuando la pestaña está despierta.
    p.subscribe(e.uuid, ({ data }) => {
      if (data.signed === true) {
        void mirar(p, e.uuid, true).then((s) => segun(s.estado === "firmada" ? s
          : { estado: "firmada", txid: typeof data.txid === "string" ? data.txid : undefined }));
      } else if (data.signed === false) segun({ estado: "cerrada" });
      else if (data.opened) alVista(); // solo cambia lo que dice la hoja: no hace falta preguntar
      else if (data.expired || data.moved) void revisar(true);
      return undefined;
    }).then((c) => { if (fin) c.resolve({}); else canal = c; }, () => {});
  });
}
