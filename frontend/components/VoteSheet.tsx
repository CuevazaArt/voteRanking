"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { celebrateConfirmed, celebrateSigned } from "@/lib/celebrate";
import { displayName, duration, pretty } from "@/lib/explorer";
import type { RankingRow } from "@/lib/types";
import {
  celebrationPower, formatXrp, paymentDrops, rejectionText, voteChoices, waitText,
  type VoteChoice, type VoteVerdict, type WalletStatus,
} from "@/lib/vote";
import type { SignPrompt } from "@/lib/wallets";
import PostuladoImagen from "./PostuladoImagen";
import { useWallet } from "./WalletProvider";

export type ConfirmRequest = { candidate: string; move: boolean; amount: number; txid?: string };

type Props = {
  row: RankingRow | null; // null: la hoja está cerrada
  rows: RankingRow[];
  community: string;
  ranking: string;
  title: string;
  status: WalletStatus;
  statusKnown: boolean; // false: el lector no respondió y el costo puede no ser exacto
  now: number;
  projectAccount: string;
  cooldownSeconds: number;
  /** Espera a que el voto firmado quede confirmado. null: el lector aún no lo ve. */
  confirm(req: ConfirmRequest): Promise<VoteVerdict | null>;
  onClose(): void;
};

type Step = "choose" | "sign" | "signed" | "done" | "rejected" | "late";
const STAGES: { label: string; steps: Step[] }[] = [
  { label: "Elegir", steps: ["choose"] },
  { label: "Firmar", steps: ["sign"] },
  { label: "Confirmar", steps: ["signed", "done", "rejected", "late"] },
];

