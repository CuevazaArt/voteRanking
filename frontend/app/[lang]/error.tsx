"use client";
import { startTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Enlace, useTextos } from "@/components/Idioma";
import { tituloDePagina } from "@/lib/titulos";

// Cuando una página no se pudo armar, en el idioma de la ruta. Casi siempre es
// que el lector no contestó y no había copia guardada (lib/lectorCaido.ts). Sin
// este archivo salía la pantalla genérica de Next, en inglés y sin salida.
export default function Fallo({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const todos = useTextos();
  const t = todos.fallo;
  const router = useRouter();
  useEffect(() => {
    document.title = tituloDePagina(t.titulo, todos.sitio.nombre);
  }, [t.titulo, todos.sitio.nombre]);
  // Pedirle la página otra vez al servidor y volver a pintarla: `reset` solo no la vuelve a pedir.
  const otraVez = () => startTransition(() => {
    router.refresh();
    reset();
  });
  return (
    <>
      <h1>{t.titulo}</h1>
      <p role="alert">{t.texto}</p>
      <p>
        <button type="button" onClick={otraVez}>{todos.acceso.elegir.otraVez}</button>{" "}
        <Enlace href="/">{todos.noEncontrado.volver}</Enlace>
      </p>
    </>
  );
}
