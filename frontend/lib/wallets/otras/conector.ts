// Votar con una wallet que firma en la misma página (docs/OTHER_WALLETS.md). Sirve para
// cualquiera: lo propio de cada una está en su `Firmante` (tipos.ts).
//
// El pago lo arma el servidor entero, la wallet solo lo firma, y el servidor comprueba que es
// exactamente el mismo antes de mandarlo (signed_votes.py). Aquí no se arma ni se manda nada.
import { Cancelada, conTope } from "../../espera.ts";
import type { Member, XrplMemo } from "../../forum.ts";
import { signInTransaction } from "../../forum.ts";
import { ForumProblem, forumApi } from "../../forumApi.ts";
import type { TextosDeWallets } from "../../i18n/wallets/es.ts";
import type { Familia } from "../../lenguaje.ts";
import { otraRecordada, recordarOtra } from "../cualWallet.ts";
import { WalletProblem, type Rechazada, type SignResult, type WalletConnector } from "../types.ts";
import { NoFirmo, type Firmante, type Motivo, type Transaccion } from "./tipos.ts";

/** Los topes. `cuenta` es largo porque ahí mismo se puede crear la wallet y apuntar su clave.
 * `firma`: menos que el plazo del pago (100 ledgers, unos 6 minutos). */
export const TOPES = { cuenta: 600_000, conectar: 170_000, firma: 300_000, reintento: 2_000, reintentos: 15 };

type Codigo = keyof TextosDeWallets["errores"];
/** Lo que se arregla con algo que le toca hacer a la persona. */
const PIDE_ALGO = new Set<Codigo>(["bloqueada", "otra_red", "espera", "no_ve_cuenta", "sin_ventana", "sin_aparato", "app_cerrada"]);

/** Lo que falló con otra wallet. Trae ya la frase para la persona, en su idioma. */
export class ProblemaDeOtraWallet extends Error {
  readonly origen = "otra";
  code: Codigo;
  familia: Familia;
  /** Lo que habría contestado la red, para que la hoja del voto ofrezca la guía si falta XRP de prueba. */
  red?: string;
  /** Al conectar: la cuenta que no sirvió. */
  rechazada?: Rechazada;
  constructor(code: Codigo, frase: string) {
    super(frase);
    this.code = code;
    if (code === "no_test_xrp") this.red = "terNO_ACCOUNT";
    this.familia = code === "falla" || code === "sin_mandar" ? "error" : PIDE_ALGO.has(code) ? "toca" : "fallo";
  }
}

/** Lo que la persona está haciendo en su wallet, para que la ventana lo diga. `abrir`: antes tiene
 * que tocar un botón nuestro, que es lo que abre la ventana de su wallet. */
export type Avance = { paso: "cuenta" | "firma" | "abriendo"; abrir?: () => void } | null;
let avance: Avance = null;
const mirones = new Set<() => void>();
const avanzar = (a: Avance) => { avance = a; for (const m of [...mirones]) m(); };
export const enQueVa = {
  leer: () => avance,
  seguir: (aviso: () => void) => { mirones.add(aviso); return () => { mirones.delete(aviso); }; },
};

/** Los códigos del servidor que aquí tienen su propia frase (signed_votes.py). */
const DEL_SERVIDOR = new Set<string>(["vote_changed", "bad_vote_signature", "vote_stale", "vote_expired", "no_test_xrp", "wallets_off"]);

/** Los que hablan de la cuenta. Al conectar se enseña cuál llegó, entera: puede no ser la que la persona cree, y hay
 * wallets que no la muestran en ninguna parte (metamask.ts). Sin ella no habría a dónde mandar el XRP de prueba. */
const DE_LA_CUENTA = new Set<string>(["no_test_xrp", "wallets_off"]);

type Entregado =
  | { tx: Transaccion; seal: string; vote_qr?: "letters" | "bits"; before?: undefined }
  | { before: { txid: string; hex: string; topic: string; candidate: string; move: boolean; amount: number } };
