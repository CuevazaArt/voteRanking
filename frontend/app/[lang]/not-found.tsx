"use client";
import { useEffect } from "react";
import { Enlace, useTextos } from "@/components/Idioma";
import SearchBox from "@/components/SearchBox";
import { tituloDePagina } from "@/lib/titulos";

// La página de "no existe", en el idioma de la ruta.
export default function NotFound() {
  const todos = useTextos();
  const t = todos.noEncontrado;
  // La pestaña dice que la página no existe, no el título de la portada. Esta
  // página no recibe el idioma en el servidor, así que lo pone el navegador.
  useEffect(() => {
    document.title = tituloDePagina(t.titulo, todos.sitio.nombre);
  }, [t.titulo, todos.sitio.nombre]);
  return (
    <>
      <h1>{t.titulo}</h1>
      <p>{t.texto}</p>
      <SearchBox />
      <p><Enlace href="/">{t.volver}</Enlace></p>
    </>
  );
}
