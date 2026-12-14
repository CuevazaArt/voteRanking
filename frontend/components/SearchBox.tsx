// Buscador: un formulario normal que funciona aun sin JavaScript.
export default function SearchBox({ defaultValue = "", big = false }: { defaultValue?: string; big?: boolean }) {
  return (
    <form action="/buscar" method="get" role="search" className={big ? "search search-big" : "search"}>
      <label htmlFor={big ? "buscar-grande" : "buscar"} className="sr-only">
        Busca un ranking, un candidato o una comunidad
      </label>
      <input
        id={big ? "buscar-grande" : "buscar"}
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder="Busca un ranking, un candidato, una comunidad…"
        autoComplete="off"
        maxLength={100}
        required
      />
      <button type="submit">Buscar</button>
    </form>
  );
}
