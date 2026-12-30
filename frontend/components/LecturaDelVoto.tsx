"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { celebrate, soundEnabled } from "@/lib/celebrate";
import { enlaceDeTransaccion } from "@/lib/explorador";
import { forumApi } from "@/lib/forumApi";
import { anotarAbierto, avisarLectura, minutos, yaAbierto, type Eleccion, type Lectura } from "@/lib/lecturas";
import { terminada } from "@/lib/misiones";
import { notasDePieza } from "@/lib/misiones/sonidos";
import { AYUDA_DEL_LEDGER, MISIONES } from "@/lib/rutas";
import { audition, cue, say } from "@/lib/sound";
import EnlaceAfuera from "./EnlaceAfuera";
import { Fecha } from "./Fecha";
import GuiaDelLedger from "./GuiaDelLedger";
import Hoja from "./Hoja";
import { Enlace, useDecir, useTextos } from "./Idioma";
import PiezaDeMision from "./PiezaDeMision";
import Rico from "./Rico";
import { yaVista } from "./useMisiones";
import VotoEnLaCadena from "./VotoEnLaCadena";
import { useWallet } from "./WalletProvider";

// La prueba de lectura (docs/MISIONES.md): en cada favorito de Trove, un botón
// para ir a leer ese voto en el explorador público y elegir su número de ledger
// entre tres. Cada voto hace crecer la pieza una sola vez. Fallar no quita nada,
// pero la pregunta descansa un rato, para que no convenga tocar al azar.

/**
 * `porLeer`: el pago de un voto suyo aquí que todavía no lee; null, ya leyó
 * todos; sin él (un lector anterior o un voto de práctica) queda solo el enlace.
 */
export default function LecturaDelVoto({ cadena, tx, porLeer, leido, nombre, tema }: {
  cadena: string; tx: string | null | undefined; porLeer?: string | null; leido?: string | null; nombre: string; tema: string;
}) {
  const t = useTextos().misiones.lectura;
  // El pago con que se abrió: la lista se vuelve a pedir debajo y ese voto deja de estar por leer.
  const [abierta, setAbierta] = useState<string | null>(null);
  const pendiente = enlaceDeTransaccion(cadena, porLeer) ? porLeer! : null;
  // Al leer el último, su botón se va: el foco se queda en lo que salió en su lugar.
  const enSuLugar = useRef<HTMLSpanElement>(null);
  const cerrar = () => {
    setAbierta(null);
    requestAnimationFrame(() => enSuLugar.current?.focus());
  };
  return (
    <>
      {pendiente ? (
        <button type="button" className="secondary leer-voto" aria-haspopup="dialog" onClick={() => { cue("tap"); setAbierta(pendiente); }}>
          <Llave />{t.boton}<span className="sr-only">: {nombre}</span>
        </button>
      ) : (
        <>
          <VotoEnLaCadena cadena={cadena} tx={tx} de={nombre} sinAviso />
          {leido && <span className="voto-leido" ref={enSuLugar} tabIndex={-1}><Llave /><Rico frase={t.leido} con={{ fecha: <Fecha iso={leido} /> }} /></span>}
        </>
      )}
      {abierta && <HojaDeLectura cadena={cadena} tx={abierta} nombre={nombre} tema={tema} onClose={cerrar} />}
    </>
  );
}

