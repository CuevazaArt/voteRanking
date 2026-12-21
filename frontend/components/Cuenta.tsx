"use client";
import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from "react";
import { faltaLaEdad, leerEdad } from "@/lib/cuenta";
import type { Member } from "@/lib/forum";
import { forumApi } from "@/lib/forumApi";
import { walletLabel } from "@/lib/vote";
import AvatarConFoto from "./AvatarConFoto";
import { FotoDeCuenta } from "./Fotos";
import { Enlace, useDecir, useTextos } from "./Idioma";
import { useAlAcercarse, useWallet } from "./WalletProvider";

// La cuenta del fan en la cabecera (docs/CUENTA.md): conectar, ver quién está
// dentro y en qué estado, y abrir la hoja de la cuenta con el apodo, la
// dirección completa y la salida.

export function AccountChip() {
  const { account, address, member, state, busy, error, connector, connect } = useWallet();
  const todos = useTextos();
  const t = todos.cuenta;
  const acercarse = useAlAcercarse();
  const root = useRef<HTMLSpanElement>(null);
  const used = useRef(false); // la persona acaba de usar el botón: el foco se queda en él
  const [abierta, setAbierta] = useState(false);

  // Al conectar o salir, el botón que tenía el foco desaparece: se pasa al que lo reemplaza.
  useEffect(() => {
    if (!used.current) return;
    used.current = false;
    if (!document.querySelector("dialog[open]")) root.current?.querySelector("button")?.focus();
  }, [address]);

  const nombre = member?.nickname ?? (address ? walletLabel(address) : "");
  const estado = state === "vencida" ? t.estado.vencida : connector.practice ? t.estado.practica : t.estado.dentro;

  return (
    <span ref={root} className="wallet-slot">
      {!address ? (
        <button type="button" className="wallet-chip" disabled={busy} {...acercarse}
                onClick={() => { used.current = true; void connect(); }}>
          {busy ? todos.wallet.conectando : connector.practice ? todos.wallet.practica : todos.wallet.conectar}
        </button>
      ) : (
        <button type="button" className="wallet-chip account-chip" aria-haspopup="dialog" data-estado={state}
                onClick={() => setAbierta(true)}>
          <AvatarConFoto address={address} foto={member?.photo?.url} size={32} />
          <span className="account-who">
            <span className="sr-only">{t.abrir}{todos.comun.punto}</span>
            <span className="account-name">{nombre}</span>
            <span className="account-state">
              <span className="account-dot" aria-hidden="true" />
              {busy ? todos.wallet.conectando : estado}
            </span>
          </span>
        </button>
      )}
      {/* Conectar desde la cabecera no tenía dónde decir qué falló. */}
      {error && !abierta && <span className="account-error" role="alert">{error}</span>}
      {address && (
        <HojaDeCuenta abierta={abierta} address={address} nombre={nombre} estado={estado}
                      puedeVotar={Boolean(account)} onClose={() => { setAbierta(false); used.current = true; }} />
      )}
      <PreguntaDeEdad />
    </span>
  );
}

/** Abre o cierra un <dialog> según `abierta`. */
function useHoja(abierta: boolean): RefObject<HTMLDialogElement | null> {
  const hoja = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = hoja.current;
    if (!d) return;
    if (abierta && !d.open) d.showModal();
    if (!abierta && d.open) d.close();
  }, [abierta]);
  return hoja;
}

