"use client";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { motion } from "motion/react";
import { alVerse } from "@/lib/alVerse";
import { celebrate } from "@/lib/celebrate";
import type { Escritura } from "@/lib/escritura";
import type { Comentario } from "@/lib/comentarios";
import { checkLength, LIMITS } from "@/lib/forum";
import type { Idioma } from "@/lib/i18n/idiomas";
import { idiomaDelTexto } from "@/lib/idiomaDelTexto";
import { forumApi, type ForumProblem } from "@/lib/forumApi";
import { etapas, type Misiones } from "@/lib/misiones";
import { aspectoDe, esLaUltima } from "@/lib/misiones/dibujos";
import { hayPremio, pistaDelAvance, premioDelVoto, type Premio } from "@/lib/misiones/premio";
import { notasDePieza } from "@/lib/misiones/sonidos";
import {
  CLAVE_DE_VOTOS_DE_HOY, LARGO_DE_LA_FRASE, otroVotoDeHoy, tiemposDelMomento, VOTOS_PARA_LA_BREVE, type Fase,
} from "@/lib/momento";
import { useReducedMotion } from "@/lib/motion";
import { audition, say, soundEnabled } from "@/lib/sound";
import Avatar from "./Avatar";
import AvatarConFoto from "./AvatarConFoto";
import { ElegirEscritura } from "./ComoSeEscribio";
import { Enlace, useDecir, useIdioma, useTextos } from "./Idioma";
import { IdiomaDelTexto } from "./IdiomaDelTexto";
import { medir } from "./Medicion";
import PiezaDeMision from "./PiezaDeMision";
import PostuladoImagen from "./PostuladoImagen";
import { useWallet } from "./WalletProvider";
import { MISIONES, rutaDelTema } from "@/lib/rutas";

// El momento del fan (docs/MOMENTO_DEL_FAN.md; puntos 41 y 20 de la revisión
// de la alpha). Pedido de la revisión de la alpha: al concluir la votación, en
// el escenario o en la piñata sale el avatar de la persona, que se integra a
// la fiesta, y luego lo que ganó, si ganó algo.
//
// Va dentro de la hoja del voto, con la fiesta encima:
//   1. el avatar del fan salta al escenario y abraza a su favorito;
//   2. sale lo que ganó: las piezas de misión que crecieron con este voto;
//   3. puede dejarle una frase a su favorito, que sale en los comentarios.
// Después viene Your Ribbon (CintaTrasVotar), cuando la fiesta termina.
//
// Todo lo ve solo quien votó. Con las animaciones en pausa sale lo mismo, sin
// moverse: es información, no adorno.

export type Momento = {
  fase: Fase;
  /** Lo que ganó; null mientras llega, si no hay sesión o si no se pudo leer. */
  premio: Premio | null;
  /** La frase que le dejó a su favorito en este voto. */
  frase: string;
  ponFrase(texto: string): void;
  /** Cuenta un voto más de hoy y dice si la fiesta va en su versión breve. Se llama al confirmarse el voto. */
  otroVoto(): boolean;
};

/**
 * El reloj y los datos del momento. `abierta`: la hoja está abierta (ahí se
 * lee la estantería de antes). `activo`: el voto ya se confirmó.
 */
