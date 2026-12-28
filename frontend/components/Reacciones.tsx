"use client";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { forumApi } from "@/components/ForumSession";
import { useDecir, useTextos } from "@/components/Idioma";
import { REACCIONES, type Post, type Reaccion } from "@/lib/forum";
import { admiteReacciones, conReaccion } from "@/lib/reacciones";
import { cue } from "@/lib/sound";

// Las reacciones a un mensaje (docs/FORO_Y_CICLO.md, sección 10): cuatro
// propias y ninguna negativa. Se ven las que alguien usó; "Reaccionar" abre
// las demás con su nombre escrito. Nunca se dice quién puso cada una.

const COLOR: Record<Reaccion, string> = {
  applause: "var(--gold)", good_point: "var(--turquesa)", convinced: "var(--rosa)", fun: "var(--lima)",
};

function Dibujo({ cual }: { cual: Reaccion }) {
  const linea = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} aria-hidden="true" focusable="false">
      {cual === "applause" && (
        <>
          <ellipse cx={8.6} cy={15.4} rx={3.5} ry={5.8} transform="rotate(-24 8.6 15.4)" fill="currentColor" />
          <ellipse cx={15.4} cy={15.4} rx={3.5} ry={5.8} transform="rotate(24 15.4 15.4)" fill="currentColor" />
          <path {...linea} d="M12 2.500V6 M5.500 3.500L7.300 6.400 M18.500 3.500L16.700 6.400" />
        </>
      )}
      {cual === "good_point" && (
        <>
          <circle {...linea} cx={12} cy={12} r={8.6} />
          <circle cx={12} cy={12} r={3.6} fill="currentColor" />
        </>
      )}
      {cual === "convinced" && (
        <>
          <path fill="currentColor" d="M12 21C5 16 2 12.300 2 8.300A5.200 5.200 0 0 1 12 6A5.200 5.200 0 0 1 22 8.300C22 12.300 19 16 12 21Z" />
          <path {...linea} stroke="var(--tinta)" d="M8 11.300L11 14.200L16.200 8.800" />
        </>
      )}
      {cual === "fun" && (
        <>
          <circle {...linea} cx={12} cy={12} r={9} />
          <path {...linea} d="M7.500 13.500A4.800 4.800 0 0 0 16.500 13.500" />
          <circle cx={8.700} cy={9.300} r={1.500} fill="currentColor" />
          <circle cx={15.300} cy={9.300} r={1.500} fill="currentColor" />
        </>
      )}
    </svg>
  );
}

export default function Reacciones({ post, puede }: {
  post: Post;
  /** Quien mira entró, el mensaje no es suyo y la conversación sigue abierta. */
  puede: boolean;
}) {
  const todos = useTextos();
  const t = todos.foro.reacciones;
  const decir = useDecir();
  const id = useId();
  const [estado, setEstado] = useState<Pick<Post, "reactions" | "reacted" | "support">>(post);
  const [abierto, setAbierto] = useState(false);
  const reaccionar = useRef<HTMLButtonElement>(null);
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState("");
  // Al volver a leer el hilo llegan las cuentas del servidor.
  useEffect(() => { setEstado({ reactions: post.reactions, reacted: post.reacted, support: post.support }); },
    [post.reactions, post.reacted, post.support]);

  if (!admiteReacciones(post)) return null;
  const usadas = REACCIONES.filter((r) => (estado.reactions?.[r] ?? 0) > 0);
  if (!usadas.length && !puede) return null;

  async function tocar(cual: Reaccion) {
    if (ocupado) return;
    const antes = estado;
    const poner = !estado.reacted?.includes(cual);
    setProblema("");
    setOcupado(true);
    setEstado(conReaccion(estado, cual, poner)); // se ve al instante; si falla, vuelve
    cue(poner ? "rise" : "tap");
    try {
      setEstado(await forumApi<Pick<Post, "reactions" | "reacted" | "support">>(
        `posts/${post.id}/reactions`, { method: "POST", body: { kind: cual, on: poner } }));
    } catch (err) {
      setEstado(antes);
      setProblema(decir(err));
    } finally {
      setOcupado(false);
    }
  }

  const ficha = (r: Reaccion) => ({ "--accent": COLOR[r] }) as CSSProperties;
  /** Cierra el menú y deja el foco en "Reaccionar": el botón que lo tenía queda escondido. */
  const cerrar = () => { setAbierto(false); reaccionar.current?.focus(); };
  return (
    <div className="reactions" role="group" aria-label={t.etiqueta}
         // Escape cierra solo el menú: dentro de una hoja, no se la lleva también.
         onKeyDown={(e) => { if (e.key === "Escape" && abierto) { e.preventDefault(); e.stopPropagation(); cerrar(); } }}>
      {usadas.map((r) => {
        const n = estado.reactions?.[r] ?? 0;
        const dice = t.cuantas(t.tipos[r], n);
        return puede ? (
          <button key={r} type="button" className="reaction" style={ficha(r)} title={t.tipos[r]} aria-label={dice}
                  aria-pressed={Boolean(estado.reacted?.includes(r))} onClick={() => void tocar(r)}>
            <Dibujo cual={r} /> <span>{todos.comun.numero(n)}</span>
          </button>
        ) : (
          <span key={r} className="reaction" style={ficha(r)} title={t.tipos[r]}>
            <Dibujo cual={r} /> <span aria-hidden="true">{todos.comun.numero(n)}</span><span className="sr-only">{dice}</span>
          </span>
        );
      })}
      {puede && (
        <button ref={reaccionar} type="button" className="link-button" aria-expanded={abierto} aria-controls={id} onClick={() => setAbierto(!abierto)}>
          {t.poner}
        </button>
      )}
      {puede && (
        <div id={id} className="reaction-menu" hidden={!abierto}>
          {REACCIONES.map((r) => (
            <button key={r} type="button" className="reaction" style={ficha(r)} aria-pressed={Boolean(estado.reacted?.includes(r))}
                    onClick={() => { cerrar(); void tocar(r); }}>
              <Dibujo cual={r} /> <span>{t.tipos[r]}</span>
            </button>
          ))}
        </div>
      )}
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </div>
  );
}
