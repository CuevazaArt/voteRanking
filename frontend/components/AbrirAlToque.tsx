"use client";
import { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { APERTURA, apertura, formaDe, precargas } from "@/lib/abrir";

/** Avisa que se va hacia `destino` mientras no sea null. */
export function useAbriendo(destino: string | null) {
  useEffect(() => (destino ? apertura.empieza(destino) : undefined), [destino]);
}

/** Va dentro de cada enlace (Idioma.tsx): lo marca desde el toque hasta que la
 * página cambia. Sin viaje no pone nada en la página. */
export function EnCamino({ destino }: { destino: string }) {
  const { pending } = useLinkStatus();
  useAbriendo(pending ? destino : null);
  return pending ? <span className="en-camino" hidden /> : null;
}

const nadie = () => null;

/** La silueta de la página que viene, encima de la de antes. No la quita ni la
 * mueve: si la persona se arrepiente y vuelve, la encuentra donde estaba. */
export default function Silueta({ texto }: { texto: string }) {
  const destino = useSyncExternalStore(apertura.suscribe, apertura.lee, nadie);
  const aqui = usePathname() ?? "/";
  const router = useRouter();
  const [tope, setTope] = useState<number | null>(null);
  const forma = destino ? formaDe(aqui, destino) : null;

  useEffect(() => {
    if (!forma) return;
    // Empieza donde empieza el contenido: la cabecera, si se ve, se queda.
    const asoma = setTimeout(() => setTope(Math.max(0, document.getElementById("contenido")?.getBoundingClientRect().top ?? 0)), APERTURA.asoma);
    const rinde = setTimeout(() => setTope(null), APERTURA.rinde);
    return () => { clearTimeout(asoma); clearTimeout(rinde); setTope(null); };
  }, [forma, destino]);

  // Si el tema se había dejado listo hace rato, su conteo se pide otra vez sin tapar nada.
  useEffect(() => { if (precargas.vieja(aqui)) router.refresh(); }, [aqui, router]);

  const visible = forma !== null && tope !== null;
  return (
    <>
      <p className="sr-only" role="status">{visible && texto}</p>
      {visible && (
        <div className="silueta" data-forma={forma} style={{ top: tope }} aria-hidden="true">
          <div>
            <i className="s-miga" /><i className="s-titulo" /><i className="s-titulo s-corto" />
            <span><i /><i /><i /></span>
            <i className="s-caja" />
            {Array.from({ length: forma === "tema" ? 5 : 3 }, (_, i) => <i key={i} className="s-fila" />)}
          </div>
        </div>
      )}
    </>
  );
}
