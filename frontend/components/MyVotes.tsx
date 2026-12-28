"use client";
import { useZonaLocal } from "./Fecha";
import { useEffect, useState, type CSSProperties } from "react";
import { fetchRanking, fetchTopicInfo, fetchTopics, fetchWalletVotes, type TopicSummary } from "@/lib/api";
import { displayName, pretty } from "@/lib/explorer";
import { ago } from "@/lib/forum";
import { abrirHoja, alCambiarElVoto } from "@/lib/hojaDeLaBarra";
import { alLeerUnVoto } from "@/lib/lecturas";
import {
  aDefender, cambios, conMiVoto, dondeVoto, foto, leerFoto, miTema, porUltimoVoto, temaDePractica, temporadaAbierta, votadosYPorVotar,
  votosVigentes,
  type Cambio, type EmpujonFuera, type Foto, type MiTema, type WalletTopic,
} from "@/lib/misVotos";
import { colorFor } from "@/lib/palette";
import { allPractice, onPracticeChange } from "@/lib/practice";
import type { Semana } from "@/lib/seguir";
import { destino } from "@/lib/siguiente";
import { cue } from "@/lib/sound";
import { temaCorto } from "@/lib/ultimo";
import { formatXrp, waitText } from "@/lib/vote";
import ArteDelVoto from "./ArteDelVoto";
import CierreDeTemporada from "./CierreDeTemporada";
import BotonCompartir from "./Compartir";
import EmpujonesFuera from "./EmpujonesFuera";
import EnlacesDeXaman from "./EnlacesDeXaman";
import EsperaDeXaman from "./EsperaDeXaman";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import InvitacionAlJurado from "./InvitacionAlJurado";
import LecturaDelVoto from "./LecturaDelVoto";
import PorVotar from "./PorVotar";
import PostuladoImagen from "./PostuladoImagen";
import Rico from "./Rico";
import { AvanceDeLaSemana, SeguirDesdeTrove } from "./SeguirTema";
import { FraseDeRivalidad } from "./Rivalidad";
import { useAlAcercarse, useWallet } from "./WalletProvider";
import { rutaDeLaSala, rutaDelVoto } from "@/lib/rutas";

/** Los temas con votos de práctica guardados en este navegador, con la forma que manda el lector. */
async function dePractica(wallet: string, lang: string): Promise<WalletTopic[]> {
  const guardados = allPractice().filter((g) => g.votes.some((v) => v.wallet === wallet && !v.replaced));
  const armados = await Promise.all(guardados.map(async (g) => {
    const [info, filas] = await Promise.all([
      fetchTopicInfo(g.topic, lang), fetchRanking(g.topic, "today", undefined, lang),
    ]);
    if (!info.data) return null;
    const temporada = temporadaAbierta(info.data.seasons, Date.now());
    if (!temporada || g.season !== temporada.number) return null; // votos de una temporada que ya cerró
    return temaDePractica(info.data, temporada, filas.data, g.votes, wallet, {
      costUnit: info.data.cost_unit,
      cooldownSeconds: info.data.move_cooldown_seconds,
      maxPaid: info.data.max_paid_votes ?? 10,
      priceScale: info.data.price_scale,
      candidatePaid: Object.fromEntries(filas.data.map((f) => [f.candidate, f.paid_votes ?? 0])),
    });
  }));
  return porUltimoVoto(armados.filter((r): r is WalletTopic => r !== null));
}

/**
 * La foto con la que se compara: la de la visita anterior. Dentro de la misma
 * visita (la misma pestaña) se conserva, para que recargar la página no borre
 * lo que cambió. La foto vive solo en este navegador.
 */
function fotoAnterior(wallet: string, hoy: Foto): Foto | null {
  const clave = `vr-mis-votos:${wallet}`;
  try {
    let base = window.sessionStorage.getItem(clave);
    if (base === null) {
      base = window.localStorage.getItem(clave) ?? "";
      window.sessionStorage.setItem(clave, base);
    }
    window.localStorage.setItem(clave, JSON.stringify(hoy));
    return leerFoto(base);
  } catch {
    return null; // sin almacenamiento (modo privado estricto) no hay comparación
  }
}

type Estado =
  | { fase: "cargando" }
  | { fase: "falla" }
  | { fase: "entrar" }
  | { fase: "listo"; de: string; topics: MiTema[]; antes: Foto | null; ahora: number; sancionada?: boolean; fuera?: EmpujonFuera[]; semana?: Semana;
      /** En qué temas abiertos ya votó y en cuáles no; null si no se sabe. */
      cuenta: { votados: number; porVotar: TopicSummary[] } | null };

