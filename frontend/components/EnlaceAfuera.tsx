"use client";
import type { ComponentProps } from "react";
import { relDeAfuera } from "@/lib/afuera";
import { useTextos } from "./Idioma";

type Props = Omit<ComponentProps<"a">, "href" | "target" | "rel"> & {
  href: string;
  /** Lo que se suma a `noopener noreferrer`: "ugc nofollow" en un enlace que escribió la gente. */
  rel?: string;
  /** Sin la flecha: el enlace parece botón o ya trae su dibujo. El aviso a quien no ve va igual. */
  sinFlecha?: boolean;
};

/**
 * El único lugar donde se dibuja un enlace a otro sitio (docs/ACCESIBILIDAD.md,
 * decisión del 28 de diciembre de 2026): abre en otra pestaña, para no perder el
 * lugar en el voto; no le dice al otro sitio de dónde viene la persona; y avisa
 * que abre en otra pestaña: con una flecha chica a quien ve y con un texto oculto,
 * al final del nombre del enlace, a quien usa lector de pantalla. Si el enlace
 * trae su nombre en `aria-label`, el aviso va ahí.
 *
 * Los enlaces internos van con `Enlace` (Idioma.tsx). El botón que abre Xaman no
 * es un enlace de estos y no pasa por aquí. `lib/afuera.test.ts` vigila que nadie
 * escriba un enlace a otro sitio a mano.
 */
export default function EnlaceAfuera({
  href, rel, sinFlecha = false, className, children, "aria-label": nombre, ...resto
}: Props) {
  const aviso = useTextos().compartir.nuevaPestana;
  const clases = [className, !sinFlecha && "va-afuera"].filter(Boolean).join(" ");
  return (
    <a
      {...resto}
      href={href}
      target="_blank"
      rel={relDeAfuera(rel)}
      className={clases || undefined}
      aria-label={nombre === undefined ? undefined : `${nombre} (${aviso})`}
    >
      {children}
      {nombre === undefined && <span className="sr-only"> ({aviso})</span>}
    </a>
  );
}
