"use client";
import { useEffect, useState } from "react";
import type { Destino } from "@/lib/barra";
import { avanzarGuia, useGuia, type Paso } from "@/lib/guiaDelVoto";
import { abrirHoja } from "@/lib/hojaDeLaBarra";
import { temaCorto } from "@/lib/ultimo";
import Chispa from "./Chispa";
import CompartirYForo from "./CompartirYForo";
import { useTextos } from "./Idioma";
import { ResponderAlReto, RetarAUnAmigo } from "./Retos";
import { useAdelantarVoto } from "./useAdelantarVoto";
import { useYaDefendio } from "./Voces";

/**
 * Lo que sigue después de votar (docs/ACCESO_RAPIDO.md): decir por qué, compartir
 * y otro tema. Los tres son opcionales y se pueden tocar en cualquier orden; la
 * guía señala uno a la vez. Compartir y la Sala del jurado siguen juntos, como
 * pidió Juan el 23 de diciembre de 2026. A quien ya dijo por qué no se le vuelve a pedir.
 */
export default function LoQueSigue({ topic, candidate, nombre, destino, texto, alComentar, alSalir }: {
  topic: string; candidate: string; nombre: string;
  /** La página "Voté por X" y el texto con que se comparte. */
  destino: string; texto: string;
  /** Lleva al campo para escribir, si lo hay aquí. Devuelve si pudo. */
  alComentar(): boolean;
  /** Cierra la hoja del voto. */
  alSalir(): void;
}) {
  const t = useTextos().acceso;
  const guia = useGuia();
  const mia = guia?.voto.topic === topic ? guia : null;
  const toca = (paso: Paso) => Boolean(mia && !mia.quieta && mia.paso === paso);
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
  const paso = !mia || mia.quieta ? "" : mia.paso === "comentar" ? porQue : mia.paso === "compartir" ? t.sigue.compartelo : otro;
  return (
    <section className="sigue" aria-labelledby="lo-que-sigue">
      <h3 id="lo-que-sigue">{t.sigue.titulo}</h3>
      {/* Si llegó por el reto de un amigo, lo primero es si le contesta (docs/RETOS_Y_PERFIL.md). */}
      <ResponderAlReto topic={topic} nombre={nombre} />
      {!yaLoDijo && (
        <button type="button" className={toca("comentar") ? "secondary destello" : "secondary"}
                onClick={() => { if (!alComentar()) abrirHoja({ cual: "jurado" }); }}>
          {toca("comentar") && <Chispa />}{porQue}
        </button>
      )}
      <CompartirYForo topic={topic} destino={destino} sobre={nombre} texto={texto} alSalir={alSalir}
                      prepararYa toca={toca("compartir")} alCompartir={() => avanzarGuia("compartir")} />
      <RetarAUnAmigo key={`${topic}/${candidate}`} topic={topic} candidate={candidate} nombre={nombre} />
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
      <p role="status" className="sr-only">{paso ? `${t.siguientePaso}: ${paso}` : ""}</p>
    </section>
  );
}
