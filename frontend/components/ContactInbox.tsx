"use client";
import { useZonaLocal } from "@/components/Fecha";
import { useCallback, useEffect, useState } from "react";
import { ForumDoor, forumApi, useForum } from "@/components/ForumSession";
import { useDecir, useTextos } from "@/components/Idioma";
import { enlaceDeRespuesta, ESTADOS, type Bandeja, type Estado, type Mensaje } from "@/lib/contacto";
import { fechaOficial } from "@/lib/fechas";
import { can } from "@/lib/forum";

type Filtro = Estado | "all";
const FILTROS: readonly Filtro[] = [...ESTADOS, "all"];
const POR_PAGINA = 30;

// La bandeja de contacto (docs/CONTACTO.md): los mensajes que llegan por el
// formulario. Solo la ve el admin, que entra firmando con su wallet como en
// la moderación del foro. Nada de esto sale al registro público.
export default function ContactInbox() {
  const { member, available, ready } = useForum();
  const todos = useTextos();
  const zona = useZonaLocal();
  const t = todos.contacto.bandeja;
  const decir = useDecir();
  const motivos = todos.contacto.formulario.motivos;
  const admin = can(member, "admin");
  const [filtro, setFiltro] = useState<Filtro>("new");
  const [mensajes, setMensajes] = useState<Mensaje[] | null>(null);
  const [cuentas, setCuentas] = useState<Record<Estado, number>>({ new: 0, attended: 0, discarded: 0 });
  const [hayMas, setHayMas] = useState(false);
  const [fallo, setFallo] = useState("");
  const [ocupado, setOcupado] = useState(false); // mientras se marca un mensaje no se manda otra marca

  const cargar = useCallback(async (antesDe?: number) => {
    const consulta = new URLSearchParams({ limit: String(POR_PAGINA) });
    if (filtro !== "all") consulta.set("status", filtro);
    if (antesDe) consulta.set("before", String(antesDe));
    try {
      const datos = await forumApi<Bandeja>(`contact/inbox?${consulta}`);
      setMensajes((antes) => (antesDe && antes ? [...antes, ...datos.messages] : datos.messages));
      setCuentas(datos.counts);
      setHayMas(datos.messages.length === POR_PAGINA);
      setFallo("");
    } catch (err) {
      setFallo(decir(err, t.fallo));
    }
  }, [filtro, t, decir]);

  useEffect(() => {
    if (!admin) { setMensajes(null); return; }
    void cargar();
  }, [admin, cargar]);

  async function marcar(mensaje: Mensaje, estado: Estado) {
    if (ocupado) return;
    setOcupado(true);
    try {
      await forumApi(`contact/inbox/${mensaje.id}`, { method: "POST", body: { status: estado } });
      await cargar();
    } catch (err) {
      setFallo(decir(err, t.fallo));
    } finally {
      setOcupado(false);
    }
  }

  const fecha = (iso: string) => fechaOficial(iso, todos, { zona, hora: true, estilo: "corto" });
  const total = cuentas.new + cuentas.attended + cuentas.discarded;

  return (
    <>
      <header className="forum-head">
        <h1>{t.titulo}</h1>
        <p className="lead">{t.entrada}</p>
        <ForumDoor para="bandeja" />
      </header>

      {ready && available && member && !admin && <p className="note">{t.soloAdmin}</p>}

      {admin && (
        <section className="card" aria-label={t.titulo}>
          <div className="inbox-filters" role="group" aria-label={t.titulo}>
            {FILTROS.map((f) => (
              <button
                key={f} type="button" className="secondary" aria-pressed={filtro === f}
                onClick={() => setFiltro(f)}
              >
                {t.filtros[f]} ({f === "all" ? total : cuentas[f]})
              </button>
            ))}
          </div>
          {fallo && <p className="sheet-error" role="alert">{fallo}</p>}
          {mensajes && mensajes.length === 0 && <p className="note">{t.vacia}</p>}
          <ul className="inbox">
            {(mensajes ?? []).map((m) => (
              <li key={m.id} className="inbox-item" data-status={m.status}>
                <p className="inbox-meta">
                  <strong className="folio-code">{m.folio}</strong>
                  {m.test && <strong className="inbox-prueba">{t.prueba}</strong>}
                  <span>{motivos[m.reason]}</span>
                  <span>{t.estados[m.status]}</span>
                  <time dateTime={m.created_at}>{fecha(m.created_at)}</time>
                </p>
                <p className="inbox-from">
                  <strong>{m.name}</strong>{" "}
                  <a href={enlaceDeRespuesta(m)}>{m.email}</a>
                  {m.lang && <span className="note"> · {t.idioma}: {m.lang}</span>}
                </p>
                {m.content_ref && <p className="note">{t.contenido}: <span className="inbox-ref">{m.content_ref}</span></p>}
                <p className="inbox-body">{m.body}</p>
                <div className="post-actions">
                  <a className="link-button" href={enlaceDeRespuesta(m)}>{t.responder}</a>
                  {ESTADOS.filter((e) => e !== m.status).map((e) => (
                    <button key={e} type="button" className="link-button" disabled={ocupado} onClick={() => void marcar(m, e)}>
                      {t.acciones[e]}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          {hayMas && mensajes && mensajes.length > 0 && (
            <button type="button" className="secondary" onClick={() => void cargar(mensajes[mensajes.length - 1].id)}>
              {t.mas}
            </button>
          )}
        </section>
      )}
    </>
  );
}
