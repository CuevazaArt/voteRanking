"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  aUnidades, formaParaCadena, formatoDeMonto, fuerzaDelApoyo, leerMonto,
  problemaAlEscribir, transaccionDeApoyo, type ProblemaDeMonto,
} from "@/lib/apoyo";
import { enlaceDeTransaccion } from "@/lib/explorador";
import { celebrateSupport } from "@/lib/celebrate";
import type { SignPrompt } from "@/lib/wallets";
import { Enlace, useDecir, useTextos } from "./Idioma";
import { useAlAcercarse, useWallet } from "./WalletProvider";

type Step = "choose" | "sign" | "done";
type Done = { unidades: number; txid?: string; practice: boolean };

const OTRO = "otro";
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// El panel del apoyo voluntario al proyecto (docs/t.md): elegir cuánto,
// firmar con la wallet y recibir las gracias. Un apoyo no es un voto: es un
// pago a la cuenta del proyecto con su propia nota. Sin clave de Xaman, el
// apoyo es de práctica: se ve y se oye igual, pero no se envía nada.
// Los textos salen del diccionario del idioma de la página (lib/i18n, `apoyo`).
export default function SupportPanel({ projectAccount }: { projectAccount: string }) {
  const todos = useTextos();
  const t = todos.apoyo;
  const decir = useDecir();
  const wallet = useWallet();
  const acercarse = useAlAcercarse();
  const forma = formaParaCadena(wallet.chain.id);
  const practice = wallet.connector.practice;
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const run = useRef(0); // cada intento; al salir de la página, el intento deja de pintar
  const [choice, setChoice] = useState<string>(String(forma?.sugerido ?? ""));
  const [custom, setCustom] = useState("");
  const [problem, setProblem] = useState<ProblemaDeMonto | null>(null);
  const [step, setStep] = useState<Step>("choose");
  const [prompt, setPrompt] = useState<SignPrompt | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Done | null>(null);

  useEffect(() => () => { run.current += 1; }, []);

  // Al cambiar de paso el foco va al título del panel: el lector de pantalla
  // lo anuncia y el teclado no se queda en un botón que ya no existe.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    heading.current?.focus();
  }, [step]);

  if (!forma) {
    return (
      <section className="card support" aria-labelledby={`${id}-titulo`}>
        <h2 id={`${id}-titulo`}>{t.panel.titulo}</h2>
        <p>{t.panel.sinForma}</p>
      </section>
    );
  }

  // Los montos se escriben como en el idioma de la página: "2.5 XRP" o "2,5 XRP".
  const say = (unidades: number) => formatoDeMonto(unidades, forma, todos.localidad);
  const limits = { min: say(aUnidades(forma.minimo, forma)), max: say(aUnidades(forma.maximo, forma)) };
  const read = () =>
    choice === OTRO ? leerMonto(custom, forma) : ({ ok: true, unidades: aUnidades(Number(choice), forma) } as const);
  const amount = read();
  // Lo que dijo el botón (o salir del campo) y, si no, lo que ya se ve mal al escribir.
  const aviso = problem ?? (choice === OTRO ? problemaAlEscribir(custom, forma) : null);
  const problemText = (p: ProblemaDeMonto) =>
    p === "minimo" ? t.problemas.minimo(limits.min)
      : p === "maximo" ? t.problemas.maximo(limits.max)
        : t.problemas[p];
  const menor = wallet.member?.age === "teen";
  const blocked = menor || (!practice && !projectAccount);

  async function support(event: FormEvent) {
    event.preventDefault();
    const forma_ = forma;
    if (!forma_ || blocked) return;
    // Enter en el campo del monto también envía el formulario: sin wallet
    // conectada, primero se conecta y el apoyo se pide con el botón.
    if (!wallet.account) { void wallet.connect(); return; }
    const leido = read();
    if (!leido.ok) {
      setProblem(leido.problema);
      field.current?.focus();
      return;
    }
    const turn = ++run.current;
    const live = () => run.current === turn;
    setProblem(null); setError(""); setPrompt(null); setStep("sign");
    try {
      let txid: string | undefined;
      if (practice) {
        // No hay nada que firmar: una pausa corta para que se sienta el paso.
        await pause(900);
      } else {
        if (!wallet.connector.signAndSubmit) {
          setStep("choose"); setError(t.firma.sinFirma);
          return;
        }
        await wallet.askToPay(); // 18 años para pagar (docs/CUENTA.md)
        const result = await wallet.connector.signAndSubmit(
          wallet.chain, transaccionDeApoyo(projectAccount, leido.unidades),
          (p) => { if (live()) setPrompt(p); },
        );
        if (!result.signed) {
          if (live()) { setStep("choose"); setError(t.firma.cancelada); }
          return;
        }
        txid = result.txid;
      }
      if (!live()) return;
      setDone({ unidades: leido.unidades, txid, practice });
      setStep("done");
      celebrateSupport(fuerzaDelApoyo(leido.unidades, forma_));
    } catch (err) {
      if (live()) { setStep("choose"); setError(decir(err, t.firma.fallo)); }
    }
  }

  const explorer = done ? enlaceDeTransaccion(wallet.chain.id, done.txid) : null;

  return (
    <section className="card support" aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`} ref={heading} tabIndex={-1}>
        {step === "done" ? t.gracias.titulo : t.panel.titulo}
      </h2>

      {step === "choose" && (
        <form className="support-form" onSubmit={(e) => void support(e)} noValidate>
          <fieldset className="amounts">
            <legend>{t.panel.elegir}</legend>
            {forma.montos.map((monto) => (
              <label key={monto} className="amount">
                <input
                  type="radio" name={`${id}-monto`} value={String(monto)}
                  checked={choice === String(monto)}
                  onChange={() => { setChoice(String(monto)); setProblem(null); }}
                />
                <span>{say(aUnidades(monto, forma))}</span>
              </label>
            ))}
            <label className="amount">
              <input
                type="radio" name={`${id}-monto`} value={OTRO}
                checked={choice === OTRO}
                onChange={() => { setChoice(OTRO); setProblem(null); }}
              />
              <span>{t.panel.otroMonto}</span>
            </label>
          </fieldset>

          {choice === OTRO && (
            <p className="amount-field">
              <label htmlFor={`${id}-otro`}>{t.panel.campo(forma.moneda)}</label>
              <input
                id={`${id}-otro`} ref={field} type="text" inputMode="decimal" autoComplete="off"
                value={custom}
                onChange={(e) => { setCustom(e.target.value); setProblem(null); }}
                onBlur={() => {
                  const leido = leerMonto(custom, forma);
                  if (!leido.ok && leido.problema !== "vacio") setProblem(leido.problema);
                }}
                aria-invalid={aviso ? true : undefined}
                aria-describedby={`${id}-limites${aviso ? ` ${id}-problema` : ""}`}
              />
              <span id={`${id}-limites`} className="note">{t.panel.limites(limits.min, limits.max)}</span>
              {aviso && <span id={`${id}-problema`} className="sheet-error" role="alert">{problemText(aviso)}</span>}
            </p>
          )}

          <p className="note">{practice ? t.panel.dePractica : t.panel.deTestnet}</p>
          {blocked && <p className="sheet-error">{menor ? todos.cuenta.edad.sinApoyos : t.panel.sinCuenta}</p>}

          {!wallet.account ? (
            <div className="support-go">
              {!practice && <p>{t.panel.paraApoyar}</p>}
              <button type="button" onClick={() => void wallet.connect()} disabled={wallet.busy} {...acercarse}>
                {wallet.busy ? t.panel.conectando : practice ? t.panel.conectarPractica : t.panel.conectar}
              </button>
              <p className="note"><Enlace href="/guide/wallet">{t.panel.guia}</Enlace></p>
            </div>
          ) : (
            <div className="support-go">
              <button type="submit" className="support-button" disabled={blocked} {...acercarse}>
                <span aria-hidden="true">♥</span>{" "}
                {amount.ok ? t.panel.apoyar(say(amount.unidades)) : t.boton}
              </button>
            </div>
          )}
        </form>
      )}

      <div role="status" aria-live="polite" className="sheet-status">
        {step === "sign" && (practice ? (
          <p>{t.firma.conPractica}</p>
        ) : !prompt ? (
          <p>{t.firma.preparando}</p>
        ) : (
          <>
            <p>{prompt.pushed ? t.firma.enviada : t.firma.abre}</p>
            <a className="button-link" href={prompt.link} target="_blank" rel="noopener noreferrer">
              {t.firma.abrir}
            </a>
            {prompt.qr && (
              <figure className="qr">
                <img src={prompt.qr} width={220} height={220} alt={t.firma.qr} />
                <figcaption>{t.firma.qrPie}</figcaption>
              </figure>
            )}
            <p className="waiting">{t.firma.esperando}</p>
          </>
        ))}
        {step === "done" && done && (
          <>
            <p className="stamp" aria-hidden="true">{t.gracias.sello}</p>
            <p className="standing">
              {done.practice ? t.gracias.dePractica(say(done.unidades)) : t.gracias.enviado(say(done.unidades))}
            </p>
            {explorer && (
              <p><a href={explorer} target="_blank" rel="noopener noreferrer">{t.gracias.ver}</a></p>
            )}
          </>
        )}
        {error && <p className="sheet-error">{error}</p>}
        {wallet.error && !wallet.account && <p className="sheet-error">{wallet.error}</p>}
      </div>

      {step === "done" && (
        <div className="sheet-actions">
          <button type="button" className="secondary" onClick={() => { setDone(null); setStep("choose"); }}>
            {t.gracias.otraVez}
          </button>
          <Enlace href="/#rankings" className="button-link">{t.gracias.volver}</Enlace>
        </div>
      )}
    </section>
  );
}
