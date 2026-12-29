"use client";
import { useEffect, useState } from "react";
import { bienvenidaOculta, ocultarBienvenida } from "@/lib/bienvenida";
import { alCambiarEleccion, elecciones, renombrarEleccion, type Eleccion } from "@/lib/eleccion";
import { pedirNombres } from "@/lib/enSuIdioma";
import { cue } from "@/lib/sound";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import Rico from "./Rico";
import { useWallet } from "./WalletProvider";
import { rutaDelTema } from "@/lib/rutas";

// Las dos partes de la bienvenida que viven en el navegador (docs/BIENVENIDA.md):
// el botón que la pliega y el recordatorio de la elección que espera wallet.

/** Pliega o abre la bienvenida; el navegador lo recuerda (lib/bienvenida.ts). */
export function BotonDeBienvenida({ controla }: { controla: string }) {
  const t = useTextos().portada.bienvenida;
  const [oculta, setOculta] = useState(false);
  useEffect(() => { setOculta(bienvenidaOculta()); }, []);
  return (
    <button
      type="button" className="link-button bienvenida-boton" aria-expanded={!oculta} aria-controls={controla}
      onClick={() => { cue("switch"); ocultarBienvenida(!oculta); setOculta(!oculta); }}
    >
      {oculta ? t.mostrar : t.ocultar}
    </button>
  );
}

/**
 * La elección más reciente hecha sin wallet (lib/eleccion.ts): dónde quedó y
 * que todavía no cuenta. Con una wallet conectada no sale: ahí cada tema
 * dice lo suyo.
 */
export function EleccionEnEspera() {
  const t = useTextos().portada.bienvenida;
  const wallet = useWallet();
  const [eleccion, setEleccion] = useState<Eleccion | null>(null);
  useEffect(() => {
    const leer = () => setEleccion(elecciones()[0] ?? null);
    leer();
    return alCambiarEleccion(leer);
  }, []);
  // Lo que eligió en otro idioma se pide en el de esta página. Si no llega, sale como se guardó.
  const idioma = useIdioma();
  const [sinNombres, setSinNombres] = useState<Eleccion | null>(null);
  const practica = Boolean(wallet.connector.practice);
  useEffect(() => {
    if (!eleccion || eleccion.lang === idioma) return;
    let vivo = true;
    void pedirNombres(eleccion.topic, eleccion.candidate, idioma, practica).then((nombres) => {
      if (!vivo) return;
      if (nombres) renombrarEleccion(eleccion, { ...nombres, lang: idioma });
      else setSinNombres(eleccion);
    });
    return () => { vivo = false; };
  }, [eleccion, idioma, practica]);
  if (!eleccion || wallet.account || wallet.address) return null;
  if (eleccion.lang !== idioma && sinNombres !== eleccion) return null;
  const destino = `${rutaDelTema(eleccion.topic)}#votar-titulo`;
  return (
    <p className="eleccion-en-espera eleccion-recordada">
      <span><Rico frase={t.enEspera(eleccion.title)} con={{ nombre: <strong>{eleccion.name}</strong> }} /></span>
      <Enlace href={destino} className="button-link">{t.hacerContar}</Enlace>
    </p>
  );
}
