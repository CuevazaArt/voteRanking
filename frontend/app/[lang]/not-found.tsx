"use client";
import { Enlace, useTextos } from "@/components/Idioma";
import SearchBox from "@/components/SearchBox";

// La página de "no existe", en el idioma de la ruta.
export default function NotFound() {
  const t = useTextos().noEncontrado;
  return (
    <>
      <h1>{t.titulo}</h1>
      <p>{t.texto}</p>
      <SearchBox />
      <p><Enlace href="/">{t.volver}</Enlace></p>
    </>
  );
}
