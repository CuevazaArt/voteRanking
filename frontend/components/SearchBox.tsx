"use client";
import { useRuta, useTextos } from "./Idioma";

// Buscador: un formulario normal que funciona aun sin JavaScript.
export default function SearchBox({ defaultValue = "", big = false }: { defaultValue?: string; big?: boolean }) {
  const t = useTextos().buscar.caja;
  const ruta = useRuta();
  return (
    <form action={ruta("/buscar")} method="get" role="search" className={big ? "search search-big" : "search"}>
      <label htmlFor={big ? "buscar-grande" : "buscar"} className="sr-only">
        {t.etiqueta}
      </label>
      <input
        id={big ? "buscar-grande" : "buscar"}
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={t.ejemplo}
        autoComplete="off"
        maxLength={100}
        required
      />
      <button type="submit">{t.boton}</button>
    </form>
  );
}
