"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { alCambiarAnimaciones, animacionesEnPausa } from "@/lib/animaciones";
import { celebrateSeasonClose, prepareParty } from "@/lib/celebrate";
import {
  avisoCruzado, convieneAjustar, desfase, esperaTrasElCierre, etapa, hastaElCambio, MARGEN, medidas, momentoDeCierre,
} from "@/lib/cierre";
import { golpe } from "@/lib/despedida";
import { fechaOficial } from "@/lib/fechas";
import { countdownTick } from "@/lib/sound";
import { useZonaLocal } from "./Fecha";
import { useTextos } from "./Idioma";

/** La corrección del reloj, una sola vez por visita (null: todavía no se pregunta). */
let correccion: Promise<number> | null = null;
function ajuste(): Promise<number> {
  correccion ??= (async () => {
    try {
      const salida = Date.now();
      const res = await fetch("/api/clock", { cache: "no-store" });
      const { now } = await res.json() as { now: number };
      return desfase(now, salida, Date.now());
    } catch {
      return 0; // sin respuesta manda el reloj del equipo
    }
  })();
  return correccion;
}

type Props = {
  endsAt: string | null | undefined;
  season: number;
  /** Decir que el voto gratis de esta persona sigue esperando (de la última semana en adelante). */
  espera?: boolean;
  /** Solo una por página: avisa al lector de pantalla, suena al final y trae la fiesta del cierre. */
  principal?: boolean;
  /** Con la fecha exacta al lado. */
  conFecha?: boolean;
  className?: string;
};

// La cuenta regresiva al cierre de la temporada (docs/PORTADA.md). La fecha es
// la que manda el lector; sin fecha no se muestra nada. Al lector de pantalla
// se le habla solo en los momentos que importan, no cada segundo.
export default function CierreDeTemporada({ endsAt, season, espera, principal, conFecha, className }: Props) {
  const todos = useTextos();
  const t = todos.cierre;
  const zona = useZonaLocal();
  const router = useRouter();
  const quieta = useSyncExternalStore(alCambiarAnimaciones, animacionesEnPausa, () => false);
  const fin = momentoDeCierre(endsAt);
  // Hasta que el navegador dice la hora no se muestra la cuenta: el servidor
  // no sabe cuándo se va a leer la página.
  const [ahoraMs, setAhoraMs] = useState<number | null>(null);
  const [aviso, setAviso] = useState("");
  const corre = useRef(0);
  const antes = useRef<number | null>(null);
  const total = fin === null || ahoraMs === null ? null : Math.max(0, fin - Math.floor(ahoraMs / 1000));

  useEffect(() => {
    const mira = () => setAhoraMs(Date.now() + corre.current);
    mira();
    // Una pestaña dormida atrasa sus temporizadores: al volver se mira la hora.
    document.addEventListener("visibilitychange", mira);
    return () => document.removeEventListener("visibilitychange", mira);
  }, []);

  const cerca = total !== null && total > 0 && convieneAjustar(total);
  useEffect(() => {
    if (!cerca) return;
    let vivo = true;
    void ajuste().then((d) => {
      if (!vivo || d === corre.current) return;
      corre.current = d;
      antes.current = null; // un salto del reloj no es un aviso que se cruzó
      setAhoraMs(Date.now() + d);
    });
    return () => { vivo = false; };
  }, [cerca]);

  useEffect(() => {
    if (total === null || ahoraMs === null || total <= 0) return;
    const reloj = setTimeout(() => setAhoraMs(Date.now() + corre.current), hastaElCambio(total, ahoraMs, quieta));
    return () => clearTimeout(reloj);
  }, [total, ahoraMs, quieta]);

  const dice = (s: number) => {
    const partes = medidas(s).map(([n, m]) => todos.tiempo[m](n));
    return s <= 0 ? t.cerrada(season) : t.faltan(season, partes.length > 1 ? t.y(partes[0], partes[1]) : partes[0]);
  };

  useEffect(() => {
    if (total === null || antes.current === total) return;
    const previo = antes.current;
    antes.current = total;
    if (!principal) return;
    if (avisoCruzado(previo, total) !== null) setAviso(dice(total));
    // Quien llega con la temporada ya cerrada no vio el final: ni suena ni hay fiesta.
    if (previo === null) return;
    if (total === 60) prepareParty();
    const aLaVista = document.visibilityState === "visible";
    const toca = golpe(total);
    if (toca && aLaVista) countdownTick(toca === "ultimo");
    if (total === 0) {
      // Solo si vio llegar el cero, no si la pestaña despertó horas después.
      if (aLaVista && previo <= 60) void celebrateSeasonClose();
      const pide = setTimeout(() => router.refresh(), esperaTrasElCierre());
      return () => clearTimeout(pide);
    }
  }, [total]);

  if (fin === null || !endsAt) return null;
  const e = total === null ? "lejos" : etapa(total);
  const pronto = e !== "lejos" && e !== "cerrada";
  return (
    <div className={`cierre ${className ?? ""}`} data-etapa={e}>
      <p className="cierre-cuenta" role="timer" aria-live="off">
        <span aria-hidden="true" className="cierre-icono">{e === "cerrada" ? "🎉" : "⏳"}</span>{" "}
        <span suppressHydrationWarning>{total === null ? t.temporada(season) : dice(total)}</span>
      </p>
      {conFecha && e !== "cerrada" && (
        <p className="cierre-fecha">
          <time dateTime={endsAt}>{t.fecha(fechaOficial(endsAt, todos, { zona, hora: true, estilo: "corto" }))}</time>
        </p>
      )}
      {espera && pronto && <p className="cierre-espera">{t.teEspera}</p>}
      {pronto && total !== null && total <= MARGEN && <p className="cierre-margen">{t.margen}</p>}
      {principal && <p className="sr-only" role="status" aria-live="polite">{aviso}</p>}
    </div>
  );
}
