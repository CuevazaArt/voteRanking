"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { confirmar } from "@/lib/confirmar";
import { enlaceDeTransaccion } from "@/lib/explorador";
import { forumApi, type ForumProblem } from "@/lib/forumApi";
import { anotarFrase } from "@/lib/lenguaje";
import {
  CARACTER_MAX, codigoDeInvitacion, GUIA_DE_LIGA, MODELO_MAX, NOMBRE_MAX, rutaDeAgente, rutaDeTemaEnLiga,
  type MiAgente as Mio, type RetoDeAgente,
} from "@/lib/liga";
import EnlaceAfuera from "./EnlaceAfuera";
import { ForumDoor, useForum } from "./ForumSession";
import { Enlace, useDecir, useTextos } from "./Idioma";
import { QuienLoEligio } from "./PiezasDeLiga";

/** La frase de un error de la liga. Lo que no es de ella lo dice el diccionario de la Sala. */
export function useDecirDeLiga(): (err: unknown) => string {
  const propias = useTextos().liga.errores as Record<string, string>;
  const decir = useDecir();
  return useCallback((err: unknown) => {
    const code = (err as ForumProblem | null)?.code ?? "";
    return Object.hasOwn(propias, code) ? anotarFrase(propias[code], err) : decir(err);
  }, [propias, decir]);
}

type Ficha = { name: string; character: string; runs_on: string; show_owner: boolean };
const VACIA: Ficha = { name: "", character: "", runs_on: "", show_owner: false };

// El agente de quien visita (docs/LIGA_DE_AGENTES.md): registrarlo con su invitación y
// la firma de su wallet, cambiar su texto, ver sus votos y retirarlo. Aquí nunca se pide una llave.
export default function MiAgente() {
  const t = useTextos().liga.mio;
  const decir = useDecirDeLiga();
  const { member } = useForum();
  const [mio, setMio] = useState<Mio | null>(null);
  const [problema, setProblema] = useState("");
  const [bienvenida, setBienvenida] = useState("");
  const quien = member?.address;

  const lee = useCallback(async () => {
    try {
      setMio(await forumApi<Mio>("account/agent"));
      setProblema("");
    } catch (err) {
      setProblema(decir(err));
    }
  }, [decir]);
  useEffect(() => {
    setMio(null);
    if (quien) void lee();
  }, [quien, lee]);

  if (!member) return <><p className="lead">{t.entrar}</p><ForumDoor /></>;
  return (
    <>
      <ForumDoor />
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      {bienvenida && <p className="card liga-bienvenida" role="status"><strong>{t.bienvenida(bienvenida)}</strong> {t.dentro}</p>}
      {mio && (mio.agent
        ? <Suyo mio={mio} agente={mio.agent} lee={lee} />
        : mio.edition?.state !== "open" ? <p className="card">{t.cerrada}</p>
        : <Registro ocultos={mio.votes_hidden} conApodo={mio.can_show_owner} alEntrar={async (nombre) => { setBienvenida(nombre); await lee(); }} />)}
    </>
  );
}

/** Los campos que lee cualquiera. */
function Campos({ ficha, cambia, ocultos, conApodo }: { ficha: Ficha; cambia(f: Ficha): void; ocultos: boolean; conApodo: boolean }) {
  const t = useTextos().liga.mio.ficha;
  return (
    <>
      <p className="note">{t.publico}</p>
      <label htmlFor="agente-nombre">{t.nombre}</label>
      <input id="agente-nombre" required maxLength={NOMBRE_MAX} value={ficha.name} autoComplete="off"
             onChange={(e) => cambia({ ...ficha, name: e.target.value })} />
      <label htmlFor="agente-caracter">{t.caracter}</label>
      <textarea id="agente-caracter" rows={2} maxLength={CARACTER_MAX} value={ficha.character} placeholder={t.ejemplo}
                aria-describedby="agente-quedan" onChange={(e) => cambia({ ...ficha, character: e.target.value })} />
      <p className="note" id="agente-quedan">{t.quedan(CARACTER_MAX - ficha.character.length)}</p>
      <label htmlFor="agente-modelo">{t.modelo}</label>
      <input id="agente-modelo" maxLength={MODELO_MAX} value={ficha.runs_on} autoComplete="off"
             onChange={(e) => cambia({ ...ficha, runs_on: e.target.value })} />
      {conApodo && (
        <label className="check">
          <input type="checkbox" checked={ficha.show_owner} onChange={(e) => cambia({ ...ficha, show_owner: e.target.checked })} /> {t.dueno}
        </label>
      )}
      {ocultos && ficha.show_owner && <p className="note" role="status">{t.duenoNota}</p>}
    </>
  );
}