// La hoja del voto: sube desde abajo en el celular. Lleva al fan por tres
// pasos (elegir, firmar, confirmar) y celebra en dos tiempos: un destello al
// firmar y la fiesta grande cuando la cadena confirma.
export default function VoteSheet({
  row, rows, community, ranking, title, status, statusKnown, now, projectAccount, cooldownSeconds,
  confirm, onClose,
}: Props) {
  const wallet = useWallet();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const run = useRef(0); // cada intento de voto; al cerrar la hoja, el intento deja de pintar
  const [step, setStep] = useState<Step>("choose");
  const [prompt, setPrompt] = useState<SignPrompt | null>(null);
  const [verdict, setVerdict] = useState<VoteVerdict | null>(null);
  const [error, setError] = useState("");
  const [shared, setShared] = useState("");

  const candidate = row?.candidate ?? null;
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    run.current += 1;
    if (candidate && !d.open) {
      setStep("choose"); setPrompt(null); setVerdict(null); setError(""); setShared("");
      d.showModal();
    }
    if (!candidate && d.open) d.close();
  }, [candidate]);

  // Al abrir, al cambiar de paso y al conectar la wallet, el foco va al título:
  // el lector de pantalla lo anuncia y el teclado no se queda en un botón que ya no existe.
  const connected = Boolean(wallet.account);
  useEffect(() => {
    if (candidate) heading.current?.focus();
  }, [step, candidate, connected]);

  const practice = wallet.connector.practice;
  const name = row ? displayName(row) : "";
  const nameOf = (slug: string | null | undefined) => {
    const found = rows.find((r) => r.candidate === slug);
    return found ? displayName(found) : pretty(slug ?? "");
  };
  const choices = row ? voteChoices(status, row.candidate, now) : [];
  const busy = step === "sign" || step === "signed";

  async function cast(choice: VoteChoice) {
    if (!row) return;
    const id = ++run.current;
    const live = () => run.current === id;
    if (!practice && !projectAccount) {
      setError("El lector todavía no tiene configurada la cuenta del proyecto: aún no se puede votar en la cadena.");
      return;
    }
    const move = choice.action === "move";
    const amount = paymentDrops(choice, wallet.chain.minPayment);
    setStep("sign"); setPrompt(null); setError("");
    try {
      const result = await wallet.connector.signVote(
        { chain: wallet.chain, projectAccount, community, ranking, candidate: row.candidate, amount, move },
        (p) => { if (live()) setPrompt(p); },
      );
      if (!result.signed) {
        if (live()) { setStep("choose"); setError("Firma cancelada. No se envió ningún voto."); }
        return;
      }
      // Primer tiempo: el voto quedó firmado.
      if (live()) { setStep("signed"); celebrateSigned(choice.action === "paid" ? choice.number : 1); }
      const outcome = await confirm({ candidate: row.candidate, move, amount, txid: result.txid });
      if (!live()) return;
      if (!outcome) return setStep("late");
      setVerdict(outcome);
      if (!outcome.accepted) return setStep("rejected");
      // Segundo tiempo: la cadena lo confirmó.
      setStep("done");
      celebrateConfirmed(celebrationPower(outcome));
    } catch (err) {
      if (live()) { setStep("choose"); setError((err as Error).message || "No se pudo firmar el voto."); }
    }
  }

  async function share() {
    if (!row) return;
    const path = [community, ranking, row.candidate].map(encodeURIComponent).join("/");
    const url = `${location.origin}/voto/${path}`;
    const text = `Voté por ${name} en «${title}». ¿Y tú?`;
    try {
      if (navigator.share) await navigator.share({ title: "voteRanking", text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShared("Enlace copiado.");
      }
    } catch {
      // La persona cerró el menú de compartir: no pasa nada.
    }
  }

  const stage = STAGES.findIndex((s) => s.steps.includes(step));

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby="voto-titulo"
      onClose={onClose}
      onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
    >
      {row && (
        <div className="sheet-body">
          <button type="button" className="sheet-close" onClick={() => dialog.current?.close()}>
            <span aria-hidden="true">✕</span><span className="sr-only">Cerrar</span>
          </button>
          <ol className="steps" aria-label="Pasos del voto">
            {STAGES.map((s, i) => (
              <li key={s.label} aria-current={i === stage ? "step" : undefined} data-done={i < stage || step === "done"}>
                {(i < stage || step === "done") && <><span aria-hidden="true">✓ </span><span className="sr-only">Listo: </span></>}
                {s.label}
              </li>
            ))}
          </ol>
          <span className="sheet-img"><PostuladoImagen slug={row.candidate} size={96} /></span>
          <h2 id="voto-titulo" ref={heading} tabIndex={-1}>
            {step === "done" ? "¡Voto confirmado!" : step === "rejected" ? "Este pago no contó como voto" : `Votar por ${name}`}
          </h2>
          <p className="sheet-ranking">{title}</p>

          <div role="status" aria-live="polite" className="sheet-status">
            {step === "sign" && (practice ? (
              <p>Firmando con la wallet de práctica…</p>
            ) : !prompt ? (
              <p>Preparando la solicitud de firma…</p>
            ) : (
              <>
                <p>
                  {prompt.pushed
                    ? "Te enviamos la solicitud a Xaman en tu teléfono. También puedes abrirla desde aquí."
                    : "Abre Xaman para revisar y firmar el voto."}
                </p>
                <a className="button-link" href={prompt.link} target="_blank" rel="noopener noreferrer">
                  Abrir Xaman para firmar
                </a>
                {prompt.qr && (
                  <figure className="qr">
                    <img src={prompt.qr} width={220} height={220} alt="Código QR de la solicitud de firma" />
                    <figcaption>En la computadora: escanéalo con Xaman.</figcaption>
                  </figure>
                )}
                <p className="waiting">Esperando tu firma</p>
              </>
            ))}
            {step === "signed" && (
              <>
                <p className="signed-line">¡Firmado! Tu voto va en camino.</p>
                <p className="waiting">{practice ? "Confirmando en modo práctica" : "Esperando a que la cadena lo confirme"}</p>
              </>
            )}
            {step === "done" && verdict && (
              <>
                <p className="stamp" aria-hidden="true">Voto confirmado</p>
                <p>
                  {verdict.moved
                    ? `Moviste tu voto gratis de ${nameOf(verdict.moved_from)} a ${name}.`
                    : verdict.kind === "paid"
                      ? `Tu voto pagado ya suma para ${name} y queda fijo toda la temporada.`
                      : `Tu voto gratis está con ${name}. Lo puedes mover después de ${duration(cooldownSeconds)}.`}
                </p>
                {verdict.position != null && verdict.candidate_votes != null && (
                  <p className="standing">
                    {name} va en el lugar <strong>{verdict.position}</strong> con{" "}
                    <strong>{verdict.candidate_votes.toLocaleString("es-MX")}</strong>{" "}
                    {verdict.candidate_votes === 1 ? "voto" : "votos"}.
                  </p>
                )}
                {practice && <p className="note">Fue un voto de práctica: se guardó solo en este navegador.</p>}
              </>
            )}
            {step === "rejected" && <p>{rejectionText(verdict?.reason)}</p>}
            {step === "late" && (
              <p>Tu voto quedó firmado, pero el lector todavía no lo ve. Aparecerá en el ranking en unos momentos.</p>
            )}
            {error && <p className="sheet-error">{error}</p>}
            {wallet.error && !wallet.account && <p className="sheet-error">{wallet.error}</p>}
          </div>

          {step === "choose" && !wallet.account && (
            <div className="choices">
              <p>
                Tu primer voto de la temporada es gratis.{" "}
                {practice
                  ? "Todavía no hay conexión con Xaman, así que se vota con una wallet de práctica: nada va a la cadena."
                  : "Para votar, conecta tu wallet Xaman en la Testnet."}
              </p>
              <button type="button" onClick={() => void wallet.connect()} disabled={wallet.busy}>
                {wallet.busy ? "Conectando…" : practice ? "Usar la wallet de práctica" : "Conectar Xaman"}
              </button>
              <p className="note"><Link href="/guia/wallet">¿No tienes wallet? Así se crea una de prueba</Link></p>
            </div>
          )}

          {step === "choose" && wallet.account && (
            <ul className="choices">
              {!practice && !statusKnown && (
                <li className="note">No pude leer tus votos en el lector, así que el costo mostrado puede no ser exacto.</li>
              )}
              {choices.map((choice) => (
                <li key={choice.action}>
                  {choice.action === "free" && (
                    <>
                      <button type="button" onClick={() => void cast(choice)}>Dar mi voto gratis a {name}</button>
                      <p className="note">No cuesta y lo puedes mover después de {duration(cooldownSeconds)}.</p>
                    </>
                  )}
                  {choice.action === "move" && (choice.available ? (
                    <>
                      <button type="button" onClick={() => void cast(choice)}>Mover aquí mi voto gratis</button>
                      <p className="note">Ahora está con {nameOf(choice.from)}. Moverlo no cuesta.</p>
                    </>
                  ) : (
                    <p className="note">
                      Tu voto gratis está con {nameOf(choice.from)}. Podrás moverlo aquí en {waitText(choice.availableAt - now)}.
                    </p>
                  ))}
                  {choice.action === "paid" && (choice.available ? (
                    <>
                      <button type="button" className={choices[0] === choice ? undefined : "secondary"} onClick={() => void cast(choice)}>
                        Sumar un voto pagado por {formatXrp(choice.costDrops)}
                      </button>
                      <p className="note">
                        Sería tu voto pagado {choice.number - 1} de {status.max_paid_votes} en esta temporada y queda fijo
                        en {name}. Cada uno cuesta más que el anterior.
                        {" "}En la Testnet se paga con XRP de prueba, sin valor.
                      </p>
                    </>
                  ) : (
                    <p className="note">Ya usaste tus {status.max_paid_votes} votos pagados de esta temporada.</p>
                  ))}
                </li>
              ))}
            </ul>
          )}

          {(step === "done" || step === "rejected" || step === "late") && (
            <div className="sheet-actions">
              {step === "done" && <button type="button" onClick={() => void share()}>Compartir</button>}
              <button type="button" className="secondary" onClick={() => { setStep("choose"); setVerdict(null); }}>
                {step === "done" ? "Votar otra vez" : "Volver"}
              </button>
              <button type="button" className="secondary" onClick={() => dialog.current?.close()}>Cerrar</button>
              <p role="status" className="note">{shared}</p>
            </div>
          )}
          {busy && <p className="note">Puedes cerrar esta hoja: el voto sigue su camino.</p>}
        </div>
      )}
    </dialog>
  );
}
