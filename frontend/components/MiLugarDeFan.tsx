"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { celebrate } from "@/lib/celebrate";
import { PARTES, RUTA_DE_FANS, subio, type MiLugar, type Periodo } from "@/lib/fans";
import { forumApi, salirEnElRanking } from "@/lib/forumApi";
import AvatarConFoto from "./AvatarConFoto";
import BotonCompartir from "./Compartir";
import EsperaDeXaman from "./EsperaDeXaman";
import { Enlace, useDecir, useIdioma, useTextos } from "./Idioma";
import MarcaDeMedida from "./MarcaDeMedida";
import Rico from "./Rico";
import { useAlAcercarse, useWallet } from "./WalletProvider";
import { rutaDelTema } from "@/lib/rutas";

// El lugar de quien abrió su cuenta (docs/RANKING_DE_FANS.md). Nadie sale en la
// tabla hasta que lo pide aquí o en su cuenta, y antes de pedirlo ve sus puntos
// y qué verían los demás. `breve` es la versión de Trove: solo aparece
// con la sesión abierta.

type Estado = { fase: "cargando" } | { fase: "falla" } | { fase: "listo"; mio: MiLugar; subio: number };

/** El lugar de la visita anterior. Dentro de la misma visita se conserva, para
 * que recargar no borre cuánto subió. */
function visitaAnterior(quien: string, lugar: number | null): string | null {
  const clave = `vr-fans:${quien}`;
  try {
    let antes = window.sessionStorage.getItem(clave);
    if (antes === null) {
      antes = window.localStorage.getItem(clave) ?? "";
      window.sessionStorage.setItem(clave, antes);
    }
    window.localStorage.setItem(clave, lugar === null ? "" : String(lugar));
    return antes;
  } catch {
    return null;
  }
}

