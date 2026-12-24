"use client";
import { useCallback, useEffect, useState } from "react";
import { useZonaLocal } from "@/components/Fecha";
import { forumApi } from "@/components/ForumSession";
import Identidad from "@/components/Identidad";
import { Enlace, useDecir, useTextos } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { ago } from "@/lib/forum";
import { IDIOMAS } from "@/lib/i18n/idiomas";
import { dondeMirar, idiomasDe, type Senal, type VistaDeSenales } from "@/lib/reporte";
import { shortAddress } from "@/lib/vote";

const nombreDeIdioma = (codigo: string) => IDIOMAS.find((i) => i.codigo === codigo)?.nombre ?? codigo;

// Los reportes de un toque, para el equipo (docs/REPORTE_RAPIDO.md): lo más
// reportado del día primero, con lo que ayuda a distinguir un problema de
// verdad de un ataque en grupo. Aquí no se castiga nada: el enlace lleva a lo
// reportado, donde ya están las herramientas de moderación.
export default function Senales() {
  const todos = useTextos();
  const t = todos.moderacion.senales;
  const decir = useDecir();
  const [vista, setVista] = useState<VistaDeSenales | null>(null);
  const [problema, setProblema] = useState("");
  const [now, setNow] = useState(0);

  const cargar = useCallback(async () => {
    try {
      setVista(await forumApi<VistaDeSenales>("moderation/signals"));
      setNow(Date.now());
      setProblema("");
    } catch (err) {
      setProblema(decir(err));
    }
  }, [decir]);
  useEffect(() => { void cargar(); }, [cargar]);

  async function visto(s: Senal) {
    try {
      await forumApi("moderation/signals/review", { method: "POST", body: { kind: s.kind, id: s.id } });
      await cargar();
    } catch (err) {
      setProblema(decir(err));
    }
  }

  return (
    <section className="card" aria-labelledby="senales-titulo">
      <h2 id="senales-titulo">{t.titulo}</h2>
      {vista && <p className="note">{t.nota(vista.keep_days)}</p>}
      {vista && !vista.enabled && <p><strong>{t.apagado}</strong></p>}
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      {vista === null ? !problema && <p className="note">{todos.comun.cargando}</p> : vista.targets.length === 0 ? (
        <p className="note">{t.vacio}</p>
      ) : (
        <>
          <p role="status"><strong>{t.resumen(vista.people_last_day, vista.targets_total)}</strong></p>
          <ol className="queue">
            {vista.targets.map((s) => <Item key={`${s.kind}-${s.id}`} s={s} now={now} onVisto={() => void visto(s)} />)}
          </ol>
        </>
      )}
    </section>
  );
}

function Item({ s, now, onVisto }: { s: Senal; now: number; onVisto: () => void }) {
  const todos = useTextos();
  const t = todos.moderacion.senales;
  const zona = useZonaLocal();
  const destino = dondeMirar(s);
  const titulo = s.kind === "candidate" && s.ranking_title ? `${s.title}${todos.comun.punto}${s.ranking_title}` : s.title;
  const asociados = [
    s.signed_out > 0 && t.sinCuenta(s.signed_out),
    s.same_author > 0 && t.otras(s.same_author),
    s.formal_reports > 0 && t.formales(s.formal_reports),
    s.with_author_origin > 0 && t.origenDelAutor(s.with_author_origin),
    s.origins_unread > 0 && t.sinLeer(s.origins_unread),
  ].filter(Boolean) as string[];
  return (
    <li className="queue-item signal">
      <p>
        <Rico frase={t.tipos[s.kind]} con={{ que: destino ? <Enlace href={destino}>{titulo}</Enlace> : titulo }} />
        {s.hidden && <> <span className="note">({t.yaOculto})</span></>}
      </p>
      <p><strong>{t.personas(s.people, s.last_day, s.last_hour)}</strong></p>
      {s.excerpt && <blockquote>{s.excerpt}</blockquote>}
      {s.origins.map((o) => (
        <p key={o.funder} className="signal-group">
          <Rico frase={t.mismoOrigen(o.wallets)} con={{ origen: <code>{shortAddress(o.funder)}</code> }} />
        </p>
      ))}
      {(s.author || asociados.length > 0) && (
        <ul className="note signal-facts">
          {s.author && <li><Rico frase={t.autor} con={{ autor: <Identidad address={s.author} conDireccion /> }} /></li>}
          {asociados.map((a) => <li key={a}>{a}</li>)}
        </ul>
      )}
      {s.wallets_total > 0 && (
        <details>
          <summary>{t.quienes(s.wallets_total)}</summary>
          <ul className="signal-facts">
            {s.wallets.map((w) => (
              <li key={w.address}>
                <Identidad address={w.address} conDireccion />{w.sanctioned && <span className="note"> ({t.sancionada})</span>}
              </li>
            ))}
            {s.wallets_total > s.wallets.length && <li>{t.mas(s.wallets_total - s.wallets.length)}</li>}
          </ul>
        </details>
      )}
      <p className="note">
        {t.cuando(ago(s.first_at, now, todos, zona), ago(s.last_at, now, todos, zona))}{" "}
        {t.detalle(idiomasDe(s.langs, nombreDeIdioma), s.pages.join(", "))}
      </p>
      <button type="button" className="secondary" onClick={onVisto}>
        {t.revisado}<span className="sr-only"> ({titulo})</span>
      </button>
    </li>
  );
}
