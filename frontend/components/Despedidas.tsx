"use client";
import { useEffect, useRef, useState } from "react";
import { celebrateFarewell } from "@/lib/celebrate";
import { anotar, claveDe, leerVistas, porDespedir, recientes } from "@/lib/despedida";
import { displayName } from "@/lib/explorer";
import type { Departed } from "@/lib/types";
import { useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";

const GUARDADO = "vr-despedidas";

// Los temas que dejaron el ranking general en las últimas 24 horas
// (docs/PORTADA.md). La primera vez que este navegador los ve, hay fiesta de
// despedida; después queda solo la tarjeta, sin repetir la fiesta.
export default function Despedidas({ departed }: { departed: Departed[] }) {
  const T = useTextos().portada.despedida;
  const [now, setNow] = useState<number | null>(null);
  const [aviso, setAviso] = useState("");
  // Lo ya despedido en esta visita, por si el navegador no deja guardar nada.
  const enEstaVisita = useRef<string[]>([]);

  useEffect(() => {
    setNow(Math.floor(Date.now() / 1000));
  }, [departed]);

  useEffect(() => {
    if (now === null) return;
    let vistas = enEstaVisita.current;
    try {
      vistas = [...vistas, ...leerVistas(localStorage.getItem(GUARDADO))];
    } catch {
      // Sin almacenamiento (modo privado): vale lo anotado en esta visita.
    }
    const nuevas = porDespedir(departed, vistas, now);
    if (nuevas.length === 0) return;
    enEstaVisita.current = anotar(enEstaVisita.current, nuevas);
    try {
      localStorage.setItem(GUARDADO, JSON.stringify(anotar(vistas, nuevas)));
    } catch {
      // Igual que arriba: la fiesta se repetirá en la próxima visita, no pasa nada.
    }
    setAviso(T.aviso(nuevas.map((d) => displayName(d))));
    celebrateFarewell();
  }, [departed, now, T]);

  // Antes de saber la hora se muestran todas: el lector ya solo manda las recientes.
  const lista = now === null ? departed : recientes(departed, now);
  if (lista.length === 0) return null;
  return (
    <section className="despedidas" aria-labelledby="despedidas-titulo">
      <h3 id="despedidas-titulo">{T.titulo}</h3>
      <p className="summary">{T.resumen}</p>
      <ul>
        {lista.map((d) => (
          <li key={claveDe(d)}>
            <PostuladoImagen slug={d.candidate} size={72} />
            <span className="adios-nombre">{T.adios(displayName(d))}</span>
            <span className="adios-cierre">{T.cierre(d.last_position, d.votes)}</span>
          </li>
        ))}
      </ul>
      <p className="sr-only" role="status" aria-live="polite">{aviso}</p>
    </section>
  );
}