type Mandado = { txid: string; hex: string; dispatched_result: string | null };

const mandar = <T>(ruta: string, body: unknown) => forumApi<T>(ruta, { method: "POST", body });

/** Lo que se arregla solo si se vuelve a preguntar: la firma ya está hecha y el servidor no manda dos veces la misma. */
const SE_REPITE = new Set(["offline", "no_server", "bad_server", "slow_down", "rate_limited"]);

export function crearConector(firmante: Firmante, t: TextosDeWallets): WalletConnector {
  const { id, label } = firmante;
  const problema = (code: Codigo) => {
    const frase = t.errores[code];
    return new ProblemaDeOtraWallet(code, typeof frase === "function" ? frase(label) : frase);
  };
  /** La frase de lo que pasó: la de esta wallet, si la hay. */
  const traducir = (err: unknown): unknown => {
    if (err instanceof NoFirmo) {
      if (err.motivo === "cancelada") return new WalletProblem("cancelada");
      const dicho = problema(err.motivo satisfies Exclude<Motivo, "cancelada">);
      // La red que dijo la wallet, tal cual: así se sabe de dónde hay que cambiarla.
      if (err.motivo === "otra_red" && err.message !== err.motivo) dicho.message += ` (${err.message.slice(0, 90)})`;
      return dicho;
    }
    return err instanceof ForumProblem && DEL_SERVIDOR.has(err.code) ? problema(err.code as Codigo) : err;
  };
  /** En otra red no se le pide ninguna firma. */
  const soloEnTestnet = async () => { if (!(await firmante.enTestnet())) throw problema("otra_red"); };
  /** Si la wallet abre su propia ventana, espera a que la persona toque el botón que la abre: sin un
   * toque justo antes, el navegador la bloquea. `ofrecer` enseña ese botón, o lo quita. */
  const conSuVentana = async (ofrecer: (abrir?: () => void) => void, enEspera: <T>(p: Promise<T>) => Promise<T>) => {
    if (firmante.donde === "ventana" && !firmante.sigueAbierta?.()) {
      await enEspera(new Promise<void>((tocado) => ofrecer(() => { ofrecer(); tocado(); })));
    } else ofrecer();
  };
  const mia = () => {
    const r = otraRecordada();
    return r?.id === id ? r.address : null;
  };
  let entrando: AbortController | null = null;

  return {
    id, label, practice: false,

    async connect(chain) {
      return (await this.signInOnce!(chain, "")).address;
    },

    // Dos aprobaciones en la wallet: compartir la cuenta y firmar el reto de siempre, que no
    // cuesta ni se manda a la red (indexer/voteranking_indexer/auth.py).
    async signInOnce(_chain, _nonce, alAbrir) {
      entrando?.abort();
      const { signal } = (entrando = new AbortController());
      let vence = Date.now() + TOPES.cuenta;
      let cuenta = "";
      let enSuWallet = true; // tiene una solicitud nuestra sin contestar
      const espera = <T>(promesa: Promise<T>) => conTope(promesa, Math.max(0, vence - Date.now()), () => problema("tarda"), signal);
      try {
        avanzar({ paso: "cuenta" });
        alAbrir?.();
        cuenta = await espera(firmante.conectar());
        enSuWallet = false;
        vence = Date.now() + TOPES.conectar;
        await espera(soloEnTestnet());
        const reto = await espera(mandar<{ nonce: string; memo: XrplMemo }>("sign-in/challenge", { address: cuenta, wallet: id }));
        await conSuVentana((abrir) => avanzar({ paso: "firma", abrir }), espera);
        enSuWallet = true;
        const firmado = await espera(firmante.firmar(signInTransaction(cuenta, reto.memo), cuenta, false));
        enSuWallet = false;
        avanzar({ paso: "abriendo" });
        const { member } = await espera(mandar<{ member: Member }>("sign-in", { nonce: reto.nonce, signed_blob: firmado }));
        recordarOtra({ id, address: member.address });
        return { address: member.address, member };
      } catch (err) {
        if (!(err instanceof NoFirmo)) {
          firmante.soltar?.();
          if (enSuWallet) firmante.retirar?.();
        }
        if (err instanceof Cancelada) throw new WalletProblem("cancelada");
        const dicho = traducir(err);
        if (dicho instanceof ProblemaDeOtraWallet && DE_LA_CUENTA.has(dicho.code)) dicho.rechazada = { id, address: cuenta };
        throw dicho;
      } finally {
        avanzar(null);
      }
    },

    cancelSignIn() {
      entrando?.abort();
    },

    async restore() {
      return mia();
    },
    remember(address) {
      if (mia() !== address) recordarOtra({ id, address });
    },
    forget() {
      recordarOtra(null);
    },
    async disconnect() {
      entrando?.abort();
      recordarOtra(null);
    },

    async signVote({ galaxy, topic, candidate, amount, move }, alPedir, { signal, opened, dispatched, resumeOnly } = {}): Promise<SignResult> {
      // Firmar no saca a nadie de la página: no hay nada que retomar.
      if (resumeOnly) return { signed: false, nothing: true };
      const cuenta = mia();
      if (!cuenta) throw problema("sin_permiso");
      try {
        await conTope(soloEnTestnet(), 10_000, () => problema("falla"), signal);
        const dado = await conTope(mandar<Entregado>("signed-votes", { wallet: id, topic, candidate, move: Boolean(move), amount }), 30_000, () => problema("falla"), signal);
        if (dado.before) {
          const { txid, hex, ...antes } = dado.before;
          return { signed: true, txid, hex, before: { target: { galaxy, topic: antes.topic, candidate: antes.candidate, move: antes.move }, amount: antes.amount } };
        }
        // El plazo corre desde que se armó el pago, también mientras no toca el botón.
        const vence = Date.now() + TOPES.firma;
        const espera = <T>(promesa: Promise<T>) => conTope(promesa, Math.max(0, vence - Date.now()), () => problema("vote_expired"), signal);
        await conSuVentana((abrir) => alPedir?.({ link: "", pushed: false, aqui: true, qrDelVoto: dado.vote_qr, monto: Number(dado.tx.Amount), ...(abrir ? { abrir } : {}) }), espera);
        opened?.();
        // Si la persona cancela aquí, lo que firme después en su wallet no se manda.
        const firmado = await espera(firmante.firmar(dado.tx, cuenta, true));
        const { txid, hex, dispatched_result } = await entregar(dado.seal, firmado);
        if (dispatched_result) dispatched?.(dispatched_result);
        return { signed: true, txid, hex };
      } catch (err) {
        if (!(err instanceof NoFirmo)) firmante.soltar?.();
        if (err instanceof NoFirmo && err.motivo === "cancelada") return { signed: false };
        throw traducir(err);
      }
    },

    // La usa la hoja del voto cuando ya hay veredicto; aquí el servidor lo lleva solo.
    voteSettled() {},
  };

  /** Le entrega el pago firmado al servidor. Ya no se puede cancelar. Si la conexión se cae,
   * se le vuelve a dar el mismo: el servidor lo manda una sola vez. */
  async function entregar(seal: string, signed_blob: string): Promise<Mandado> {
    for (let i = 0; ; i++) {
      try {
        return await mandar<Mandado>("signed-votes/send", { wallet: id, seal, signed_blob });
      } catch (err) {
        if (!(err instanceof ForumProblem) || !SE_REPITE.has(err.code)) throw err;
        if (i >= TOPES.reintentos) throw problema("sin_mandar");
        await new Promise((listo) => setTimeout(listo, TOPES.reintento));
      }
    }
  }
}
