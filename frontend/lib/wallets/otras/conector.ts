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
import { WalletProblem, type SignResult, type WalletConnector } from "../types.ts";
import { NoFirmo, type Firmante, type Motivo, type Transaccion } from "./tipos.ts";

/** Los topes. `firma`: menos que el plazo del pago (100 ledgers, unos 6 minutos). */
export const TOPES = { conectar: 170_000, firma: 300_000, reintento: 2_000, reintentos: 15 };

type Codigo = keyof TextosDeWallets["errores"];

/** Lo que falló con otra wallet. Trae ya la frase para la persona, en su idioma. */
export class ProblemaDeOtraWallet extends Error {
  readonly origen = "otra";
  code: Codigo;
  familia: Familia;
  /** Lo que habría contestado la red, para que la hoja del voto ofrezca la guía si falta XRP de prueba. */
  red?: string;
  constructor(code: Codigo, frase: string) {
    super(frase);
    this.code = code;
    if (code === "no_test_xrp") this.red = "terNO_ACCOUNT";
    this.familia = code === "falla" || code === "sin_mandar" ? "error" : code === "bloqueada" || code === "otra_red" ? "toca" : "fallo";
  }
}

/** Lo que la persona está haciendo en su wallet, para que la ventana lo diga. */
export type Avance = null | "cuenta" | "firma" | "abriendo";
let avance: Avance = null;
const mirones = new Set<() => void>();
const avanzar = (a: Avance) => { avance = a; for (const m of [...mirones]) m(); };
export const enQueVa = {
  leer: () => avance,
  seguir: (aviso: () => void) => { mirones.add(aviso); return () => { mirones.delete(aviso); }; },
};

/** Los códigos del servidor que aquí tienen su propia frase (signed_votes.py). */
const DEL_SERVIDOR = new Set<string>(["vote_changed", "bad_vote_signature", "vote_stale", "vote_expired", "no_test_xrp", "wallets_off"]);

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
    if (err instanceof NoFirmo) return err.motivo === "cancelada" ? new WalletProblem("cancelada") : problema(err.motivo satisfies Exclude<Motivo, "cancelada">);
    return err instanceof ForumProblem && DEL_SERVIDOR.has(err.code) ? problema(err.code as Codigo) : err;
  };
  /** En otra red no se le pide ninguna firma. */
  const soloEnTestnet = async () => { if (!(await firmante.enTestnet())) throw problema("otra_red"); };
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
      const vence = Date.now() + TOPES.conectar;
      const espera = <T>(promesa: Promise<T>) => conTope(promesa, Math.max(0, vence - Date.now()), () => problema("tarda"), signal);
      try {
        avanzar("cuenta");
        alAbrir?.();
        const cuenta = await espera(firmante.conectar());
        await espera(soloEnTestnet());
        const reto = await espera(mandar<{ nonce: string; memo: XrplMemo }>("sign-in/challenge", { address: cuenta, other_wallet: true }));
        avanzar("firma");
        const firmado = await espera(firmante.firmar(signInTransaction(cuenta, reto.memo), cuenta, false));
        avanzar("abriendo");
        const { member } = await espera(mandar<{ member: Member }>("sign-in", { nonce: reto.nonce, signed_blob: firmado }));
        recordarOtra({ id, address: member.address });
        return { address: member.address, member };
      } catch (err) {
        throw err instanceof Cancelada ? new WalletProblem("cancelada") : traducir(err);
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
        const dado = await conTope(mandar<Entregado>("signed-votes", { topic, candidate, move: Boolean(move), amount }), 30_000, () => problema("falla"), signal);
        if (dado.before) {
          const { txid, hex, ...antes } = dado.before;
          return { signed: true, txid, hex, before: { target: { galaxy, topic: antes.topic, candidate: antes.candidate, move: antes.move }, amount: antes.amount } };
        }
        alPedir?.({ link: "", pushed: false, aqui: true, qrDelVoto: dado.vote_qr });
        opened?.();
        // Si la persona cancela aquí, lo que firme después en su wallet no se manda.
        const firmado = await conTope(firmante.firmar(dado.tx, cuenta, true), TOPES.firma, () => problema("vote_expired"), signal);
        const { txid, hex, dispatched_result } = await entregar(dado.seal, firmado);
        if (dispatched_result) dispatched?.(dispatched_result);
        return { signed: true, txid, hex };
      } catch (err) {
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
        return await mandar<Mandado>("signed-votes/send", { seal, signed_blob });
      } catch (err) {
        if (!(err instanceof ForumProblem) || !SE_REPITE.has(err.code)) throw err;
        if (i >= TOPES.reintentos) throw problema("sin_mandar");
        await new Promise((listo) => setTimeout(listo, TOPES.reintento));
      }
    }
  }
}
