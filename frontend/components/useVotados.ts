"use client";
import { useCallback, useEffect, useState } from "react";
import { fetchWalletStatus, fetchWalletVotes } from "@/lib/api";
import { alCambiarElVoto } from "@/lib/hojaDeLaBarra";
import { dondeVoto } from "@/lib/misVotos";
import { allPractice, onPracticeChange } from "@/lib/practice";
import { practiceStatus, type WalletStatus } from "@/lib/vote";
import { useIdioma } from "./Idioma";
import { useWallet } from "./WalletProvider";

/** Para decir dónde está un voto de práctica bastan las reglas de siempre: aquí no se enseña ningún precio. */
const DE_PRACTICA = { costUnit: 1000, cooldownSeconds: 7 * 86_400, maxPaid: 10, candidates: [] };
/** Al volver a la pestaña se vuelve a preguntar, si ya pasó un rato: pudo votar en otro aparato. */
const UN_RATO = 60_000;

/**
 * Cómo va esta persona en un tema, para la barra (docs/ACCESO_RAPIDO.md). null:
 * sin wallet, sin sesión con qué saberlo, o todavía no llega. Se lo dice el
 * lector solo a su dueño; en este navegador no se guarda.
 */
export function useMiVotoEn(galaxy: string | undefined, topic: string | undefined): WalletStatus | null {
  const { address, chain, connector, votesFrom, ready } = useWallet();
  const practica = connector.practice;
  const [sabe, setSabe] = useState<{ de: string; status: WalletStatus | null } | null>(null);
  const clave = `${address}/${topic}`;
  const conSesion = votesFrom === "sesion";
  const sePuede = Boolean(address && topic && (practica || (ready && votesFrom !== "falta_entrar")));
  useEffect(() => {
    if (!sePuede) return;
    let vivo = true;
    let cuando = 0;
    const preguntar = async () => {
      cuando = Date.now();
      let status: WalletStatus | null;
      if (practica) {
        const g = allPractice().find((x) => x.topic === topic && x.galaxy === galaxy);
        status = practiceStatus(g?.votes ?? [], address!, DE_PRACTICA, g?.season ?? null);
      } else status = await fetchWalletStatus(topic!, address!, chain.id, conSesion);
      if (vivo) setSabe({ de: clave, status });
    };
    void preguntar();
    const alVolver = () => { if (document.visibilityState !== "hidden" && Date.now() - cuando > UN_RATO) void preguntar(); };
    const dejar = [
      alCambiarElVoto((cual) => { if (cual === topic) void preguntar(); }),
      onPracticeChange(() => { if (practica) void preguntar(); }),
    ];
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      vivo = false;
      dejar.forEach((f) => f());
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [sePuede, practica, galaxy, topic, address, chain.id, conSesion, clave]);
  return sePuede && sabe?.de === clave ? sabe.status : null;
}

/** Pide en qué temas ya votó. null: no se sabe. */
export function usePedirVotados(): () => Promise<Set<string> | null> {
  const { address, chain, connector, votesFrom } = useWallet();
  const idioma = useIdioma();
  const practica = connector.practice;
  return useCallback(async () => {
    if (!address) return null;
    if (practica) return new Set(allPractice().filter((g) => g.votes.some((v) => v.wallet === address && !v.replaced)).map((g) => g.topic));
    if (votesFrom === "falta_entrar") return null;
    const mios = await fetchWalletVotes(address, chain.id, idioma, votesFrom === "sesion");
    const donde = mios && dondeVoto(mios);
    return donde && new Set(donde.map((v) => v.topic));
  }, [address, chain.id, practica, votesFrom, idioma]);
}

export function useVotados(): Set<string> | null {
  const pedir = usePedirVotados();
  const [votados, setVotados] = useState<Set<string> | null>(null);
  useEffect(() => {
    let vivo = true;
    void pedir().then((v) => { if (vivo) setVotados(v); });
    return () => { vivo = false; };
  }, [pedir]);
  return votados;
}
