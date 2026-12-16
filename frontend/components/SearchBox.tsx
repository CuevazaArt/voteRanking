"use client";
import { useSyncExternalStore } from "react";
import { useRuta, useTextos } from "./Idioma";

// En pantallas angostas el ejemplo largo no cabe en el campo y se corta:
// ahí se muestra el corto. En el servidor se usa el largo.
const ANGOSTA = "(max-width: 520px)";
const suscribir = (aviso: () => void) => {
  const consulta = window.matchMedia?.(ANGOSTA);
  consulta?.addEventListener("change", aviso);
  return () => consulta?.removeEventListener("change", aviso);
};
const esAngosta = () => window.matchMedia?.(ANGOSTA).matches ?? false;

// Buscador: un formulario normal que funciona aun sin JavaScript.
export default function SearchBox({ defaultValue = "", big = false }: { defaultValue?: string; big?: boolean }) {
  const t = useTextos().buscar.caja;
  const ruta = useRuta();
  const angosta = useSyncExternalStore(suscribir, esAngosta, () => false);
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
        placeholder={angosta ? t.ejemploCorto : t.ejemplo}
        autoComplete="off"
        maxLength={100}
        required
      />
      <button type="submit">{t.boton}</button>
    </form>
  );
}
