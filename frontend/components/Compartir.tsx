"use client";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { rellenar } from "@/lib/i18n/rico";
import { LOGOS } from "@/lib/logosDeRedes";
import { botonesDeRedes, conCampana, redesProximas } from "@/lib/redes";
import { cue } from "@/lib/sound";
import { useRuta, useTextos } from "./Idioma";
import { medir } from "./Medicion";

// Los botones para compartir en redes y mensajeros (docs/COMPARTIR.md). Cada
// botón es un enlace normal a la página de compartir de la red: la web no
// carga nada de ninguna red. Cada uno lleva el logotipo de la red, dibujado
// aquí mismo (lib/logosDeRedes.ts), y su nombre escrito.

/** La dirección del sitio mientras la página todavía no corre en el navegador. */
const SITIO = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

type Destino = {
  /** La página que se comparte, sin idioma delante: "/r/planets/general". */
  destino: string;
  /** El texto que viaja con el enlace. */
  texto: string;
};

// Un dibujo propio: una flecha que sale de una caja. No es el icono de ninguna red.
export function IconoCompartir() {
  return (
    <svg className="compartir-icono" viewBox="0 0 24 24" width={18} height={18} aria-hidden="true" focusable="false">
      <path
        fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"
        d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"
      />
    </svg>
  );
}

/** El logotipo de una red, del color del texto que lo rodea. Es decorativo: el nombre va escrito al lado. */
function LogoDeRed({ id }: { id: string }) {
  const logo = LOGOS[id];
  if (!logo) return null;
  return (
    <svg className="red-logo" viewBox="0 0 24 24" width={20} height={20} aria-hidden="true" focusable="false">
      <path fill="currentColor" d={logo.trazo} />
    </svg>
  );
}

/** Los botones: copiar el enlace, el menú del sistema, una red por botón y, en gris, las que vienen. */
export function PanelDeRedes({ destino, texto }: Destino) {
  const t = useTextos().compartir;
  const ruta = useRuta();
  const [origen, setOrigen] = useState(SITIO);
  const [conMenu, setConMenu] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    setOrigen(location.origin);
    setConMenu(typeof navigator.share === "function");
  }, []);

  const url = `${origen}${ruta(destino)}`;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(conCampana(url, "enlace"));
      cue("switch");
      setAviso(t.copiado);
    } catch {
      setAviso(t.sinCopiar);
    }
  }

  async function menu() {
    try {
      await navigator.share({ title: "voteRanking", text: texto, url: conCampana(url, "menu") });
    } catch {
      // La persona cerró el menú de compartir: no pasa nada.
    }
  }

  return (
    <div className="compartir">
      <ul className="redes" aria-label={t.lista}>
        {botonesDeRedes(texto, url).map((b) => (
          <li key={b.id}>
            <a
              className="red" data-red={b.id} href={b.href} target="_blank" rel="noopener noreferrer"
              style={{ "--red": b.color, "--red-tinta": b.tinta } as CSSProperties}
              aria-label={`${rellenar(t.en, { red: b.nombre })} (${t.nuevaPestana})`}
              onClick={() => { cue("tap"); medir("share", b.id); }}
            >
              <LogoDeRed id={b.id} />
              {/* Los nombres de las redes son nombres propios: no se traducen. */}
              <span lang="en">{b.nombre}</span>
            </a>
          </li>
        ))}
        {redesProximas().map((r) => (
          <li key={r.id} className="red" data-estado="proximamente">
            <LogoDeRed id={r.id} />
            <span className="red-texto">
              <span lang="en">{r.nombre}</span>
              <span className="sr-only">: </span>
              <span className="red-estado">{t.proximamente}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="compartir-propios">
        <button type="button" className="secondary" onClick={() => { medir("share", "copy"); void copiar(); }}>{t.copiar}</button>
        {conMenu && (
          <button type="button" className="secondary" onClick={() => { medir("share", "menu"); void menu(); }}>
            <IconoCompartir />{t.menu}
          </button>
        )}
        <p role="status" className="note">{aviso}</p>
      </div>
      <p className="compartir-aviso">{t.proximasNota} {t.aviso}</p>
    </div>
  );
}

type Hoja = Destino & {
  abierta: boolean;
  /** De qué se trata lo que se comparte: el título del ranking o el nombre del candidato. */
  sobre: string;
  onClose(): void;
};

/** La hoja de compartir: sube desde abajo en el celular, igual que la del voto. */
export function HojaDeCompartir({ abierta, destino, texto, sobre, onClose }: Hoja) {
  const t = useTextos().compartir;
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const id = useId();

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (abierta && !d.open) {
      d.showModal();
      heading.current?.focus();
    }
    if (!abierta && d.open) d.close();
  }, [abierta]);

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby={id}
      onClose={onClose}
      onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
    >
      {abierta && (
        <div className="sheet-body">
          <button type="button" className="sheet-close" onClick={() => dialog.current?.close()}>
            <span aria-hidden="true">✕</span><span className="sr-only">{t.cerrar}</span>
          </button>
          <h2 id={id} ref={heading} tabIndex={-1}>{t.titulo}</h2>
          <p className="sheet-ranking">{sobre}</p>
          <PanelDeRedes destino={destino} texto={texto} />
        </div>
      )}
    </dialog>
  );
}

/** Un botón "Compartir" que abre su hoja. */
export default function BotonCompartir({ destino, texto, sobre }: Destino & { sobre: string }) {
  const t = useTextos().compartir;
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <button
        type="button" className="secondary compartir-boton" aria-haspopup="dialog"
        onClick={() => { cue("tap"); setAbierta(true); }}
      >
        <IconoCompartir />{t.boton}
      </button>
      <HojaDeCompartir abierta={abierta} destino={destino} texto={texto} sobre={sobre} onClose={() => setAbierta(false)} />
    </>
  );
}