export function useMomento({ abierta, activo, fuerza, galaxy, topic, fiestaAcabo, practica }: {
  abierta: boolean; activo: boolean; fuerza: number; galaxy: string; topic: string; fiestaAcabo: boolean; practica: boolean;
}): Momento {
  const { member } = useWallet();
  const idioma = useIdioma();
  const quieto = useReducedMotion();
  const quien = member?.address ?? null;
  const antes = useRef<Misiones | null>(null);
  const breve = useRef(false);
  const [fase, setFase] = useState<Fase>("espera");
  const [premio, setPremio] = useState<Premio | null>(null);
  const [frase, ponFrase] = useState("");

  // La estantería de antes: al abrir la hoja, con la sesión.
  useEffect(() => {
    if (!abierta || !quien || practica) { antes.current = null; return; }
    let vivo = true;
    forumApi<Misiones>(`account/missions?lang=${idioma}`).then((m) => { if (vivo) antes.current = m; }).catch(() => undefined);
    return () => { vivo = false; };
  }, [abierta, quien, practica, idioma]);

  const otroVoto = useCallback(() => {
    let cuenta = 1;
    try {
      const { cuenta: n, guardar } = otroVotoDeHoy(window.localStorage.getItem(CLAVE_DE_VOTOS_DE_HOY));
      window.localStorage.setItem(CLAVE_DE_VOTOS_DE_HOY, guardar);
      cuenta = n;
    } catch {
      // Sin almacenamiento: siempre la función completa.
    }
    breve.current = cuenta >= VOTOS_PARA_LA_BREVE;
    return breve.current;
  }, []);

  // El reloj: entra el avatar, luego el premio.
  useEffect(() => {
    if (!activo) { setFase("espera"); setPremio(null); ponFrase(""); return; }
    if (quieto) { setFase("premio"); return; }
    const { avatar, premio: alPremio } = tiemposDelMomento(fuerza, breve.current);
    // El mismo reloj que la fiesta: si el voto se confirma con la persona en Xaman, empieza cuando vuelve.
    let citas: ReturnType<typeof setTimeout>[] = [];
    const olvida = alVerse(() => {
      citas = [setTimeout(() => setFase((f) => (f === "espera" ? "entra" : f)), avatar * 1000), setTimeout(() => setFase("premio"), alPremio * 1000)];
    });
    return () => { olvida(); citas.forEach(clearTimeout); };
  }, [activo, quieto, fuerza]);
  // Si la fiesta terminó antes (la cortaron, o no hubo), nada se queda esperando.
  useEffect(() => { if (activo && fiestaAcabo) setFase("premio"); }, [activo, fiestaAcabo]);

  // Lo que ganó: la estantería de después contra la de antes.
  useEffect(() => {
    if (!activo || !quien || practica) return;
    let vivo = true;
    const desde = Date.now();
    forumApi<Misiones>(`account/missions?lang=${idioma}`).then((despues) => {
      if (!vivo) return;
      setPremio(premioDelVoto(antes.current, despues, { galaxy, topic }, desde));
      antes.current = despues;
      // Ya lo vio aquí: su estantería no lo vuelve a anunciar como nuevo (components/useMisiones.ts).
      try { window.localStorage.setItem(`vr-misiones:${quien}`, JSON.stringify(etapas(despues.pieces))); } catch { /* sin almacenamiento */ }
    }).catch(() => undefined);
    return () => { vivo = false; };
  }, [activo, quien, practica, idioma, galaxy, topic]);

  // Al salir el premio: suena la tonada de la pieza que creció y, si alguna se terminó, la fiesta sube de nivel.
  const festejado = useRef(false);
  useEffect(() => {
    if (!activo) { festejado.current = false; return; }
    if (fase !== "premio" || !premio || festejado.current) return;
    festejado.current = true;
    const [primera] = premio.subieron;
    if (premio.completo) void celebrate(5);
    else if (primera && soundEnabled()) audition(notasDePieza(primera.piece, primera.a));
  }, [activo, fase, premio]);

  return { fase, premio, frase, ponFrase, otroVoto };
}

/** El escenario: el favorito bajo el reflector y el avatar del fan, que salta a abrazarlo. */
export function EscenaDelFan({ momento, slug, nombre, color, muestra }: {
  momento: Momento; slug: string; nombre: string; color?: string;
  /** Para la página de prueba: un fan inventado en lugar de quien mira. */
  muestra?: { address: string; apodo: string };
}) {
  const t = useTextos().momento;
  const quieto = useReducedMotion();
  const wallet = useWallet();
  const address = muestra?.address ?? wallet.address;
  const member = muestra ? null : wallet.member;
  const dentro = quieto || momento.fase !== "espera";
  const apodo = muestra?.apodo ?? member?.nickname;
  return (
    <div className="momento" data-fase={momento.fase} data-completo={momento.premio?.completo || undefined}>
      <div className="momento-escena" aria-hidden="true" style={{ "--accent": color } as CSSProperties}>
        <span className="momento-rayos" />
        <span className="momento-luz" />
        <motion.span className="momento-favorito" initial={false}
                     animate={dentro && !quieto ? { y: [0, -12, 0], rotate: [0, 4, 0] } : { y: 0 }}
                     transition={{ duration: 0.6, delay: 0.42 }}>
          <PostuladoImagen slug={slug} size={96} />
        </motion.span>
        <motion.span className="momento-fan" initial={false}
                     animate={dentro ? { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 } : { opacity: 0, x: -90, y: 70, rotate: -28, scale: 0.5 }}
                     transition={quieto ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 13 }}>
          <AvatarConFoto address={address} foto={member?.photo?.url} size={64} />
          {dentro && (
            <>
              <svg className="momento-brazos" width="30" height="28" viewBox="0 0 30 28">
                <path d="M3 6Q15 1 26 8M3 22Q15 27 26 20" fill="none" stroke="var(--tinta)" strokeWidth="8" strokeLinecap="round" />
                <path d="M3 6Q15 1 26 8M3 22Q15 27 26 20" fill="none" stroke="var(--text)" strokeWidth="5" strokeLinecap="round" />
              </svg>
              <svg className="momento-corazon" width="18" height="18" viewBox="0 0 18 18">
                <path d="M9 16L2 8.6A3.9 3.9 0 0 1 9 5A3.9 3.9 0 0 1 16 8.6Z" fill="var(--rosa)" stroke="var(--tinta)" strokeWidth="1.4" />
              </svg>
            </>
          )}
        </motion.span>
        {momento.frase && <span className="momento-globo">{momento.frase}</span>}
        <span className="momento-tarima" />
      </div>
      <p className="momento-dice" role="status">{dentro ? (apodo ? t.entra(apodo, nombre) : t.entraTu(nombre)) : ""}</p>
    </div>
  );
}

