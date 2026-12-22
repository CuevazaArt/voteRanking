"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useWallet } from "@/components/WalletProvider";
import { mismoOrden, ordenar } from "./cinta";
import { cintaDelNavegador, guardarEnNavegador } from "./cintaGuardada";
import { forumApi } from "./forumApi";

// Dónde vive la cinta de esta persona (docs/CINTA.md): con la sesión abierta,
// en su cuenta; sin ella, en este navegador. Se guarda sola un momento después
// de cada movimiento: no hay botón que olvidar.

export type EstadoDeCinta =
  /** Todavía no se sabe si hay cuenta. Se puede acomodar: queda en el navegador. */
  | "cargando"
  /** Nadie ha acomodado nada: se ve el orden de la comunidad. */
  | "vacia"
  | "navegador"
  /** El navegador no deja guardar. */
  | "sinLugar"
  | "guardando"
  | "cuenta"
  | "falla"
  /** La cuenta no contestó: lo que se acomode queda en el navegador, sin pisar lo guardado. */
  | "sinLeer";

const ESPERA = 800;

export function useCinta(community: string, ranking: string, comunidad: string[]) {
  const { member, ready, rules } = useWallet();
  const conCuenta = Boolean(rules?.ribbons && member && (member.practice || member.age));
  const quien = conCuenta ? member!.address : null;
  const ruta = `account/ribbons/${encodeURIComponent(community)}/${encodeURIComponent(ranking)}`;

  const [suya, setSuya] = useState<string[] | null>(null);
  const [estado, setEstado] = useState<EstadoDeCinta>("cargando");
  const [error, setError] = useState<unknown>(null);
  /** Las dos cintas, si había una en el navegador y otra distinta en la cuenta. */
  const [dos, setDos] = useState<{ navegador: string[]; cuenta: string[] } | null>(null);
  const [historia, setHistoria] = useState<(string[] | null)[]>([]);
  const [intento, setIntento] = useState(0);

  const enCuenta = useRef(false);
  const pendiente = useRef<{ orden: string[] | null } | null>(null);
  const enviando = useRef(false);
  const cita = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hoy = useRef(comunidad);
  hoy.current = comunidad;

  /** Manda lo último a la cuenta. Un envío a la vez: si llega otro cambio, sale después. */
  const enviar = useCallback(async (): Promise<boolean> => {
    clearTimeout(cita.current);
    if (enviando.current || !pendiente.current) return false;
    enviando.current = true;
    let ultimo: string[] | null = null;
    try {
      while (pendiente.current) {
        ultimo = (pendiente.current as { orden: string[] | null }).orden;
        pendiente.current = null;
        await forumApi(ruta, ultimo
          ? { method: "POST", body: { order: ultimo }, keepalive: true }
          : { method: "DELETE", keepalive: true });
      }
      setEstado(ultimo ? "cuenta" : "vacia");
      return true;
    } catch (err) {
      pendiente.current ??= { orden: ultimo };
      setError(err);
      setEstado("falla");
      return false;
    } finally {
      enviando.current = false;
    }
  }, [ruta]);

  // Lo que falte por mandar sale al irse de la página.
  useEffect(() => {
    const alIrse = () => { if (document.visibilityState === "hidden") void enviar(); };
    document.addEventListener("visibilitychange", alIrse);
    return () => {
      document.removeEventListener("visibilitychange", alIrse);
      void enviar();
    };
  }, [enviar]);

  useEffect(() => {
    let vivo = true;
    enCuenta.current = false;
    pendiente.current = null; // lo de otra cuenta no se manda con esta
    setDos(null); setHistoria([]); setError(null);
    const delNavegador = () => {
      const local = cintaDelNavegador(community, ranking);
      setSuya(local);
      return local;
    };
    if (!quien) {
      const local = delNavegador();
      setEstado(!ready ? "cargando" : local ? "navegador" : "vacia");
      return;
    }
    delNavegador();
    setEstado("cargando");
    forumApi<{ order: string[] }>(ruta).then(({ order }) => {
      if (!vivo) return;
      enCuenta.current = true;
      setHistoria([]);
      // Se lee hasta aquí: pudo acomodar algo mientras contestaba la cuenta.
      const local = cintaDelNavegador(community, ranking);
      const cuenta = order.length ? order : null;
      if (local && !cuenta) {
        setSuya(local);
        setEstado("guardando");
        pendiente.current = { orden: ordenar(local, hoy.current) };
        void enviar().then((ok) => { if (ok) guardarEnNavegador(community, ranking, null); });
        return;
      }
      setSuya(cuenta);
      setEstado(cuenta ? "cuenta" : "vacia");
      if (!local || !cuenta) return;
      if (mismoOrden(ordenar(local, hoy.current), ordenar(cuenta, hoy.current))) guardarEnNavegador(community, ranking, null);
      else setDos({ navegador: local, cuenta });
    }).catch((err) => {
      if (!vivo) return;
      setError(err);
      setEstado("sinLeer");
    });
    return () => { vivo = false; };
  }, [quien, ready, ruta, community, ranking, intento, enviar]);

  const aplicar = useCallback((orden: string[] | null) => {
    setSuya(orden);
    if (enCuenta.current) {
      pendiente.current = { orden };
      setEstado("guardando");
      clearTimeout(cita.current);
      cita.current = setTimeout(() => void enviar(), ESPERA);
      return;
    }
    const guardada = guardarEnNavegador(community, ranking, orden);
    setEstado((antes) => (antes === "sinLeer" ? antes : !orden ? "vacia" : guardada ? "navegador" : "sinLugar"));
  }, [community, ranking, enviar]);

  /** Un orden nuevo, o null para volver al de la comunidad. Se puede deshacer. */
  const cambiar = useCallback((orden: string[] | null) => {
    setHistoria((h) => [...h.slice(-19), suya]);
    aplicar(orden);
  }, [suya, aplicar]);

  const deshacer = useCallback(() => {
    if (!historia.length) return;
    aplicar(historia[historia.length - 1]);
    setHistoria(historia.slice(0, -1));
  }, [historia, aplicar]);

  /** Con cuál de las dos cintas se queda. */
  const quedarse = useCallback((con: "navegador" | "cuenta") => {
    if (!dos) return;
    setDos(null);
    if (con === "cuenta") {
      guardarEnNavegador(community, ranking, null);
      return;
    }
    const orden = ordenar(dos.navegador, hoy.current);
    setHistoria((h) => [...h, dos.cuenta]);
    setSuya(orden);
    setEstado("guardando");
    pendiente.current = { orden };
    void enviar().then((ok) => { if (ok) guardarEnNavegador(community, ranking, null); });
  }, [dos, community, ranking, enviar]);

  const reintentar = useCallback(() => {
    if (pendiente.current) {
      setEstado("guardando");
      void enviar();
    } else setIntento((n) => n + 1);
  }, [enviar]);

  const orden = useMemo(() => ordenar(suya, comunidad), [suya, comunidad]);
  return {
    orden, suya, estado, error, dos, cambiar, deshacer, quedarse, reintentar,
    puedeDeshacer: historia.length > 0,
    /** Se le puede ofrecer guardarla en su cuenta: hay cuentas y todavía no abre la suya. */
    puedeEntrar: Boolean(rules?.ribbons && !member),
  };
}
