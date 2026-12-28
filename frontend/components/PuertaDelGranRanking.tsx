"use client";
import { lazy, Suspense, type ComponentProps, type ReactNode } from "react";
import Puerta from "./Puerta";
import type GrandRanking from "./GrandRanking";

// La mesa del Gran Ranking pesa: trae la hoja del voto y sus fiestas. Se pide al acercarse a la puerta, no al llegar.
const traer = () => import("./GrandRanking");
const Mesa = lazy(traer);

/** El Gran Ranking de la portada detrás de su puerta (docs/PORTADA.md). `lista`: las categorías con sus enlaces, mientras no llega la mesa. */
export default function PuertaDelGranRanking({ titulo, nota, lista, ...mesa }: ComponentProps<typeof GrandRanking> & {
  titulo: ReactNode; nota?: ReactNode; lista: ReactNode;
}) {
  return (
    <Puerta id="grand-ranking" titulo={titulo} nota={nota} perezosa antes={lista} alAcercarse={() => void traer()}>
      <Suspense fallback={lista}><Mesa {...mesa} /></Suspense>
    </Puerta>
  );
}
