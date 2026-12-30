"use client";
import { useEffect, useId, useState } from "react";
import { CLEAN_COUNT, MOTIVOS, type MiEstado, type Motivo } from "@/lib/cleanCount";
import { forumApi } from "@/lib/forumApi";
import { say } from "@/lib/sound";
import EsperaDeXaman from "./EsperaDeXaman";
import Hoja from "./Hoja";
import { Enlace, useDecir, useTextos } from "./Idioma";
import { ConFechas } from "./PiezasDeCleanCount";
import { useAlAcercarse, useWallet } from "./WalletProvider";

// La señal privada de un fan sobre un tema (docs/CLEAN_COUNT.md): escoge qué
// vio de una lista, sin escribir nada ni nombrar a nadie. Solo la ve el equipo,
// y no cambia ningún voto. Con Clean Count apagado, el botón no sale.
export default function SenalDelTema({ topic, titulo }: { topic: string; titulo: string }) {
  const t = useTextos().limpio.senal;
  const { cleanCount, available } = useWallet();
  const [abierta, setAbierta] = useState(false);
  if (!cleanCount || !available) return null;
  return (
    <>
      <button type="button" className="link-button senal-abre" aria-haspopup="dialog" onClick={() => setAbierta(true)}>
        <svg viewBox="0 0 20 20" width={18} height={18} aria-hidden="true" focusable="false">
          <path d="M2 10Q10 2 18 10Q10 18 2 10Z" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
          <circle cx={10} cy={10} r={2.8} fill="currentColor" />
        </svg>
        {t.boton}
      </button>
      {abierta && <HojaDeSenal topic={topic} titulo={titulo} onClose={() => setAbierta(false)} />}
    </>
  );
}

function HojaDeSenal({ topic, titulo, onClose }: { topic: string; titulo: string; onClose(): void }) {
  const todos = useTextos();
  const t = todos.limpio.senal;
  const decir = useDecir();
  const id = useId();
  const wallet = useWallet();
  const acercarse = useAlAcercarse();
  const { member } = wallet;
  const [mio, setMio] = useState<MiEstado | null>(null);
  const [motivo, setMotivo] = useState<Motivo | null>(null);
  const [fase, setFase] = useState<"elige" | "mandando" | "enviada">("elige");
  const [problema, setProblema] = useState("");
  const quien = member?.address;

  useEffect(() => {
    if (!quien) return;
    let vivo = true;
    forumApi<MiEstado>("account/standing").then((d) => vivo && setMio(d)).catch((err) => vivo && setProblema(decir(err)));
    return () => { vivo = false; };
  }, [quien, decir]);

  async function mandar() {
    if (!motivo || fase !== "elige") return;
    setProblema("");
    setFase("mandando");
    try {
      await forumApi("clean-signals", { method: "POST", body: { topic, kind: motivo } });
      setFase("enviada");
      say("chico");
    } catch (err) {
      setProblema(decir(err));
      setFase("elige");
    }
  }

  const permiso = mio?.allowance;
  const abierta = mio?.signals.some((s) => s.topic === topic && s.status === "checking");
  const promesas = <ul className="senal-promesas"><li>{t.privada}</li><li>{t.nunca}</li></ul>;
  const masInfo = <p><Enlace href={CLEAN_COUNT}>{t.que}</Enlace></p>;

  let cuerpo;
  if (fase === "enviada") {
    cuerpo = <><p role="status">{t.enviadaTexto}</p><p>{t.mientras}</p>{masInfo}</>;
  } else if (!member) {
    cuerpo = (
      <>
        {promesas}
        <p>{t.entra}</p>
        <p className="my-actions">
          <button type="button" disabled={wallet.busy} onClick={() => void wallet.connect()} {...acercarse}>
            {wallet.busy ? todos.wallet.conectando : wallet.address ? todos.cuenta.estado.vencida : todos.wallet.conectar}
          </button>
          <EsperaDeXaman />
        </p>
        {wallet.error && <p className="sheet-error" role="alert">{wallet.error}</p>}
        {masInfo}
      </>
    );
  } else if (!permiso) {
    cuerpo = problema ? <p className="sheet-error" role="alert">{problema}</p> : <p className="note" aria-live="polite">{todos.comun.cargando}</p>;
  } else if (abierta || !permiso.can) {
    cuerpo = (
      <>
        <p role="status">
          {abierta ? t.abierta : permiso.why === "votes" ? t.votos : permiso.why === "age" && permiso.since
            ? <ConFechas frase={t.edad(permiso.min_age_days)} fecha={permiso.since} /> : t.usadas(permiso.per_week)}
        </p>
        {masInfo}
      </>
    );
  } else {
    cuerpo = (
      <form onSubmit={(e) => { e.preventDefault(); void mandar(); }}>
        <fieldset className="senal-opciones">
          <legend className="sr-only">{t.titulo}</legend>
          {MOTIVOS.map((m) => (
            <label key={m}>
              <input type="radio" name={`${id}-motivo`} value={m} checked={motivo === m} onChange={() => setMotivo(m)} />
              <span>{t.opciones[m]}</span>
            </label>
          ))}
        </fieldset>
        {promesas}
        {problema && <p className="sheet-error" role="alert">{problema}</p>}
        <button type="submit" className="senal-manda" disabled={!motivo || fase === "mandando"}>
          {fase === "mandando" ? t.mandando : t.mandar}
        </button>
        <p className="note">{t.quedan(permiso.left, permiso.per_week)}</p>
      </form>
    );
  }
  return <Hoja titulo={fase === "enviada" ? t.enviada : t.titulo} bajo={titulo} onClose={onClose}>{cuerpo}</Hoja>;
}
