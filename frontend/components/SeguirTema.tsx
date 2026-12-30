"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { displayName } from "@/lib/explorer";
import { forumApi } from "@/lib/forumApi";
import { alCambiarElVoto } from "@/lib/hojaDeLaBarra";
import { MISIONES } from "@/lib/rutas";
import { faseDe, renglones, type AlSeguir, type Renglon, type Semana, type TemaSeguido } from "@/lib/seguir";
import { cue, say } from "@/lib/sound";
import { Fecha } from "./Fecha";
import { Enlace, useDecir, useIdioma, useTextos } from "./Idioma";
import Rico from "./Rico";
import { useWallet } from "./WalletProvider";

// El toque "Sigo con…" (docs/SEGUIR_UN_TEMA.md): quien ya votó en un tema vuelve, ve qué
// cambió desde su última vez y dice si sigue con su favorito, si cambia su voto o si
// tiene algo que decir. No se firma y no es un voto. Solo sale con la sesión abierta y
// con un voto puesto aquí.

/** Lo que manda el toque, para la tarjeta del tema y para el botón de Trove. */
function useSeguir(topic: string, alTerminar: (hecho: AlSeguir) => void) {
  const idioma = useIdioma();
  const decir = useDecir();
  const [guardando, setGuardando] = useState(false);
  const [problema, setProblema] = useState("");
  async function seguir() {
    if (guardando) return;
    cue("tap");
    setProblema("");
    setGuardando(true);
    try {
      alTerminar(await forumApi<AlSeguir>(`account/follows?lang=${idioma}`, { method: "POST", body: { topic } }));
    } catch (err) {
      setProblema(decir(err));
    } finally {
      setGuardando(false);
    }
  }
  return { seguir, guardando, problema };
}

/** La tarjeta en la página de un tema, arriba de la mesa de voto. */
export default function SeguirTema({ topic }: { topic: string }) {
  const todos = useTextos();
  const t = todos.seguir;
  const idioma = useIdioma();
  const id = useId();
  const { member, ready } = useWallet();
  const quien = ready ? member?.address ?? null : null;
  const [tema, setTema] = useState<TemaSeguido | null>(null);
  const [crecio, setCrecio] = useState<AlSeguir["grew"]>([]);
  const titulo = useRef<HTMLHeadingElement>(null);

  const leer = useCallback(() => {
    if (!quien) return setTema(null);
    // Es una ayuda: si no se puede leer, la página sigue igual sin ella.
    forumApi<TemaSeguido>(`account/follows?topic=${encodeURIComponent(topic)}&lang=${idioma}`).then(setTema).catch(() => setTema(null));
  }, [quien, topic, idioma]);
  useEffect(leer, [leer]);
  useEffect(() => alCambiarElVoto((cual) => { if (cual === topic) leer(); }), [topic, leer]);

  const { seguir, guardando, problema } = useSeguir(topic, (hecho) => {
    setTema(hecho);
    setCrecio(hecho.grew);
    if (hecho.grew.length) say("chico");
    // El botón se va: el foco se queda en lo que salió en su lugar.
    requestAnimationFrame(() => titulo.current?.focus());
  });

  const fase = tema ? faseDe(tema) : "nada";
  if (!tema?.favorite || fase === "nada") return null;
  const nombre = displayName(tema.favorite);
  const cambios = renglones(tema.news);
  return (
    <section className="card seguir" data-fase={fase} aria-labelledby={id}>
      <h2 id={id} ref={titulo} tabIndex={-1}>
        {fase === "cuenta" ? <><span aria-hidden="true">✓ </span>{t.yaCuenta}</> : t.titulo(nombre)}
      </h2>
      {tema.news && (
        <>
          <p className="seguir-desde">{cambios.length ? t.desde : t.nada}</p>
          {cambios.length > 0 && (
            <ul className="my-changes">{cambios.map((r) => <Cambio key={r.tipo} r={r} favorito={nombre} />)}</ul>
          )}
        </>
      )}
      {crecio.length > 0 && (
        <p className="seguir-crecio" role="status">
          {t.crecio(crecio.map((p) => todos.misiones.piezas[p].objeto).join(", "))} <Enlace href={MISIONES}>{t.misiones}</Enlace>
        </p>
      )}
      <div className="seguir-botones">
        {fase === "preguntar" && (
          <button type="button" disabled={guardando} onClick={() => void seguir()}>{guardando ? t.guardando : t.sigo(nombre)}</button>
        )}
        {fase !== "cuenta" && <a href="#votar-titulo" className="seguir-otro">{t.cambio}</a>}
        <a href="#comments" className="seguir-otro">{t.digo}</a>
      </div>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      <p className="note"><AvanceDeLaSemana semana={tema} llena={fase === "llena"} /> {fase === "preguntar" && t.guarda}</p>
    </section>
  );
}

/** "2 de 3 temas esta semana", o cuándo empieza otra si ya no cabe ninguno. */
export function AvanceDeLaSemana({ semana, llena }: { semana: Semana; llena: boolean }) {
  const t = useTextos().seguir;
  return llena
    ? <Rico frase={t.llena} con={{ fecha: <Fecha iso={semana.week_ends_at} /> }} />
    : <>{t.semana(semana.counted, semana.limit)}</>;
}

function Cambio({ r, favorito }: { r: Renglon; favorito: string }) {
  const todos = useTextos();
  const t = todos.seguir;
  if (r.tipo === "mensajes") return <li data-tipo="mensajes"><span aria-hidden="true">＋ </span>{t.mensajes(r.n)}</li>;
  const dicho = todos.permanencia.misVotos.cambios;
  const frase = r.tipo === "recibio" ? t.recibio(r.votos) : r.tipo === "igual" ? t.igual(r.a) : dicho[r.tipo](r.de, r.a);
  return (
    <li data-tipo={r.tipo}>
      <span aria-hidden="true">{r.tipo === "subio" ? "▲" : r.tipo === "bajo" ? "▼" : r.tipo === "igual" ? "＝" : "＋"} </span>
      <Rico frase={frase} con={{ nombre: <strong>{r.tipo === "recibio" ? displayName(r) : favorito}</strong> }} />
    </li>
  );
}

/** El mismo toque, en la lista de Trove: un botón, o la marca de que esta semana ya cuenta. */
export function SeguirDesdeTrove({ topic, nombre, sigue, llena, alSeguir }: {
  topic: string; nombre: string; sigue: boolean; llena: boolean; alSeguir(): void;
}) {
  const t = useTextos().seguir;
  const marca = useRef<HTMLSpanElement>(null);
  const [recien, setRecien] = useState(false);
  const { seguir, guardando, problema } = useSeguir(topic, () => {
    setRecien(true);
    alSeguir();
  });
  // El botón se va: el foco pasa a la marca cuando ya está pintada. Pedirlo en el
  // siguiente cuadro a veces llegaba antes que la marca, y el foco se perdía.
  useEffect(() => { if (recien) marca.current?.focus(); }, [recien]);
  if (sigue || recien) return <span className="seguir-marca" ref={marca} tabIndex={-1}><span aria-hidden="true">✓ </span>{t.listo}</span>;
  if (llena) return null;
  return (
    <>
      <button type="button" className="secondary" disabled={guardando} onClick={() => void seguir()}>{guardando ? t.guardando : t.sigo(nombre)}</button>
      {problema && <span className="sheet-error" role="alert">{problema}</span>}
    </>
  );
}
