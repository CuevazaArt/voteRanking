"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import AbrirXaman from "@/components/AbrirXaman";
import { useDecir, useTextos } from "@/components/Idioma";
import Identidad from "@/components/Identidad";
import EsperaDeXaman from "@/components/EsperaDeXaman";
import { Invitacion } from "@/components/PiezasDeCleanCount";
import Rico from "@/components/Rico";
import { useAlAcercarse, useWallet } from "@/components/WalletProvider";
import { practiceForumAddress, signInTransaction, type Member, type XrplMemo } from "@/lib/forum";
import { forumApi, ForumProblem } from "@/lib/forumApi";
import { dicha } from "@/lib/lenguaje";
import { say } from "@/lib/sound";
import type { SignPrompt } from "@/lib/wallets";

export { forumApi, ForumProblem };

type Session = {
  member: Member | null;
  /** false mientras no hay servidor del foro; la página lo explica. */
  available: boolean;
  ready: boolean;
  busy: boolean;
  error: string;
  signIn(): Promise<void>;
  /** Cierra la sesión y desconecta la wallet: son la misma cuenta. */
  signOut(): Promise<void>;
  refresh(): Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

// Quién está dentro del foro. Leer no pide entrar; escribir sí. La sesión vive
// en WalletProvider, porque se abre con la misma firma que conecta la wallet
// (docs/CUENTA.md). Aquí queda el camino de dos firmas, que se usa mientras el
// lector no revise comprobantes, y el de práctica, que solo existe en desarrollo.
export function ForumSessionProvider({ children }: { children: ReactNode }) {
  const wallet = useWallet();
  const { member, available, ready, refresh, setMember, setAvailable } = wallet;
  const t = useTextos().foro;
  const decir = useDecir();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [prompt, setPrompt] = useState<SignPrompt | null>(null);
  const corte = useRef<AbortController | null>(null);

  const signIn = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      if (wallet.rules?.single_signature && wallet.connector.signInOnce) {
        await wallet.connect(); // la misma firma abre la sesión
        return;
      }
      const account = wallet.account ?? (await wallet.connect());
      if (!account) return;
      let session: { member: Member };
      if (wallet.connector.practice) {
        session = await forumApi("sign-in/practice", { method: "POST", body: { address: practiceForumAddress(account) } });
      } else {
        if (!wallet.connector.signOnly) throw new ForumProblem("no_sign");
        const challenge = await forumApi<{ nonce: string; memo: XrplMemo }>("sign-in/challenge", { method: "POST", body: { address: account } });
        const blob = await wallet.connector.signOnly(wallet.chain, signInTransaction(account, challenge.memo), setPrompt,
                                                         { signal: (corte.current = new AbortController()).signal });
        setPrompt(null);
        if (!blob) {
          setError(dicha(t.firma.sinFirma, "vuelta"));
          return;
        }
        session = await forumApi("sign-in", { method: "POST", body: { nonce: challenge.nonce, signed_blob: blob } });
      }
      setMember(session.member);
      say("chico");
    } catch (err) {
      const problem = err as ForumProblem;
      setError(decir(err, t.errores.entrar));
      if (problem.code === "no_server") setAvailable(false);
    } finally {
      setPrompt(null);
      setBusy(false);
    }
  }, [wallet, t, decir, setMember, setAvailable]);

  const signOut = wallet.disconnect;
  const value = useMemo(
    () => ({ member, available, ready, busy: busy || wallet.busy, error: error || (member ? "" : wallet.error), signIn, signOut, refresh }),
    [member, available, ready, busy, wallet.busy, error, wallet.error, signIn, signOut, refresh],
  );
  return (
    <SessionContext.Provider value={value}>
      {children}
      {prompt && <SignInPrompt prompt={prompt} onCancel={() => corte.current?.abort()} />}
    </SessionContext.Provider>
  );
}

export function useForum(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useForum se usa dentro de <ForumSessionProvider>");
  return session;
}

/** Mientras la wallet pide la firma para entrar. */
function SignInPrompt({ prompt, onCancel }: { prompt: SignPrompt; onCancel(): void }) {
  const todos = useTextos();
  const t = todos.foro.firma;
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => { link.current?.focus(); }, []);
  return (
    <div className="sign-prompt card" role="status" aria-live="polite">
      <p><strong>{t.fuerte}</strong> {t.texto}</p>
      <p className="note">{prompt.pushed ? t.aviso : t.abrelo}</p>
      <AbrirXaman enlace={link} link={prompt.link} texto={t.abrir} />{" "}
      <button type="button" className="secondary" onClick={onCancel}>{todos.wallet.cancelar}</button>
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
  // Con Clean Count la advertencia es una invitación con fecha y dice qué hacer.
  if (member.sanction?.status === "warned" && member.sanction.until) return <Invitacion />;
  const aviso = member.sanction?.status === "banned" ? t.expulsada
    : member.sanction?.status === "warned" ? t.advertida(member.sanction.reason ?? "")
    : member.forum_banned ? t.fuera
    : member.review_required ? t.revision
    : "";
  if (!aviso) return null;
  return <p className="sanction-notice" role="status">{aviso}</p>;
}

/** El botón para entrar, o quién está dentro. `para` dice para qué se entra. */
/** `corta`: solo el botón, discreto, junto a otro que manda más (la cabecera de la Sala del jurado). */
export function ForumDoor({ para = "escribir", corta = false }: { para?: "escribir" | "postular" | "equipo" | "bandeja"; corta?: boolean }) {
  const acercarse = useAlAcercarse();
  const { member, available, ready, busy, error, signIn, signOut } = useForum();
  const [saliendo, setSaliendo] = useState(false);
  const { cuenta, foro: { puerta: t } } = useTextos();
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
            con={{ direccion: <Identidad address={member.address} /> }}
          />{" "}
          <button type="button" className="link-button" disabled={saliendo} onClick={() => { setSaliendo(true); void signOut().finally(() => setSaliendo(false)); }}>{saliendo ? cuenta.saliendo : t.salir}</button>
        </p>
        <AvisoDeSancion />
      </>
    );
  }
  return (
    <div className="forum-door">
      <button type="button" className={corta ? "secondary" : undefined} onClick={() => void signIn()} disabled={busy} {...acercarse}>
        {busy ? t.entrando : t.entrar}
      </button>
      <EsperaDeXaman />
      {!corta && <span className="note"> {t.para[para]}</span>}
      {error && <p className="sheet-error" role="alert">{error}</p>}
    </div>
  );
}
