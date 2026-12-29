"use client";
import { useEffect, useState, type ReactNode } from "react";
import type { Destino } from "@/lib/barra";
import { avanzarGuia, useGuia, type Paso } from "@/lib/guiaDelVoto";
import { abrirHoja } from "@/lib/hojaDeLaBarra";
import { temaCorto } from "@/lib/ultimo";
import Chispa from "./Chispa";
import BotonCompartir from "./Compartir";
import { Enlace, useTextos } from "./Idioma";
import { ResponderAlReto, RetarAUnAmigo } from "./Retos";
import { useAdelantarVoto } from "./useAdelantarVoto";
import { useYaDefendio } from "./Voces";
import { rutaDeLaSala } from "@/lib/rutas";

/**
 * Lo que sigue después de votar (docs/ACCESO_RAPIDO.md). Decisión del 28 de
 * diciembre de 2026: a la vista quedan compartir, una sola vez, y el siguiente
 * tema; lo demás espera detrás de "Más" (`mas`), sin perder nada. La guía señala
 * aquí solo lo que está a la vista; decir por qué lo sigue señalando la barra.
 * A quien ya dijo por qué no se le vuelve a pedir.
 */
export default function LoQueSigue({ topic, candidate, nombre, destino, texto, alComentar, alSalir, mas, alAbrirMas }: {
  topic: string; candidate: string; nombre: string;
  /** La página "Voté por X" y el texto con que se comparte. */
  destino: string; texto: string;
  /** Lleva al campo para escribir, si lo hay aquí. Devuelve si pudo. */
  alComentar(): boolean;
  /** Cierra la hoja del voto. */
  alSalir(): void;
  /** Lo que la hoja suma detrás de "Más". */
  mas?: ReactNode;
  /** Se abrió o se cerró "Más": lo que se mueve ahí dentro espera a verse. */
  alAbrirMas?(abierto: boolean): void;
}) {
  const todos = useTextos();
  const t = todos.acceso;
  const guia = useGuia();
  const mia = guia?.voto.topic === topic ? guia : null;
  // Comentar va detrás de "Más": mientras la guía esté ahí, en la hoja se señala compartir.
  const senala: Paso | null = !mia || mia.quieta ? null
    : mia.paso !== "comentar" ? mia.paso : mia.hechos.includes("compartir") ? "siguiente" : "compartir";
  const toca = (paso: Paso) => senala === paso;
  // Al terminar la guía, los botones se quedan.
  const [siguiente, setSiguiente] = useState<Destino | null>(null);
  useEffect(() => { if (mia?.siguiente) setSiguiente(mia.siguiente); }, [mia?.siguiente]);

  // El siguiente tema se deja listo en cuanto se sabe cuál es, durante la fiesta; vale unos
  // segundos, así que se repite cuando la guía lo señala y al acercarse el dedo.
  const adelantar = useAdelantarVoto(siguiente?.topic);
  const tocaElSiguiente = toca("siguiente");
  useEffect(() => { if (siguiente) adelantar(); }, [siguiente, tocaElSiguiente, adelantar]);

  const yaLoDijo = useYaDefendio(topic, candidate) === true;
  const porQue = t.jurado.diPorQue(nombre);
  const otro = siguiente && t.sigue.siguiente(temaCorto(siguiente.title));
  const paso = senala === "compartir" ? t.sigue.compartelo : senala === "siguiente" ? otro : "";
  return (
    <section className="sigue" aria-labelledby="lo-que-sigue">
      <h3 id="lo-que-sigue">{t.sigue.titulo}</h3>
      {/* Si llegó por el reto de un amigo, lo primero es si le contesta (docs/RETOS_Y_PERFIL.md). */}
      <ResponderAlReto topic={topic} nombre={nombre} />
      <BotonCompartir destino={destino} sobre={nombre} texto={texto} prepararYa
                      toca={toca("compartir")} alCompartir={() => avanzarGuia("compartir")} />
      {siguiente && otro && (
        <button type="button" className={tocaElSiguiente ? "destello" : "secondary"}
                onPointerEnter={adelantar} onTouchStart={adelantar} onFocus={adelantar}
                onClick={() => {
                  avanzarGuia("siguiente");
                  alSalir();
                  abrirHoja({ cual: "voto", topic: siguiente.topic });
                }}>
          {tocaElSiguiente && <Chispa />}{otro}
        </button>
      )}
      <details className="sigue-mas" onToggle={(e) => { if (e.target === e.currentTarget) alAbrirMas?.(e.currentTarget.open); }}>
        <summary>{todos.voto.hoja.mas}</summary>
        <div className="sigue-mas-dentro">
          {!yaLoDijo && (
            <button type="button" className="secondary"
                    onClick={() => { if (!alComentar()) abrirHoja({ cual: "jurado" }); }}>
              {porQue}
            </button>
          )}
          <Enlace href={rutaDeLaSala(topic)} className="button-link secondary" onClick={alSalir}>{todos.cinta.mandos.hablar}</Enlace>
          <RetarAUnAmigo key={`${topic}/${candidate}`} topic={topic} candidate={candidate} nombre={nombre} />
          {mas}
        </div>
      </details>
      <p role="status" className="sr-only">{paso ? `${t.siguientePaso}: ${paso}` : ""}</p>
    </section>
  );
}