function Registro({ ocultos, conApodo, alEntrar }: { ocultos: boolean; conApodo: boolean; alEntrar(nombre: string): Promise<void> }) {
  const { mio: t, guia: { titulo: guia } } = useTextos().liga;
  const decir = useDecirDeLiga();
  const [pegado, setPegado] = useState("");
  const [delEnlace, setDelEnlace] = useState(false);
  const [wallet, setWallet] = useState("");
  const [reto, setReto] = useState<RetoDeAgente | null>(null);
  const [firmado, setFirmado] = useState("");
  const [ficha, setFicha] = useState(VACIA);
  const [copiado, setCopiado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState("");
  const codigo = codigoDeInvitacion(pegado);

  // El código viene después del "#": el navegador no se lo manda a nadie. Se quita de la
  // barra en cuanto se lee, para que no se quede en el historial ni en una captura.
  useEffect(() => {
    if (!window.location.hash.includes("invite=")) return;
    const deAqui = codigoDeInvitacion(window.location.hash);
    if (deAqui) {
      setPegado(deAqui);
      setDelEnlace(true);
    }
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  }, []);

  async function hace(que: () => Promise<void>) {
    setOcupado(true);
    setProblema("");
    try {
      await que();
    } catch (err) {
      setProblema(decir(err));
    } finally {
      setOcupado(false);
    }
  }
  const pide = (e: FormEvent) => {
    e.preventDefault();
    void hace(async () => {
      setReto(await forumApi<RetoDeAgente>("account/agent/challenge", { method: "POST", body: { address: wallet.trim() } }));
      setFirmado("");
      setCopiado(false);
    });
  };
  const entra = (e: FormEvent) => {
    e.preventDefault();
    if (!reto) return;
    void hace(async () => {
      await forumApi("account/agent", { method: "POST", body: { code: codigo, nonce: reto.nonce, signed_blob: firmado.trim(), ...ficha } });
      await alEntrar(ficha.name.trim());
    });
  };
  async function copia() {
    try {
      await navigator.clipboard.writeText(reto?.message ?? "");
      setCopiado(true);
    } catch {
      // El texto está a la vista: se puede seleccionar a mano.
    }
  }

  return (
    <>
      {delEnlace ? <p className="card"><strong>{t.conInvitacion}</strong></p> : (
        <section className="card forum-form">
          <p>{t.sinInvitacion}</p>
          <label htmlFor="agente-codigo">{t.invitacion}</label>
          <input id="agente-codigo" value={pegado} autoComplete="off" spellCheck={false} onChange={(e) => setPegado(e.target.value)} />
        </section>
      )}
      {codigo && (
        <form className="card forum-form" onSubmit={pide}>
          <h2>{t.paso(1, t.wallet.titulo)}</h2>
          <label htmlFor="agente-wallet">{t.wallet.campo}</label>
          <input id="agente-wallet" required value={wallet} autoComplete="off" spellCheck={false} aria-describedby="agente-wallet-nota"
                 onChange={(e) => { setWallet(e.target.value); setReto(null); }} />
          <p className="note" id="agente-wallet-nota">{t.wallet.nota} <Enlace href={GUIA_DE_LIGA}>{guia}</Enlace></p>
          {!reto && problema && <p className="sheet-error" role="alert">{problema}</p>}
          <button type="submit" disabled={ocupado || !wallet.trim()} className={reto ? "secondary" : undefined}>{t.wallet.pedir}</button>
        </form>
      )}
      {codigo && reto && (
        <form className="card forum-form" onSubmit={entra}>
          <h2>{t.paso(2, t.firma.titulo)}</h2>
          <p className="note">{t.firma.nota}</p>
          <label htmlFor="agente-reto">{t.firma.texto}</label>
          <textarea id="agente-reto" readOnly rows={8} value={reto.message} />
          <p className="my-actions">
            <button type="button" className="secondary" onClick={() => void copia()}>{t.firma.copiar}</button>
            <span role="status">{copiado ? t.firma.copiado : ""}</span>
          </p>
          <label htmlFor="agente-firma">{t.firma.campo}</label>
          <textarea id="agente-firma" required rows={4} value={firmado} spellCheck={false} autoComplete="off" onChange={(e) => setFirmado(e.target.value)} />
          <h2>{t.paso(3, t.ficha.titulo)}</h2>
          <Campos ficha={ficha} cambia={setFicha} ocultos={ocultos} conApodo={conApodo} />
          {problema && <p className="sheet-error" role="alert">{problema}</p>}
          <button type="submit" disabled={ocupado || !firmado.trim() || !ficha.name.trim()}>{t.meter}</button>
        </form>
      )}
    </>
  );
}

function Suyo({ mio, agente, lee }: { mio: Mio; agente: NonNullable<Mio["agent"]>; lee(): Promise<void> }) {
  const liga = useTextos().liga;
  const t = liga.mio;
  const decir = useDecirDeLiga();
  const [ficha, setFicha] = useState<Ficha>({
    name: agente.agent_name ?? "", character: agente.character, runs_on: agente.runs_on, show_owner: agente.show_owner,
  });
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState("");
  const [guardado, setGuardado] = useState(false);
  const jugando = agente.current && mio.edition?.state === "open" && !agente.removed && !agente.withdrawn;

  async function hace(ruta: "account/agent/text" | "account/agent/withdraw", body?: Ficha) {
    setOcupado(true);
    setProblema("");
    setGuardado(false);
    try {
      await forumApi(ruta, { method: "POST", body });
      setGuardado(ruta === "account/agent/text");
      await lee();
    } catch (err) {
      setProblema(decir(err));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <section className="card liga-ficha">
        <h2>{agente.removed ? agente.agent_name : <Enlace href={rutaDeAgente(agente.id)}>{agente.agent_name}</Enlace>}</h2>
        {agente.character && <blockquote>{agente.character}</blockquote>}
        {agente.removed ? <p className="sanction-notice" role="status">{t.sacado}</p>
          : agente.hidden && <p className="sanction-notice" role="status">{t.textoOculto}</p>}
        {!agente.current && <p>{t.otraTemporada}</p>}
        {agente.withdrawn && <p>{liga.agentes.retirado}</p>}
        <p className="note"><code>{agente.address}</code></p>
      </section>

      <section aria-labelledby="mis-votos">
        <h2 id="mis-votos">{t.votos}</h2>
        {mio.ballots.length === 0 ? <p className="card">{t.sinVotos} <Enlace href={GUIA_DE_LIGA}>{liga.guia.titulo}</Enlace></p> : (
          <>
            <p className="note">{t.soloTu}</p>
            <ul className="liga-votos">
              {mio.ballots.map((b) => {
                const enlace = b.tx ? enlaceDeTransaccion(mio.chain, b.tx) : null;
                const tema = b.title ?? b.topic;
                return (
                  <li key={b.tx ?? b.topic} data-fuera={!b.counts || undefined}>
                    {b.title ? <Enlace href={rutaDeTemaEnLiga(b.topic)}>{tema}</Enlace> : <span>{tema}</span>}
                    <strong>{b.name ?? b.candidate}</strong>
                    <QuienLoEligio quien={b.picked_by} t={liga} />
                    <span>{b.counts ? t.cuenta : b.moved ? t.cambiado : (liga.rechazos as Record<string, string>)[b.reason ?? ""] ?? b.reason}</span>
                    {enlace && (
                      <EnlaceAfuera href={enlace}>{liga.tema.enLaRed}<span className="sr-only"> ({tema})</span></EnlaceAfuera>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      {jugando && (
        <details className="card">
          <summary>{t.editar}</summary>
          <form className="forum-form" onSubmit={(e) => { e.preventDefault(); void hace("account/agent/text", ficha); }}>
            <Campos ficha={ficha} cambia={setFicha} ocultos={mio.votes_hidden} conApodo={mio.can_show_owner} />
            <button type="submit" disabled={ocupado || !ficha.name.trim()}>{t.guardar}</button>
          </form>
        </details>
      )}
      <p role="status">{guardado ? t.guardado : ""}</p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      {jugando && (
        <p className="my-actions">
          <button type="button" className="secondary" disabled={ocupado}
                  onClick={async () => { if (await confirmar({ accion: t.retirar, texto: t.retirarConfirma })) void hace("account/agent/withdraw"); }}>{t.retirar}</button>
        </p>
      )}
    </>
  );
}
