"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Cancelada } from "@/lib/espera";
import { enlaceDeTransaccion } from "@/lib/explorador";
import { ForumProblem, forumApi } from "@/lib/forumApi";
import { anotarFrase, dicha } from "@/lib/lenguaje";
import { rutaDelSorteo, walletCorta, type Acta, type MisSorteos, type Sorteo, type Sorteos } from "@/lib/sorteo";
import { say } from "@/lib/sound";
import { WalletProblem, type SignPrompt } from "@/lib/wallets";
import AbrirXaman from "./AbrirXaman";
import EnlaceAfuera from "./EnlaceAfuera";
import EsperaDeXaman from "./EsperaDeXaman";
import { Fecha } from "./Fecha";
import { Enlace, useDecir, useIdioma, useTextos } from "./Idioma";
import Rico from "./Rico";
import Treasure from "./Treasure";
import { useAlAcercarse, useWallet } from "./WalletProvider";

// La página del Piece Draw (docs/SORTEO.md). Lo público llega ya leído del
// lector; lo de cada fan (sus boletos y a qué sorteos entró) se pide con su sesión.

/** Cómo se llama un sorteo en una lista. */
export function useNombreDelSorteo(): (s: Pick<Sorteo, "kind" | "topic" | "season">) => string {
  const t = useTextos().sorteo.nombres;
  return (s) => (s.kind === "weekly" ? t.weekly : s.kind === "crown" ? t.crown(s.season) : t.topic(s.topic?.title ?? ""));
}

type Mio = { fase: "visita" } | { fase: "cargando" } | { fase: "falla" } | { fase: "listo"; datos: MisSorteos };
/** Cada cuánto, y cuántas veces, se mira si el lector ya vio una entrada recién firmada. */
const MIRADAS = { cada: 3_000, veces: 12 };

