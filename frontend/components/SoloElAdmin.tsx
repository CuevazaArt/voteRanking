"use client";
import { useLayoutEffect, type ReactNode } from "react";
import NoExiste from "@/app/[lang]/not-found";
import { useForum } from "@/components/ForumSession";
import { useTextos } from "@/components/Idioma";
import { can } from "@/lib/forum";
import { tituloDePagina } from "@/lib/titulos";

// Las páginas de muestra (/animations, /parties y /theater) abren solo para el
// admin, con su wallet de administración. Decidido el 28 de diciembre de 2026:
// antes las abría cualquiera que supiera la dirección.
//
// Es la misma comprobación de la consola (la bandeja de contacto, la
// moderación): quién está dentro lo dice `useForum()` y el rol lo mira `can()`.
// La sesión se conoce en el navegador, no al armar la página, así que el
// servidor nunca manda la muestra: manda la página de "no existe", la misma del
// sitio, y así se queda mientras no se sabe quién mira y para todo el que no
// sea admin. Solo cuando la sesión dice que es admin se pinta la muestra.
//
// Quien lo usa le pasa la muestra desde un componente del navegador: así ni su
// título ni sus textos viajan en el HTML de la página.
export default function SoloElAdmin({ titulo, children }: { titulo: string; children: ReactNode }) {
  const { member } = useForum();
  const todos = useTextos();
  const admin = can(member, "admin");
  const deMuestra = tituloDePagina(titulo, todos.sitio.nombre);
  const deNoExiste = tituloDePagina(todos.noEncontrado.titulo, todos.sitio.nombre);
  // El servidor le pone a la pestaña el título de "no existe"; al admin se le
  // pone el de la muestra. Al cambiar de vista dentro de la muestra, Next vuelve
  // a poner el del servidor: se le cambia otra vez, y solo ese, para no tocar el
  // título de la página a la que el admin se vaya después. Si el admin sale de su
  // cuenta, la página de "no existe" pone el suyo. Va en el mismo paso que la
  // muestra: con `useEffect` la pestaña decía un momento que no existe.
  useLayoutEffect(() => {
    if (!admin) return;
    document.title = deMuestra;
    const mira = new MutationObserver(() => {
      if (document.title === deNoExiste) document.title = deMuestra;
    });
    mira.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => mira.disconnect();
  }, [admin, deMuestra, deNoExiste]);
  return admin ? children : <NoExiste />;
}
