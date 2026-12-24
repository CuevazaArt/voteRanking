"use client";
import { Fragment, type ReactNode } from "react";
import { gustosPrimero } from "@/lib/cuenta";
import { useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

const NINGUNO: readonly string[] = [];

/** Los temas que eligió la persona, o ninguno. */
export function useGustos(): readonly string[] {
  return useWallet().member?.tastes ?? NINGUNO;
}

/**
 * Partes de la portada, una por tema: las de los gustos de la persona van
 * primero (docs/CUENTA.md). Se mueven de verdad, no solo a la vista, para que
 * el teclado y el lector de pantalla las encuentren en el mismo orden.
 */
export default function PorGustos({ partes }: { partes: { tema: string; nodo: ReactNode }[] }) {
  const gustos = useGustos();
  const t = useTextos().cuenta.gustos;
  const hay = partes.some((p) => gustos.includes(p.tema));
  return (
    <>
      {hay && <p className="note">{t.primero}</p>}
      {gustosPrimero(partes, (p) => p.tema, gustos).map((p) => <Fragment key={p.tema}>{p.nodo}</Fragment>)}
    </>
  );
}
