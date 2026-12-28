"use client";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { abrirMenu, aLoMas, modoRapido, nombreDeImagen, puedeConImagen, traerImagen } from "@/lib/compartirRapido";
import { rellenar } from "@/lib/i18n/rico";
import { LOGOS } from "@/lib/logosDeRedes";
import { botonesDeRedes, conCampana, redesProximas } from "@/lib/redes";
import { cue } from "@/lib/sound";
import Chispa from "./Chispa";
import EnlaceAfuera from "./EnlaceAfuera";
import { useRuta, useTextos } from "./Idioma";
import { medir } from "./Medicion";

// Los botones para compartir en redes y mensajeros (docs/COMPARTIR.md). Cada
// botón es un enlace normal a la página de compartir de la red: la web no
// carga nada de ninguna red. Cada uno lleva el logotipo de la red, dibujado
// aquí mismo (lib/logosDeRedes.ts), y su nombre escrito.
//
// El botón rápido (`BotonCompartir`) resuelve en un toque: en el teléfono abre
// el menú del sistema con la imagen, el texto y el enlace; en la computadora
// copia el enlace y abre la hoja con las redes (lib/compartirRapido.ts).

/** La dirección del sitio mientras la página todavía no corre en el navegador. */
const SITIO = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

type Destino = {
  /** La página que se comparte, sin idioma delante: "/topic/greatest-planet". */
  destino: string;
  /** El texto que viaja con el enlace. */
  texto: string;
  /**
   * La imagen que se comparte, sin idioma delante. Si falta, es la tarjeta de
   * la propia página (`destino` + "/image"). Cuando la cuenta del fan tenga
   * avatar, aquí entra la dirección de su tarjeta (docs/COMPARTIR.md).
   */
  imagen?: string;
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

/** Lo que hace falta para compartir algo desde este navegador: direcciones, imagen y menú. */
export function useCompartir({ destino, texto, imagen }: Destino) {
  const ruta = useRuta();
  const [origen, setOrigen] = useState(SITIO);
  const [conMenu, setConMenu] = useState(false);
  const [conImagen, setConImagen] = useState(false);
  const [modo, setModo] = useState<"menu" | "enlace">("enlace");

  useEffect(() => {
    setOrigen(location.origin);
    setConMenu(typeof navigator.share === "function");
    setConImagen(puedeConImagen(navigator));
    setModo(modoRapido(navigator, window.matchMedia("(pointer: coarse)").matches));
  }, []);

  const camino = ruta(destino);
  const url = `${origen}${camino}`;
  // Las tarjetas que se dibujan con la sesión de su dueño viven en el puente (/api) y no llevan idioma delante.
  const tarjeta = imagen?.startsWith("/api/") ? imagen : ruta(imagen ?? `${destino}/image`);
  const archivo = nombreDeImagen(destino);

  // La imagen se pide una vez, cuando la persona se acerca al botón: el
  // navegador solo deja abrir el menú unos segundos después del toque.
  const pedida = useRef<{ de: string; imagen: Promise<File | null> } | null>(null);
  const preparar = useCallback((): Promise<File | null> => {
    if (!conImagen) return Promise.resolve(null);
    if (pedida.current?.de !== tarjeta) {
      const imagen = traerImagen(tarjeta, archivo);
      pedida.current = { de: tarjeta, imagen };
      // Si no llegó, el siguiente intento la vuelve a pedir.
      void imagen.then((f) => { if (!f && pedida.current?.imagen === imagen) pedida.current = null; });
    }
    return pedida.current.imagen;
  }, [conImagen, tarjeta, archivo]);

  const alAcercarse = useMemo(() => {
    const ir = () => { void preparar(); };
    return { onPointerEnter: ir, onTouchStart: ir, onFocus: ir };
  }, [preparar]);

  const abrir = useCallback(
    async () => abrirMenu(navigator, texto, url, await aLoMas(preparar())),
    [preparar, texto, url],
  );

  return { url, camino, tarjeta, archivo, conMenu, conImagen, modo, preparar, alAcercarse, abrir };
}

type Panel = Destino & {
  /** Pide la imagen al mostrarse: donde compartir es lo más probable (la hoja abierta, el voto confirmado). */
  prepararYa?: boolean;
  /** En la computadora, copia el enlace al mostrarse: la persona ya tocó "Compartir". */
  copiarYa?: boolean;
};

/** Los botones: el menú del sistema, copiar el enlace, guardar la imagen, una red por botón y, en gris, las que vienen. */
export function PanelDeRedes({ prepararYa, copiarYa, ...que }: Panel) {
  const t = useTextos().compartir;
  const { url, camino, tarjeta, archivo, conMenu, conImagen, modo, preparar, alAcercarse, abrir } = useCompartir(que);
  const { texto } = que;
  const [aviso, setAviso] = useState("");

  useEffect(() => { if (prepararYa && modo === "menu") void preparar(); }, [prepararYa, modo, preparar]);

  const copiar = useCallback(async (aLaVista: boolean) => {
    try {
      await navigator.clipboard.writeText(conCampana(`${location.origin}${camino}`, "enlace"));
      cue("switch");
      setAviso(t.copiado);
    } catch {
      // Si nadie pidió copiar con su propio toque, no se avisa de una falla que no buscó.
      if (aLaVista) setAviso(t.sinCopiar);
    }
  }, [camino, t]);

  const yaCopio = useRef(false);
  useEffect(() => {
    if (!copiarYa || yaCopio.current) return;
    yaCopio.current = true;
    if (modoRapido(navigator, window.matchMedia("(pointer: coarse)").matches) === "enlace") {
      medir("share", "copy");
      void copiar(false);
    }
  }, [copiarYa, copiar]);

  async function menu() {
    setAviso(conImagen ? t.preparando : "");
    const resultado = await abrir();
    setAviso(resultado === "repetir" ? t.otraVez : "");
    if (resultado === "falla") void copiar(true);
  }

  return (
    <div className="compartir">
      <div className="compartir-propios">
        {conMenu && (
          <button type="button" className={modo === "menu" ? undefined : "secondary"} {...alAcercarse}
                  onClick={() => { medir("share", "menu"); void menu(); }}>
            <IconoCompartir />{conImagen ? t.menuImagen : t.menu}
          </button>
        )}
        <button type="button" className="secondary" onClick={() => { medir("share", "copy"); void copiar(true); }}>{t.copiar}</button>
        {/* La salida para cualquier otra aplicación: la tarjeta, para subirla a mano. */}
        <a className="button-link secondary" href={tarjeta} download={archivo} onClick={() => medir("share", "image")}>{t.guardar}</a>
        <p role="status" className="note">{aviso}</p>
      </div>
      <ul className="redes" aria-label={t.lista}>
        {botonesDeRedes(texto, url).map((b) => (
          <li key={b.id}>
            {/* Sale del sitio: otra pestaña, sin decir de dónde viene la persona, y el aviso va en su nombre. */}
            <EnlaceAfuera
              sinFlecha className="red" data-red={b.id} href={b.href}
              style={{ "--red": b.color, "--red-tinta": b.tinta } as CSSProperties}
              aria-label={rellenar(t.en, { red: b.nombre })}
              onClick={() => { cue("tap"); medir("share", b.id); }}
            >
              <LogoDeRed id={b.id} />
              {/* Los nombres de las redes son nombres propios: no se traducen. */}
              <span lang="en">{b.nombre}</span>
            </EnlaceAfuera>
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
      <p className="compartir-aviso">{t.proximasNota} {t.aviso}</p>
    </div>
  );
}

type Hoja = Destino & {
  abierta: boolean;
  /** De qué se trata lo que se comparte: el título del tema o el nombre del candidato. */
  sobre: string;
  onClose(): void;
};

/** La hoja de compartir: sube desde abajo en el celular, igual que la del voto. */
export function HojaDeCompartir({ abierta, destino, texto, imagen, sobre, onClose }: Hoja) {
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
          <PanelDeRedes destino={destino} texto={texto} imagen={imagen} prepararYa copiarYa />
        </div>
      )}
    </dialog>
  );
}

type Boton = Destino & {
  sobre: string;
  /** El nombre completo para el lector de pantalla cuando hay varios botones en la página ("Compartir a Saturno"). */
  etiqueta?: string;
  /** Sin el segundo botón ("Más formas"): para listas, donde sobraría en cada fila. */
  breve?: boolean;
  /** La guía de después de votar señala este botón. */
  toca?: boolean;
  /** Pide la imagen al mostrarse: donde compartir es lo más probable (el voto confirmado). */
  prepararYa?: boolean;
  /** Se abrió el menú del sistema, o se cerró la hoja con las redes. */
  alCompartir?(): void;
  children?: ReactNode;
};

/**
 * El botón "Compartir" de un toque. En el teléfono abre el menú del sistema;
 * al lado queda "Más formas de compartir", con las redes. En la computadora
 * copia el enlace y abre la hoja con las redes. Si el menú falla, abre la hoja.
 */
export default function BotonCompartir({ sobre, etiqueta, breve, toca, alCompartir, prepararYa, children, ...que }: Boton) {
  const t = useTextos().compartir;
  const { modo, conImagen, preparar, alAcercarse, abrir } = useCompartir(que);
  useEffect(() => { if (prepararYa && modo === "menu") void preparar(); }, [prepararYa, modo, preparar]);
  const [abierta, setAbierta] = useState(false);
  const [aviso, setAviso] = useState("");

  async function rapido() {
    cue("tap");
    if (modo === "enlace") return setAbierta(true);
    medir("share", "menu");
    // Solo se avisa si la imagen de verdad se hace esperar.
    const reloj = setTimeout(() => setAviso(t.preparando), conImagen ? 400 : 60_000);
    const resultado = await abrir();
    clearTimeout(reloj);
    setAviso(resultado === "repetir" ? t.otraVez : "");
    if (resultado === "falla") setAbierta(true);
    else if (resultado !== "repetir") alCompartir?.();
  }

  return (
    <div className="compartir-rapido">
      <button
        type="button" className={toca ? "secondary compartir-boton destello" : "secondary compartir-boton"} aria-label={etiqueta}
        aria-haspopup={modo === "enlace" ? "dialog" : undefined}
        {...(modo === "menu" ? alAcercarse : {})}
        onClick={() => void rapido()}
      >
        {toca && <Chispa />}<IconoCompartir />{children ?? t.boton}
      </button>
      {modo === "menu" && !breve && (
        <button type="button" className="link-button" aria-haspopup="dialog" onClick={() => { cue("tap"); setAbierta(true); }}>
          {t.masFormas}
        </button>
      )}
      <span role="status" className="note">{aviso}</span>
      <HojaDeCompartir {...que} abierta={abierta} sobre={sobre} onClose={() => { setAbierta(false); alCompartir?.(); }} />
    </div>
  );
}