// Lo que cambia de la pestaña de votos de Trove: depende de la wallet conectada.
export default function MyVotes() {
  const todos = useTextos();
  const idioma = useIdioma();
  const zona = useZonaLocal();
  const t = todos.permanencia.misVotos;
  const wallet = useWallet();
  const acercarse = useAlAcercarse();
  const { address: account, connector, busy, ready, votesFrom, member } = wallet;
  const practice = connector.practice;
  const chainId = wallet.chain.id;
  const [estado, setEstado] = useState<Estado>({ fase: "cargando" });
  const [vista, setVista] = useState<"votados" | "porVotar">("votados");
  // Con la barra se puede votar sin salir de aquí: la lista se vuelve a pedir sin vaciarse.
  const [pulso, setPulso] = useState(0);
  useEffect(() => {
    const otra = () => setPulso((n) => n + 1);
    return practice ? onPracticeChange(otra) : alCambiarElVoto(otra);
  }, [practice]);
  useEffect(() => alLeerUnVoto(() => setPulso((n) => n + 1)), []);
  const de = `${account}/${chainId}/${idioma}`;

  useEffect(() => {
    if (!account || (!practice && !ready)) return;
    let alive = true;
    // La lista es solo de su dueño: sin sesión no se pide (docs/VOTO_OCULTO.md).
    if (!practice && votesFrom === "falta_entrar") return setEstado({ fase: "entrar" });
    setEstado((antes) => (antes.fase === "listo" && antes.de === de ? antes : { fase: "cargando" }));
    (async () => {
      const [remoto, abiertos] = await Promise.all([
        practice ? null : fetchWalletVotes(account, chainId, idioma, votesFrom === "sesion"),
        fetchTopics(idioma).catch(() => null),
      ]);
      const crudos = practice ? await dePractica(account, idioma) : remoto?.topics ?? null;
      if (!alive) return;
      const falla = (antes: Estado): Estado => (antes.fase === "listo" && antes.de === de ? antes : { fase: "falla" });
      if (!crudos) return setEstado(falla);
      const ahora = Math.floor(Date.now() / 1000);
      const topics = crudos.map((r) => miTema(r, ahora)).filter(conMiVoto);
      const votados = practice ? crudos : dondeVoto({ topics: crudos, voted: remoto?.voted });
      // Los temas de ejemplo solo van con votos de práctica: junto a votos de verdad inventarían lo que falta.
      const lista = abiertos && (practice || !abiertos.demo) ? abiertos.data : null;
      setEstado({ fase: "listo", de, topics, antes: fotoAnterior(account, foto(topics, ahora)), ahora,
                  sancionada: remoto?.sanction?.status === "banned", fuera: remoto?.left_out_boosts, semana: remoto?.week,
                  cuenta: lista && votados ? votadosYPorVotar(lista, votados) : null });
    })().catch(() => { if (alive) setEstado({ fase: "falla" }); });
    return () => { alive = false; };
  }, [account, practice, chainId, idioma, ready, votesFrom, de, pulso]);

  if (!account) {
    return (
      <section className="card my-door">
        <p>{t.sinWallet}</p>
        <p className="my-actions">
          <button type="button" disabled={busy} onClick={() => void wallet.connect()} {...acercarse}>
            {busy ? todos.wallet.conectando : practice ? todos.wallet.practica : todos.wallet.conectar}
          </button>
          <EsperaDeXaman />
          <Enlace href="/#topics">{t.irATemas}</Enlace>
        </p>
        {wallet.error && <p className="sheet-error" role="alert">{wallet.error}</p>}
        <EnlacesDeXaman />
      </section>
    );
  }
  if (estado.fase === "entrar") {
    return (
      <section className="card my-door">
        <p>{t.soloTuya}</p>
        <p className="my-actions">
          <button type="button" disabled={busy} onClick={() => void wallet.connect()} {...acercarse}>
            {busy ? todos.wallet.conectando : todos.cuenta.estado.vencida}
          </button>
        <EsperaDeXaman />
        </p>
        {wallet.error && <p className="sheet-error" role="alert">{wallet.error}</p>}
      </section>
    );
  }
  if (estado.fase === "cargando") return <p className="note" aria-live="polite">{t.cargando}</p>;
  if (estado.fase === "falla") {
    return (
      <>
        <p className="sheet-error" role="alert">{t.sinLector}</p>
        {/* Sin este botón, la única salida era recargar la página. */}
        <p className="my-actions"><button type="button" onClick={() => setPulso((n) => n + 1)}>{todos.acceso.elegir.otraVez}</button></p>
      </>
    );
  }

  const { topics, antes, ahora, sancionada, fuera } = estado;
  // Una wallet expulsada no sigue temas: sus piezas y sus boletos no cuentan.
  const semana = sancionada ? undefined : estado.semana;
  // A una wallet expulsada no se le ofrece votar: sus votos no cuentan.
  const cuenta = sancionada ? null : estado.cuenta;
  const aviso = (
    <>
      {sancionada && <p className="sanction-notice" role="status">{t.sancionada}</p>}
      {fuera && fuera.length > 0 && <EmpujonesFuera pagos={fuera} />}
    </>
  );
  if (!topics.length) {
    return (
      <>
        <section className="card my-door">
          {aviso}
          <p>{t.vacio}</p>
          {!cuenta?.porVotar.length && <p className="my-actions"><Enlace href="/#topics" className="button-link">{t.irATemas}</Enlace></p>}
          {practice && <p className="practice-note">{t.practica}</p>}
        </section>
        {cuenta && cuenta.porVotar.length > 0 && <PorVotar topics={cuenta.porVotar} />}
      </>
    );
  }

  const movidos = topics.map((r) => cambios(antes, r));
  const huboVisita = antes !== null && topics.some((r) => antes.lugares[`${r.galaxy}/${r.topic}/${r.season ?? ""}`]);
  const hace = antes ? ago(new Date(antes.at * 1000).toISOString(), ahora * 1000, todos, zona) : "";

  const defender = sancionada ? null : aDefender(topics);
  const votados = (
    <>
      {huboVisita && antes && (
        <p className="my-since">
          {movidos.every((m) => m.length === 0)
            ? t.cambios.nada(hace)
            : t.cambios.titulo(hace)}
        </p>
      )}
      {practice && <p className="practice-note">{t.practica}</p>}

      {defender && <InvitacionAlJurado por={defender} />}
      {semana && (
        <p className="seguir-semana">
          <strong><AvanceDeLaSemana semana={semana} llena={semana.counted >= semana.limit} /></strong> {todos.seguir.como}
        </p>
      )}

      <ul className="my-list">
        {topics.map((r, i) => (
          <Ranking key={`${r.galaxy}/${r.topic}`} r={r} movidos={movidos[i] ?? []} cadena={chainId} conArte={wallet.rules?.vote_art === true}
                   semana={semana} alSeguir={() => setPulso((n) => n + 1)} />
        ))}
      </ul>

      {topics.some((r) => r.candidatos.some((c) => c.tx)) && <p className="note">{todos.cadena.aviso}</p>}
      <p className="note">
        {!practice && member?.votes_hidden && <><strong>{todos.cuenta.oculto.titulo}.</strong> {todos.cuenta.oculto.aqui} </>}
        {!practice && votesFrom === "sesion" ? t.soloTu : t.privacidad}
      </p>
    </>
  );

  return (
    <>
      {aviso}
      <p className="my-summary" aria-live="polite">
        <strong>{t.resumen(topics.length, votosVigentes(topics))}</strong>
      </p>
      {cuenta && <Avance votados={cuenta.votados} faltan={cuenta.porVotar} vista={vista} onVista={setVista} />}
      {cuenta && vista === "porVotar" ? <PorVotar topics={cuenta.porVotar} /> : votados}
    </>
  );
}

