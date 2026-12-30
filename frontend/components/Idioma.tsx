"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { conviene } from "@/lib/abrir";
import { createContext, useCallback, useContext, type ComponentProps, type ReactNode } from "react";
import type { Textos } from "@/lib/i18n/es";
import { conIdioma, IDIOMA_POR_DEFECTO, type Idioma } from "@/lib/i18n/idiomas";
import { anotarFrase } from "@/lib/lenguaje";
import { textoDelProblema } from "@/lib/problemas";
import { EnCamino } from "./AbrirAlToque";

// El idioma de la página, para los componentes que corren en el navegador.
// El idioma sale de la ruta (/en, /es, /ja…): la plantilla pone aquí el
// idioma y su diccionario una vez, y cada componente pide sus textos con
// `useTextos()`.
//
// Este archivo no importa ningún diccionario: cada idioma tiene su propio
// proveedor (components/idiomas/), y el navegador solo descarga el
// diccionario del idioma de la página, no los seis.
type Valor = { idioma: Idioma; t: Textos | null };
const Contexto = createContext<Valor>({ idioma: IDIOMA_POR_DEFECTO, t: null });

/** Lo usan los proveedores de components/idiomas/, uno por idioma. */
export function ProveedorDeTextos({ idioma, t, children }: { idioma: Idioma; t: Textos; children: ReactNode }) {
  return <Contexto.Provider value={{ idioma, t }}>{children}</Contexto.Provider>;
}

export const useIdioma = (): Idioma => useContext(Contexto).idioma;

/** Los textos del idioma de la página. */
export function useTextos(): Textos {
  const { t } = useContext(Contexto);
  if (!t) throw new Error("useTextos necesita un proveedor de idioma (components/idiomas/)");
  return t;
}

/** Para armar direcciones internas con el idioma delante: `ruta("/jury-room")` -> "/ja/jury-room". */
export function useRuta(): (destino: string) => string {
  const idioma = useIdioma();
  return (destino) => conIdioma(idioma, destino);
}

/** Para decir un error en el idioma de la página: `decir(err)` o `decir(err, respaldo)`. */
export function useDecir(): (err: unknown, respaldo?: string) => string {
  const t = useTextos();
  return useCallback(
    (err: unknown, respaldo?: string) =>
      anotarFrase(textoDelProblema(err, { foro: t.foro.errores, wallet: t.wallet.errores }, respaldo ?? t.foro.errores.error), err),
    [t],
  );
}

/** Un enlace interno que conserva el idioma de la página y responde desde el toque (docs/ABRIR_AL_TOQUE.md). */
export function Enlace({ href, children, ...resto }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const destino = conIdioma(useIdioma(), href);
  return <Link href={destino} {...resto}>{children}<EnCamino destino={destino} /></Link>;
}

/**
 * Un enlace a una página que casi nadie abre desde aquí (Ayuda, Términos, la guía…): Next pediría
 * esa página en cuanto el enlace se ve; este espera a que se acerque el puntero, el dedo o el foco.
 */
export function EnlaceAlTocar({ href, ...resto }: Omit<ComponentProps<typeof Enlace>, "prefetch" | "onPointerEnter" | "onTouchStart" | "onFocus">) {
  const router = useRouter();
  const destino = conIdioma(useIdioma(), href);
  const pide = () => { if (conviene((navigator as Navigator & { connection?: Parameters<typeof conviene>[0] }).connection)) router.prefetch(destino); };
  return <Enlace href={href} prefetch={false} onPointerEnter={pide} onTouchStart={pide} onFocus={pide} {...resto} />;
}
