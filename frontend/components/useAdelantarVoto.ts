"use client";
import { useCallback } from "react";
import { pedirMesa } from "@/lib/pedirMesa";
import { useIdioma, useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

export const traerVoto = () => import("./VotoRapido");

/** Pide lo que hace falta para votar en ese tema desde la barra, antes de que se
 * toque (docs/ABRIR_AL_TOQUE.md). Lo pedido vale unos segundos: repetirlo no cuesta. */
export function useAdelantarVoto(topic: string | null | undefined): () => void {
  const idioma = useIdioma();
  const { comun, topic: tema } = useTextos();
  const practica = Boolean(useWallet().connector.practice);
  return useCallback(() => {
    void traerVoto().catch(() => undefined); // sin red, se vuelve a pedir al tocar
    if (topic) void pedirMesa(topic, idioma, { punto: comun.punto, principal: tema.main }, practica);
  }, [topic, idioma, practica, comun, tema]);
}
