"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { Enlace, useDecir, useIdioma, useTextos } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { useWallet } from "@/components/WalletProvider";
import {
  botones, esLoMismo, motivoConocido, PAGINA_DE_REGLAS, siguePorElCaminoDeSiempre,
  type Boton, type Peticion, type Respuesta, type Texto, type TipoDePropuesta,
} from "@/lib/asistente";
import { rutaDelHilo } from "@/lib/rutas";

type Opciones = {
  kind: TipoDePropuesta;
  /** El tema de un candidato. */
  sobre?: { galaxy: string; topic: string };
  /** Lo escrito ahora mismo en el formulario. */
  escrito: Texto;
  /** Publica por el camino de siempre y dice en qué hilo quedó. */
  publicar(texto: Texto): Promise<number>;
  /** El campo al que vuelve quien quiere cambiar su texto. */
  campo: string;
};
type Paso = { revisado: Texto; respuesta: Respuesta } | null;

// El asistente de propuestas en un formulario (docs/ASISTENTE.md). Apagado en
// el lector, `encendido` es falso y el formulario se queda exactamente como
// estaba. Encendido, `enviar` pregunta primero: lo verde se publica sin más
// pasos y lo demás abre el panel con una línea y botones.
export function useAsistente({ kind, sobre, escrito, publicar, campo }: Opciones) {
  const { assistant } = useWallet();
  const { member } = useForum();
  const idioma = useIdioma();
  const decir = useDecir();
  const [paso, setPaso] = useState<Paso>(null);
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState("");
  const [listo, setListo] = useState<{ hilo: number; sinAsistente: boolean } | null>(null);
  const [peticiones, setPeticiones] = useState<Peticion[]>([]);
  const encendido = assistant && member !== null;

  const cargar = useCallback(async () => {
    try {
      setPeticiones((await forumApi<Peticion[]>("proposal-checks")).filter((p) => p.kind === kind));
    } catch { /* la lista es un extra: sin ella el formulario funciona igual */ }
  }, [kind]);
  useEffect(() => { if (encendido) void cargar(); }, [encendido, cargar]);

  async function hacer(accion: () => Promise<void>) {
    setProblema("");
    setListo(null);
    setOcupado(true);
    try {
      await accion();
    } catch (err) {
      setProblema(decir(err));
    } finally {
      setOcupado(false);
    }
  }
  async function dejarPasar(texto: Texto, sinAsistente = false) {
    const hilo = await publicar(texto);
    setPaso(null);
    setListo({ hilo, sinAsistente });
  }
  const enviar = () => hacer(async () => {
    setPaso(null);
    let respuesta: Respuesta;
    try {
      respuesta = await forumApi<Respuesta>("proposal-checks", { method: "POST", body: { kind, ...escrito, ...sobre, lang: idioma } });
    } catch (err) {
      if (!siguePorElCaminoDeSiempre((err as ForumProblem).code)) throw err;
      return dejarPasar(escrito, true);
    }
    if (respuesta.light === "green") return dejarPasar(escrito);
    setPaso({ revisado: escrito, respuesta });
  });
  const pulsar = (boton: Boton) => {
    if (!paso) return;
    const { revisado, respuesta } = paso;
    if (boton === "cambiar") {
      setPaso(null);
      document.getElementById(campo)?.focus();
    } else if (boton === "persona") {
      void hacer(async () => {
        const pedida = await forumApi<Respuesta>(`proposal-checks/${respuesta.id}/person`, { method: "POST", body: {} });
        setPaso({ revisado, respuesta: pedida });
        await cargar();
      });
    } else {
      void hacer(() => dejarPasar(boton === "usar" && respuesta.suggestion ? respuesta.suggestion : revisado));
    }
  };

  const vigente = paso && esLoMismo(paso.revisado, escrito) ? paso.respuesta : null;
  const panel = encendido && (
    <>
      <Aviso />
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      {listo && <Listo {...listo} />}
      {vigente && <Panel key={vigente.id} respuesta={vigente} ocupado={ocupado} onPulsar={pulsar} />}
      <Peticiones lista={peticiones} />
    </>
  );
  return { encendido, ocupado, enviar, panel };
}

