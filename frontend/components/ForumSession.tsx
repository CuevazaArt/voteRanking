"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useWallet } from "@/components/WalletProvider";
import { practiceForumAddress, signInTransaction, type Member, type XrplMemo } from "@/lib/forum";
import type { SignPrompt } from "@/lib/wallets";

/** Un error del foro, con el texto para la persona. */
export class ForumProblem extends Error {
  constructor(public code: string, message: string, public status = 0) {
    super(message);
  }
}

/** Llama al puente del foro (/api/foro/...). Lanza ForumProblem si algo falla. */
export async function forumApi<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/foro/${path}`, {
      method: init?.method ?? "GET",
      headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ForumProblem("offline", "No hay conexión. Revisa tu internet e inténtalo otra vez.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = data?.detail;
    const text = typeof detail === "string" ? detail
      : Array.isArray(detail) ? "Revisa los datos: algo no tiene el formato esperado." : "Algo falló en el foro.";
    throw new ForumProblem(data?.error ?? "error", text, res.status);
  }
  return data as T;
}

type Session = {
  member: Member | null;
  /** false mientras no hay servidor del foro; la página lo explica. */
  available: boolean;
  ready: boolean;
  busy: boolean;
  error: string;
  signIn(): Promise<Member | null>;
  signOut(): Promise<void>;
  refresh(): Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

// Quién está dentro del foro. Leer no pide entrar; escribir sí.
export function ForumSessionProvider({ children }: { children: ReactNode }) {
  const wallet = useWallet();
  const [member, setMember] = useState<Member | null>(null);
  const [available, setAvailable] = useState(true);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [prompt, setPrompt] = useState<SignPrompt | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await forumApi<{ member: Member | null }>("yo");
      setMember(data.member);
      setAvailable(true);
    } catch (err) {
      if (err instanceof ForumProblem && err.code === "no_server") setAvailable(false);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const signIn = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const account = wallet.account ?? (await wallet.connect());
      if (!account) return null;
      let session: { member: Member };
      if (wallet.connector.practice) {
        session = await forumApi("entrar/practica", { method: "POST", body: { address: practiceForumAddress(account) } });
      } else {
        if (!wallet.connector.signOnly) throw new ForumProblem("no_sign", "Esta wallet todavía no puede firmar para entrar al foro.");
        const challenge = await forumApi<{ nonce: string; memo: XrplMemo }>("entrar/reto", { method: "POST", body: { address: account } });
        const blob = await wallet.connector.signOnly(wallet.chain, signInTransaction(account, challenge.memo), setPrompt);
        setPrompt(null);
        if (!blob) {
          setError("No firmaste, así que no entraste. Puedes intentarlo cuando quieras.");
          return null;
        }
        session = await forumApi("entrar", { method: "POST", body: { nonce: challenge.nonce, signed_blob: blob } });
      }
      setMember(session.member);
      return session.member;
    } catch (err) {
      const problem = err as ForumProblem;
      setError(problem.code === "practice_disabled"
        ? "Este servidor no acepta wallets de práctica en el foro. Conecta Xaman para entrar."
        : problem.message || "No se pudo entrar al foro.");
      if (problem.code === "no_server") setAvailable(false);
      return null;
    } finally {
      setPrompt(null);
      setBusy(false);
    }
  }, [wallet]);

  const signOut = useCallback(async () => {
    await forumApi("salir", { method: "POST", body: {} }).catch(() => {});
    setMember(null);
  }, []);

  const value = useMemo(
    () => ({ member, available, ready, busy, error, signIn, signOut, refresh }),
    [member, available, ready, busy, error, signIn, signOut, refresh],
  );
  return (
    <SessionContext.Provider value={value}>
      {children}
      {prompt && <SignInPrompt prompt={prompt} />}
    </SessionContext.Provider>
  );
}

export function useForum(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useForum se usa dentro de <ForumSessionProvider>");
  return session;
}

/** Mientras la wallet pide la firma para entrar. */
function SignInPrompt({ prompt }: { prompt: SignPrompt }) {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => { link.current?.focus(); }, []);
  return (
    <div className="sign-prompt card" role="status" aria-live="polite">
      <p><strong>Firma en Xaman para entrar al foro.</strong> Firmar no cuesta nada y no se envía a la cadena.</p>
      <p className="note">{prompt.pushed ? "Te mandamos un aviso al teléfono." : "Ábrelo con el botón o escanea el código."}</p>
      <a ref={link} className="button-link" href={prompt.link} target="_blank" rel="noopener noreferrer">Abrir Xaman</a>
      {prompt.qr && (
        <figure className="qr">
          <img src={prompt.qr} width={180} height={180} alt="Código QR para firmar la entrada al foro" />
        </figure>
      )}
    </div>
  );
}

/** El botón para entrar, o quién está dentro. */
export function ForumDoor({ why = "para escribir" }: { why?: string }) {
  const { member, available, ready, busy, error, signIn, signOut } = useForum();
  if (!ready) return null;
  if (!available) {
    return <p className="note">El foro se abre cuando su servidor esté en marcha. Mientras, puedes explorar los rankings.</p>;
  }
  if (member) {
    return (
      <p className="forum-door">
        Estás dentro como <code>{member.address.slice(0, 6)}…{member.address.slice(-4)}</code>
        {member.role !== "fan" && <> ({member.role === "admin" ? "admin" : "moderación"})</>}
        {member.practice && <> con una wallet de práctica</>}.{" "}
        <button type="button" className="link-button" onClick={() => void signOut()}>Salir del foro</button>
      </p>
    );
  }
  return (
    <div className="forum-door">
      <button type="button" onClick={() => void signIn()} disabled={busy}>
        {busy ? "Entrando…" : "Entrar con tu wallet"}
      </button>
      <span className="note"> Entra {why}. Leer no la necesita.</span>
      {error && <p className="sheet-error" role="alert">{error}</p>}
    </div>
  );
}
