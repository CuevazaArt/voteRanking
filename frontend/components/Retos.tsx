"use client";
import { useEffect, useRef, useState } from "react";
import { confirmar } from "@/lib/confirmar";
import { forumApi, ForumProblem } from "@/lib/forumApi";
import { MIS_RETOS, rutaDelReto, rutaDeLaSala } from "@/lib/rutas";
import { say } from "@/lib/sound";
import {
  CLAVE_DE_PENDIENTES, conPendiente, DIAS_DE_UN_RETO, diasQueQuedan, fraseDelReto, imagenDelReto, leerPendientes, sinPendiente, type MiReto, type Pendiente, type Reto,
} from "@/lib/social";
import AvatarConFoto from "./AvatarConFoto";
import BotonCompartir from "./Compartir";
import { Enlace, useDecir, useIdioma, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import Rico from "./Rico";
import { pedirRetos, useMisRetos } from "./useMisRetos";
import { useWallet } from "./WalletProvider";

// Los retos entre fans (docs/RETOS_Y_PERFIL.md): crear uno después de votar, mandar la
// respuesta a quien te retó y la lista de los tuyos en Trove. Nada de esto toca el voto:
// quien contesta vota antes, con su propia firma, y el servidor lee ese voto.

/** Dos banderines que se encuentran: el signo de los retos. Dibujo propio; es adorno. */
export function SignoDeReto({ size = 20 }: { size?: number }) {
  return (
    <svg className="signo-reto" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path d="M5 21 9.5 4.5M19 21 14.5 4.5" />
      <path className="signo-reto-a" d="M9.2 5.6 2.6 7.2l3 2.6-1 3.8 3.2-1.5z" />
      <path className="signo-reto-b" d="M14.8 5.6l6.6 1.6-3 2.6 1 3.8-3.2-1.5z" />
    </svg>
  );
}

// ---- El reto que abrió este navegador y todavía no contesta ----

const guardar = (lista: Pendiente[]) => { try { localStorage.setItem(CLAVE_DE_PENDIENTES, JSON.stringify(lista)); } catch { /* sin guardarlo, puede volver a abrir el enlace */ } };
const pendientes = () => { try { return leerPendientes(localStorage.getItem(CLAVE_DE_PENDIENTES), Date.now()); } catch { return []; } };
export const recordarReto = (reto: Reto) =>
  guardar(conPendiente(pendientes(), { code: reto.code, topic: reto.topic, apodo: reto.nickname, hasta: reto.expires_at }));
export const olvidarReto = (code: string) => guardar(sinPendiente(pendientes(), code));

/** El botón "Reta a un amigo", ya con el voto contado. Antes de crear nada dice qué se va a ver. */
export function RetarAUnAmigo({ topic, candidate, nombre }: { topic: string; candidate: string; nombre: string }) {
  const { member, social } = useWallet();
  const todos = useTextos();
  const t = todos.social.crear;
  const idioma = useIdioma();
  const decir = useDecir();
  const [abierto, setAbierto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState("");
  const [oculto, setOculto] = useState(Boolean(member?.votes_hidden));
  const [reto, setReto] = useState<MiReto | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => { setOculto(Boolean(member?.votes_hidden)); }, [member?.votes_hidden]);
  useEffect(() => { if (abierto) caja.current?.focus(); }, [abierto, reto]);
  if (!social || !member) return null;

  async function crear() {
    if (ocupado) return;
    setOcupado(true); setProblema("");
    try {
      setReto(await forumApi<MiReto>(`account/challenges?lang=${idioma}`, { method: "POST", body: { topic, show_anyway: oculto } }));
      say("chico");
      void pedirRetos(member!.address, idioma, true);
    } catch (err) {
      const code = err instanceof ForumProblem ? err.code : "";
      // Los ocultó en otra pestaña: ahora sí lee qué se vería, y decide otra vez.
      if (code === "votes_hidden") setOculto(true);
      else setProblema(code === "no_vote" ? t.espera : decir(err, t.fallo));
    } finally {
      setOcupado(false);
    }
  }

  if (!abierto) {
    return <button type="button" className="secondary reta" onClick={() => setAbierto(true)}><SignoDeReto />{t.boton}</button>;
  }
  // La frase sale del código: antes de crear el enlace todavía no hay ninguna.
  const frase = reto && todos.social.nombres.retos[fraseDelReto(reto.code)];
  return (
    <div ref={caja} className="reto-caja" role="group" aria-label={frase ?? t.boton} tabIndex={-1}>
      <p className="reto-nombre"><SignoDeReto size={26} />{frase ?? t.boton}</p>
      {reto && frase ? (
        <>
          <p role="status">{t.listo}</p>
          <BotonCompartir destino={rutaDelReto(reto.code)} imagen={imagenDelReto(reto)} sobre={reto.name}
                          texto={t.texto(reto.name, reto.title, frase)}>{t.compartir}</BotonCompartir>
        </>
      ) : (
        <>
          <p className={oculto ? "reto-aviso" : undefined}>
            <Rico frase={oculto ? t.oculto : t.que(DIAS_DE_UN_RETO)} con={{ nombre: <strong>{nombre}</strong> }} />
          </p>
          <div className="sheet-actions">
            <button type="button" disabled={ocupado} onClick={() => void crear()}>{oculto ? t.siOculto : t.si}</button>
            <button type="button" className="secondary" onClick={() => setAbierto(false)}>{t.no}</button>
          </div>
        </>
      )}
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </div>
  );
}

/** Lo que se le ofrece a quien llegó por un reto y ya votó: mandar su respuesta, o no. Un toque, nunca solo. */
export function MandarRespuesta({ code, apodo, nombre, alMandar, alNo }: {
  code: string; apodo: string;
  /** Por quién votó, para que lea qué se va a ver. */
  nombre: string;
  alMandar(reto: Reto): void; alNo(): void;
}) {
  const { member } = useWallet();
  const t = useTextos().social.responder;
  const idioma = useIdioma();
  const decir = useDecir();
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState("");
  const [oculto, setOculto] = useState(false);
  const esconde = oculto || Boolean(member?.votes_hidden);

  async function mandar() {
    if (ocupado) return;
    setOcupado(true); setProblema("");
    try {
      const reto = await forumApi<Reto>(`challenges/${code}/answer?lang=${idioma}`, { method: "POST", body: { show_anyway: esconde } });
      olvidarReto(code);
      say("chico");
      alMandar(reto);
    } catch (err) {
      if (err instanceof ForumProblem && err.code === "votes_hidden") setOculto(true);
      else setProblema(decir(err, t.fallo));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="reto-caja" role="group" aria-label={t.titulo(apodo)}>
      <p className="reto-nombre"><SignoDeReto size={26} />{t.titulo(apodo)}</p>
      <p className={esconde ? "reto-aviso" : undefined}><Rico frase={(esconde ? t.oculto : t.que)(apodo)} con={{ nombre: <strong>{nombre}</strong> }} /></p>
      <div className="sheet-actions">
        <button type="button" disabled={ocupado} onClick={() => void mandar()}>{esconde ? t.enviarOculto : t.enviar}</button>
        <button type="button" className="secondary" onClick={() => { olvidarReto(code); alNo(); }}>{t.no}</button>
      </div>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </div>
  );
}

/** En la hoja del voto: si llegó por un reto de este tema, le ofrece mandar su respuesta. */
export function ResponderAlReto({ topic, nombre }: { topic: string; nombre: string }) {
  const { member } = useWallet();
  const t = useTextos().social;
  const [reto, setReto] = useState<Pendiente | null>(null);
  const [mandado, setMandado] = useState<Reto | null>(null);
  useEffect(() => { setReto(pendientes().find((p) => p.topic === topic) ?? null); }, [topic]);
  if (mandado) {
    return (
      <p role="status" className="reto-mandado">
        {mandado.answer?.together && <strong>{t.enlace.juntos} </strong>}{t.responder.enviada(mandado.nickname)}
      </p>
    );
  }
  // De 13 a 17 años no se manda ninguna respuesta: aquí no sale nada.
  if (!reto || member?.age !== "adult") return null;
  return <MandarRespuesta code={reto.code} apodo={reto.apodo} nombre={nombre} alMandar={setMandado} alNo={() => setReto(null)} />;
}

// ---- Lo de quien retó, en Trove ----

/** El aviso de que contestaron, arriba de Trove. */
export function AvisoDeRetos() {
  const { nuevas } = useMisRetos();
  const t = useTextos().social.mios;
  if (!nuevas) return null;
  return (
    <p className="aviso-de-retos" role="status">
      <SignoDeReto size={24} /><span>{t.nuevas(nuevas)}</span> <Enlace href={MIS_RETOS}>{t.ver}</Enlace>
    </p>
  );
}

/** Sus retos vigentes, con lo que le contestaron. Sin retos no sale nada. */
export default function MisRetos() {
  const { retos, visto, entendido, nuevas } = useMisRetos();
  const t = useTextos().social;
  // Lo nuevo sigue marcado mientras no salga de aquí, aunque ya se dé por visto.
  const [marca, setMarca] = useState<number | null>(null);
  const lista = useRef<HTMLElement>(null);
  useEffect(() => { if (retos && marca === null) setMarca(visto); }, [retos, marca, visto]);
  // Se dan por vistas cuando la lista de verdad estuvo en la pantalla. Asomarse al pie, bajo la barra,
  // no cuenta: con la cabecera de un renglón el aviso se quitaba solo, sin que nadie la leyera.
  useEffect(() => {
    const el = lista.current;
    if (!el || !nuevas || typeof IntersectionObserver === "undefined") return;
    const mira = new IntersectionObserver((v) => { if (v.some((x) => x.isIntersecting)) entendido(); }, { threshold: 0.2, rootMargin: "0px 0px -30% 0px" });
    mira.observe(el);
    return () => mira.disconnect();
  }, [nuevas, entendido]);
  if (!retos?.challenges.length) return null;
  return (
    <section ref={lista} id="challenges" className="card mis-retos" aria-labelledby="mis-retos-titulo">
      <h2 id="mis-retos-titulo"><SignoDeReto size={26} />{t.mios.titulo}</h2>
      <p className="note">{t.mios.nota}</p>
      <ul>{retos.challenges.map((r) => <UnReto key={r.code} reto={r} visto={marca ?? visto} />)}</ul>
    </section>
  );
}

function UnReto({ reto, visto }: { reto: MiReto; visto: number }) {
  const todos = useTextos();
  const t = todos.social.mios;
  const { member } = useWallet();
  const idioma = useIdioma();
  const decir = useDecir();
  const [problema, setProblema] = useState("");
  const [ahora] = useState(() => Date.now());

  async function cancelar() {
    // La acción ya se llama "cancelar": el botón que no hace nada dice otra cosa.
    if (!(await confirmar({ accion: t.cancelar, texto: t.seguro, quedarse: todos.confirmar.conservar }))) return;
    setProblema("");
    try {
      await forumApi(`account/challenges/${reto.code}`, { method: "DELETE" });
      if (member) await pedirRetos(member.address, idioma, true);
    } catch (err) {
      setProblema(decir(err, t.fallo));
    }
  }

  return (
    <li className="mi-reto">
      <div className="mi-reto-cabeza">
        <PostuladoImagen slug={reto.candidate} size={56} />
        <div>
          <h3><Enlace href={rutaDelReto(reto.code)}><span lang={reto.lang_of?.name}>{reto.name}</span></Enlace></h3>
          <p className="note"><span lang={reto.lang_of?.title}>{reto.title}</span><span className="mi-reto-queda">{t.quedan(diasQueQuedan(reto.expires_at, ahora))}</span></p>
        </div>
      </div>
      {reto.answers.length === 0 ? <p>{t.nadie}</p> : (
        <ul className="respuestas">
          {reto.answers.map((a) => (
            <li key={`${a.nickname}/${a.at}`} data-juntos={a.together || undefined}>
              <AvatarConFoto address={a.avatar} foto={a.photo} size={36} />
              <span>
                <strong>{a.nickname}</strong>{" "}
                {Date.parse(a.at) > visto && <span className="dicho-que mi-dicho-nueva">{t.nueva}</span>}
                <span className="respuesta-que">
                  {a.together ? t.juntos : <Rico frase={t.distintos} con={{ nombre: <strong lang={a.lang_of?.name}>{a.name}</strong> }} />}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="mi-reto-acciones">
        <BotonCompartir breve destino={rutaDelReto(reto.code)} imagen={imagenDelReto(reto)} sobre={reto.name}
                        texto={todos.social.crear.texto(reto.name, reto.title, todos.social.nombres.retos[fraseDelReto(reto.code)])}>{todos.social.crear.compartir}</BotonCompartir>
        {reto.answers.some((a) => !a.together) && <Enlace href={rutaDeLaSala(reto.topic)}>{todos.social.enlace.sala}</Enlace>}
        <button type="button" className="link-button" onClick={() => void cancelar()}>{t.cancelar}</button>
      </div>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </li>
  );
}
