"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getChain, type ChainInfo } from "@/lib/chains";
import { walletLabel } from "@/lib/vote";
import { activeWallet, type WalletConnector } from "@/lib/wallets";
import { Enlace, useDecir, useTextos } from "./Idioma";
import { medir } from "./Medicion";

type Wallet = {
  account: string | null;
  busy: boolean;
  error: string;
  chain: ChainInfo;
  connector: WalletConnector;
  /** Conecta la wallet. Devuelve la dirección, o null si no se pudo. */
  connect(): Promise<string | null>;
  disconnect(): Promise<void>;
};

const WalletContext = createContext<Wallet | null>(null);

// La wallet conectada, compartida por toda la página: se conecta una vez y
// sirve para votar en cualquier ranking. Explorar nunca la necesita.
export function WalletProvider({ children }: { children: ReactNode }) {
  const chain = getChain(undefined);
  const connector = activeWallet(chain.family);
  const t = useTextos().wallet;
  const decir = useDecir();
  const sinConectar = t.errores.conectar;
  const [account, setAccount] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    connector.restore?.(chain)
      ?.then((found) => { if (alive && found) setAccount(found); })
      .catch(() => {});
    return () => { alive = false; };
  }, [connector, chain]);

  const connect = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const address = await connector.connect(chain);
      setAccount(address);
      if (address) medir("wallet_connected");
      return address;
    } catch (err) {
      setError(decir(err, sinConectar));
      return null;
    } finally {
      setBusy(false);
    }
  }, [connector, chain, decir, sinConectar]);

  const disconnect = useCallback(async () => {
    await connector.disconnect().catch(() => {});
    setAccount(null);
  }, [connector]);

  const value = useMemo(
    () => ({ account, busy, error, chain, connector, connect, disconnect }),
    [account, busy, error, chain, connector, connect, disconnect],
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
 * Xaman no viaja con la página). Así, al tocar, ya está lista.
 */
export function useAlAcercarse() {
  const { connector } = useWallet();
  return useMemo(() => {
    const preparar = () => connector.prepare?.();
    return { onPointerEnter: preparar, onFocus: preparar, onTouchStart: preparar };
  }, [connector]);
}

// En la cabecera: conectar la wallet o ver cuál está conectada.
export function WalletChip() {
  const { account, busy, connector, connect, disconnect } = useWallet();
  const todos = useTextos();
  const t = todos.wallet;
  const acercarse = useAlAcercarse();
  const root = useRef<HTMLSpanElement>(null);
  const used = useRef(false); // la persona acaba de usar el chip: el foco se queda en él

  // Al conectar o salir, el botón que tenía el foco desaparece: se pasa al que lo reemplaza.
  useEffect(() => {
    if (!used.current) return;
    used.current = false;
    root.current?.querySelector("button")?.focus();
  }, [account]);

  return (
    <span ref={root} className="wallet-slot">
      {!account ? (
        <button type="button" className="wallet-chip" disabled={busy} {...acercarse}
                onClick={() => { used.current = true; void connect(); }}>
          {busy ? t.conectando : connector.practice ? t.practica : t.conectar}
        </button>
      ) : (
        <span className="wallet-chip wallet-on">
          {/* La dirección lleva a "Mis votos": la cabecera no crece (docs/PERMANENCIA.md). */}
          <Enlace href="/my-votes" className="wallet-mine" title={todos.permanencia.misVotos.enlace}>
            <span className="sr-only">{todos.permanencia.misVotos.enlace}{todos.comun.punto}</span>
            <span className="sr-only">{connector.practice ? t.conectadaPractica : t.conectada}</span>
            {connector.practice && <span aria-hidden="true">{t.prefijoPractica}</span>}
            <code>{walletLabel(account)}</code>
          </Enlace>
          <button type="button" className="link-button" onClick={() => { used.current = true; void disconnect(); }}>
            {t.salir}
          </button>
        </span>
      )}
    </span>
  );
}
