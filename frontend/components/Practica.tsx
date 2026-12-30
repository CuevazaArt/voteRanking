"use client";
import { useId, useRef } from "react";
import { haptic } from "@/lib/celebrate";
import { displayName } from "@/lib/explorer";
import { rutaDelTema, rutaDelVotoPreparado } from "@/lib/rutas";
import { alPintar, enfocarElPrimero } from "@/lib/foco";
import { say } from "@/lib/sound";
import { Enlace, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import Rico from "./Rico";
import { usePractica } from "./usePractica";
import { useWallet } from "./WalletProvider";

// Los votos de práctica por wallet (docs/PRACTICA.md). Siempre se dice que no cuentan, van aparte
// de los votos y nunca cambian la tabla. Apagados o sin cuenta abierta, aquí no sale nada.

/** En la hoja del voto, después de las opciones de verdad: practicar con este candidato. */
export function OfrecerPractica({ topic, candidate, nombre, nombreDe, alGuardar }: {
  topic: string; candidate: string; nombre: string; nombreDe(slug: string): string; alGuardar(): void;
}) {
  const t = useTextos().practica;
  const { ofrece, en, guardando, problema, guardar, quitar } = usePractica();
  const caja = useRef<HTMLDivElement>(null);
  if (!ofrece) return null;
  const mia = en(topic);
  return (
    <div className="practica-oferta" ref={caja}>
      {mia && <p><Rico frase={t.aqui} con={{ nombre: <strong>{nombreDe(mia.candidate)}</strong> }} /></p>}
      {mia?.candidate === candidate ? (
        <button type="button" className="link-button" disabled={guardando}
                // En su lugar queda el de practicar: el foco pasa ahí.
                onClick={() => void quitar(topic).then((listo) => { if (listo) alPintar(() => enfocarElPrimero(caja.current?.querySelector("button"))); })}>{t.quitar}</button>
      ) : (
        <>
          <button type="button" className="secondary" disabled={guardando}
                  onClick={() => void guardar(topic, candidate).then((listo) => { if (listo) { say("chico"); haptic([15]); alGuardar(); } })}>
            {guardando ? t.guardando : t.boton(nombre)}
          </button>
          <p className="note">{t.nota}</p>
        </>
      )}
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </div>
  );
}

/** Antes de conectar la wallet, en la hoja del voto y en la guía: una línea que dice que se puede practicar. Con `conectar`, ahí mismo se conecta. */
export function AnuncioDePractica({ conectar }: { conectar?: () => void }) {
  const { practiceAhead, busy } = useWallet();
  const { antes } = useTextos().practica;
  if (!practiceAhead) return null;
  return (
    <p className="note practica-antes">
      <Rico frase={antes} con={{
        conectar: (texto) => (conectar ? <button type="button" className="link-button" disabled={busy} onClick={conectar}>{texto}</button> : texto),
      }} />
    </p>
  );
}

/** En la misma hoja, con la práctica ya guardada: cómo quedó y qué cambia en un voto de verdad. */
export function PracticaGuardada({ topic, nombre, alVotar }: { topic: string; nombre: string; alVotar(): void }) {
  const t = useTextos().practica;
  const { guardando, problema, quitar } = usePractica();
  return (
    <div className="practica-guardada">
      <p className="stamp" aria-hidden="true">{t.sello}</p>
      <p>{t.quedo(nombre)}</p>
      <p className="note">{t.deVerdad}</p>
      <div className="sheet-actions">
        <button type="button" onClick={alVotar}>{t.votar}</button>
        <button type="button" className="link-button" disabled={guardando}
                onClick={() => void quitar(topic).then((listo) => { if (listo) alVotar(); })}>{t.quitar}</button>
      </div>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </div>
  );
}

/** En la mesa del tema: con quién está su práctica, y quitarla. */
export function MiPractica({ topic }: { topic: string }) {
  const t = useTextos().practica;
  const { en, guardando, problema, quitar } = usePractica();
  const mia = en(topic);
  if (!mia) return null;
  return (
    <p className="practice-note">
      <Rico frase={t.aqui} con={{ nombre: <strong>{displayName(mia)}</strong> }} />{" "}
      <button type="button" className="link-button" disabled={guardando}
              onClick={() => void quitar(topic).then((listo) => { if (listo) document.getElementById("votar-titulo")?.focus(); })}>{t.quitar}</button>
      {problema && <span className="sheet-error" role="alert">{problema}</span>}
    </p>
  );
}

/** En Trove, debajo de los votos y aparte de ellos. */
export function PracticasEnTrove() {
  const t = useTextos().practica;
  const id = useId();
  const titulo = useRef<HTMLHeadingElement>(null);
  const { votos, guardando, problema, quitar } = usePractica();
  if (!votos.length) return null;
  return (
    <section className="practicas" aria-labelledby={id}>
      <h2 id={id} ref={titulo} tabIndex={-1}>{t.trove.titulo}</h2>
      <p className="practice-note">{t.trove.que}</p>
      <ul>
        {votos.map((v) => (
          <li key={v.topic}>
            <PostuladoImagen slug={v.candidate} size={44} />
            <span className="practica-dato">
              <strong lang={v.lang_of?.name}>{displayName(v)}</strong>
              <Enlace href={rutaDelTema(v.topic)}><span lang={v.lang_of?.title}>{v.title}</span></Enlace>
            </span>
            <span className="practica-botones">
              <Enlace href={rutaDelVotoPreparado(v.topic, v.candidate)} className="button-link secondary">{t.votar}</Enlace>
              {/* Al quitarla se va su renglón: el foco vuelve al título, o al de la página si era la última. */}
              <button type="button" className="link-button" disabled={guardando} aria-label={t.trove.quitarEn(v.title)}
                      onClick={() => void quitar(v.topic).then((listo) => { if (listo) alPintar(() => enfocarElPrimero(titulo.current, document.querySelector<HTMLElement>("main h1"))); })}>{t.quitar}</button>
            </span>
          </li>
        ))}
      </ul>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </section>
  );
}
