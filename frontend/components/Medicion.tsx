"use client";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Enlace, useIdioma, useTextos } from "@/components/Idioma";
import {
  aceptar as aceptarEn, CADA, cuerpo, evento, leerEstado, lotes, marcarAlpha, rechazar as rechazarEn,
  RUTA_MEDIR, RUTA_OLVIDAR, type Estado, type Evento, type Grupo, type Pendiente,
} from "@/lib/medicion";
import { llegadaPorQr, sinMarcaDelQr } from "@/lib/qrDelVoto";

// La medición propia de la alpha, solo con permiso (docs/MEDICION.md).
//
// Decidido el 17 de diciembre de 2026: contar en casa, en Neon, sin
// servicios de terceros, sin dirección IP y borrando a los 90 días. Aquí
// viven el aviso que pide permiso, la cola de eventos y su envío. La lógica
// que se prueba sin navegador está en lib/medicion.ts.

type Contexto = {
  estado: Estado;
  /** Ya se leyó lo que eligió en este navegador. */
  listo: boolean;
  aceptar: (grupo?: Grupo) => void;
  /** Retira el permiso y pide borrar lo enviado. Dice si se pudo borrar. */
  rechazar: () => Promise<boolean>;
};

const INICIAL: Estado = { permiso: "nada", id: null, grupo: "" };
// Fuera del proveedor no se pregunta nada: el "Yes" y el "No thanks" de ahí no los oiría nadie. Así
// quedaron hasta el 2 de enero de 2027 en la hoja que abre la barra, que vive fuera de <main>.
const MedicionCtx = createContext<Contexto>({
  estado: { ...INICIAL, permiso: "bloqueado" }, listo: false, aceptar: () => {}, rechazar: async () => true,
});

// La cola vive fuera de React para que cualquier componente pueda contar algo
// con `medir()` sin necesitar el contexto. Sin permiso, `medir()` no hace nada.
let activo: Estado | null = null;
let idioma = "";
let cola: Pendiente[] = [];
// Si la persona llegó por el QR de un voto (voteranking.app/A o /B, docs/QR_DEL_VOTO.md), cuál fue.
// Vive solo en la memoria de esta página: se cuenta como una vista si hay permiso, y si no, se pierde.
let llegada: "/A" | "/B" | null = null;

function almacen(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function navegador() {
  return typeof navigator === "undefined" ? undefined : (navigator as Navigator & { globalPrivacyControl?: boolean });
}

/** Cuenta un evento de la lista, solo si la persona dio permiso. */
export function medir(nombre: Evento, detalle = "") {
  if (!activo || typeof window === "undefined") return;
  const e = evento(nombre, window.location.pathname, detalle);
  if (e) cola.push(e);
}

function enviar() {
  if (!activo?.id || !cola.length) return;
  const estado = activo;
  const pendientes = cola;
  cola = [];
  for (const lote of lotes(pendientes)) {
    // keepalive: el envío sigue aunque la persona cierre la pestaña.
    void fetch(RUTA_MEDIR, {
      method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo(estado, lote, idioma)),
    }).catch(() => {});
  }
}

