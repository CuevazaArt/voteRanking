"use client";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { forumApi } from "@/lib/forumApi";
import type { Idioma } from "@/lib/i18n/idiomas";
import { anotarVistos, CLAVE_DE_VISTOS, leerVistos, sinVer, type MisRetos } from "@/lib/social";
import { useIdioma } from "./Idioma";
import { useWallet } from "./WalletProvider";

// Los retos de quien tiene la sesión abierta y cuántas respuestas no ha visto
// (docs/RETOS_Y_PERFIL.md). Los enseñan la barra, la cabecera de Trove y su lista: se piden
// una vez para los tres, y otra cada pocos minutos como mucho. Apagado no se pide nada.

/** Cada cuánto se vuelve a preguntar, como mucho. */
const PAUSA = 5 * 60_000;

type Estado = { de: string | null; idioma: Idioma | null; datos: MisRetos | null; at: number; visto: number };
const VACIO: Estado = { de: null, idioma: null, datos: null, at: 0, visto: 0 };
let estado: Estado = VACIO;
const oyentes = new Set<() => void>();
const poner = (nuevo: Estado) => { estado = nuevo; oyentes.forEach((f) => f()); };
const oir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
const vistoDe = (wallet: string) => { try { return leerVistos(localStorage.getItem(CLAVE_DE_VISTOS))[wallet] ?? 0; } catch { return 0; } };

/** Pide la lista. Con `ya`, sin esperar la pausa: acaba de cambiar algo. */
export async function pedirRetos(wallet: string, idioma: Idioma, ya = false): Promise<void> {
  const ahora = Date.now();
  const mismo = estado.de === wallet && estado.idioma === idioma;
  if (!ya && mismo && ahora - estado.at < PAUSA) return;
  poner({ ...(estado.de === wallet ? estado : VACIO), de: wallet, idioma, at: ahora, visto: vistoDe(wallet) });
  try {
    const datos = await forumApi<MisRetos>(`account/challenges?lang=${idioma}`);
    if (estado.de === wallet && estado.idioma === idioma) poner({ ...estado, datos });
  } catch { /* sin aviso, todo sigue igual */ }
}

/** Lo que se sabía ya no vale: se vuelve a pedir la próxima vez que alguien lo necesite. */
export const olvidarRetos = () => poner({ ...VACIO });

export function useMisRetos(): {
  /** null: no ha llegado, o esto está apagado. */
  retos: MisRetos | null;
  /** Hasta qué momento ya vio las respuestas. */
  visto: number;
  nuevas: number;
  entendido(): void;
} {
  const { member, social } = useWallet();
  const wallet = social ? member?.address ?? null : null;
  const idioma = useIdioma();
  const pagina = usePathname();
  const e = useSyncExternalStore(oir, () => estado, () => VACIO);
  const mio = wallet !== null && e.de === wallet;
  useEffect(() => {
    if (!wallet) return;
    const preguntar = () => { if (document.visibilityState !== "hidden") void pedirRetos(wallet, idioma); };
    preguntar();
    document.addEventListener("visibilitychange", preguntar);
    return () => document.removeEventListener("visibilitychange", preguntar);
  }, [wallet, idioma, pagina, mio]);

  const retos = mio ? e.datos : null;
  const visto = mio ? e.visto : 0;
  return useMemo(() => ({
    retos, visto, nuevas: retos ? sinVer(retos.challenges, visto) : 0,
    entendido() {
      if (!wallet || !retos?.answers_at) return;
      let vistos = {};
      try { vistos = leerVistos(localStorage.getItem(CLAVE_DE_VISTOS)); } catch { /* sin guardar, vale en esta visita */ }
      const nuevo = anotarVistos(vistos, wallet, Date.parse(retos.answers_at));
      try { localStorage.setItem(CLAVE_DE_VISTOS, JSON.stringify(nuevo)); } catch { /* igual */ }
      poner({ ...estado, visto: nuevo[wallet] });
    },
  }), [retos, visto, wallet]);
}
