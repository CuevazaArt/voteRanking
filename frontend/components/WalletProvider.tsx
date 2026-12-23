"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getChain, type ChainInfo } from "@/lib/chains";
import { alcanza, deDondeLeer, esDeOtraWallet, estadoDeCuenta, type EstadoDeCuenta, type ReglasDeCuenta, type Reto } from "@/lib/cuenta";
import type { Member } from "@/lib/forum";
import { forumApi, ForumProblem } from "@/lib/forumApi";
import { activeWallet, type SignedIn, type WalletConnector } from "@/lib/wallets";
import { useDecir, useTextos } from "./Idioma";
import { medir } from "./Medicion";

// La cuenta del fan, compartida por toda la página (docs/CUENTA.md). Una sola
// firma conecta la wallet y abre la sesión; mirar y buscar nunca la piden.
//
// `account` es la wallet con la que se puede votar ahora, y `member` la sesión.
// Casi siempre van juntas. Se separan en dos casos: con un lector anterior a la
// firma única (se conecta aquí y el foro pide su firma aparte, ForumSession.tsx)
// y cuando Xaman ya olvidó la firma, que dura 24 horas (estado "vencida").
type Wallet = {
  account: string | null;
  /** La wallet de la persona, aunque para votar tenga que firmar otra vez. */
  address: string | null;
  state: EstadoDeCuenta;
  busy: boolean;
  error: string;
  chain: ChainInfo;
  connector: WalletConnector;
  /** Conecta la wallet y, si el servidor lo permite, abre la sesión con la
   * misma firma. Devuelve la dirección, o null si no se pudo. */
  connect(): Promise<string | null>;
  /** Cierra la sesión y desconecta la wallet: una sola salida para las dos. */
  disconnect(): Promise<void>;
  /** Adelanta lo que la wallet necesita, sin abrir nada. */
  prepare(): void;

  /** Quién está dentro, o null. */
  member: Member | null;
  setMember(member: Member | null): void;
  /** Lo que sabe hacer el servidor con las cuentas; null si es uno anterior. */
  rules: ReglasDeCuenta | null;
  /** false mientras no hay servidor del foro; la página lo explica. */
  available: boolean;
  setAvailable(si: boolean): void;
  ready: boolean;
  /** ¿Está encendido el reporte de un toque? (docs/REPORTE_RAPIDO.md) */
  quickReport: boolean;
  /** ¿Está encendido el asistente de propuestas? (docs/ASISTENTE.md) */
  assistant: boolean;
  /** De dónde se leen los votos de esta persona (docs/VOTO_OCULTO.md). */
  votesFrom: ReturnType<typeof deDondeLeer>;
  refresh(): Promise<void>;
  /** Le pregunta al servidor si esta cuenta puede pagar. Lanza ForumProblem si
   * no puede (docs/CUENTA.md: 18 años). Con un lector anterior no pregunta. */
  askToPay(): Promise<void>;
  /** El servidor no abrió la cuenta por la edad: se desconecta y este navegador
   * no vuelve a intentarlo en un día. */
  noAccount(): Promise<void>;
  /** La persona borró su cuenta: aquí no queda nada de ella. */
  accountDeleted(): Promise<void>;
};

const WalletContext = createContext<Wallet | null>(null);

type Yo = { member: Member | null; account?: ReglasDeCuenta; quick_report?: boolean; assistant?: boolean };

/** Hasta cuándo este navegador no ofrece abrir cuenta. No dice por qué. */
const PAUSA = "vr-cuenta-pausa";
const enPausa = () => {
  try {
    return Number(localStorage.getItem(PAUSA) ?? 0) > Date.now();
  } catch {
    return false;
  }
};

async function pedirReto(): Promise<Reto> {
  const { nonce, expires_at } = await forumApi<{ nonce: string; expires_at: string }>(
    "sign-in/receipt/challenge", { method: "POST", body: {} });
  return { nonce, vence: Date.parse(expires_at) };
}