function HojaDeCuenta({ abierta, address, nombre, estado, puedeVotar, onClose }: {
  abierta: boolean; address: string; nombre: string; estado: string; puedeVotar: boolean; onClose(): void;
}) {
  const { member, connector, state, busy, error, connect, disconnect } = useWallet();
  const todos = useTextos();
  const t = todos.cuenta;
  const acercarse = useAlAcercarse();
  const hoja = useHoja(abierta);
  const id = useId();
  const [copiada, setCopiada] = useState<"" | "si" | "no">("");
  useEffect(() => { if (abierta) setCopiada(""); }, [abierta]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(address);
      setCopiada("si");
    } catch {
      setCopiada("no");
    }
  }

  return (
    <dialog ref={hoja} className="sheet account-sheet" aria-labelledby={`${id}-titulo`} onClose={onClose}
            onClick={(e) => { if (e.target === hoja.current) hoja.current?.close(); }}>
      {abierta && (
        <div className="sheet-body">
          <button type="button" className="sheet-close" onClick={() => hoja.current?.close()}>
            <span aria-hidden="true">✕</span><span className="sr-only">{t.cerrar}</span>
          </button>
          <div className="account-head">
            <AvatarConFoto address={address} foto={member?.photo?.url} size={88} />
            <div>
              <h2 id={`${id}-titulo`}>{nombre}</h2>
              <p className="account-state" data-estado={state}><span className="account-dot" aria-hidden="true" />{estado}</p>
            </div>
          </div>

          {!puedeVotar && (
            <div className="account-again">
              <p>{t.vencida}</p>
              <button type="button" onClick={() => void connect()} disabled={busy} {...acercarse}>
                {busy ? todos.wallet.conectando : t.estado.vencida}
              </button>
            </div>
          )}

          {member && "nickname" in member && <Apodo member={member} />}
          {member && <FotoDeCuenta member={member} />}
          {member && !member.practice && typeof member.votes_hidden === "boolean" && <VotosOcultos member={member} />}

          <section aria-labelledby={`${id}-wallet`}>
            <h3 id={`${id}-wallet`}>{t.direccion.titulo}</h3>
            <p className="account-address"><code>{connector.practice ? walletLabel(address) : address}</code></p>
            {!connector.practice && (
              <p className="account-copy">
                <button type="button" className="secondary" onClick={() => void copiar()}>{t.direccion.copiar}</button>
                <span role="status">{copiada === "si" ? t.direccion.copiada : copiada === "no" ? t.direccion.sinCopiar : ""}</span>
              </p>
            )}
            <p className="note">{connector.practice ? todos.voto.hoja.conectar.practica : t.direccion.publica}</p>
          </section>

          {error && <p className="sheet-error" role="alert">{error}</p>}
          <div className="sheet-actions">
            <Enlace href="/my-votes" className="button-link" onClick={() => hoja.current?.close()}>
              {todos.permanencia.misVotos.enlace}
            </Enlace>
            <button type="button" className="secondary" onClick={() => void disconnect()}>{t.salir}</button>
          </div>
          <p className="note">{t.salirNota}</p>
        </div>
      )}
    </dialog>
  );
}