export default function MiLugarDeFan({ periodo = "season", breve = false }: { periodo?: Periodo; breve?: boolean }) {
  const todos = useTextos();
  const t = todos.fans.mio;
  const idioma = useIdioma();
  const router = useRouter();
  const decir = useDecir();
  const wallet = useWallet();
  const acercarse = useAlAcercarse();
  const { member, ready, rules, setMember } = wallet;
  const [estado, setEstado] = useState<Estado>({ fase: "cargando" });
  const [intento, setIntento] = useState(0); // "Intentar de nuevo" vuelve a pedir su lugar
  const [ocupado, setOcupado] = useState(false);
  const [nota, setNota] = useState("");
  const [problema, setProblema] = useState("");
  const titulo = useRef<HTMLHeadingElement>(null);
  const cuenta = member && !member.practice && rules?.fan_ranking ? member : null;
  const quien = cuenta?.address ?? null;
  const dentro = cuenta?.fan_ranking;
  const oculto = cuenta?.votes_hidden;

  // Se vuelve a pedir al entrar, al salirse y al ocultar los votos, también si fue desde la hoja de la cuenta.
  useEffect(() => {
    if (!quien) return;
    let vivo = true;
    forumApi<MiLugar>(`account/fan-ranking?period=${periodo}&lang=${idioma}`).then((mio) => {
      if (!vivo) return;
      const lugar = mio.joined ? mio.measures.overall.place : null;
      setEstado({ fase: "listo", mio, subio: periodo === "season" ? subio(visitaAnterior(quien, lugar), lugar) : 0 });
    }).catch(() => { if (vivo) setEstado({ fase: "falla" }); });
    return () => { vivo = false; };
  }, [quien, periodo, idioma, dentro, oculto, intento]);

  // La tabla la pinta el servidor: si la persona entró o se salió desde su cuenta, se pide otra vez.
  const visto = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    if (visto.current !== undefined && dentro !== undefined && visto.current !== dentro && !breve) router.refresh();
    visto.current = dentro;
  }, [dentro, breve, router]);

  if (!quien) {
    // En modo práctica o con un lector anterior no hay nada que ofrecer; en Trove la página ya invita a conectar.
    if (breve || !ready || !rules?.fan_ranking || wallet.connector.practice || member) return null;
    return (
      <section className="card fan-mio" aria-labelledby="mi-lugar">
        <h2 id="mi-lugar">{t.titulo}</h2>
        <p>{t.conectar}</p>
        <p className="my-actions">
          <button type="button" disabled={wallet.busy} onClick={() => void wallet.connect()} {...acercarse}>
            {wallet.busy ? todos.wallet.conectando : wallet.address ? todos.cuenta.estado.vencida : todos.wallet.conectar}
          </button>
        <EsperaDeXaman />
        </p>
        {wallet.error && <p className="sheet-error" role="alert">{wallet.error}</p>}
      </section>
    );
  }

  async function cambiar(show: boolean) {
    if (ocupado) return;
    setOcupado(true); setNota(""); setProblema("");
    try {
      const nuevo = await salirEnElRanking(show);
      setMember({ ...member!, ...nuevo });
      setNota(nuevo.fan_ranking ? t.dentro : t.fuera);
      if (nuevo.fan_ranking) void celebrate(2);
      // El botón que se tocó cambia por otro: el foco se queda en la tarjeta.
      titulo.current?.focus();
    } catch (err) {
      setProblema(decir(err, t.fallo));
    } finally {
      setOcupado(false);
    }
  }

  const mio = estado.fase === "listo" ? estado.mio : null;
  const general = mio?.measures.overall;
  const lugar = general?.place ? todos.comun.lugar(general.place) : null;
  return (
    <section className="card fan-mio" aria-labelledby="mi-lugar" data-dentro={mio?.joined || undefined}>
      <h2 id="mi-lugar" ref={titulo} tabIndex={-1}>{t.titulo}</h2>
      {estado.fase === "cargando" && <p className="note" aria-live="polite">{t.cargando}</p>}
      {estado.fase === "falla" && (
        <>
          <p className="note" role="status">{t.falla}</p>
          <p className="my-actions">
            {/* El botón se va al pedirlo otra vez: el foco se queda en la tarjeta. */}
            <button type="button" className="secondary"
                    onClick={() => { setEstado({ fase: "cargando" }); setIntento((n) => n + 1); titulo.current?.focus(); }}>
              {todos.acceso.elegir.otraVez}
            </button>
          </p>
        </>
      )}
      {mio?.banned && <p className="sanction-notice" role="status">{t.sancionada}</p>}
      {mio && !mio.banned && (
        <>
          <div className="fan-mio-cabeza">
            <AvatarConFoto address={quien} foto={member?.photo?.url} size={breve ? 64 : 88} />
            <div>
              {lugar && general ? (
                <p className="fan-mio-lugar">
                  <strong>{(mio.joined ? t.estas : t.estarias)(lugar)}</strong>
                  <span>{general.tied && <>{t.empatado}{todos.comun.punto}</>}{todos.fans.puntos(general.points)}</span>
                </p>
              ) : <p>{t.sinPuntos}</p>}
              {estado.fase === "listo" && estado.subio > 0 && <p className="mover">▲ {t.subio(estado.subio)}</p>}
            </div>
          </div>
          <ul className="fan-medidas">
            {PARTES.map((p) => (
              <li key={p} data-medida={p}>
                <MarcaDeMedida medida={p} size={28} />
                <strong>{todos.fans.medidas[p].nombre}</strong>
                <span>{todos.fans.puntos(mio.measures[p].points)}</span>
                {mio.measures[p].place && <span className="note">{todos.comun.lugar(mio.measures[p].place)}</span>}
              </li>
            ))}
          </ul>
          {!breve && mio.hits.length > 0 && (
            <details className="fan-adelantos">
              <summary>{t.adelantos} ({todos.comun.numero(mio.hits.length)})</summary>
              <ul>
                {mio.hits.map((h) => (
                  <li key={`${h.galaxy}/${h.topic}/${h.at}`}>
                    <Rico frase={t.adelanto(h.followers)} con={{
                      nombre: <strong>{h.name}</strong>,
                      topic: <Enlace href={rutaDelTema(h.topic)}>{h.title}</Enlace>,
                    }} />
                  </li>
                ))}
              </ul>
              <p className="note">{t.adelantosNota}</p>
            </details>
          )}
          {oculto ? <p className="fan-aviso">{t.oculto}</p> : !mio.joined && <p>{t.soloTu} {!breve && t.seVe}</p>}
          <p className="my-actions">
            {breve ? <Enlace href={RUTA_DE_FANS} className="button-link secondary">{t.ver}</Enlace> : (
              <>
                {!oculto && !mio.joined && <button type="button" disabled={ocupado} onClick={() => void cambiar(true)}>{t.entrar}</button>}
                {mio.joined && lugar && (
                  <BotonCompartir sobre={t.titulo} etiqueta={t.compartir} destino={RUTA_DE_FANS} imagen="/image" texto={t.texto(lugar)} />
                )}
                {mio.joined && <button type="button" className="secondary" disabled={ocupado} onClick={() => void cambiar(false)}>{t.salir}</button>}
              </>
            )}
          </p>
        </>
      )}
      <p role="status" className="account-note">{nota}</p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </section>
  );
}