const Llave = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <path d="M8 12a4 4 0 1 0 0-.01M12 12H21M17.5 12V15.5M20.5 12V14.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function HojaDeLectura({ cadena, tx, nombre, tema, onClose }: {
  cadena: string; tx: string; nombre: string; tema: string; onClose(): void;
}) {
  const todos = useTextos();
  const t = todos.misiones.lectura;
  const { objeto } = todos.misiones.piezas.read;
  const decir = useDecir();
  const { member } = useWallet();
  const id = useId();
  const final = useRef<HTMLDivElement>(null);
  const aviso = useRef<HTMLParagraphElement>(null);
  const [eleccion, setEleccion] = useState<Eleccion | null>(null);
  const [abierto, setAbierto] = useState(() => yaAbierto(tx));
  const [elegido, setElegido] = useState<number | null>(null);
  const [ocupada, setOcupada] = useState(false);
  const [problema, setProblema] = useState("");
  const [fallo, setFallo] = useState(false);
  const [hecha, setHecha] = useState<Extract<Lectura, { match: true }> | null>(null);
  // Sube para volver a pedir los números: al terminar el descanso, o si no llegaron.
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    let sigue = true;
    forumApi<Eleccion>(`account/ledger-reads?tx=${encodeURIComponent(tx)}`)
      .then((e) => { if (sigue) { setEleccion(e); setFallo(false); setProblema(""); } })
      .catch((err) => { if (sigue) setProblema(decir(err)); });
    return () => { sigue = false; };
  }, [tx, vuelta]);

  // Cuando la pregunta termina de descansar, vuelve sola.
  const espera = eleccion?.wait ?? 0;
  useEffect(() => {
    if (!espera) return;
    const reloj = setTimeout(() => setVuelta((v) => v + 1), espera * 1000 + 500);
    return () => clearTimeout(reloj);
  }, [espera]);

  // Los números salen después de ir al explorador. Con el enlace abierto desde el
  // menú del navegador no hay toque que ver: cuenta también que la página se ocultó.
  const fue = () => { anotarAbierto(tx); setAbierto(true); };
  useEffect(() => {
    const alOcultarse = () => { if (document.visibilityState === "hidden") { anotarAbierto(tx); setAbierto(true); } };
    document.addEventListener("visibilitychange", alOcultarse);
    return () => document.removeEventListener("visibilitychange", alOcultarse);
  }, [tx]);

  // Los números desaparecen al contestar: el foco pasa a lo que salió en su lugar.
  useEffect(() => { if (hecha) final.current?.focus(); }, [hecha]);
  useEffect(() => { if (fallo) aviso.current?.focus(); }, [fallo]);

  const comprobar = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupada || elegido === null) return;
    setOcupada(true);
    setProblema("");
    try {
      const r = await forumApi<Lectura>("account/ledger-reads", { method: "POST", body: { tx, ledger: elegido } });
      if (!r.match) {
        setElegido(null);
        setFallo(r.match === false);
        if (r.match === false) say("fallo");
        setEleccion(r.wait ? { choices: [], wait: r.wait } : null);
        if (!r.wait) setVuelta((v) => v + 1);
        return;
      }
      setHecha(r);
      avisarLectura();
      if (!r.grew) return say("chico");
      // Como al votar (components/MomentoDelFan.tsx): suena su tonada, y solo si se terminó hay fiesta grande.
      if (terminada({ piece: "read", stage: r.stage })) void celebrate(5);
      else if (soundEnabled()) audition(notasDePieza("read", r.stage));
      if (member) yaVista(member.address, "read", r.stage);
    } catch (err) {
      setProblema(decir(err));
    } finally {
      setOcupada(false);
    }
  };

  return (
    <Hoja titulo={t.titulo} bajo={<><strong>{nombre}</strong>{todos.comun.punto}{tema}</>} onClose={onClose}>
      {hecha ? (
        <div className="lectura-hecha" ref={final} tabIndex={-1} data-crecio={hecha.grew || undefined}>
          <PiezaDeMision pieza="read" etapa={hecha.stage} size={132} />
          <p className="lectura-si"><strong>{t.si}</strong> {hecha.again ? t.otraVez : hecha.grew ? t.crecio(objeto) : t.paso(objeto)}</p>
          {hecha.waiting > 0 && <p className="note">{todos.misiones.pieza.esperan(hecha.waiting)}</p>}
          {hecha.ready && <p className="note">{todos.misiones.pieza.lista}</p>}
          <div className="sheet-actions">
            <button type="button" onClick={onClose}>{t.volver}</button>
            <Enlace href={MISIONES}>{t.misiones}</Enlace>
          </div>
        </div>
      ) : (
        <>
          <p>{t.entrada(objeto)}</p>
          {/* Primero qué va a buscar: en un celular, el explorador tapa la hoja. */}
          <ol className="lectura-pasos">
            <li><GuiaDelLedger /></li>
            <li>
              <EnlaceAfuera sinFlecha className="button-link" href={enlaceDeTransaccion(cadena, tx)!} onClick={fue} onAuxClick={fue}>
                {t.abrir}
              </EnlaceAfuera>
              <span className="note">{todos.cadena.aviso}</span>
            </li>
            <li>
              {espera > 0 ? (
                <p className="lectura-descansa" ref={aviso} tabIndex={-1}>{(fallo ? t.no : t.descansa)(minutos(espera))}</p>
              ) : !abierto ? (
                <p>{t.primero}</p>
              ) : eleccion ? (
                <form onSubmit={(e) => void comprobar(e)}>
                  <fieldset className="lectura-opciones">
                    <legend>{t.elige}</legend>
                    {eleccion.choices.map((n) => (
                      <label key={n}>
                        <input type="radio" name={`${id}-n`} value={n} checked={elegido === n} onChange={() => { cue("tap"); setElegido(n); }} />
                        <span>{n}</span>
                      </label>
                    ))}
                  </fieldset>
                  <button type="submit" disabled={ocupada || elegido === null}>{ocupada ? t.comprobando : t.comprobar}</button>
                </form>
              ) : problema ? (
                <button type="button" className="secondary" onClick={() => { setProblema(""); setVuelta((v) => v + 1); }}>{t.reintentar}</button>
              ) : <p className="note">{todos.comun.cargando}</p>}
            </li>
          </ol>
          <p role="alert" className={problema ? "sheet-error" : "lectura-vacia"}>{problema}</p>
          <p><Enlace href={AYUDA_DEL_LEDGER}>{t.paraQue}</Enlace></p>
          <p className="note">{t.guarda}</p>
        </>
      )}
    </Hoja>
  );
}
