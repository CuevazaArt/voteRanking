"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { buscar, indexar, nombreEn, type Indice, type Resultado } from "@/lib/busqueda";
import { abrir, destinoDe, enLaRed, type ListaDeNombres } from "@/lib/nombres";
import { useIdioma, useRuta, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import MarcaDeTipo from "./MarcaDeTipo";

// En pantallas angostas el ejemplo largo no cabe en el campo y se corta:
// ahí se muestra el corto. En el servidor se usa el largo.
const ANGOSTA = "(max-width: 520px)";
const suscribir = (aviso: () => void) => {
  const consulta = window.matchMedia?.(ANGOSTA);
  consulta?.addEventListener("change", aviso);
  return () => consulta?.removeEventListener("change", aviso);
};
const esAngosta = () => window.matchMedia?.(ANGOSTA).matches ?? false;

// La lista de nombres se pide una sola vez por visita, y solo cuando alguien
// va a buscar: quien no usa el buscador no la descarga.
let pedida: Promise<Indice | null> | null = null;
function pedirNombres(): Promise<Indice | null> {
  pedida ??= fetch("/api/names")
    .then((r) => (r.ok ? (r.json() as Promise<ListaDeNombres>) : Promise.reject(new Error(String(r.status)))))
    .then((lista) => indexar(abrir(lista)))
    .catch(() => {
      pedida = null; // sin lista no hay sugerencias, pero el formulario sigue buscando
      return null;
    });
  return pedida;
}

const NADA: Resultado = { hallazgos: [], aproximado: false };

type Props = {
  defaultValue?: string;
  big?: boolean;
  /** En el mapa de la red: elegir algo lo pone en el centro en vez de abrir su página. */
  mapa?: boolean;
};

// Buscador (docs/BUSQUEDA.md): un formulario normal, que funciona aun sin
// JavaScript, y encima las sugerencias al escribir. Es una caja combinada de
// ARIA: el foco nunca sale del campo y las flechas recorren la lista.
export default function SearchBox({ defaultValue = "", big = false, mapa = false }: Props) {
  const textos = useTextos();
  const t = textos.buscar.caja;
  const idioma = useIdioma();
  const ruta = useRuta();
  const router = useRouter();
  const angosta = useSyncExternalStore(suscribir, esAngosta, () => false);
  const propio = useId();
  const id = mapa ? "buscar-mapa" : big ? "buscar-grande" : "buscar";
  const [texto, setTexto] = useState(defaultValue);
  const [indice, setIndice] = useState<Indice | null>(null);
  const [abierta, setAbierta] = useState(false);
  const [elegida, setElegida] = useState(-1);
  const caja = useRef<HTMLFormElement>(null);

  // Al llegar a otra búsqueda, el campo muestra la nueva.
  useEffect(() => { setTexto(defaultValue); setAbierta(false); }, [defaultValue]);

  const cargar = () => { if (!indice) void pedirNombres().then((i) => i && setIndice(i)); };
  const { hallazgos, aproximado } = useMemo(
    () => (indice && texto.trim() ? buscar(indice, texto, idioma) : NADA),
    [indice, texto, idioma],
  );
  const activa = abierta && Boolean(texto.trim()) && indice !== null;
  const visible = activa && hallazgos.length > 0;
  const elegir = (i: number) => {
    const h = hallazgos[i];
    if (!h || !indice) return;
    setAbierta(false);
    if (mapa) setTexto("");
    router.push(ruta(mapa ? enLaRed(h.entrada.id) : destinoDe(h.entrada, indice.porId)), { scroll: !mapa });
  };

  // La lista puede ser más alta que su hueco: la opción elegida siempre se ve.
  useEffect(() => {
    if (elegida >= 0) document.getElementById(`${propio}${elegida}`)?.scrollIntoView({ block: "nearest" });
  }, [elegida, propio]);

  const alTeclear = (e: KeyboardEvent<HTMLInputElement>) => {
    // Mientras se arma un kanji o una sílaba coreana, las teclas son del teclado.
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!hallazgos.length) return;
      e.preventDefault();
      const paso = e.key === "ArrowDown" ? 1 : -1;
      const n = hallazgos.length;
      // -1 es el campo: desde ahí, abajo va a la primera y arriba a la última.
      if (!visible) { setAbierta(true); setElegida(paso === 1 ? 0 : n - 1); return; }
      setElegida(((elegida + 1 + paso + n + 1) % (n + 1)) - 1);
    } else if (e.key === "Enter" && visible && elegida >= 0) {
      e.preventDefault();
      elegir(elegida);
    } else if (e.key === "Escape" && activa) {
      e.preventDefault(); // la primera vez cierra la lista; la segunda, borra (lo del navegador)
      setAbierta(false);
      setElegida(-1);
    }
  };

  return (
    <form
      ref={caja}
      action={ruta(mapa ? "/galaxy" : "/search")} method="get" role="search"
      className={`search${big ? " search-big" : ""}`}
      onBlur={(e) => { if (!caja.current?.contains(e.relatedTarget)) setAbierta(false); }}
    >
      <label htmlFor={id} className="sr-only">
        {mapa ? textos.red.mapa.buscar : t.etiqueta}
      </label>
      <div className="search-campo">
        <input
          id={id}
          type="search"
          name="q"
          value={texto}
          placeholder={mapa ? textos.red.mapa.buscar : angosta ? t.ejemploCorto : t.ejemplo}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          maxLength={100}
          required
          role="combobox"
          aria-expanded={visible}
          aria-controls={`${propio}lista`}
          aria-autocomplete="list"
          aria-activedescendant={visible && elegida >= 0 ? `${propio}${elegida}` : undefined}
          onFocus={cargar}
          onPointerEnter={cargar}
          onClick={() => setAbierta(true)}
          onChange={(e) => { cargar(); setTexto(e.target.value); setAbierta(true); setElegida(-1); }}
          onKeyDown={alTeclear}
        />
        <div className="sugerencias" hidden={!visible}>
          {aproximado && <p className="sugerencias-nota">{t.parecido}</p>}
          <ul id={`${propio}lista`} role="listbox" aria-label={t.sugerencias}>
            {visible && hallazgos.map(({ entrada, tambien }, i) => {
              const nombre = nombreEn(entrada, idioma);
              const comunidad = entrada.contexto?.map((c) => indice!.porId.get(c)).find((c) => c?.kind === "comunidad");
              const cuantos = entrada.rankings?.length ?? 0;
              return (
                <li
                  key={entrada.id} id={`${propio}${i}`} role="option" aria-selected={i === elegida}
                  // El foco se queda en el campo; así el toque no cierra la lista antes de elegir.
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => elegir(i)}
                >
                  <span className="sugerencia-dibujo" aria-hidden="true">
                    {entrada.kind === "candidato" ? <PostuladoImagen slug={entrada.slug} size={32} /> : <MarcaDeTipo kind={entrada.kind} />}
                  </span>
                  <span className="sugerencia-texto">
                    <span className="sugerencia-nombre">{nombre}</span>
                    <small>
                      {textos.red.tipos[entrada.kind as keyof typeof textos.red.tipos] ?? textos.red.tipos.otro}
                      {comunidad && `${textos.comun.punto}${nombreEn(comunidad, idioma)}`}
                      {cuantos > 0 && `${textos.comun.punto}${textos.comun.rankings(cuantos)}`}
                      {tambien && `${textos.comun.punto}${t.tambien(tambien)}`}
                    </small>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <button type="submit">{t.boton}</button>
      <span role="status" className="sr-only">
        {activa ? (visible ? `${aproximado ? `${t.parecido}. ` : ""}${t.cuantas(hallazgos.length)}` : t.sinSugerencias) : ""}
      </span>
    </form>
  );
}
