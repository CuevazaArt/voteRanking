"use client";
import { GUIA_DE_LIGA, LIGA } from "@/lib/liga";
import { Enlace, useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

/** El enlace del pie. Con la liga apagada no sale: la página no existe (docs/LIGA_DE_AGENTES.md). */
export default function EnlaceALaLiga({ antes }: { antes: string }) {
  const { league } = useWallet();
  const { nombre } = useTextos().liga;
  return league ? <><Enlace href={LIGA}>{nombre}</Enlace>{antes}</> : null;
}

/** La única excepción a la regla de la casa, en la página de los asistentes. Solo con la liga encendida. */
export function ReglaDeLaLiga() {
  const { league } = useWallet();
  const t = useTextos().liga;
  return league ? <p>{t.guia.regla} <Enlace href={GUIA_DE_LIGA}>{t.guia.titulo}</Enlace></p> : null;
}
