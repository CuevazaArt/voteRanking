"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { APERTURA, conviene, precargas } from "@/lib/abrir";
import { useRuta } from "./Idioma";

type Red = Parameters<typeof conviene>[0];

/** Deja lista la página a la que seguramente va a ir, mientras dura la fiesta del
 * voto (docs/ABRIR_AL_TOQUE.md). No dibuja nada. */
export default function Precarga({ href }: { href: string }) {
  const router = useRouter();
  const destino = useRuta()(href);
  useEffect(() => {
    if (!conviene((navigator as Navigator & { connection?: Red }).connection)) return;
    const pide = () => {
      if (document.visibilityState === "hidden") return;
      precargas.anota(destino);
      router.prefetch(destino);
    };
    let repaso: ReturnType<typeof setInterval> | undefined;
    const primera = setTimeout(() => { pide(); repaso = setInterval(pide, APERTURA.repaso); }, APERTURA.trasElVoto);
    const fin = setTimeout(() => clearInterval(repaso), APERTURA.hasta);
    return () => { clearTimeout(primera); clearTimeout(fin); clearInterval(repaso); };
  }, [destino, router]);
  return null;
}
