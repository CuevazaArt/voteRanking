"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { fetchTopics } from "@/lib/api";
import { candidatoCargado, estadoDeLaMitad, siguientePorVotar, vozQueToca, type EstadoDelVoto } from "@/lib/barra";
import { extracto } from "@/lib/comentarios";
import { alCambiarEleccion, elecciones } from "@/lib/eleccion";
import { displayName, pretty } from "@/lib/explorer";
import { pedirNombres } from "@/lib/enSuIdioma";
import { ESTADO_DE_ESPERA, esperaDe } from "@/lib/fases";
import { avanzarGuia, cortarGuia, PASOS, ponerSiguiente, useGuia, verGuia } from "@/lib/guiaDelVoto";
import { abrirHoja, cerrarHoja, hayMesa, useHojaDeLaBarra } from "@/lib/hojaDeLaBarra";
import { SALA, TROVE } from "@/lib/rutas";
import { cue, guideStep } from "@/lib/sound";
import { sentir } from "@/lib/tactoDelVoto";
import { renombrarUltimo, temaCorto, useUltimo, type Ultimo } from "@/lib/ultimo";
import { soltarVoto, useEnLinea, useVotoEnCurso, verVoto } from "@/lib/votoEnCurso";
import AvatarConFoto from "./AvatarConFoto";
import Chispa from "./Chispa";
import Cofre from "./Cofre";
import { useEnTrove } from "./EnlaceATrove";
import { Cara, useNombre } from "./Identidad";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import { useMisRetos } from "./useMisRetos";
import { useTeContestaron } from "./useTeContestaron";
import { traerVoto, useAdelantarVoto } from "./useAdelantarVoto";
import { useMiVotoEn, usePedirVotados } from "./useVotados";
import { useComentarios, useDefensas } from "./Voces";
import { useWallet } from "./WalletProvider";

// La barra de acceso rápido (docs/ACCESO_RAPIDO.md): fija al pie de casi todas
// las páginas, con las dos acciones que más se repiten y la página de cada
// quien. Decisión del 24 de diciembre de 2026: esas dos acciones quedan siempre
// al alcance desde casi cualquier parte de la aplicación.
//
//   [ tu voto, con lo último que tocaste ] [ el Jury Room ] [ Trove, con tu avatar ]
//
// Aquí también vive lo que antes salía en dos tiras: en qué va un voto firmado y
// quién te contestó. Las hojas que abre no viajan con la página: llegan al
// tocarla, o un poco antes, al acercarse el dedo.

const VotoRapido = dynamic(traerVoto, { ssr: false });
const ElegirTema = dynamic(() => traerVoto().then((m) => m.ElegirTema), { ssr: false });
const traerJurado = () => import("./HojaDelJurado");
const HojaDelJurado = dynamic(traerJurado, { ssr: false });
const HojaDelRecorrido = dynamic(() => import("./HojaDelRecorrido"), { ssr: false });
const PasoCompartir = dynamic(() => import("./PasoCompartir"), { ssr: false });

/** Un voto que ya cuenta se dice este rato y la barra vuelve a lo suyo. Los demás finales esperan a que los vea. */
const RATO_DEL_EXITO = 9_000;
/** Lo que se le da a la página para poner su propia mesa de voto antes de retomar aquí una firma a medias. */
const ESPERA_DE_LA_MESA = 1_500;

const nunca = () => () => {};
/** false en el servidor y en el primer pintado: lo que se tocó solo lo sabe el navegador. */
const useMontada = () => useSyncExternalStore(nunca, () => true, () => false);

/** El candidato que eligió sin wallet en un tema (docs/BIENVENIDA.md). */
const useEleccionEn = (topic: string | undefined) =>
  useSyncExternalStore(alCambiarEleccion, () => elecciones().find((e) => e.topic === topic)?.candidate ?? null, () => null);