export default function SorteosAbiertos({ sorteos }: { sorteos: Sorteos }) {
  const todos = useTextos();
  const t = todos.sorteo;
  const idioma = useIdioma();
  const decir = useDecir();
  const wallet = useWallet();
  const acercarse = useAlAcercarse();
  const nombre = useNombreDelSorteo();
  const quien = wallet.member?.address ?? null;
  const [mio, setMio] = useState<Mio>({ fase: "visita" });
  const [firmando, setFirmando] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<SignPrompt | null>(null);
  const [firmadas, setFirmadas] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState("");
  const corte = useRef<AbortController | null>(null);
  const vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; corte.current?.abort(); }; }, []);

  const leer = useCallback(async (): Promise<MisSorteos | null> => {
    try {
      const datos = await forumApi<MisSorteos>(`account/draws?lang=${idioma}`);
      if (vivo.current) setMio({ fase: "listo", datos });
      return datos;
    } catch {
      if (vivo.current) setMio((antes) => (antes.fase === "listo" ? antes : { fase: "falla" }));
      return null;
    }
  }, [idioma]);

  useEffect(() => {
    if (!wallet.ready || !quien) return setMio({ fase: "visita" });
    setMio((antes) => (antes.fase === "listo" ? antes : { fase: "cargando" }));
    void leer();
  }, [wallet.ready, quien, leer]);

  async function entrar(id: string) {
    if (firmando) return;
    setError("");
    if (!wallet.connector.enterDraw) return setError(t.abiertos.noPuede);
    setFirmando(id);
    setPrompt(null);
    const { signal } = (corte.current = new AbortController());
    try {
      const firma = await wallet.connector.enterDraw(wallet.chain, id, (p) => { if (vivo.current) setPrompt(p); }, { signal });
      if (!vivo.current) return;
      if (!firma.signed) return setError(firma.open ? dicha(todos.wallet.errores.sigue_abierta, "toca") : dicha(t.firma.cancelada, "vuelta"));
      setFirmadas((antes) => new Set(antes).add(id));
      say("camino");
      setFirmando(null);
      // La entrada ya va en camino: se mira hasta que el lector la vea en la red.
      for (let i = 0; i < MIRADAS.veces && vivo.current; i++) {
        await new Promise((listo) => setTimeout(listo, MIRADAS.cada));
        const datos = await leer();
        if (datos?.draws.find((d) => d.id === id)?.mine.entered) break;
      }
    } catch (err) {
      if (!vivo.current) return;
      if (err instanceof WalletProblem && err.code === "reconectar") void wallet.resync();
      const codigo = err instanceof ForumProblem ? err.code : "";
      setError(err instanceof Cancelada ? dicha(t.firma.cancelada, "vuelta")
        : codigo in t.errores ? anotarFrase(t.errores[codigo as keyof typeof t.errores], err) : decir(err, t.firma.fallo));
      void leer();
    } finally {
      if (vivo.current) { setFirmando((antes) => (antes === id ? null : antes)); setPrompt(null); }
    }
  }

  const datos = mio.fase === "listo" ? mio.datos : null;
  const abiertos: (Sorteo & { mine?: MisSorteos["draws"][number]["mine"] })[] = datos?.draws ?? sorteos.open;
  const enPractica = Boolean(wallet.address && wallet.connector.practice);
  const falta = datos ? datos.weeks_per_ticket - (datos.weeks % datos.weeks_per_ticket) : 0;

  return (
    <>
      <section className="card sorteo-mio" aria-labelledby="sorteo-mio-titulo">
        <h2 id="sorteo-mio-titulo">{t.mio.titulo}</h2>
        {mio.fase === "visita" && (
          <>
            <p>{enPractica ? todos.momento.practica : t.mio.sinWallet}</p>
            {!enPractica && (
              <p className="my-actions">
                <button type="button" disabled={wallet.busy} onClick={() => void wallet.connect()} {...acercarse}>
                  {wallet.busy ? todos.wallet.conectando : wallet.address ? todos.cuenta.estado.vencida : todos.wallet.conectar}
                </button>
                <EsperaDeXaman />
              </p>
            )}
            {wallet.error && <p className="sheet-error" role="alert">{wallet.error}</p>}
          </>
        )}
        {mio.fase === "cargando" && <p className="note" aria-live="polite">{t.cargando}</p>}
        {mio.fase === "falla" && (
          <>
            <p className="sheet-error" role="alert" data-suena="error">{t.sinLector}</p>
            <p className="my-actions">
              <button type="button" className="secondary" onClick={() => { setMio({ fase: "cargando" }); void leer(); }}>{todos.acceso.elegir.otraVez}</button>
            </p>
          </>
        )}
        {datos && (datos.banned ? <p className="sanction-notice" role="status">{t.mio.expulsada}</p> : (
          <>
            <p className="sorteo-boletos">
              <strong aria-hidden="true">{datos.tickets}</strong> {t.mio.resumen(datos.weeks, datos.tickets)}
            </p>
            <p className="note">{t.mio.falta(falta)} {t.mio.comoGanar}</p>
            {datos.votes_hidden && <p className="sorteo-aviso" role="note">{t.mio.oculto}</p>}
          </>
        ))}
      </section>

      <section className="card" aria-labelledby="sorteo-abiertos-titulo">
        <h2 id="sorteo-abiertos-titulo">{t.abiertos.titulo}</h2>
        {abiertos.length === 0 && <p>{t.abiertos.ninguno}</p>}
        {abiertos.length > 0 && (
          <ul className="sorteos">
            {abiertos.map((s) => {
              const m = s.mine;
              const enCamino = firmadas.has(s.id) && !m?.entered;
              const entrada = m?.tx ? enlaceDeTransaccion(sorteos.chain, m.tx) : null;
              return (
                <li key={s.id} data-tipo={s.kind}>
                  <div>
                    <h3>{nombre(s)}</h3>
                    <p className="note">
                      <Rico frase={t.abiertos.cierra} con={{ fecha: <Fecha iso={s.closes_at} hora /> }} />
                      {" · "}{t.abiertos.firmas(s.entries ?? 0)}
                      {" · "}<Enlace href={rutaDelSorteo(s.id)}>{t.abiertos.detalle}</Enlace>
                    </p>
                    {m && !m.entered && !enCamino && m.why_not && (
                      <p className="note">{m.why_not === "too_new" ? t.abiertos.porQue.too_new(s.rules.first_vote_days) : t.abiertos.porQue[m.why_not]}</p>
                    )}
                  </div>
                  <div className="sorteo-accion">
                    {m?.entered && (
                      <p className="sorteo-dentro">
                        <span aria-hidden="true">✓</span> {t.abiertos.dentro}
                        {entrada && <> · <EnlaceAfuera href={entrada}>{t.abiertos.verEntrada}</EnlaceAfuera></>}
                      </p>
                    )}
                    {/* Sin la clase `waiting`: le ponía "…" a una frase que ya termina en punto. */}
                    {enCamino && <p className="sorteo-dentro" role="status">{t.firma.firmada}</p>}
                    {m?.can_enter && !enCamino && firmando !== s.id && (
                      <>
                        <button type="button" disabled={Boolean(firmando)} onClick={() => void entrar(s.id)} {...acercarse}>
                          {t.abiertos.entrar}
                        </button>
                        <span className="note">{t.abiertos.conBoletos(m.tickets)}</span>
                      </>
                    )}
                  </div>
                  {firmando === s.id && (
                    <div role="status" aria-live="polite" className="sheet-status sorteo-firma">
                      {!prompt ? <p>{t.firma.preparando}</p> : (
                        <>
                          <p>{prompt.pushed ? t.firma.enviada : t.firma.abre}</p>
                          <AbrirXaman link={prompt.link} texto={t.firma.abrir} solo={prompt.solo} />
                          {prompt.qr && (
                            <figure className="qr">
                              <img src={prompt.qr} width={220} height={220} alt={t.firma.qr} />
                              <figcaption>{t.firma.qrPie}</figcaption>
                            </figure>
                          )}
                          <p className="waiting">{t.firma.esperando}</p>
                        </>
                      )}
                      <p className="note">{t.firma.costo}</p>
                      <button type="button" className="secondary" onClick={() => corte.current?.abort()}>{t.firma.cancelar}</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {error && <p className="sheet-error" role="alert">{error}</p>}
      </section>
    </>
  );
}

/** Los sorteos que esperan su ledger del sorteo y los que ya terminaron. Todo es público. */
export function ResultadosDelSorteo({ sorteos }: { sorteos: Sorteos }) {
  const t = useTextos().sorteo;
  const nombre = useNombreDelSorteo();
  return (
    <>
      {sorteos.waiting.length > 0 && (
        <section className="card" aria-labelledby="sorteo-espera-titulo">
          <h2 id="sorteo-espera-titulo">{t.espera.titulo}</h2>
          <ul className="sorteos">
            {sorteos.waiting.map((s) => (
              <li key={s.id} data-tipo={s.kind}>
                <div>
                  <h3><Enlace href={rutaDelSorteo(s.id)}>{nombre(s)}</Enlace></h3>
                  <p className="note">{t.espera.linea(s.tickets ?? 0, s.people ?? 0)} {s.draw_ledger !== null && t.espera.ledger(s.draw_ledger)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="card" aria-labelledby="sorteo-resultados-titulo">
        <h2 id="sorteo-resultados-titulo">{t.resultados.titulo}</h2>
        {sorteos.recent.length === 0 && <p>{t.resultados.ninguno}</p>}
        {sorteos.recent.length > 0 && (
          <ul className="sorteos sorteos-resultados">
            {sorteos.recent.map((s) => (
              <li key={s.id} data-tipo={s.kind}>
                {s.treasure && !s.winner?.withdrawn && <Treasure pieza={s.treasure} size={120} />}
                <div>
                  <h3><Enlace href={rutaDelSorteo(s.id)}>{nombre(s)}</Enlace></h3>
                  <p className="note"><Fecha iso={s.closes_at} /></p>
                  <ResultadoDelSorteo sorteo={s} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/** En una frase, en qué terminó un sorteo. */
export function ResultadoDelSorteo({ sorteo: s }: { sorteo: Sorteo }) {
  const t = useTextos().sorteo.resultados;
  if (s.state === "void" && s.void_reason) {
    return <p>{s.void_reason === "not_enough_people" ? t.sinSorteo.not_enough_people(s.rules.min_people) : t.sinSorteo[s.void_reason]}</p>;
  }
  if (!s.winner) return null;
  return (
    <>
      <p>
        <Rico frase={t.gano} con={{
          wallet: <strong title={s.winner.wallet}>{walletCorta(s.winner.wallet)}</strong>,
          lugar: String(s.winner.position + 1), total: String(s.tickets ?? 0),
        }} />
      </p>
      {s.winner.withdrawn && <p className="sanction-notice" role="status">{t.retirada}</p>}
    </>
  );
}

/** Las actas de los cierres de temporada, cada una con su nota: los datos y su imagen. */
export function ActasDelSorteo({ actas, cadena }: { actas: Acta[]; cadena: string }) {
  const t = useTextos().sorteo.actas;
  const id = useId();
  if (actas.length === 0) return null;
  return (
    <section className="card" aria-labelledby="sorteo-actas-titulo">
      <h2 id="sorteo-actas-titulo">{t.titulo}</h2>
      <p>{t.entrada}</p>
      <ul className="sorteo-actas">
        {actas.map((a, i) => {
          const enlace = enlaceDeTransaccion(cadena, a.tx);
          return (
            <li key={a.closes_at}>
              <h3 id={`${id}-cierre-${i}`}><Rico frase={t.cierre} con={{ fecha: <Fecha iso={a.closes_at} /> }} /></h3>
              <p className="note">
                {enlace ? <EnlaceAfuera href={enlace}>{t.enRed}</EnlaceAfuera> : t.sinFirmar}
                {" · "}{t.huella}: <code className="huella">{a.hash}</code>
              </p>
              <figure className="sorteo-acta">
                <figcaption className="note" id={`${id}-nota-${i}`}>{t.nota}</figcaption>
                {/* La caja se desplaza y recibe el foco: con nombre, el lector de pantalla dice de qué acta es.
                    Es un grupo y no una región: habría una por acta, todas con el mismo oficio. */}
                <pre className="sorteo-nota" tabIndex={0} role="group" aria-labelledby={`${id}-cierre-${i} ${id}-nota-${i}`}>{a.note}</pre>
              </figure>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
