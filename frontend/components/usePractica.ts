"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { confirmar } from "@/lib/confirmar";
import { forumApi } from "@/lib/forumApi";
import { crearPracticas, type VotoDePractica } from "@/lib/practica";
import { cue } from "@/lib/sound";
import { useDecir, useIdioma, useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

const practicas = crearPracticas((camino, opciones) => forumApi(camino, opciones));
const alLlegar = practicas.ahora(); // en el servidor nadie tiene prácticas

/** Los votos de práctica de quien está dentro (docs/PRACTICA.md). Apagados, no se pide nada. */
export function usePractica() {
  const { practiceVotes, member } = useWallet();
  const idioma = useIdioma();
  const decir = useDecir();
  const t = useTextos().practica;
  const de = practiceVotes && member ? `${member.address}/${idioma}` : "";
  const estado = useSyncExternalStore(practicas.oir, practicas.ahora, () => alLlegar);
  useEffect(() => practicas.leer(de, idioma), [de, idioma]);
  const [guardando, setGuardando] = useState(false);
  const [problema, setProblema] = useState("");

  /** Hace un cambio y dice si se pudo. */
  async function cambiar(hacer: () => Promise<void>): Promise<boolean> {
    if (guardando) return false;
    cue("tap");
    setProblema("");
    setGuardando(true);
    try {
      await hacer();
      return true;
    } catch (err) {
      setProblema(decir(err));
      return false;
    } finally {
      setGuardando(false);
    }
  }
  const votos: VotoDePractica[] = de && estado.de === de ? estado.votos ?? [] : [];
  return {
    /** ¿Se le ofrece practicar? */
    ofrece: Boolean(de),
    votos,
    en: (topic: string) => votos.find((v) => v.topic === topic) ?? null,
    guardando, problema,
    guardar: (topic: string, candidate: string) => cambiar(() => practicas.guardar(topic, candidate, idioma)),
    /** Pregunta antes, como todo lo que borra. */
    quitar: async (topic: string) => (await confirmar({ accion: t.quitar, texto: t.quitarPregunta }))
      && cambiar(() => practicas.quitar(topic, idioma)),
  };
}