/** Lo que ganó con este voto, y el campo para dejarle una frase a su favorito. */
export function PremioDelFan({ momento, topic, candidate, nombre, practica, alComentar, alSalir, muestra, parte }: {
  momento: Momento; topic: string; candidate: string; nombre: string; practica: boolean; alSalir(): void;
  /** En la hoja del voto, lo que ganó queda a la vista y lo que se toca espera detrás de "Más". Sin ella, todo junto. */
  parte?: "ganado" | "tocar";
  /** Ya publicó su frase. */
  alComentar?(): void;
  /** Para la página de prueba: un fan inventado, sin invitación ni campo para escribir. */
  muestra?: { address: string; apodo: string };
}) {
  const todos = useTextos();
  const t = todos.momento;
  const m = todos.misiones;
  const wallet = useWallet();
  const address = muestra?.address ?? wallet.address;
  const member = muestra ? null : wallet.member;
  const id = useId();
  if (momento.fase !== "premio") return null;
  if (practica) return parte === "tocar" ? null : <p className="note">{t.practica}</p>;
  const { premio } = momento;
  // En la página de prueba las piezas ya crecidas salen en sombra: enseñarlas contaría el secreto.
  const velada = (pieza: string, etapa: number) => Boolean(muestra) && aspectoDe(pieza, etapa) > 2;
  return (
    <>
      {!member && !muestra && parte !== "ganado" && (
        <p className="premio-invita">
          <PiezaDeMision pieza="evolve" etapa={1} size={56} quieta />
          <span>{t.invita} <Enlace href={MISIONES} onClick={alSalir}>{t.estanteria}</Enlace></span>
        </p>
      )}
      {hayPremio(premio) && parte !== "tocar" && (
        <section className="premio" aria-labelledby={id}>
          <h3 id={id}>{t.premio}</h3>
          <ul>
            {premio.subieron.map((s) => (
              <li key={s.piece}>
                <span className="premio-pieza" data-nueva="true" aria-hidden="true">
                  <span className="premio-antes"><PiezaDeMision pieza={s.piece} etapa={s.de} size={64} quieta velada={velada(s.piece, s.de)} /></span>
                  <span className="premio-ahora"><PiezaDeMision pieza={s.piece} etapa={s.a} size={64} velada={velada(s.piece, s.a)} /></span>
                </span>
                <div className="premio-dato">
                  {/* Sin decir a qué llegó ni cuánto falta: el dibujo nuevo es la sorpresa. */}
                  <strong>{esLaUltima(s.piece, s.a) ? t.completa(m.piezas[s.piece].objeto) : t.crecio(m.piezas[s.piece].objeto)}</strong>
                </div>
              </li>
            ))}
            {premio.avance && (
              <li>
                <span className="premio-pieza" data-pista={pistaDelAvance(premio.avance)} aria-hidden="true">
                  <PiezaDeMision pieza={premio.avance.piece} etapa={premio.avance.stage} size={64} velada={velada(premio.avance.piece, premio.avance.stage)} />
                </span>
                <div className="premio-dato">
                  <strong>{t.cerca(m.piezas[premio.avance.piece].objeto, m.pieza.pista[pistaDelAvance(premio.avance)])}</strong>
                </div>
              </li>
            )}
            {premio.sello && (
              <li>
                <span className="premio-sello" aria-hidden="true">
                  <PostuladoImagen slug={premio.sello.candidate} size={56} />
                  {address && <Avatar address={address} size={28} />}
                </span>
                <div className="premio-dato"><strong>{t.sello(premio.sello.title)}</strong></div>
              </li>
            )}
          </ul>
          {!parte && <p><Enlace href={MISIONES} onClick={alSalir}>{t.estanteria}</Enlace></p>}
        </section>
      )}
      {hayPremio(premio) && parte === "tocar" && member && <p><Enlace href={MISIONES} onClick={alSalir}>{t.estanteria}</Enlace></p>}
      {member && parte !== "ganado" && (
        <Frase topic={topic} candidate={candidate} nombre={nombre} oculto={Boolean(member.votes_hidden)}
               alPublicar={(texto) => { momento.ponFrase(texto); alComentar?.(); }} alSalir={alSalir} />
      )}
    </>
  );
}