/** Cuánto lleva de los temas abiertos, el botón que vota en el siguiente y los dos que cambian la lista: lo que ya votó y lo que le falta. */
function Avance({ votados, faltan, vista, onVista }: {
  votados: number; faltan: TopicSummary[]; vista: "votados" | "porVotar"; onVista(v: "votados" | "porVotar"): void;
}) {
  const todos = useTextos();
  const t = todos.permanencia.misVotos.vistas;
  const n = todos.comun.numero;
  const total = votados + faltan.length;
  const sigue = faltan[0];
  return (
    <div className="my-progress">
      <p id="mi-avance">{t.avance(votados, total)}</p>
      <progress value={votados} max={Math.max(1, total)} aria-labelledby="mi-avance" />
      {sigue && (
        <button type="button" className="voto-b my-sigue" aria-haspopup="dialog" onClick={() => { cue("tap"); abrirHoja({ cual: "voto", topic: sigue.topic }); }}>
          {todos.acceso.sigue.siguiente(temaCorto(sigue.title ?? pretty(sigue.topic)))}
        </button>
      )}
      <div className="my-views" role="group" aria-label={t.etiqueta}>
        {([["votados", votados], ["porVotar", faltan.length]] as const).map(([v, cuantos]) => (
          <button key={v} type="button" className="secondary" aria-pressed={vista === v} onClick={() => { if (vista !== v) cue("switch"); onVista(v); }}>
            {t[v]} <strong>{n(cuantos)}</strong>
          </button>
        ))}
      </div>
    </div>
  );
}

