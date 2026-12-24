"use client";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CLAVE_DE_VISITAS, leerVisitas } from "@/lib/conversacion";
import type { Respuesta } from "@/lib/forum";
import { forumApi } from "@/lib/forumApi";
import { anotarVistas, CLAVE_DE_RESPUESTAS, leerVistas, PAUSA_ENTRE_PREGUNTAS, porVer } from "@/lib/respuestas";
import { useWallet } from "./WalletProvider";

const leer = <T,>(clave: string, como: (guardado: string | null) => T): T => {
  try { return como(localStorage.getItem(clave)); } catch { return como(null); }
};

/**
 * Lo que le contestaron y todavía no ve (docs/FORO_Y_CICLO.md, sección 12). Solo
 * dentro del sitio y solo para quien entró: sin correo ni avisos del sistema. Se
 * pregunta al llegar y, después, cada pocos minutos como mucho, al cambiar de
 * página o al volver a la pestaña. Lo enseña la barra, en la mitad del Jury Room.
 */
export function useTeContestaron(): { respuestas: Respuesta[]; entendido(hasta: number): void } {
  const wallet = useWallet().member?.address ?? null;
  const pagina = usePathname();
  const [todas, setTodas] = useState<Respuesta[]>([]);
  const [visto, setVisto] = useState(0);
  const pregunta = useRef<{ wallet: string | null; at: number }>({ wallet: null, at: 0 });

  useEffect(() => {
    if (!wallet) { setTodas([]); pregunta.current = { wallet: null, at: 0 }; return; }
    const preguntar = async () => {
      const ahora = Date.now();
      if (document.visibilityState === "hidden") return;
      if (pregunta.current.wallet === wallet && ahora - pregunta.current.at < PAUSA_ENTRE_PREGUNTAS) return;
      pregunta.current = { wallet, at: ahora };
      try {
        const { answers } = await forumApi<{ answers: Respuesta[] }>("account/replies");
        if (pregunta.current.wallet !== wallet) return;
        setVisto(leer(CLAVE_DE_RESPUESTAS, leerVistas)[wallet] ?? 0);
        setTodas(answers ?? []);
      } catch { /* un lector anterior no lo sabe decir: sin aviso, todo sigue igual */ }
    };
    void preguntar();
    document.addEventListener("visibilitychange", preguntar);
    return () => document.removeEventListener("visibilitychange", preguntar);
  }, [wallet, pagina]);

  // `pagina`: al irse de un hilo que se acaba de leer, sus respuestas ya no faltan.
  const respuestas = useMemo(
    () => (wallet && todas.length ? porVer(todas, visto, leer(CLAVE_DE_VISITAS, leerVisitas)) : []),
    [wallet, todas, visto, pagina],
  );
  const entendido = useCallback((hasta: number) => {
    if (!wallet) return;
    const vistas = anotarVistas(leer(CLAVE_DE_RESPUESTAS, leerVistas), wallet, hasta);
    try { localStorage.setItem(CLAVE_DE_RESPUESTAS, JSON.stringify(vistas)); } catch { /* se quita igual en esta visita */ }
    setVisto(vistas[wallet]);
  }, [wallet]);
  return { respuestas, entendido };
}
