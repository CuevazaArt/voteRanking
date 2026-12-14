"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getChain, type ChainInfo } from "@/lib/chains";
import { shortAddress } from "@/lib/vote";
import { activeWallet, type WalletConnector } from "@/lib/wallets";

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
      return address;
    } catch (err) {
      setError((err as Error).message || "No se pudo conectar tu wallet");
      return null;
    } finally {
      setBusy(false);
    }
  }, [connector, chain]);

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

// En la cabecera: conectar la wallet o ver cuál está conectada.
export function WalletChip() {
  const { account, busy, connector, connect, disconnect } = useWallet();
  if (!account) {
    return (
      <button type="button" className="wallet-chip" onClick={() => void connect()} disabled={busy}>
        {busy ? "Conectando…" : connector.practice ? "Wallet de práctica" : "Conectar wallet"}
      </button>
    );
  }
  return (
    <span className="wallet-chip wallet-on">
      <span>
        <span className="sr-only">{connector.practice ? "Wallet de práctica conectada: " : "Wallet conectada: "}</span>
        {connector.practice && <span aria-hidden="true">Práctica · </span>}
        <code>{shortAddress(account)}</code>
      </span>
      <button type="button" className="link-button" onClick={() => void disconnect()}>Salir</button>
    </span>
  );
}
