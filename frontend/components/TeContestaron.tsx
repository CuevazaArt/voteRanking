"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { forumApi, useForum } from "@/components/ForumSession";
import Identidad from "@/components/Identidad";
import { Enlace, useTextos } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { extracto } from "@/lib/comentarios";
import { CLAVE_DE_VISITAS, leerVisitas } from "@/lib/conversacion";
import type { Respuesta } from "@/lib/forum";
import {
  anotarVistas, CLAVE_DE_RESPUESTAS, direccionDeRespuesta, leerVistas, PAUSA_ENTRE_PREGUNTAS, porVer,
} from "@/lib/respuestas";

const leer = <T,>(clave: string, como: (guardado: string | null) => T): T => {
  try { return como(localStorage.getItem(clave)); } catch { return como(null); }
};

// "Alguien te contestó": una franja arriba de la página, solo dentro del sitio y
// solo para quien entró (docs/FORO_Y_CICLO.md, sección 12). Sin correo ni avisos
// del sistema. Se pregunta al llegar y, después, cada pocos minutos como mucho,
// al cambiar de página o al volver a la pestaña.
export default function TeContestaron() {
  const { member } = useForum();
  const t = useTextos().foro.respuestas;
  const pagina = usePathname();
  const wallet = member?.address ?? null;
  const [todas, setTodas] = useState<Respuesta[]>([]);
  const [visto, setVisto] = useState(0);
  const [abiertas, setAbiertas] = useState(false);
  const pregunta = useRef<{ wallet: string | null; at: number }>({ wallet: null, at: 0 });

  useEffect(() => {
    if (!wallet) { setTodas([]); pregunta.current = { wallet: null, at: 0 }; return; }
    const preguntar = async () => {
      const ahora = Date.now();
      if (document.visibilityState === "hidden") return;
      if (pregunta.current.wallet === wallet && ahora - pregunta.current.at < PAUSA_ENTRE_PREGUNTAS) return;
      pregunta.current = { wallet, at: ahora };
      try {
        const { answers } = await forumApi<{ answers: Respuesta[] }>("account/replies");
        if (pregunta.current.wallet !== wallet) return;
        setVisto(leer(CLAVE_DE_RESPUESTAS, leerVistas)[wallet] ?? 0);
        setTodas(answers ?? []);
      } catch { /* un lector anterior no lo sabe decir: sin aviso, todo sigue igual */ }
    };
    void preguntar();
    document.addEventListener("visibilitychange", preguntar);
    return () => document.removeEventListener("visibilitychange", preguntar);
  }, [wallet, pagina]);

  const lista = todas.length ? porVer(todas, visto, leer(CLAVE_DE_VISITAS, leerVisitas)) : [];
  if (!wallet || lista.length === 0) return null;

  function entendido(hasta: number) {
    const vistas = anotarVistas(leer(CLAVE_DE_RESPUESTAS, leerVistas), wallet!, hasta);
    try { localStorage.setItem(CLAVE_DE_RESPUESTAS, JSON.stringify(vistas)); } catch { /* se quita igual en esta visita */ }
    setVisto(vistas[wallet!]);
  }

  return (
    <aside className="replied" aria-labelledby="te-contestaron">
      <h2 id="te-contestaron">{t.titulo}</h2>
      <ul id="te-contestaron-lista">
        {lista.slice(0, abiertas ? undefined : 1).map((r) => (
          <li key={r.id}>
            {/* Abrir la más nueva es haberlas visto; abrir otra solo quita esa y las de antes. */}
            <Enlace href={direccionDeRespuesta(r)} onClick={() => entendido(r.id)}>
              <span><Rico frase={r.to === "post" ? t.mensaje : t.hilo} con={{ quien: <Identidad address={r.author} size={22} /> }} /></span>
            </Enlace>
            <span className="replied-text" lang={r.lang}>{extracto(r.excerpt, 90)}</span>
          </li>
        ))}
      </ul>
      <div className="replied-actions">
        {lista.length > 1 && (
          <button type="button" className="link-button" aria-expanded={abiertas} aria-controls="te-contestaron-lista" onClick={() => setAbiertas(!abiertas)}>
            {abiertas ? t.menos : t.mas(lista.length - 1)}
          </button>
        )}
        <button type="button" className="secondary" onClick={() => entendido(lista[0].id)}>{t.listo}</button>
      </div>
    </aside>
  );
}
