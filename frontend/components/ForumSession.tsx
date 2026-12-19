"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useDecir, useTextos } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { useAlAcercarse, useWallet } from "@/components/WalletProvider";
import { practiceForumAddress, signInTransaction, type Member, type XrplMemo } from "@/lib/forum";
import type { SignPrompt } from "@/lib/wallets";

/** Un error del foro. `code` dice qué pasó; la frase para la persona sale del
 * diccionario del idioma (`useDecir()`), y si ese idioma no la trae, se usa
 * `message`: lo que escribió el servidor del foro. */
export class ForumProblem extends Error {
  readonly origen = "foro";
  constructor(public code: string, message = "", public status = 0) {
    super(message);
  }
}

/** Llama al puente del foro (/api/forum/...). Lanza ForumProblem si algo falla. */
export async function forumApi<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/forum/${path}`, {
      method: init?.method ?? "GET",
      headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ForumProblem("offline");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = data?.detail;
    const code = typeof data?.error === "string" ? data.error : Array.isArray(detail) ? "bad_data" : "error";
    throw new ForumProblem(code, typeof detail === "string" ? detail : "", res.status);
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
  const t = useTextos().foro;
  const decir = useDecir();
  const [member, setMember] = useState<Member | null>(null);
  const [available, setAvailable] = useState(true);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [prompt, setPrompt] = useState<SignPrompt | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await forumApi<{ member: Member | null }>("me");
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
        session = await forumApi("sign-in/practice", { method: "POST", body: { address: practiceForumAddress(account) } });
      } else {
        if (!wallet.connector.signOnly) throw new ForumProblem("no_sign");
        const challenge = await forumApi<{ nonce: string; memo: XrplMemo }>("sign-in/challenge", { method: "POST", body: { address: account } });
        const blob = await wallet.connector.signOnly(wallet.chain, signInTransaction(account, challenge.memo), setPrompt);
        setPrompt(null);
        if (!blob) {
          setError(t.firma.sinFirma);
          return null;
        }
        session = await forumApi("sign-in", { method: "POST", body: { nonce: challenge.nonce, signed_blob: blob } });
      }
      setMember(session.member);
      return session.member;
    } catch (err) {
      const problem = err as ForumProblem;
      setError(decir(err, t.errores.entrar));
      if (problem.code === "no_server") setAvailable(false);
      return null;
    } finally {
      setPrompt(null);
      setBusy(false);
    }
  }, [wallet, t, decir]);

  const signOut = useCallback(async () => {
    await forumApi("sign-out", { method: "POST", body: {} }).catch(() => {});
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
  const t = useTextos().foro.firma;
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => { link.current?.focus(); }, []);
  return (
    <div className="sign-prompt card" role="status" aria-live="polite">
      <p><strong>{t.fuerte}</strong> {t.texto}</p>
      <p className="note">{prompt.pushed ? t.aviso : t.abrelo}</p>
      <a ref={link} className="button-link" href={prompt.link} target="_blank" rel="noopener noreferrer">{t.abrir}</a>
      {prompt.qr && (
        <figure className="qr">
          <img src={prompt.qr} width={180} height={180} alt={t.qrAlt} />
        </figure>
      )}
    </div>
  );
}

/** Lo que la propia wallet debe saber al entrar: su advertencia o expulsión
 * por fingir ser muchos, o su escalón de la escalera de alcance. */
export function AvisoDeSancion() {
  const { member } = useForum();
  const t = useTextos().foro.estado;
  if (!member) return null;
  const aviso = member.sanction?.status === "banned" ? t.expulsada
    : member.sanction?.status === "warned" ? t.advertida(member.sanction.reason ?? "")
    : member.forum_banned ? t.fuera
    : member.review_required ? t.revision
    : "";
  if (!aviso) return null;
  return <p className="sanction-notice" role="status">{aviso}</p>;
}

/** El botón para entrar, o quién está dentro. `para` dice para qué se entra. */
export function ForumDoor({ para = "escribir" }: { para?: "escribir" | "responder" | "postular" | "equipo" | "bandeja" | "comentar" }) {
  const acercarse = useAlAcercarse();
  const { member, available, ready, busy, error, signIn, signOut } = useForum();
  const t = useTextos().foro.puerta;
  if (!ready) return null;
  if (!available) {
    return <p className="note">{t.cerrado}</p>;
  }
  if (member) {
    return (
      <>
        <p className="forum-door">
          <Rico
            frase={t.dentro(member.role, Boolean(member.practice))}
            con={{ direccion: <code>{member.address.slice(0, 6)}…{member.address.slice(-4)}</code> }}
          />{" "}
          <button type="button" className="link-button" onClick={() => void signOut()}>{t.salir}</button>
        </p>
        <AvisoDeSancion />
      </>
    );
  }
  return (
    <div className="forum-door">
      <button type="button" onClick={() => void signIn()} disabled={busy} {...acercarse}>
        {busy ? t.entrando : t.entrar}
      </button>
      <span className="note"> {t.para[para]}</span>
      {error && <p className="sheet-error" role="alert">{error}</p>}
    </div>
  );
}
