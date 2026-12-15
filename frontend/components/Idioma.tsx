"use client";
import Link from "next/link";
import { createContext, useCallback, useContext, type ComponentProps, type ReactNode } from "react";
import { conIdioma, IDIOMA_POR_DEFECTO, textos, type Idioma, type Textos } from "@/lib/i18n";
import { textoDelProblema } from "@/lib/problemas";

// El idioma de la página, para los componentes que corren en el navegador.
// El idioma sale de la ruta (/en, /es, /ja…): la plantilla lo pone aquí una
// vez y cada componente pide sus textos con `useTextos()`.
const Contexto = createContext<Idioma>(IDIOMA_POR_DEFECTO);

export function IdiomaProvider({ idioma, children }: { idioma: Idioma; children: ReactNode }) {
  return <Contexto.Provider value={idioma}>{children}</Contexto.Provider>;
}

export const useIdioma = (): Idioma => useContext(Contexto);

/** Los textos del idioma de la página. */
export const useTextos = (): Textos => textos(useContext(Contexto));

/** Para armar direcciones internas con el idioma delante: `ruta("/foro")` -> "/ja/foro". */
export function useRuta(): (destino: string) => string {
  const idioma = useContext(Contexto);
  return (destino) => conIdioma(idioma, destino);
}

/** Para decir un error en el idioma de la página: `decir(err)` o `decir(err, respaldo)`. */
export function useDecir(): (err: unknown, respaldo?: string) => string {
  const t = textos(useContext(Contexto));
  return useCallback(
    (err: unknown, respaldo?: string) =>
      textoDelProblema(err, { foro: t.foro.errores, wallet: t.wallet.errores }, respaldo ?? t.foro.errores.error),
    [t],
  );
}

/** Un enlace interno que conserva el idioma de la página. */
export function Enlace({ href, ...resto }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const idioma = useContext(Contexto);
  return <Link href={conIdioma(idioma, href)} {...resto} />;
}
