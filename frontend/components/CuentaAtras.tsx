"use client";
import { useEffect, useRef, useState } from "react";
import { cadaCuanto, golpe, loQueFalta, urgencia } from "@/lib/despedida";
import { countdownTick } from "@/lib/sound";
import { useTextos } from "./Idioma";

const nowSeconds = () => Math.floor(Date.now() / 1000);

// La cuenta atrás de un tema que se despide del ranking general
// (docs/PORTADA.md). Se refresca despacio y solo al final cada segundo; en
// los últimos diez segundos suena un golpe de marimba por paso, si el sonido
// está encendido y la pestaña a la vista.
export default function CuentaAtras({ leavesAt }: { leavesAt: number }) {
  // Hasta que el navegador dice la hora no se muestra nada: el servidor y el
  // navegador no tienen el mismo reloj.
  const t = useTextos().portada.despedida;
  const [now, setNow] = useState<number | null>(null);
  const sonado = useRef<number | null>(null);
  const total = now === null ? null : loQueFalta(leavesAt, now).total;

  useEffect(() => {
    setNow(nowSeconds());
  }, []);

  useEffect(() => {
    if (total === null || total <= 0) return;
    const timer = setTimeout(() => setNow(nowSeconds()), cadaCuanto(total));
    return () => clearTimeout(timer);
  }, [total, now]);

  useEffect(() => {
    if (total === null || sonado.current === total) return;
    const primero = sonado.current === null;
    sonado.current = total;
    const toca = golpe(total);
    // Quien llega con la cuenta ya en cero no oye nada: no vio el final.
    if (!toca || primero || document.visibilityState !== "visible") return;
    countdownTick(toca === "ultimo");
  }, [total]);

  if (now === null || total === null) return null;
  const falta = loQueFalta(leavesAt, now);
  return (
    <span className="cuenta-atras" data-urgencia={urgencia(falta.total)}>
      {t.cuentaAtras(falta.dias, falta.horas, falta.minutos, falta.segundos)}
      <span className="sr-only">. {t.porQue}</span>
    </span>
  );
}