function Ranking({ r, movidos, cadena, conArte, semana, alSeguir }: {
  r: MiTema; movidos: Cambio[]; cadena: string; conArte: boolean; semana?: Semana; alSeguir(): void;
}) {
  const todos = useTextos();
  const idioma = useIdioma();
  const t = todos.permanencia.misVotos;
  const mesa = todos.voto.mesa;
  const nombres = new Map(r.candidatos.map((c) => [c.candidate, displayName(c)]));
  const nombreDe = (slug: string) => nombres.get(slug) ?? displayName({ candidate: slug });
  const id = `mis-${r.galaxy}-${r.topic}`;
  const datos = [
    r.galaxyName,
    r.season !== null ? t.temporada(r.season) : null,
  ].filter(Boolean);

  return (
    <li className="card my-ranking" aria-labelledby={id}>
      <h2 id={id}><Enlace href={destino(r)}>{r.title}</Enlace></h2>
      <p className="my-meta">{datos.join(todos.comun.punto)}</p>
      {r.season !== null && <CierreDeTemporada endsAt={r.cierra} season={r.season} espera={!r.gratis} className="cierre-dato" />}

      {movidos.length > 0 && (
        <ul className="my-changes">
          {movidos.map((m) => (
            <li key={m.candidate} data-tipo={m.tipo}>
              <span aria-hidden="true">{m.tipo === "subio" ? "▲" : m.tipo === "bajo" ? "▼" : "＋"} </span>
              <Rico
                frase={m.tipo === "sumo" ? t.cambios.sumo(m.votos, m.lugar) : t.cambios[m.tipo](m.de, m.a)}
                con={{ nombre: <strong>{nombreDe(m.candidate)}</strong> }}
              />
            </li>
          ))}
        </ul>
      )}

      <ul className="my-candidates">
        {r.candidatos.map((c) => (
          <li key={c.candidate} style={{ "--accent": colorFor(c.candidate) } as CSSProperties}>
            <span className="my-img"><PostuladoImagen slug={c.candidate} size={48} /></span>
            <span className="my-name">
              {nombreDe(c.candidate)}
              <span className="arena-mine">
                {[c.gratis && mesa.tuVotoGratis, c.empujones > 0 && mesa.empujonesTuyos(c.empujones)].filter(Boolean).join(todos.comun.punto)}
              </span>
            </span>
            <span className="my-place">{c.empatado ? t.empatado(c.lugar, c.total) : t.candidato(c.lugar, c.total)}</span>
            {c.rivalidad && (
              <span className="my-rival">
                <FraseDeRivalidad de={c.rivalidad} nombre={nombreDe(c.candidate)} nombreDe={nombreDe}
                                  t={todos.permanencia.rivalidad} />
              </span>
            )}
            <span className="my-tools">
              <BotonCompartir
                breve etiqueta={todos.compartir.candidato(nombreDe(c.candidate))} sobre={nombreDe(c.candidate)}
                destino={rutaDelVoto(r.topic, c.candidate)}
                texto={movidos.some((m) => m.candidate === c.candidate && m.tipo === "subio")
                  ? todos.compartir.textoSubio(nombreDe(c.candidate), c.lugar)
                  : todos.voto.hoja.compartir(nombreDe(c.candidate))}
              />
              <LecturaDelVoto cadena={cadena} tx={c.tx} porLeer={c.porLeer} leido={c.leido} nombre={nombreDe(c.candidate)} tema={r.title} />
            </span>
            {conArte && <ArteDelVoto cadena={cadena} tx={c.tx} de={nombreDe(c.candidate)} />}
          </li>
        ))}
      </ul>

      <p className="note">
        {r.gratis && (
          <>
            <Rico
              frase={mesa.gratisCon(r.gratis.espera <= 0, waitText(r.gratis.espera, todos.tiempo))}
              con={{ nombre: <strong>{nombreDe(r.gratis.candidate)}</strong> }}
            />{" "}
          </>
        )}
        {mesa.pagados(r.pagadosQuedan, r.topePagados, formatXrp(r.siguienteCosto, todos.localidad))}
      </p>
      <p className="my-actions">
        <Enlace href={destino(r)} className="button-link">{t.votar}</Enlace>
        {semana && r.gratis && r.sigue !== undefined && (
          <SeguirDesdeTrove topic={r.topic} nombre={nombreDe(r.gratis.candidate)} sigue={r.sigue} llena={semana.counted >= semana.limit} alSeguir={alSeguir} />
        )}
        <Enlace href={rutaDeLaSala(r.topic)}>{todos.permanencia.siguiente.foro}</Enlace>
      </p>
    </li>
  );
}