const TRAZOS = {
  papeleta: "M6 10.5V3.5h8v7M3 10.5h14v6H3zM8.2 6.6l1.3 1.3 2.3-2.5",
  palomita: "M4.5 10.6l3.6 3.6L15.6 6.4",
  mover: "M4 7h11l-2.6-2.6M16 13H5l2.6 2.6",
  mas: "M10 4.5v11M4.5 10h11",
  alto: "M10 4.5v7M10 15v.6",
  globo: "M3.5 4.5h13v9h-7l-3.5 3v-3h-2.5z",
} as const;
type Trazo = keyof typeof TRAZOS;
const DIBUJO: Record<EstadoDelVoto, Trazo> = {
  nuevo: "mas", neutro: "papeleta", libre: "papeleta", aqui: "palomita", otro: "mover",
  camino: "papeleta", contado: "palomita", problema: "alto",
};
const Sello = ({ de, guia = false }: { de: Trazo; guia?: boolean }) => (
  <span className="barra-sello" aria-hidden="true">
    <svg viewBox="0 0 20 20" width={20} height={20} focusable="false"><path d={TRAZOS[de]} /></svg>
    {guia && <Chispa />}
  </span>
);

/** Los dos renglones de una mitad. Lo que se ve es lo que se oye; `ademas` solo se oye. */
const Renglones = ({ ceja, dice, lang, ademas, de }: { ceja: string; dice: ReactNode; lang?: string; ademas?: string; de?: string }) => (
  <span className="barra-texto">
    <span className="barra-ceja">{ceja}</span>{" "}
    <span className="barra-dice">
      {de && <span className="sr-only">{de}: </span>}
      <span lang={lang}>{dice}</span>
    </span>
    {ademas && <span className="sr-only">. {ademas}</span>}
  </span>
);
const Quien = ({ address, children }: { address: string; children: (nombre: string) => ReactNode }) => <>{children(useNombre(address))}</>;