/**
 * Una frase para su favorito (punto 20). Es un comentario del tema que
 * defiende a ese candidato: se publica con su apodo, y por eso el campo lo
 * dice antes de mandar. A quien oculta sus votos se le avisa que esto sí se ve.
 */
function Frase({ topic, candidate, nombre, oculto, alPublicar, alSalir }: {
  topic: string; candidate: string; nombre: string; oculto: boolean; alPublicar(texto: string): void; alSalir(): void;
}) {
  const todos = useTextos();
  const t = todos.momento.frase;
  const idioma = useIdioma();
  const decir = useDecir();
  const id = useId();
  const [texto, setTexto] = useState("");
  const [escritura, setEscritura] = useState<Escritura>();
  const [elegido, setElegido] = useState<Idioma>();
  const [estado, setEstado] = useState<"" | "enviando" | "sinForo">("");
  const [publicada, setPublicada] = useState<number | null>(null);
  const [problema, setProblema] = useState("");
  const base = rutaDelTema(topic);

  async function mandar(evento: FormEvent) {
    evento.preventDefault();
    const revision = checkLength(texto, [LIMITS.comment[0], LARGO_DE_LA_FRASE], todos.foro.campos.comentario, todos.foro.largo);
    setProblema(revision);
    if (revision) return;
    setEstado("enviando");
    try {
      const nuevo = await forumApi<Comentario>(`topics/${encodeURIComponent(topic)}/comments`, { method: "POST", body: { body: texto.trim(), lang: idiomaDelTexto(texto, elegido, idioma), backs: candidate, ...(escritura && { written: escritura }) } });
      medir("comment_post");
      setPublicada(nuevo.id);
      say("chico");
      alPublicar(texto.trim());
      setEstado("");
    } catch (err) {
      // Sin servidor de foro no hay dónde publicar: el campo se quita.
      setEstado((err as ForumProblem).code === "no_server" ? "sinForo" : "");
      setProblema(decir(err));
    }
  }

  if (estado === "sinForo") return null;
  if (publicada !== null) {
    return (
      <p className="frase" role="status">
        <strong>{t.publicada}</strong>{" "}
        <Enlace href={`${base}#comment-${publicada}`} onClick={alSalir}>{t.ver}</Enlace>
      </p>
    );
  }
  return (
    <form className="frase" onSubmit={mandar} noValidate>
      <label htmlFor={`${id}-frase`}>{t.campo(nombre)}</label>
      <span className="frase-fila">
        <input id={`${id}-frase`} type="text" value={texto} maxLength={LARGO_DE_LA_FRASE} autoComplete="off" enterKeyHint="send"
               aria-describedby={`${id}-ayuda`} onChange={(e) => setTexto(e.target.value)} />
        <button type="submit" className="secondary" disabled={estado === "enviando"}>{estado === "enviando" ? t.publicando : t.publicar}</button>
      </span>
      {texto.trim() && <IdiomaDelTexto texto={texto} valor={elegido} onCambio={setElegido} />}
      {texto.trim() && <ElegirEscritura valor={escritura} onCambio={setEscritura} />}
      <p id={`${id}-ayuda`} className="note">{t.ayuda}{oculto ? ` ${t.oculto}` : ""}</p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </form>
  );
}
