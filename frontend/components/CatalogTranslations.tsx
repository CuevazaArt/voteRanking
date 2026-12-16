"use client";
import { useCallback, useEffect, useState } from "react";
import { ForumDoor, forumApi, useForum } from "@/components/ForumSession";
import { useDecir, useIdioma, useTextos } from "@/components/Idioma";
import { can } from "@/lib/forum";
import { IDIOMAS } from "@/lib/i18n/idiomas";
import { IDIOMA_BASE } from "@/lib/traduccion";

// La revisión de las traducciones del catálogo, solo para el staff
// (docs/TRADUCCION.md). Lo revisado sale en el sitio sin la marca de
// traducción automática.

type Estado = "missing" | "draft" | "reviewed";
type Item = { source: string; source_lang: string; places: string[]; text: string | null; status: Estado };
type Revision = {
  lang: string;
  counts: { total: number; missing: number; draft: number; reviewed: number };
  items: Item[];
  usage: { enabled: boolean; month_chars_used: number; month_chars_limit: number };
};

// Todos los idiomas: el lector deja fuera los textos que ya están escritos en el elegido.
const DESTINOS = IDIOMAS.map((i) => i.codigo);
const llenar = (frase: string, datos: Record<string, string | number>) =>
  frase.replace(/\{(\w+)\}/g, (_, k: string) => String(datos[k] ?? ""));

export default function CatalogTranslations() {
  const { member, available } = useForum();
  const pagina = useIdioma();
  const t = useTextos().moderacion.traducciones;
  const decir = useDecir();
  const [lang, setLang] = useState<string>(pagina === IDIOMA_BASE ? "es" : pagina);
  const [solo, setSolo] = useState(true);
  const [datos, setDatos] = useState<Revision | null>(null);
  const [problema, setProblema] = useState("");
  const staff = can(member, "moderator");

  const cargar = useCallback(async () => {
    setProblema("");
    try {
      setDatos(await forumApi<Revision>(`traducciones?lang=${lang}${solo ? "&status=pending" : ""}`));
    } catch (err) {
      setDatos(null);
      setProblema(decir(err));
    }
  }, [lang, solo, decir]);

  useEffect(() => { if (staff) void cargar(); }, [staff, cargar]);

  if (!available) return <><h1>{t.titulo}</h1><ForumDoor /></>;
  return (
    <>
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      {!member ? <ForumDoor /> : !staff ? <p className="note">{t.soloStaff}</p> : (
        <>
          <div className="filters">
            <label>{t.idioma}{" "}
              <select value={lang} onChange={(e) => setLang(e.target.value)}>
                {DESTINOS.map((c) => <option key={c} value={c}>{IDIOMAS.find((i) => i.codigo === c)!.nombre}</option>)}
              </select>
            </label>
            <label>{t.filtro}{" "}
              <select value={solo ? "p" : "t"} onChange={(e) => setSolo(e.target.value === "p")}>
                <option value="p">{t.pendientes}</option>
                <option value="t">{t.todas}</option>
              </select>
            </label>
          </div>
          {problema && <p role="alert" className="note">{problema}</p>}
          {!datos ? (!problema && <p className="note" aria-live="polite">{t.cargando}</p>) : (
            <>
              <p className="note">
                {llenar(t.cuenta, { revisadas: datos.counts.reviewed, borradores: datos.counts.draft, faltan: datos.counts.missing })}
                {" "}
                {datos.usage.enabled
                  ? llenar(t.mes, { usado: datos.usage.month_chars_used, tope: datos.usage.month_chars_limit })
                  : t.apagada}
              </p>
              {datos.items.length === 0 ? <p className="note">{t.nada}</p> : (
                <ol className="translation-list">
                  {datos.items.map((item) => (
                    <Fila key={`${lang}:${item.source}`} item={item} lang={lang} onSaved={cargar} />
                  ))}
                </ol>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}

function Fila({ item, lang, onSaved }: { item: Item; lang: string; onSaved: () => void }) {
  const t = useTextos().moderacion.traducciones;
  const decir = useDecir();
  const [texto, setTexto] = useState(item.text ?? "");
  const [busy, setBusy] = useState(false);
  const [nota, setNota] = useState("");

  async function aprobar() {
    setBusy(true);
    setNota("");
    try {
      await forumApi("traducciones", { method: "POST", body: { source: item.source, lang, text: texto, reviewed: true } });
      setNota(t.guardado);
      onSaved();
    } catch (err) {
      setNota(decir(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="translation-item">
      <p className="post-meta"><span className="kind">{t.estados[item.status]}</span>
        <span>{t.dondeSale}: {item.places.join(", ")}</span></p>
      <p lang={item.source_lang}><strong>{t.original}:</strong> {item.source}</p>
      <label>{t.traduccion}
        <textarea lang={lang} value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} maxLength={4000} />
      </label>
      <button type="button" onClick={aprobar} disabled={busy || !texto.trim()}>{t.aprobar}</button>
      {nota && <span role="status" className="note"> {nota}</span>}
    </li>
  );
}