// Con estos avisos la wallet tampoco queda conectada: hay que arreglar algo antes.
const NO_ENTRA = new Set(["wrong_network", "no_account", "bad_receipt", "old_receipt", "bad_challenge", "banned"]);

export function WalletProvider({ children }: { children: ReactNode }) {
  const chain = getChain(undefined);
  const connector = activeWallet(chain.family);
  const textos = useTextos();
  const sinConectar = textos.wallet.errores.conectar;
  const sinCuenta = textos.cuenta.errores.pausa;
  const sinSalir = textos.cuenta.errores.salir;
  const decir = useDecir();
  const [account, setAccount] = useState<string | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [rules, setRules] = useState<ReglasDeCuenta | null>(null);
  const [available, setAvailable] = useState(true);
  const [ready, setReady] = useState(false);
  const [quickReport, setQuickReport] = useState(false);
  const [assistant, setAssistant] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const reto = useRef<Reto | null>(null);
  const pidiendo = useRef<Promise<Reto> | null>(null);
  const unaFirma = Boolean(rules?.single_signature && connector.signInOnce);

  const yo = useCallback(async (): Promise<Yo | null> => {
    try {
      const data = await forumApi<Yo>("me");
      setMember(data.member);
      setRules(data.account ?? null);
      setQuickReport(data.quick_report === true);
      setAssistant(data.assistant === true);
      setAvailable(true);
      return data;
    } catch (err) {
      if (err instanceof ForumProblem && err.code === "no_server") setAvailable(false);
      return null;
    } finally {
      setReady(true);
    }
  }, []);
  const refresh = useCallback(async () => { await yo(); }, [yo]);

  /** Cambia el comprobante por una sesión. */
  const abrir = useCallback(async ({ address, receipt }: SignedIn, nonce: string) => {
    try {
      const { member: dentro } = await forumApi<{ member: Member }>("sign-in/receipt", { method: "POST", body: { nonce, receipt } });
      setMember(dentro);
      setAccount(address);
    } catch (err) {
      const code = err instanceof ForumProblem ? err.code : "";
      if (NO_ENTRA.has(code)) {
        connector.forget?.();
        setAccount(null);
      } else {
        // El servidor no contesta: con la wallet se puede votar igual, porque el
        // voto va a la cadena. La cuenta se abre en el siguiente intento.
        setAccount(address);
      }
      setMember(null);
      throw err;
    }
  }, [connector]);

  // Al llegar: quién está dentro y qué wallet recuerda este navegador.
  useEffect(() => {
    let alive = true;
    (async () => {
      const data = await yo();
      if (!alive) return;
      const una = Boolean(data?.account?.single_signature && connector.signInOnce);
      try {
        const vuelta = await connector.resume?.();
        if (vuelta && alive) {
          if (una) {
            setBusy(true);
            await abrir(vuelta, vuelta.nonce);
          } else setAccount(vuelta.address);
          medir("wallet_connected");
          return;
        }
      } catch (err) {
        if (alive) setError(decir(err, sinConectar));
      } finally {
        if (alive) setBusy(false);
      }
      const found = await connector.restore?.(chain).catch(() => null);
      if (!alive || !found) return;
      // Con la firma única, la wallet y la sesión van juntas: si la sesión ya no
      // está o es de otra wallet, la firma que quedó en el navegador no cuenta.
      if (una && (!data?.member || esDeOtraWallet(found, data.member))) connector.forget?.();
      else setAccount(found);
    })().catch(() => {});
    return () => { alive = false; };
    // Solo al llegar: los textos del idioma no vuelven a empezar la visita.
  }, [connector, chain]);

  const prepare = useCallback(() => {
    connector.prepare?.();
    // El reto se pide antes de tocar el botón: si la página espera al servidor
    // después del toque, algunos navegadores bloquean la ventana de Xaman.
    if (!unaFirma || (account && member) || alcanza(reto.current, Date.now())) return;
    pidiendo.current ??= pedirReto().finally(() => { pidiendo.current = null; });
    pidiendo.current.then((r) => { reto.current = r; }).catch(() => {});
  }, [connector, unaFirma, account, member]);

  const connect = useCallback(async () => {
    if (enPausa()) {
      setError(sinCuenta);
      return null;
    }
    setBusy(true);
    setError("");
    try {
      if (!unaFirma) {
        const address = await connector.connect(chain);
        setAccount(address);
        if (address) medir("wallet_connected");
        return address;
      }
      const listo = alcanza(reto.current, Date.now()) ? reto.current : await (pidiendo.current ?? pedirReto());
      reto.current = null; // cada reto sirve para un intento
      const firmado = await connector.signInOnce!(chain, listo.nonce);
      await abrir(firmado, listo.nonce);
      medir("wallet_connected");
      return firmado.address;
    } catch (err) {
      setError(decir(err, sinConectar));
      return null;
    } finally {
      setBusy(false);
    }
  }, [connector, chain, unaFirma, abrir, decir, sinConectar, sinCuenta]);

  const disconnect = useCallback(async () => {
    setError("");
    if (member) {
      try {
        await forumApi("sign-out", { method: "POST", body: {} });
        setMember(null);
      } catch {
        // Sin conexión la sesión sigue abierta en este navegador: se dice.
        setError(sinSalir);
        return;
      }
    }
    await connector.disconnect().catch(() => {});
    setAccount(null);
  }, [connector, member, sinSalir]);

  const noAccount = useCallback(async () => {
    try {
      localStorage.setItem(PAUSA, String(Date.now() + 24 * 3_600_000));
    } catch {
      // Sin almacenamiento, el servidor vuelve a preguntar la próxima vez.
    }
    setMember(null); // el servidor ya cerró la sesión
    await connector.disconnect().catch(() => {});
    setAccount(null);
  }, [connector]);

  const accountDeleted = useCallback(async () => {
    try {
      // La foto de sus votos que "Mis votos" compara entre visitas.
      for (const almacen of [localStorage, sessionStorage]) {
        for (const clave of Object.keys(almacen)) if (clave.startsWith("vr-mis-votos:")) almacen.removeItem(clave);
      }
    } catch {
      // Sin almacenamiento no había nada que borrar.
    }
    setMember(null); // el servidor ya cerró las sesiones
    await connector.disconnect().catch(() => {});
    setAccount(null);
  }, [connector]);

  const askToPay = useCallback(async () => {
    if (connector.practice || !rules?.pay_permit || !account) return;
    await forumApi("account/payment-permit", { method: "POST", body: { address: account } });
  }, [connector, rules, account]);

  const state = estadoDeCuenta(account, member);
  const address = account ?? member?.address ?? null;
  const votesFrom = deDondeLeer(rules, member, address);
  const value = useMemo(
    () => ({
      account, address, state, busy, error, chain, connector, connect, disconnect, prepare,
      member, setMember, rules, available, setAvailable, ready, quickReport, assistant, votesFrom, refresh, askToPay, noAccount,
      accountDeleted,
    }),
    [account, address, state, busy, error, chain, connector, connect, disconnect, prepare,
     member, rules, available, ready, quickReport, assistant, votesFrom, refresh, askToPay, noAccount, accountDeleted],
  );
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): Wallet {
  const wallet = useContext(WalletContext);
  if (!wallet) throw new Error("useWallet se usa dentro de <WalletProvider>");
  return wallet;
}

/**
 * Para los botones que conectan o firman: al acercarse el puntero, el dedo o
 * el foco, la wallet empieza a descargar lo que necesita (la librería de
 * Xaman no viaja con la página) y se pide el reto. Así, al tocar, ya está lista.
 */
export function useAlAcercarse() {
  const { prepare } = useWallet();
  return useMemo(() => ({ onPointerEnter: prepare, onFocus: prepare, onTouchStart: prepare }), [prepare]);
}