/** Qué pasa con lo que se escribe, dicho antes de mandarlo. */
function Aviso() {
  return <p className="note">{useTextos().asistente.aviso}</p>;
}

function Listo({ hilo, sinAsistente }: { hilo: number; sinAsistente: boolean }) {
  const t = useTextos().asistente;
  const caja = useRef<HTMLDivElement>(null);
  // El botón que se tocó ya no está: el foco pasa a lo que ocurrió.
  useEffect(() => { caja.current?.focus(); }, []);
  return (
    <div className="asistente asistente-green" role="status" ref={caja} tabIndex={-1}>
      <p><strong>{sinAsistente ? t.sinAsistente : t.listo}</strong></p>
      <p><Rico frase={t.verHilo} con={{ ver: (texto) => <Enlace href={rutaDelHilo(hilo)}>{texto}</Enlace> }} /></p>
    </div>
  );
}

function Panel({ respuesta: r, ocupado, onPulsar }: { respuesta: Respuesta; ocupado: boolean; onPulsar(b: Boton): void }) {
  const t = useTextos().asistente;
  const titulo = useRef<HTMLHeadingElement>(null);
  const { que, como } = t.motivos[motivoConocido(r.reason)];
  const rojo = r.light === "red";
  // Quien usa lector de pantalla o teclado llega a la respuesta sin buscarla, y
  // también cuando su petición quedó enviada y el botón desaparece.
  useEffect(() => { titulo.current?.focus(); }, [r.review]);
  const estado = r.review === "declined" ? t.yaRespondida : r.review === "waiting" ? t.pedida : "";
  return (
    <section className={`asistente asistente-${r.light}`} aria-labelledby="asistente-titulo">
      <p className="asistente-luz"><span aria-hidden="true" />{t.luces[r.light]}</p>
      <h3 id="asistente-titulo" ref={titulo} tabIndex={-1}>{rojo ? t.no : r.suggestion ? t.asiSi : t.conElEquipo}</h3>
      <p>
        {que}{" "}{como}
        {PAGINA_DE_REGLAS && <>{" "}<Enlace href={PAGINA_DE_REGLAS}>{t.porQue}</Enlace></>}
      </p>
      {r.suggestion && (
        <figure>
          <figcaption>{rojo ? t.alternativa : t.version}</figcaption>
          <blockquote><strong>{r.suggestion.title}</strong><br />{r.suggestion.text}</blockquote>
        </figure>
      )}
      {!rojo && !r.suggestion && <p>{t.laVeElEquipo}</p>}
      {estado && <p role="status"><strong>{estado}</strong></p>}
      <div className="sheet-actions">
        {botones(r).map((b, i) => (
          <button key={b} type="button" className={b === "cambiar" ? "link-button" : i === 0 ? undefined : "secondary"}
                  disabled={ocupado} onClick={() => onPulsar(b)}>{t[b]}</button>
        ))}
      </div>
    </section>
  );
}

/** Lo que el fan pidió que viera una persona, y qué contestó. */
function Peticiones({ lista }: { lista: Peticion[] }) {
  const t = useTextos().asistente.peticiones;
  if (lista.length === 0) return null;
  return (
    <section className="asistente-peticiones" aria-labelledby="peticiones-titulo">
      <h3 id="peticiones-titulo">{t.titulo}</h3>
      <ul>
        {lista.map((p) => (
          <li key={p.id}>
            <strong>{t.estados[p.review]}</strong>{" "}
            {p.thread_id ? <Enlace href={rutaDelHilo(p.thread_id)}>{p.title}</Enlace> : p.title}
            {p.reason && <span className="note"> {t.dice(p.reason)}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