export default function BarraRapida() {
  const todos = useTextos();
  const t = todos.acceso;
  const tira = todos.voto.hoja.recorrido;
  const idioma = useIdioma();
  const pagina = usePathname();
  const enTrove = useEnTrove();
  const wallet = useWallet();
  const montada = useMontada();
  const u = useUltimo();
  const hoja = useHojaDeLaBarra();
  const guia = useGuia();
  const enLinea = useEnLinea();
  const [aviso, setAviso] = useState("");
  const { account, connector } = wallet;
  const practica = Boolean(connector.practice);

  // ---- El voto ----
  const { voto, hojaAbierta } = useVotoEnCurso();
  const enCurso = hojaAbierta ? null : voto;
  const status = useMiVotoEn(u?.galaxy, u?.topic);
  const candidato = candidatoCargado(u, status, useEleccionEn(u?.topic));
  const ev = estadoDeLaMitad({ ultimo: u, candidato, status, enCurso });

  // El sello cae cuando el voto acaba de quedar aquí, no cada vez que se abre una página.
  const antes = useRef(ev);
  const [recienSellado, setRecienSellado] = useState(false);
  useEffect(() => {
    if (antes.current !== ev) setRecienSellado(ev === "contado" || (ev === "aqui" && (antes.current === "libre" || antes.current === "otro")));
    antes.current = ev;
  }, [ev]);

  // ---- El Jury Room ----
  const comentarios = useComentarios(u?.topic ?? null, pagina);
  const defensas = useDefensas(u?.topic ?? null, pagina);
  const { respuestas, entendido } = useTeContestaron();
  const { nuevas: retosNuevos } = useMisRetos();
  const voz = useMemo(() => vozQueToca({
    respuestas, candidato, comentarios: comentarios?.hidden ? [] : comentarios?.comments, defensas: Object.values(defensas),
  }), [respuestas, candidato, comentarios, defensas]);

  const nombreDe = useCallback((slug: string | null | undefined) => {
    if (!slug) return "";
    if (u?.candidate === slug && u.name) return u.name;
    const c = comentarios?.candidates?.find((x) => x.candidate === slug);
    return c ? displayName(c) : pretty(slug);
  }, [u, comentarios]);
  const nombre = nombreDe(candidato);

  // ---- La guía: un solo paso a la vez, y solo mientras siga en lo que acaba de votar ----
  const paso = guia && !guia.quieta && u?.topic === guia.voto.topic && (!enCurso || enCurso.final === "exito") ? guia.paso : null;
  const toca = paso === "siguiente" && !guia?.siguiente ? null : paso;
  useEffect(() => {
    const g = verGuia();
    if (g && u && u.topic !== g.voto.topic) cortarGuia();
  }, [u]);

  const pedirVotados = usePedirVotados();
  const votado = guia?.voto;
  useEffect(() => {
    if (!votado) return;
    let vivo = true;
    void Promise.all([fetchTopics(idioma), pedirVotados()]).then(([temas, votados]) => {
      if (!vivo) return;
      ponerSiguiente(votado.topic, siguientePorVotar({
        aqui: votado.topic, cercanos: votado.cercanos ?? [], abiertos: temas.demo && !practica ? null : temas.data, votados: votados ?? [],
      }));
    }).catch(() => { if (vivo) ponerSiguiente(votado.topic, null); });
    return () => { vivo = false; };
    // Una vez por voto: con otro idioma u otra sesión la guía ya se cortó.
  }, [votado]);

  useEffect(() => {
    if (toca && document.visibilityState !== "hidden") guideStep(PASOS.indexOf(toca));
  }, [toca, votado]);

  // ---- El voto que va en camino con la hoja cerrada ----
  const vaEn = enCurso && (enCurso.final ? (enCurso.final === "sin_saber" ? "tarda" as const : enCurso.final) : ESTADO_DE_ESPERA[esperaDe(enCurso.camino, enLinea)]);
  useEffect(() => { if (vaEn) sentir(vaEn); }, [vaEn]);
  const contado = enCurso?.final === "exito" && enCurso.topic === u?.topic ? enCurso.id : null;
  useEffect(() => {
    if (contado === null) return;
    cue("rise");
    let reloj: ReturnType<typeof setTimeout> | undefined;
    // Cuenta solo mientras la página se ve: quien está en Xaman no se lo pierde.
    const mira = () => {
      clearTimeout(reloj);
      if (document.visibilityState !== "hidden") reloj = setTimeout(soltarVoto, RATO_DEL_EXITO);
    };
    mira();
    document.addEventListener("visibilitychange", mira);
    return () => { clearTimeout(reloj); document.removeEventListener("visibilitychange", mira); };
  }, [contado]);

  // Una firma que quedó a medias en otra página: Xaman regresa a donde se votó, que ahora puede ser cualquiera.
  useEffect(() => {
    if (!account || practica) return;
    const reloj = setTimeout(() => {
      const quedo = connector.pendingVote?.(account);
      if (quedo && !hayMesa(quedo.topic) && !verVoto().hojaAbierta && !verVoto().voto) {
        abrirHoja({ cual: "voto", topic: quedo.topic, candidate: quedo.candidate });
      }
    }, ESPERA_DE_LA_MESA);
    return () => clearTimeout(reloj);
  }, [account, practica, connector]);

  // Al irse a otra página la hoja no se queda abierta encima.
  const estaba = useRef(pagina);
  useEffect(() => {
    if (estaba.current !== pagina) cerrarHoja();
    estaba.current = pagina;
  }, [pagina]);

  // Lo que tocó en otro idioma se vuelve a pedir en el de esta página. Mientras llega, las dos
  // mitades esperan sin letras: antes se leía un momento en el idioma anterior. Si no llega, queda como estaba.
  const [sinNombres, setSinNombres] = useState<Ultimo | null>(null);
  useEffect(() => {
    if (!u || u.lang === idioma) return;
    let vivo = true;
    void pedirNombres(u.topic, u.candidate, idioma, practica).then((nombres) => {
      if (nombres) renombrarUltimo(u, { ...nombres, lang: idioma });
      else if (vivo) setSinNombres(u);
    });
    return () => { vivo = false; };
  }, [u, idioma, practica]);

  // Al acercarse el dedo ya se va pidiendo lo que abre: el tema cargado, o el siguiente si es lo que ofrece.
  const abreEl = toca === "siguiente" ? guia?.siguiente?.topic : u?.topic;
  const adelantar = useAdelantarVoto(abreEl);
  const alVoto = useMemo(() => {
    const ir = () => { wallet.prepare(); adelantar(); };
    return { onPointerEnter: ir, onTouchStart: ir, onFocus: ir };
  }, [adelantar, wallet.prepare]);
  const alJurado = useMemo(() => {
    const ir = () => void traerJurado();
    return { onPointerEnter: ir, onTouchStart: ir, onFocus: ir };
  }, []);

  // ---- Lo que se pinta ----
  const corto = u ? temaCorto(u.title) : "";
  const junto = nombre && corto ? `${nombre}${todos.comun.punto}${corto}` : corto;
  const traduciendo = Boolean(u && u.lang !== idioma && sinNombres !== u && !enCurso && !toca);
  const votarPor = nombre ? todos.voto.mesa.votarPor(nombre) : t.votarAqui;

  const mitadDelVoto = () => {
    if (toca === "compartir" && guia) return <PasoCompartir key={guia.voto.topic} voto={guia.voto} alTerminar={enfocarElVoto} />;
    if (toca === "siguiente" && guia?.siguiente) {
      const { topic, title } = guia.siguiente;
      return (
        <button type="button" className="barra-voto destello" data-ev="libre" {...alVoto} aria-haspopup="dialog"
                onClick={() => { avanzarGuia("siguiente"); abrirHoja({ cual: "voto", topic }); }}>
          <Sello de="papeleta" guia />
          <Renglones ceja={t.sigue.tema} dice={temaCorto(title)} />
        </button>
      );
    }
    const [ceja, dice, ademas] = ({
      nuevo: [t.tuVoto, t.elige],
      neutro: [corto, votarPor, account ? "" : t.conectaParaVer],
      libre: [corto, votarPor, t.aunNo],
      aqui: [junto, t.aqui],
      otro: [junto, t.con(nombreDe(status?.free_vote?.candidate ?? status?.by_candidate[0]?.candidate))],
      camino: [enCurso?.nombre ?? "", t.camino],
      contado: [enCurso?.nombre ?? "", t.cuenta],
      problema: [enCurso?.nombre ?? "", t.problema],
    } satisfies Record<EstadoDelVoto, string[]>)[ev];
    return (
      <button type="button" className={recienSellado ? "barra-voto sellado" : "barra-voto"} data-ev={ev} {...alVoto} aria-haspopup="dialog"
              onClick={() => {
                cue("tap");
                if (enCurso) abrirHoja({ cual: "recorrido" });
                else if (u) abrirHoja({ cual: "voto", topic: u.topic, candidate: candidato });
                else abrirHoja({ cual: "temas" });
              }}>
        <Sello de={DIBUJO[ev]} />
        <Renglones ceja={ceja} dice={dice} ademas={ademas} />
      </button>
    );
  };

  const mitadDelJurado = () => {
    const sala = todos.cabecera.navegacion.foro;
    // Sin un tema cargado no se sabe si alguien ya habló: la invitación vale en los dos casos.
    if (!u && voz.que === "nadie") {
      return (
        <Enlace href={SALA} className="barra-jurado">
          <Sello de="globo" />
          <Renglones ceja={sala} dice={todos.permanencia.conversacion.abrir} />
        </Enlace>
      );
    }
    const abrir = { ...alJurado, type: "button" as const, "aria-haspopup": "dialog" as const, onClick: () => { cue("tap"); abrirHoja({ cual: "jurado" }); } };
    if (toca === "comentar" && guia) {
      return (
        <button className="barra-jurado destello" {...abrir}>
          <Sello de="globo" guia />
          <Renglones ceja={t.siguientePaso} dice={todos.permanencia.misVotos.jurado.titulo(guia.voto.name)} ademas={sala} />
        </button>
      );
    }
    if (voz.que === "nadie") {
      return (
        <button className="barra-jurado" {...abrir}>
          <Sello de="globo" />
          <Renglones ceja={sala} dice={nombre ? t.jurado.hablaPrimero(nombre) : t.jurado.abreLaConversacion} />
        </button>
      );
    }
    const [quien, dicho, lang, ceja] = voz.que === "respuesta"
      ? [voz.respuesta.author, voz.respuesta.excerpt, voz.respuesta.lang, t.jurado.teContestaron(voz.cuantas)]
      : voz.que === "defensa" ? [voz.defensa.author, voz.defensa.excerpt, voz.defensa.lang, t.jurado.defensa]
        : [voz.comentario.author, voz.comentario.body, voz.comentario.lang, voz.que === "tuyo" ? t.jurado.tuDijiste : t.jurado.ultimo];
    return (
      <button className="barra-jurado" data-nuevas={voz.que === "respuesta" || undefined} {...abrir}>
        <span className="barra-cara" aria-hidden="true">
          <Cara address={quien} size={34} />
          {voz.que === "respuesta" && <span className="barra-punto">{voz.cuantas > 9 ? "9+" : voz.cuantas}</span>}
        </span>
        <Quien address={quien}>
          {(apodo) => <Renglones ceja={ceja} dice={extracto(dicho, 90)} lang={lang} de={voz.que === "tuyo" ? undefined : apodo} ademas={sala} />}
        </Quien>
      </button>
    );
  };

  // Al terminar de compartir, su botón deja su lugar a otro: el foco pasa a ese.
  const barra = useRef<HTMLElement>(null);
  const enfocarElVoto = () => requestAnimationFrame(() => barra.current?.querySelector<HTMLElement>(".barra-voto")?.focus({ preventScroll: true }));

  // Lo que cambia solo se dice en voz alta: en qué va el voto, que se publicó y cuál es el paso que sigue.
  const pasoDicho = !toca || !guia ? "" : toca === "comentar" ? t.jurado.diPorQue(guia.voto.name)
    : toca === "compartir" ? t.sigue.compartelo : t.sigue.siguiente(temaCorto(guia.siguiente!.title));
  const dicho = [
    enCurso && (enCurso.final ? tira.tira[enCurso.final](enCurso.nombre)
      : `${tira.tira.camino(enCurso.nombre)}. ${tira.espera[esperaDe(enCurso.camino, enLinea)]}`),
    aviso,
    pasoDicho && `${t.siguientePaso}: ${pasoDicho}`,
  ].filter(Boolean).join(" ");
  useEffect(() => {
    if (!aviso) return;
    const reloj = setTimeout(() => setAviso(""), 5_000);
    return () => clearTimeout(reloj);
  }, [aviso]);

  return (
    <>
      <nav ref={barra} className="barra" aria-label={t.etiqueta}>
        <div className="barra-dentro">
          {montada && !traduciendo ? <>{mitadDelVoto()}{mitadDelJurado()}</> : <><span className="barra-voto" /><span className="barra-jurado" /></>}
          <Enlace href={TROVE} className="barra-tu" aria-label={retosNuevos ? `${todos.trove.abrir}. ${todos.social.mios.nuevas(retosNuevos)}` : todos.trove.abrir} aria-current={enTrove}>
            <span className="barra-tu-cara">
              <AvatarConFoto address={wallet.address} foto={wallet.member?.photo?.url} size={34} />
              <span className="barra-cofre"><Cofre size={14} /></span>
              {retosNuevos > 0 && <span className="punto-de-reto" aria-hidden="true" />}
            </span>
            <span className="barra-tu-nombre">{todos.trove.nombre}</span>
          </Enlace>
        </div>
        <p role="status" className="sr-only">{montada ? dicho : ""}</p>
      </nav>
      {hoja?.cual === "voto" && <VotoRapido key={hoja.topic} hoja={hoja} />}
      {hoja?.cual === "temas" && <ElegirTema hoja={hoja} />}
      {hoja?.cual === "recorrido" && voto && <HojaDelRecorrido voto={voto} onClose={() => cerrarHoja(hoja)} />}
      {hoja?.cual === "jurado" && (
        <HojaDelJurado
          voz={voz} respuestas={respuestas} entendido={entendido} pagina={comentarios} candidato={candidato} nombre={nombre}
          tema={u && { galaxy: u.galaxy, topic: u.topic, title: u.title, lang: u.lang }} guiada={guia?.paso === "comentar" && guia.voto.topic === u?.topic}
          onListo={() => { setAviso(todos.foro.conversacion.publicada); cerrarHoja(hoja); }} onClose={() => cerrarHoja(hoja)}
        />
      )}
    </>
  );
}