/** Envuelve el sitio entero (app/[lang]/layout.tsx), no solo <main>: también se vota desde la barra. */
export function MedicionProvider({ children }: { children: ReactNode }) {
  const lang = useIdioma();
  const ruta = usePathname();
  const [estado, setEstado] = useState<Estado>(INICIAL);
  const [listo, setListo] = useState(false);
  const ultima = useRef<string | null>(null);

  useEffect(() => {
    // La marca del QR llega en la dirección (middleware.ts): se aparta y la dirección queda limpia.
    const marca = llegadaPorQr(window.location.search);
    if (marca) {
      llegada = marca;
      window.history.replaceState(window.history.state, "", window.location.pathname + sinMarcaDelQr(window.location.search) + window.location.hash);
    }
    setEstado(leerEstado(almacen(), navegador()));
    setListo(true);
  }, []);

  useEffect(() => {
    idioma = lang;
    activo = estado.permiso === "si" ? estado : null;
    if (!activo) cola = [];
  }, [estado, lang]);

  // La llegada por un QR cuenta como una vista de su dirección corta, /A o /B: una sola vez, y solo
  // con permiso (ya lo tenía, o lo da en esta misma visita).
  useEffect(() => {
    if (estado.permiso !== "si" || !llegada || !activo) return;
    const e = evento("page_view", llegada);
    llegada = null;
    if (e) cola.push(e);
  }, [estado.permiso]);

  // Una vista por página, cuando cambia la ruta (y la primera, al dar permiso).
  useEffect(() => {
    if (estado.permiso !== "si" || !ruta || ultima.current === ruta) return;
    ultima.current = ruta;
    medir("page_view");
  }, [estado.permiso, ruta]);

  useEffect(() => {
    if (estado.permiso !== "si") return;
    const reloj = window.setInterval(enviar, CADA);
    const alSalir = () => { if (document.visibilityState === "hidden") enviar(); };
    document.addEventListener("visibilitychange", alSalir);
    window.addEventListener("pagehide", enviar);
    return () => {
      window.clearInterval(reloj);
      document.removeEventListener("visibilitychange", alSalir);
      window.removeEventListener("pagehide", enviar);
      enviar();
    };
  }, [estado.permiso]);

  const aceptar = useCallback((grupo: Grupo = "") => {
    ultima.current = null;
    setEstado(aceptarEn(almacen(), grupo));
  }, []);

  const rechazar = useCallback(async () => {
    cola = [];
    // Sin lugar donde guardar, el identificador solo vivía en esta página.
    const id = rechazarEn(almacen()) ?? activo?.id ?? null;
    activo = null;
    setEstado({ permiso: "no", id: null, grupo: "" });
    if (!id) return true;
    try {
      const res = await fetch(RUTA_OLVIDAR, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visitor: id }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }, []);

  const valor = useMemo(() => ({ estado, listo, aceptar, rechazar }), [estado, listo, aceptar, rechazar]);
  return <MedicionCtx.Provider value={valor}>{children}</MedicionCtx.Provider>;
}

/**
 * El aviso, al final de la página: lo primero que se ve es el tema (decidido el 27 de diciembre de 2026).
 * No tapa nada ni roba el foco. Con cada página empieza de nuevo: la respuesta de antes ya no se repite.
 * No sale en las páginas que ya traen la elección dentro.
 */
export function AvisoDeMedicion() {
  const { listo } = useMedicion();
  const ruta = usePathname();
  return listo && !/\/(privacy|alpha)$/.test(ruta ?? "") ? <PreguntaDeMedicion key={ruta} nivel="h2" /> : null;
}

export function useMedicion() {
  return useContext(MedicionCtx);
}

/** Marca la visita como de la alpha y cuenta la bienvenida, si hay permiso. */
export function useBienvenidaAlpha() {
  const { estado } = useMedicion();
  const hecho = useRef(false);
  useEffect(() => {
    if (estado.permiso !== "si" || hecho.current) return;
    const a = almacen();
    if (!a) return;
    hecho.current = true;
    activo = marcarAlpha(a);
    medir("alpha_welcome");
  }, [estado.permiso]);
}

/**
 * La pregunta con sus dos botones y, al contestar, lo que quedó elegido. El foco
 * pasa a esa respuesta, porque el botón que lo tenía ya no está. Si ya se había
 * contestado en otro lado, no se ve nada.
 */
function PreguntaDeMedicion({ nivel: Titulo }: { nivel: "h2" | "h3" }) {
  const todos = useTextos().medicion;
  const t = todos.aviso;
  const { estado, aceptar, rechazar } = useMedicion();
  const id = useId();
  const [contesto, setContesto] = useState(false); // aquí mismo
  const respuesta = useRef<HTMLParagraphElement>(null);
  const falta = estado.permiso === "nada";
  const contestada = contesto && !falta;
  useEffect(() => { if (contestada) respuesta.current?.focus(); }, [contestada]);
  if (contestada) {
    return (
      <p ref={respuesta} tabIndex={-1} className="medicion-contestada">
        {estado.permiso === "si" ? todos.eleccion.si : todos.eleccion.no}{" "}
        <Enlace href="/privacy#privacy-5">{t.mas}</Enlace>
      </p>
    );
  }
  if (!falta) return null;
  return (
    <section className="aviso-medicion" aria-labelledby={id}>
      {/* Los dos botones pesan lo mismo y ninguno compite con votar. Lo que se cuenta va pegado a ellos
          para quien los oye; el resto, con el plazo de 90 días, está detrás del enlace. */}
      <div className="aviso-medicion-fila">
        <Titulo id={id}>{t.titulo}</Titulo>
        <div className="aviso-medicion-botones">
          <button type="button" aria-label={t.si} aria-describedby={`${id}-que`} onClick={() => { setContesto(true); aceptar(); }}>{t.siCorto}</button>
          <button type="button" className="secondary" aria-describedby={`${id}-que`} onClick={() => { setContesto(true); void rechazar(); }}>{t.no}</button>
        </div>
      </div>
      <p>
        <span id={`${id}-que`}>{t.texto}</span> <Enlace href="/privacy#privacy-5">{t.mas}</Enlace>
      </p>
    </section>
  );
}

/** Ya se le preguntó tras un voto en esta visita: no se insiste en cada uno. */
let yaSePregunto = false;

/** La misma pregunta en la hoja del voto, después del primero que cuenta. Al final: no interrumpe la fiesta. */
export function MedicionTrasElVoto() {
  const { estado } = useMedicion();
  const [toca] = useState(() => estado.permiso === "nada" && !yaSePregunto);
  useEffect(() => { if (toca) yaSePregunto = true; }, [toca]);
  return toca ? <PreguntaDeMedicion nivel="h3" /> : null;
}

/** La elección de cada quien, para el aviso de privacidad y la bienvenida de la alpha. */
export function EleccionDeMedicion({ grupo = "", titulo }: { grupo?: Grupo; titulo?: string }) {
  const t = useTextos().medicion.eleccion;
  const { estado, aceptar, rechazar } = useMedicion();
  const [aviso, setAviso] = useState("");
  const [borrando, setBorrando] = useState(false);
  const texto = { si: t.si, no: t.no, nada: t.nada, bloqueado: t.bloqueado }[estado.permiso];
  return (
    <section className="card eleccion-medicion" aria-labelledby="eleccion-medicion-titulo">
      <h2 id="eleccion-medicion-titulo">{titulo ?? t.titulo}</h2>
      <p>{texto}</p>
      {estado.permiso !== "bloqueado" && (
        <div className="aviso-medicion-botones">
          {estado.permiso !== "si" && (
            <button type="button" onClick={() => { setAviso(""); aceptar(grupo); }}>{t.activar}</button>
          )}
          {estado.permiso === "si" && (
            <button type="button" className="secondary" disabled={borrando} onClick={async () => {
              setBorrando(true);
              const ok = await rechazar();
              setBorrando(false);
              setAviso(ok ? t.borrado : t.sinBorrar);
            }}>{borrando ? t.borrando : t.retirar}</button>
          )}
        </div>
      )}
      <p role="status" className="eleccion-medicion-aviso">{aviso}</p>
    </section>
  );
}
