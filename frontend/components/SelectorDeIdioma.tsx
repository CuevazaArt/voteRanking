"use client";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { forumApi } from "@/lib/forumApi";
import { useIdioma, useTextos } from "./Idioma";
import { precargarIdioma } from "./idiomas/precargar";
import { useWallet } from "./WalletProvider";
import { enOtroIdioma, GALLETA_DE_IDIOMA, IDIOMAS, VIDA_DE_LA_GALLETA, type Idioma } from "@/lib/i18n/idiomas";
import { cue } from "@/lib/sound";

/** Va dentro de cada enlace: dice que ese idioma ya viene, desde el toque hasta que la página cambia. */
function Cambiando({ texto }: { texto: string }) {
  const { pending } = useLinkStatus();
  return <span className="idioma-cambiando" role="status">{pending && texto}</span>;
}

// El botón de idioma de la cabecera (docs/IDIOMAS.md). Abre la lista de
// idiomas, cada uno escrito en su propia lengua, y lleva a la misma página en
// el idioma elegido. Es un <details> con enlaces de verdad: funciona con
// teclado, con lector de pantalla y hasta sin JavaScript. Al elegir, el idioma
// se recuerda en una cookie para las direcciones que llegan sin idioma.
export default function SelectorDeIdioma() {
  const idioma = useIdioma();
  const t = useTextos().idioma;
  const ruta = usePathname() ?? "/";
  const caja = useRef<HTMLDetailsElement>(null);
  // Lo que sigue a la ruta (?vista=barras, #topics): se conserva al cambiar.
  const [cola, setCola] = useState("");
  const actual = IDIOMAS.find((i) => i.codigo === idioma) ?? IDIOMAS[0];

  // Al llegar a otra página (o a la misma en otro idioma) la lista se cierra.
  useEffect(() => {
    if (caja.current) caja.current.open = false;
  }, [ruta]);

  // Se cierra con Escape y al tocar fuera, como cualquier menú.
  useEffect(() => {
    const cerrar = (devolverFoco: boolean) => {
      const d = caja.current;
      if (!d?.open) return;
      d.open = false;
      if (devolverFoco) d.querySelector("summary")?.focus();
    };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(true); };
    const fuera = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) cerrar(false);
    };
    document.addEventListener("keydown", tecla);
    document.addEventListener("pointerdown", fuera);
    return () => {
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("pointerdown", fuera);
    };
  }, []);

  function alAbrir() {
    if (!caja.current?.open) return;
    setCola(window.location.search + window.location.hash);
    cue("tap");
  }

  return (
    <details className="idioma" ref={caja} onToggle={alAbrir}>
      <summary>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="9.2" />
          <path d="M2.8 12h18.4M12 2.8c2.6 2.5 3.9 5.6 3.9 9.2s-1.3 6.7-3.9 9.2c-2.6-2.5-3.9-5.6-3.9-9.2S9.4 5.3 12 2.8Z" />
        </svg>
        <span className="sr-only">{t.boton}: </span>
        <span lang={actual.codigo} className="corto-en-celular">{actual.nombre}</span>
        <span className="solo-en-celular" aria-hidden="true">{actual.codigo.toUpperCase()}</span>
        <span className="idioma-flecha" aria-hidden="true">▾</span>
      </summary>
      <ListaDeIdiomas cola={cola} />
    </details>
  );
}

/**
 * La lista de idiomas, con enlaces de verdad. La usan el botón de la cabecera y
 * la hoja de Ajustes (components/HojaDeAjustes.tsx), que le pone su propia clase.
 * `cola`: lo que sigue a la ruta y se conserva al cambiar.
 */
export function ListaDeIdiomas({ cola, className = "idioma-lista" }: { cola: string; className?: string }) {
  const idioma = useIdioma();
  const t = useTextos().idioma;
  const ruta = usePathname() ?? "/";
  const { member, setMember } = useWallet();

  function elegir(codigo: Idioma) {
    document.cookie = `${GALLETA_DE_IDIOMA}=${codigo}; path=/; max-age=${VIDA_DE_LA_GALLETA}; samesite=lax`;
    if (codigo !== idioma) {
      cue("switch");
      precargarIdioma(codigo);
    }
    // Si su cuenta guarda el idioma, se queda con el nuevo. Si lo borró, no vuelve solo.
    if (member?.language && member.language !== codigo) {
      setMember({ ...member, language: codigo });
      void forumApi("account/language", { method: "POST", body: { lang: codigo } }).catch(() => {});
    }
  }

  return (
    <ul className={className} aria-label={t.elegir}>
      {IDIOMAS.map((i, n) => (
        <li key={i.codigo} style={{ animationDelay: `${n * 35}ms` }}>
          <Link
            href={enOtroIdioma(ruta, i.codigo) + cola}
            lang={i.codigo}
            hrefLang={i.codigo}
            aria-current={i.codigo === idioma ? "true" : undefined}
            scroll={false}
            onPointerDown={() => precargarIdioma(i.codigo)}
            onClick={() => elegir(i.codigo)}
          >
            <span className="idioma-codigo" aria-hidden="true">{i.codigo.toUpperCase()}</span>
            <span>{i.nombre}</span>
            {i.codigo === idioma && (
              <>
                <span className="idioma-palomita" aria-hidden="true">✓</span>
                <span className="sr-only" lang={idioma}> ({t.actual})</span>
              </>
            )}
            {i.codigo !== idioma && <Cambiando texto={t.cambiando} />}
          </Link>
        </li>
      ))}
    </ul>
  );
}
