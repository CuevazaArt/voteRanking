"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { celebrate, soundEnabled } from "@/lib/celebrate";
import { enlaceDeTransaccion } from "@/lib/explorador";
import { forumApi } from "@/lib/forumApi";
import { alcanza, avisarLectura, cifras, type Lectura } from "@/lib/lecturas";
import { terminada } from "@/lib/misiones";
import { notasDePieza } from "@/lib/misiones/sonidos";
import { MISIONES } from "@/lib/rutas";
import { audition, cue } from "@/lib/sound";
import { Fecha } from "./Fecha";
import Hoja from "./Hoja";
import { Enlace, useDecir, useTextos } from "./Idioma";
import PiezaDeMision from "./PiezaDeMision";
import Rico from "./Rico";
import { yaVista } from "./useMisiones";
import VotoEnLaCadena from "./VotoEnLaCadena";
import { useWallet } from "./WalletProvider";

// La prueba de lectura (docs/MISIONES.md): en cada favorito de Trove, un botón
// para ir a leer ese voto en el explorador público y traer su número de ledger.
// Cada voto hace crecer la pieza una sola vez, y fallar no cuesta nada.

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
  const campo = useRef<HTMLInputElement>(null);
  const final = useRef<HTMLDivElement>(null);
  const [texto, setTexto] = useState("");
  const [ocupada, setOcupada] = useState(false);
  const [problema, setProblema] = useState("");
  const [hecha, setHecha] = useState<Extract<Lectura, { match: true }> | null>(null);

  // El campo desaparece al acertar: el foco pasa a lo que ganó.
  useEffect(() => { if (hecha) final.current?.focus(); }, [hecha]);

  const comprobar = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupada) return;
    if (!alcanza(texto)) { setProblema(t.faltan); campo.current?.focus(); return; }
    setOcupada(true);
    setProblema("");
    try {
      const r = await forumApi<Lectura>("account/ledger-reads", { method: "POST", body: { tx, ledger: cifras(texto).slice(-16) } });
      if (!r.match) {
        setProblema(t.no);
        campo.current?.select();
        return;
      }
      setHecha(r);
      avisarLectura();
      if (!r.grew) return cue("rise");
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
          <div className="sheet-actions">
            <button type="button" onClick={onClose}>{t.volver}</button>
            <Enlace href={MISIONES}>{t.misiones}</Enlace>
          </div>
        </div>
      ) : (
        <>
          <p>{t.entrada(objeto)}</p>
          <ol className="lectura-pasos">
            <li>
              <a className="button-link" href={enlaceDeTransaccion(cadena, tx)!} target="_blank" rel="noopener noreferrer">
                {t.abrir}<span className="sr-only"> ({todos.compartir.nuevaPestana})</span>
              </a>
              <span className="note">{todos.cadena.aviso}</span>
            </li>
            <li>{t.busca}</li>
            <li>
              <form onSubmit={(e) => void comprobar(e)} noValidate>
                <label htmlFor={`${id}-n`}>{t.campo}</label>
                <span className="lectura-campo">
                  <input id={`${id}-n`} ref={campo} value={texto} onChange={(e) => { setTexto(e.target.value); setProblema(""); }}
                         inputMode="numeric" autoComplete="off" maxLength={24} aria-invalid={problema ? true : undefined}
                         aria-describedby={problema ? `${id}-p` : undefined} />
                  <button type="submit" disabled={ocupada}>{ocupada ? t.comprobando : t.comprobar}</button>
                </span>
              </form>
            </li>
          </ol>
          <p id={`${id}-p`} role="alert" className={problema ? "sheet-error" : "lectura-vacia"}>{problema}</p>
          <p className="note">{t.guarda}</p>
        </>
      )}
    </Hoja>
  );
}