function Apodo({ member }: { member: Member }) {
  const { setMember } = useWallet();
  const t = useTextos().cuenta.apodo;
  const decir = useDecir();
  const id = useId();
  const [texto, setTexto] = useState(member.nickname ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [nota, setNota] = useState("");
  const [problema, setProblema] = useState("");
  useEffect(() => { setTexto(member.nickname ?? ""); }, [member.nickname]);

  async function cambiar(method: "POST" | "DELETE") {
    setOcupado(true); setNota(""); setProblema("");
    try {
      const { member: nuevo } = await forumApi<{ member: Member }>("account/nickname", {
        method, body: method === "POST" ? { nickname: texto } : undefined,
      });
      setMember({ ...member, ...nuevo });
      setNota(method === "POST" ? t.guardado : t.borrado(nuevo.nickname ?? ""));
    } catch (err) {
      setProblema(decir(err, t.fallo));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form className="account-nick" onSubmit={(e: FormEvent) => { e.preventDefault(); void cambiar("POST"); }}>
      <label htmlFor={`${id}-apodo`}>{t.campo}</label>
      <div className="account-row">
        <input id={`${id}-apodo`} type="text" value={texto} maxLength={24} autoComplete="off" spellCheck={false}
               aria-describedby={`${id}-reglas`} aria-invalid={problema ? true : undefined}
               onChange={(e) => { setTexto(e.target.value); setProblema(""); setNota(""); }} />
        <button type="submit" disabled={ocupado || !texto.trim() || texto.trim() === member.nickname}>{t.guardar}</button>
      </div>
      <p id={`${id}-reglas`} className="note">{t.reglas}</p>
      <p className="account-copy">
        <button type="button" className="link-button" disabled={ocupado} onClick={() => void cambiar("DELETE")}>
          {member.nickname_custom ? t.borrar : t.otro}
        </button>
      </p>
      <p role="status" className="account-note">{nota}</p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </form>
  );
}

/** "Hidden on voteRanking": un interruptor para toda la cuenta (docs/VOTO_OCULTO.md). */
function VotosOcultos({ member }: { member: Member }) {
  const { setMember } = useWallet();
  const t = useTextos().cuenta.oculto;
  const decir = useDecir();
  const id = useId();
  const [ocupado, setOcupado] = useState(false);
  const [nota, setNota] = useState("");
  const [problema, setProblema] = useState("");
  const prendido = Boolean(member.votes_hidden);

  async function cambiar() {
    if (ocupado) return;
    setOcupado(true); setNota(""); setProblema("");
    try {
      const { member: nuevo } = await forumApi<{ member: Member }>("account/votes-hidden", { method: "POST", body: { hidden: !prendido } });
      setMember({ ...member, ...nuevo });
      setNota(nuevo.votes_hidden ? t.prendido : t.apagado);
    } catch (err) {
      setProblema(decir(err, t.fallo));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="account-switch">
      <button type="button" role="switch" className="switch" aria-checked={prendido} aria-describedby={`${id}-que`}
              aria-disabled={ocupado || undefined} onClick={() => void cambiar()}>
        <span>{t.titulo}</span>
        <span className="switch-track" aria-hidden="true"><span /></span>
      </button>
      <p id={`${id}-que`} className="note">{t.que} {t.enXrpl}</p>
      <p role="status" className="account-note">{nota}</p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </div>
  );
}

/**
 * La edad, una vez, al abrir la cuenta. La pregunta es neutral: no dice qué
 * respuesta deja pasar ni para qué se usa cada una. Se escribe un número y el
 * servidor guarda solo el rango (docs/CUENTA.md).
 */
function PreguntaDeEdad() {
  const { member, setMember, disconnect, noAccount } = useWallet();
  const t = useTextos().cuenta.edad;
  const decir = useDecir();
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState("");
  const [sinCuenta, setSinCuenta] = useState(false);
  const falta = faltaLaEdad(member);
  const hoja = useHoja(falta || sinCuenta);
  useEffect(() => { if (falta) { setTexto(""); setProblema(""); } }, [falta]);

  async function contestar(e: FormEvent) {
    e.preventDefault();
    const edad = leerEdad(texto);
    if (!edad.ok || !member) {
      setProblema(t.numero);
      campo.current?.focus();
      return;
    }
    setOcupado(true); setProblema("");
    try {
      const { member: nuevo } = await forumApi<{ member: Member | null }>("account/age", { method: "POST", body: { years: edad.anos } });
      if (nuevo) setMember({ ...member, ...nuevo });
      else {
        setSinCuenta(true);
        await noAccount();
      }
    } catch (err) {
      setProblema(decir(err, t.fallo));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <dialog ref={hoja} className="sheet age-sheet" aria-labelledby={`${id}-titulo`}
            // Escape es "ahora no": sin contestar no queda una cuenta a medias.
            onCancel={(e) => { e.preventDefault(); if (sinCuenta) setSinCuenta(false); else if (!ocupado) void disconnect(); }}>
      {sinCuenta ? (
        <div className="sheet-body">
          <h2 id={`${id}-titulo`}>{t.sinCuenta.titulo}</h2>
          <p>{t.sinCuenta.texto}</p>
          <div className="sheet-actions">
            <button type="button" onClick={() => setSinCuenta(false)}>{t.sinCuenta.seguir}</button>
          </div>
        </div>
      ) : falta && (
        <form className="sheet-body" onSubmit={(e) => void contestar(e)} noValidate>
          <h2 id={`${id}-titulo`}>{t.titulo}</h2>
          <label htmlFor={`${id}-edad`}>{t.campo}</label>
          <input id={`${id}-edad`} ref={campo} className="age-field" type="text" inputMode="numeric" autoComplete="off"
                 maxLength={3} value={texto} aria-describedby={`${id}-nota${problema ? ` ${id}-problema` : ""}`}
                 aria-invalid={problema ? true : undefined}
                 onChange={(e) => { setTexto(e.target.value); setProblema(""); }} />
          <p id={`${id}-nota`} className="note">{t.nota}</p>
          {problema && <p id={`${id}-problema`} className="sheet-error" role="alert">{problema}</p>}
          <div className="sheet-actions">
            <button type="submit" disabled={ocupado}>{t.seguir}</button>
            <button type="button" className="secondary" disabled={ocupado} onClick={() => void disconnect()}>{t.ahoraNo}</button>
          </div>
        </form>
      )}
    </dialog>
  );
}
