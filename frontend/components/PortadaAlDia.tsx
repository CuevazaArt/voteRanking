"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// La portada se vuelve a pedir cada 15 segundos (igual que su caché), solo mientras la pestaña está a la vista.
const REFRESH_MS = 15_000;

export default function PortadaAlDia() {
  const router = useRouter();
  useEffect(() => {
    const reloj = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(reloj);
  }, [router]);
  return null;
}
