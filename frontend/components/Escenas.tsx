"use client";
import { useEffect, useRef, useState } from "react";
import { alCambiarAnimaciones, animacionesEnPausa } from "@/lib/animaciones";
import {
  CANDIDATOS_DE_MUESTRA, ESCENAS, familias, segundoDe, terminada, usarLetras,
  type Escena, type OpcionesDeEscena,
} from "@/lib/escenas";
import { useTextos } from "./Idioma";

// La galería de las animaciones elaboradas (lib/escenas). Cada escena corre una
// vez cuando llega a la vista y se queda en su cuadro final, que cuenta lo que
// pasó. Con las animaciones en pausa (el botón de la cabecera o "reducir
// movimiento" del sistema) solo se ve ese cuadro, y su botón la corre una vez.
// El lienzo es decorativo: lo que muestra está escrito debajo.

type Imagenes = Record<string, CanvasImageSource>;

function cargarImagenes(): Promise<Imagenes> {
  return Promise.all(
    CANDIDATOS_DE_MUESTRA.map(
      (c) =>
        new Promise<[string, HTMLImageElement | null]>((listo) => {
          const img = new Image();
          img.onload = () => listo([c.id, img]);
          img.onerror = () => listo([c.id, null]); // Sin dibujo: la escena pone la inicial.
          img.src = `/escenas/${c.id}.svg`;
        }),
    ),
  ).then((pares) => Object.fromEntries(pares.filter(([, img]) => img)) as Imagenes);
}

function prepararLetras() {
  const estilo = getComputedStyle(document.documentElement);
  usarLetras(
    familias(estilo.getPropertyValue("--font-display"), '"Arial Narrow", Arial, sans-serif'),
    familias(estilo.getPropertyValue("--font-text"), '"Segoe UI", Arial, sans-serif'),
  );
}

export default function Escenas({ lengua }: { lengua: string }) {
  const p = useTextos().escenasPrueba;
  const [imagenes, setImagenes] = useState<Imagenes | null>(null);
  const [pausa, setPausa] = useState(false);

  useEffect(() => {
    let vivo = true;
    prepararLetras();
    const letras = document.fonts?.ready ?? Promise.resolve();
    Promise.all([
      cargarImagenes(),
      Promise.race([letras, new Promise((listo) => setTimeout(listo, 1200))]).catch(() => {}),
    ]).then(([imgs]) => {
      if (!vivo) return;
      prepararLetras(); // Con las letras ya cargadas, por si cambió algo.
      setImagenes(imgs);
    });
    const mirar = () => setPausa(animacionesEnPausa());
    mirar();
    const dejar = alCambiarAnimaciones(mirar);
    return () => { vivo = false; dejar(); };
  }, []);

  const opciones: OpcionesDeEscena | null = imagenes && {
    idioma: lengua === "es" ? "es" : "en",
    textos: p.lienzo,
    nombres: p.nombres,
    imagenes,
  };

  return (
    <>
      {pausa && <p className="note escenas-pausa">{p.pausa}</p>}
      <ol className="escenas">
        {ESCENAS.map((e) => (
          <li key={e.id}>
            <EscenaViva escena={e} opciones={opciones} pausa={pausa} />
          </li>
        ))}
      </ol>
    </>
  );
}

function EscenaViva({ escena, opciones, pausa }: { escena: Escena; opciones: OpcionesDeEscena | null; pausa: boolean }) {
  const p = useTextos().escenasPrueba;
  const textos = p.escenas[escena.id];
  const lienzo = useRef<HTMLCanvasElement>(null);
  const segundo = useRef(escena.quieto);
  const cuadro = useRef(0);
  const [corriendo, setCorriendo] = useState(false);
  const [vista, setVista] = useState(false);

  // Dibuja el segundo guardado, al tamaño real del lienzo.
  const pintar = () => {
    const c = lienzo.current;
    if (!c || !opciones) return;
    const r = c.getBoundingClientRect();
    const escala = Math.min(window.devicePixelRatio || 1, 2);
    const ancho = Math.max(1, Math.round(r.width * escala));
    const alto = Math.max(1, Math.round(r.height * escala));
    if (c.width !== ancho || c.height !== alto) { c.width = ancho; c.height = alto; }
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    escena.dibuja(ctx, segundo.current, ancho, alto, opciones);
  };
  const pintarRef = useRef(pintar);
  pintarRef.current = pintar;

  const detener = () => {
    cancelAnimationFrame(cuadro.current);
    segundo.current = escena.quieto;
    setCorriendo(false);
    pintarRef.current();
  };

  const correr = () => {
    cancelAnimationFrame(cuadro.current);
    const inicio = performance.now();
    setVista(true);
    setCorriendo(true);
    const paso = (ahora: number) => {
      const ms = ahora - inicio;
      if (terminada(escena, ms)) { detener(); return; }
      segundo.current = segundoDe(escena, ms);
      pintarRef.current();
      cuadro.current = requestAnimationFrame(paso);
    };
    cuadro.current = requestAnimationFrame(paso);
  };

  // El cuadro final en cuanto hay con qué dibujar, y al cambiar de tamaño.
  useEffect(() => {
    if (!opciones) return;
    pintarRef.current();
    const c = lienzo.current;
    if (!c || typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver(() => pintarRef.current());
    obs.observe(c);
    return () => obs.disconnect();
  }, [opciones]);

  // Corre sola una vez al llegar a la vista, si las animaciones no están en pausa.
  useEffect(() => {
    if (!opciones || pausa || vista) return;
    const c = lienzo.current;
    if (!c || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver((entradas) => {
      if (entradas.some((x) => x.isIntersecting)) { obs.disconnect(); correr(); }
    }, { threshold: 0.6 });
    obs.observe(c);
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opciones, pausa, vista]);

  // Si alguien pausa las animaciones a media escena, se detiene en su final.
  useEffect(() => {
    if (pausa && corriendo) detener();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pausa]);

  useEffect(() => () => cancelAnimationFrame(cuadro.current), []);

  const etiqueta = corriendo ? p.detener : vista ? p.verDeNuevo : p.ver;
  return (
    <figure className="escena" data-escena={escena.id}>
      <div className="escena-lienzo">
        <canvas ref={lienzo} aria-hidden="true" />
        <button
          type="button"
          className="escena-boton"
          onClick={corriendo ? detener : correr}
          disabled={!opciones}
          aria-label={`${etiqueta}: ${textos.titulo}`}
        >
          {etiqueta}
        </button>
      </div>
      <figcaption>
        <strong>{textos.titulo}</strong>
        <span className="note">{textos.texto}</span>
      </figcaption>
    </figure>
  );
}
