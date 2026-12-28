"use client";
import { useEffect, useState } from "react";
import { celebrate } from "@/lib/celebrate";
import { forumApi } from "@/lib/forumApi";
import { alCambiarElVoto } from "@/lib/hojaDeLaBarra";
import { crecieron, etapas, leerEtapas, terminada, type Etapas, type IdDePieza, type Misiones } from "@/lib/misiones";
import { useIdioma } from "./Idioma";
import { useWallet } from "./WalletProvider";

// La estantería de quien tiene la sesión abierta (docs/MISIONES.md). Se la da
// el lector solo a su dueño; aquí se compara con la visita anterior, que vive
// en este navegador, para enseñar qué creció.

export type EstadoDeMisiones =
  | { fase: "visita" }
  | { fase: "cargando" }
  | { fase: "falla"; /** La pide otra vez. */ reintentar(): void }
  | { fase: "listo"; de: string; datos: Misiones; nuevas: IdDePieza[] };

/** Las etapas de la visita anterior. Dentro de la misma visita se conservan,
 * para que recargar la página no borre lo que cambió. */
function visitaAnterior(quien: string, hoy: Etapas): { antes: Etapas | null; primeraVez: boolean } {
  const clave = `vr-misiones:${quien}`;
  try {
    let base = window.sessionStorage.getItem(clave);
    const primeraVez = base === null;
    if (base === null) {
      base = window.localStorage.getItem(clave) ?? "";
      window.sessionStorage.setItem(clave, base);
    }
    window.localStorage.setItem(clave, JSON.stringify(hoy));
    return { antes: leerEtapas(base), primeraVez };
  } catch {
    return { antes: null, primeraVez: false };
  }
}

/** Una pieza que ya se vio crecer en otra parte: la estantería no la vuelve a festejar como nueva. */
export function yaVista(quien: string, pieza: IdDePieza, etapa: number) {
  const clave = `vr-misiones:${quien}`;
  try {
    const antes = window.localStorage.getItem(clave);
    if (antes) window.localStorage.setItem(clave, JSON.stringify({ ...leerEtapas(antes), [pieza]: etapa }));
  } catch { /* sin almacenamiento */ }
}

export function useMisiones(): EstadoDeMisiones {
  const { member, ready } = useWallet();
  const idioma = useIdioma();
  const quien = member?.address ?? null;
  const [estado, setEstado] = useState<EstadoDeMisiones>({ fase: "visita" });
  // Con la barra se puede votar sin salir de aquí: al contar el voto, lo suyo se vuelve a pedir sin vaciar la página.
  const [pulso, setPulso] = useState(0);
  useEffect(() => alCambiarElVoto(() => setPulso((n) => n + 1)), []);

  useEffect(() => {
    if (!ready || !quien) return setEstado({ fase: "visita" });
    let vivo = true;
    setEstado((antes) => (antes.fase === "listo" && antes.de === quien ? antes : { fase: "cargando" }));
    forumApi<Misiones>(`account/missions?lang=${idioma}`).then((datos) => {
      if (!vivo) return;
      const { antes, primeraVez } = visitaAnterior(quien, etapas(datos.pieces));
      const nuevas = crecieron(antes, datos.pieces);
      setEstado({ fase: "listo", de: quien, datos, nuevas: nuevas.map((p) => p.piece) });
      // Una fiesta por visita: chica al subir de etapa, más grande al completar una pieza.
      if (primeraVez && nuevas.length) celebrate(nuevas.some(terminada) ? 4 : 1);
    }).catch(() => {
      if (vivo) setEstado((antes) => (antes.fase === "listo" ? antes : { fase: "falla", reintentar: () => setPulso((n) => n + 1) }));
    });
    return () => { vivo = false; };
  }, [ready, quien, idioma, pulso]);

  return estado;
}
