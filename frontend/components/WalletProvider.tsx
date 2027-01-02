"use client";
import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { borrarBorradores } from "@/lib/borradores";
import { getChain, type ChainInfo } from "@/lib/chains";
import { alcanza, anotarQueConecto, CLAVE_DEL_COMPROBANTE, deDondeLeer, esDeOtraWallet, estadoDeCuenta, yaSeConecto, type EstadoDeCuenta, type ReglasDeCuenta, type Reto } from "@/lib/cuenta";
import type { Member } from "@/lib/forum";
import { forumApi, ForumProblem } from "@/lib/forumApi";
import { alVolver, conTope } from "@/lib/espera";
import {
  activeWallet, WalletProblem, type Rechazada, type SignedIn, type SignExtras, type SignPrompt, type VotedIn, type VoteRequest, type WalletConnector,
} from "@/lib/wallets";
import { CLAVE_DE_OTRA_WALLET, elegirXaman, ensaya, hayParaElCelular, lasQueSeAnuncian, lasQueSeOfrecen, otraRecordada, seOfrece, usoOtra, type Anunciadas, type LaQueFirmaAqui, type Ofrecidas, type WalletDelSitio } from "@/lib/wallets/cualWallet";
import { CLAVE_DE_LA_WALLET, SIN_CUENTA } from "@/lib/wallets/servidor";
import type { TextosDeWallets } from "@/lib/i18n/wallets/es";
import { anotar } from "@/lib/fases";
import { cortarGuia } from "@/lib/guiaDelVoto";
import { dicha, familiaDe } from "@/lib/lenguaje";
import { say } from "@/lib/sound";
import { olvidarUltimo } from "@/lib/ultimo";
import { olvidarRecorrido } from "@/lib/votoEnCurso";
import { useDecir, useIdioma, useTextos } from "./Idioma";
import { medir } from "./Medicion";

// La ventana para elegir wallet y las que no son Xaman: solo se descargan al hacer falta (docs/OTHER_WALLETS.md).
const VentanaDeWallets = dynamic(() => import("./VentanaDeWallets"), { ssr: false });
const cargarOtra = async (...cual: Parameters<typeof import("@/lib/wallets/otras").conectorDe>) =>
  (await import("@/lib/wallets/otras")).conectorDe(...cual);

// La cuenta del fan, compartida por toda la página (docs/CUENTA.md). Una sola
// firma conecta la wallet y abre la sesión; mirar y buscar nunca la piden.
//
// `account` es la wallet con la que se puede votar ahora, y `member` la sesión.
// Casi siempre van juntas. Se separan en dos casos: con un lector anterior a la
// firma única (se conecta aquí y el foro pide su firma aparte, ForumSession.tsx)
// y cuando Xaman ya olvidó la firma, que dura 24 horas (estado "vencida"). Cuando el
// servidor pide las firmas (`server_requests`), la wallet dura lo que la sesión.
type Wallet = {
  account: string | null;
  /** La wallet de la persona, aunque para votar tenga que firmar otra vez. */
  address: string | null;
  state: EstadoDeCuenta;
  busy: boolean;
  /** Mientras se conecta, en qué va (docs/FASES_DEL_VOTO.md). */
  step: PasoAlConectar | null;
  /** El enlace que la persona abre para aprobar la entrada en su wallet, si hace falta. */
  prompt: SignPrompt | null;
  error: string;
  /** La cuenta de la que habla `error`, si es de una: la ventana la enseña entera, para copiarla. */
  rechazada: Rechazada | null;
  chain: ChainInfo;
  connector: WalletConnector;
  /** Conecta la wallet y, si el servidor lo permite, abre la sesión con la
   * misma firma. Devuelve la dirección, o null si no se pudo. */
  connect(): Promise<string | null>;
  /** ¿Puede votar y conectar con una sola firma? Solo quien todavía no ha entrado. */
  votesIn: boolean;
  /** Vota y conecta con la misma firma (docs/CUENTA.md, sección 2). La edad (`years`) se
   * pregunta antes: después de firmar, el voto ya va en camino. `noAccount`: con esa edad
   * no se abre cuenta, y no se pidió nada. */
  voteIn(req: VoteRequest, years: number | null, onPrompt?: (prompt: SignPrompt) => void, extras?: SignExtras): Promise<VotedIn & { noAccount?: boolean }>;
  /** La wallet que se usa si no es Xaman, con lo que se dice de ella; null si es Xaman. */
  otra: (Omit<LaQueFirmaAqui, "textos"> & { id: string; label: string; t: TextosDeWallets }) | null;
  /** ¿Se puede elegir otra wallet aquí? (docs/OTHER_WALLETS.md) */
  hayOtras: boolean;
  /** Cuáles, además de Xaman. */
  ofrecidas: Ofrecidas;
  /** Las que el sitio anuncia y las que están en mantenimiento, o null si no hay ninguna abierta a todos. */
  anunciadas: Anunciadas | null;
  /** Como `connect`, pero siempre con la ventana para elegir, también en el celular. */
  elegirWallet(): Promise<string | null>;
  /** Deja de esperar a Xaman: el botón de conectar vuelve a servir. */
  cancelConnect(): void;
  /** Quita el aviso de lo que falló al conectar o al salir. */
  dismissError(): void;
  /** Vuelve a mirar si la wallet sigue conectada: otra pestaña pudo cambiarla. */
  resync(): Promise<string | null>;
  /** Cierra la sesión y desconecta la wallet: una sola salida para las dos. Borra lo
   * escrito sin publicar, salvo con `conservar`: quien no terminó de entrar no lo pierde. */
  disconnect(opciones?: { conservar?: boolean }): Promise<void>;
  /** Adelanta lo que la wallet necesita, sin abrir nada. */
  prepare(): void;

  /** Quién está dentro, o null. */
  member: Member | null;
  setMember(member: Member | null): void;
  /** Lo que sabe hacer el servidor con las cuentas; null si es uno anterior. */
  rules: ReglasDeCuenta | null;
  /** false mientras no hay servidor del foro; la página lo explica. */
  available: boolean;
  setAvailable(si: boolean): void;
  ready: boolean;
  /** ¿Está encendido el reporte de un toque? (docs/REPORTE_RAPIDO.md) */
  quickReport: boolean;
  /** ¿Está encendido el asistente de propuestas? (docs/ASISTENTE.md) */
  assistant: boolean;
  /** ¿Está encendido el sorteo de piezas únicas? (docs/SORTEO.md) */
  draws: boolean;
  /** ¿Puede esta persona abrir su página y retar? Apagado, para nadie (docs/RETOS_Y_PERFIL.md). */
  social: boolean;
  /** ¿Está encendido Clean Count? (docs/CLEAN_COUNT.md) */
  cleanCount: boolean;
  /** ¿Se le ofrecen a esta wallet los votos de práctica? (docs/PRACTICA.md). No es `connector.practice`,
   * la wallet de mentira de un sitio sin clave de Xaman. */
  practiceVotes: boolean;
  /** Están encendidos y a esta persona solo le falta conectar su wallet: se le anuncian. */
  practiceAhead: boolean;
  /** ¿Está encendida la liga de agentes? (docs/LIGA_DE_AGENTES.md) */
  league: boolean;
  /** De dónde se leen los votos de esta persona (docs/VOTO_OCULTO.md). */
  votesFrom: ReturnType<typeof deDondeLeer>;
  refresh(): Promise<void>;
  /** Le pregunta al servidor si esta cuenta puede pagar. Lanza ForumProblem si
   * no puede (docs/CUENTA.md: 18 años). Con un lector anterior no pregunta. */
  askToPay(): Promise<void>;
  /** El servidor no abrió la cuenta por la edad: se desconecta y este navegador
   * no vuelve a intentarlo en un día. */
  noAccount(): Promise<void>;
  /** La persona borró su cuenta: aquí no queda nada de ella. */
  accountDeleted(): Promise<void>;
};

/** Lo prepara el sitio, le toca a la persona en su wallet, o el servidor abre la sesión. */
export type PasoAlConectar = "preparando" | "wallet" | "abriendo";

const WalletContext = createContext<Wallet | null>(null);

type Yo = { member: Member | null; account?: ReglasDeCuenta; quick_report?: boolean; assistant?: boolean; draws?: boolean; clean_count?: boolean; social?: boolean; league?: boolean; practice_votes?: boolean; other_wallets?: unknown };

/** Hasta cuándo este navegador no ofrece abrir cuenta. No dice por qué. */
const PAUSA = "vr-cuenta-pausa";
const enPausa = () => {
  try {
    return Number(localStorage.getItem(PAUSA) ?? 0) > Date.now();
  } catch {
    return false;
  }
};

/** Cuánto se espera a Xaman al conectar antes de soltar el botón. La firma que
 * llegue después todavía cuenta, si no se empezó otra. */
const TOPE_DE_CONEXION = 3 * 60_000;
/** Mientras se espera, cada cuánto se mira si otra pestaña ya conectó. */
const CADA_MIRADA = 3_000;
/** Cuándo se vuelve a preguntar por una sesión que otra pestaña está abriendo. */
const PREGUNTAS = [0, 600, 1_200, 2_000];
/** Si al llegar el servidor no dijo quién está dentro, cada cuánto se le vuelve a preguntar. */
export const SIN_SABER = { cada: 10_000 };
/** Aviso a las otras pestañas de que la sesión quedó abierta. */
const ABIERTA = "vr-cuenta-abierta";
const avisarAbierta = () => {
  try {
    localStorage.setItem(ABIERTA, String(Date.now()));
  } catch {
    // Sin almacenamiento, las otras pestañas se enteran al recargar.
  }
};

async function pedirReto(): Promise<Reto> {
  const { nonce, expires_at } = await forumApi<{ nonce: string; expires_at: string }>(
    "sign-in/receipt/challenge", { method: "POST", body: {} });
  return { nonce, vence: Date.parse(expires_at) };
}

/** Quien use después este navegador no debe ver lo que esta persona escribió ni lo último que tocó. */
function olvidarLoSuyo() {
  borrarBorradores();
  cortarGuia();
  olvidarUltimo();
}

/** En la computadora siempre se elige. En el celular, solo si hay otra que sirva ahí: quien ya entraba
 * aquí con Xaman va directo, como siempre. */
const EN_COMPUTADORA = "(min-width: 720px) and (pointer: fine)";
const enComputadora = () => typeof window !== "undefined" && window.matchMedia(EN_COMPUTADORA).matches;

/** ¿Este navegador recuerda una wallet distinta de la que usa esta página? */
const desfasada = (connector: WalletDelSitio) => (otraRecordada()?.id ?? null) !== (connector.otra()?.id ?? null);

// Con estos avisos la wallet tampoco queda conectada: hay que arreglar algo antes.
const NO_ENTRA = new Set(["wrong_network", "no_account", "bad_receipt", "old_receipt", "bad_challenge", "banned"]);

export function WalletProvider({ children }: { children: ReactNode }) {
  const chain = getChain(undefined);
  const connector = activeWallet(chain.family);
  const textos = useTextos();
  const sinConectar = textos.wallet.errores.conectar;
  const sinCuenta = textos.cuenta.errores.pausa;
  const sinSalir = textos.cuenta.errores.salir;
  const decir = useDecir();
  const idioma = useIdioma();
  const [account, setAccount] = useState<string | null>(null);
  const [member, ponerMember] = useState<Member | null>(null);
  const [rules, setRules] = useState<ReglasDeCuenta | null>(null);
  const [available, setAvailable] = useState(true);
  const [ready, setReady] = useState(false);
  const [sinSaber, setSinSaber] = useState(false); // el servidor no contestó quién está dentro ni sus reglas
  const [llegada, setLlegada] = useState(0);
  const [quickReport, setQuickReport] = useState(false);
  const [assistant, setAssistant] = useState(false);
  const [draws, setDraws] = useState(false);
  const [encendido, setSocial] = useState(false);
  const [cleanCount, setCleanCount] = useState(false);
  const [league, setLeague] = useState(false);
  const [practica, setPractica] = useState(false);
  const [ofrecidas, setOfrecidas] = useState<Ofrecidas>([]);
  const [anunciadas, setAnunciadas] = useState<Anunciadas | null>(null);
  const hayOtras = ofrecidas.length > 0;
  const [ventana, setVentana] = useState(false); // la de elegir wallet
  const eleccion = useRef<((id: string | null) => void) | null>(null);
  // `connector` es siempre el mismo objeto: cuál wallet hay detrás se sabe por aquí.
  const suya = useSyncExternalStore(connector.alCambiar, connector.otra, () => null) as (WalletConnector & LaQueFirmaAqui) | null;
  const otra = useMemo(() => suya && { id: suya.id, label: suya.label, donde: suya.donde, avisaDeRed: suya.avisaDeRed, seQueda: suya.seQueda, logo: suya.logo, t: suya.textos }, [suya]);
  const [busy, setBusy] = useState(false);
  const [paso, setPaso] = useState<PasoAlConectar | null>(null);
  const [prompt, setPrompt] = useState<SignPrompt | null>(null);
  const [{ error, rechazada }, setFallo] = useState<Pick<Wallet, "error" | "rechazada">>({ error: "", rechazada: null });
  /** Lo que falló, dicho a la persona. La cuenta se va con su frase: nunca queda junto a otra. */
  const setError = useCallback((frase: string, suya: Rechazada | null = null) => {
    setFallo((antes) => (antes.error === frase && antes.rechazada === suya ? antes : { error: frase, rechazada: suya }));
  }, []);
  const reto = useRef<Reto | null>(null);
  const pidiendo = useRef<Promise<Reto> | null>(null);
  const cuenta = useRef<string | null>(null);
  cuenta.current = account;
  const intento = useRef(0); // cada conexión; al soltarla, su respuesta ya no cuenta
  const soltar = useRef<((direccion: string | null) => void) | null>(null);
  const unaFirma = Boolean(rules?.single_signature && connector.signInOnce);
  const porServidor = Boolean(rules?.server_requests && connector.viaServidor);
  // Mientras conecta con otra wallet, la hoja de atrás no cambia: al cancelar todo sigue donde estaba.
  const votesIn = Boolean(porServidor && rules?.vote_sign_in && (connector.signInVoting || otra) && !account && !member);

  // Lo que se sabe de la sesión cambia al entrar, al salir y al contestar la edad.
  // Una pregunta que salió antes de ese cambio puede llegar después: ya no vale.
  const cambios = useRef(0);
  const setMember = useCallback((nuevo: Member | null) => { cambios.current += 1; ponerMember(nuevo); }, []);
  const yo = useCallback(async (): Promise<Yo | null> => {
    try {
      let antes: number, data: Yo;
      do {
        antes = cambios.current;
        data = await forumApi<Yo>("me");
        if (ensaya(data.other_wallets)) data.other_wallets = (await import("@/lib/wallets/otras/ensayo")).ENSAYO;
      } while (antes !== cambios.current);
      cambios.current += 1; // y otra pregunta más vieja que esta tampoco
      connector.viaServidor?.(data.account?.server_requests === true);
      ponerMember(data.member);
      setRules(data.account ?? null);
      setQuickReport(data.quick_report === true);
      setAssistant(data.assistant === true);
      setDraws(data.draws === true);
      setSocial(data.social === true);
      setCleanCount(data.clean_count === true);
      setLeague(data.league === true);
      setPractica(data.practice_votes === true);
      const nuevas = connector.practice ? [] : lasQueSeOfrecen(data.other_wallets);
      setOfrecidas((antes) => (String(antes) === String(nuevas) ? antes : nuevas));
      const dichas = connector.practice ? null : lasQueSeAnuncian(data.other_wallets);
      setAnunciadas((antes) => (JSON.stringify(antes) === JSON.stringify(dichas) ? antes : dichas));
      setAvailable(true);
      setSinSaber(false);
      return data;
    } catch (err) {
      setSinSaber(true);
      if (err instanceof ForumProblem && err.code === "no_server") setAvailable(false);
      return null;
    } finally {
      setReady(true);
    }
  }, [connector]);
  const refresh = useCallback(async () => { await yo(); }, [yo]);

  /** Usa la wallet que recuerda este navegador: otra pestaña pudo cambiarla. */
  const ponerseAlDia = useCallback(async () => {
    if (soltar.current || !desfasada(connector)) return; // a medio conectar todavía no se recuerda
    const id = otraRecordada()?.id;
    const nueva = id ? await cargarOtra(id, idioma).catch(() => null) : null;
    if (!soltar.current && (otraRecordada()?.id ?? undefined) === id) connector.usar(nueva);
  }, [connector, idioma]);

  const conectada = Boolean(member && !member.practice);
  useEffect(() => { if (conectada) anotarQueConecto(); }, [conectada]);

  /** La sesión de esta wallet que otra pestaña abrió, o está abriendo. La dice el
   * servidor: el comprobante que haya en el navegador no basta. */
  const sesionDe = useCallback(async (address: string, sigue: () => boolean = () => true): Promise<Member | null> => {
    for (const espera of PREGUNTAS) {
      if (espera) await new Promise((listo) => setTimeout(listo, espera));
      if (!sigue()) return null;
      const dentro = (await yo())?.member;
      if (dentro) return dentro.address === address ? dentro : null;
    }
    return null;
  }, [yo]);

  /** Cambia el comprobante por una sesión. */
  const abrir = useCallback(async (firmado: SignedIn, nonce: string) => {
    const { address } = firmado;
    setPaso("abriendo");
    anotar("sesion", "opening");
    try {
      // Si el servidor pidió la firma, al saberla abrió la sesión él mismo.
      const dentro = firmado.member
        ?? (await forumApi<{ member: Member }>("sign-in/receipt", { method: "POST", body: { nonce, receipt: firmado.receipt } })).member;
      setMember(dentro);
      setAccount(address);
      anotar("sesion", "open");
      avisarAbierta();
    } catch (err) {
      const code = err instanceof ForumProblem ? err.code : "";
      anotar("sesion", `failed ${code || "unknown"}`);
      // Xaman contesta a la pestaña que esperaba y a la que él abre, y las dos usan
      // el mismo reto: entra la primera. A la segunda no se le cierra la puerta.
      if (code === "bad_challenge" && await sesionDe(address)) {
        setAccount(address);
        return;
      }
      if (NO_ENTRA.has(code)) {
        connector.forget?.();
        setAccount(null);
      } else {
        // El servidor no contesta: con la wallet se puede votar igual, porque el
        // voto va a la cadena. La cuenta se abre en el siguiente intento.
        setAccount(address);
      }
      setMember(null);
      throw err;
    }
  }, [connector, sesionDe, setMember]);

  // Al llegar: quién está dentro y qué wallet recuerda este navegador.
  useEffect(() => {
    let alive = true;
    (async () => {
      if (desfasada(connector)) await ponerseAlDia();
      const data = await yo();
      if (!alive || (!data && llegada > 0)) return;
      // Se apagó la wallet que usaba: su sesión sigue, y para votar se conecta de nuevo.
      if (data && connector.otra() && !seOfrece(lasQueSeOfrecen(data.other_wallets), connector.otra()!.id)) return connector.forget?.();
      const una = Boolean(data?.account?.single_signature && connector.signInOnce);
      try {
        const vuelta = await connector.resume?.();
        if (vuelta && alive) {
          if (una) {
            setBusy(true);
            await conTope(abrir(vuelta, vuelta.nonce), 20_000, () => new WalletProblem("tarda_conectar"));
          } else setAccount(vuelta.address);
          medir("wallet_connected");
          return;
        }
      } catch (err) {
        if (alive) setError(decir(err, sinConectar));
      } finally {
        // Pudo tocar "Conectar" mientras tanto: esa espera no es de aquí.
        if (alive && intento.current === 0) setBusy(false);
      }
      // La sesión basta: quien entró antes de este cambio no tiene que conectar otra vez.
      if (data?.account?.server_requests && data.member && !data.member.practice) connector.remember?.(data.member.address);
      const found = await connector.restore?.(chain).catch(() => null);
      if (!alive || !found) return;
      // Con la firma única, la wallet y la sesión van juntas: si la sesión ya no
      // está o es de otra wallet, la firma que quedó en el navegador no cuenta.
      if (una && !data?.member) {
        // Otra pestaña puede estar entrando con esa firma en este momento.
        const nadieMas = () => alive && intento.current === 0;
        if (await sesionDe(found, nadieMas)) {
          setError(""); // la respuesta la usó la otra pestaña: aquí ya no es un problema
          setAccount(found);
        } else if (nadieMas()) connector.forget?.();
      } else if (una && esDeOtraWallet(found, data!.member)) connector.forget?.();
      else setAccount(found);
    })().catch(() => {});
    return () => { alive = false; };
    // Solo al llegar: los textos del idioma no vuelven a empezar la visita.
  }, [connector, chain, llegada]);

  // Un servidor que no contestó al llegar no deja la página a medias hasta recargarla: sin
  // sus reglas se pedirían dos firmas, y quien ya había entrado se vería fuera. Se le vuelve
  // a preguntar al volver a la página y cada tanto, y se llega otra vez cuando contesta.
  useEffect(() => {
    if (connector.practice || !sinSaber || rules || busy) return;
    return alVolver(() => setLlegada((n) => n + 1), SIN_SABER.cada);
  }, [connector, sinSaber, rules, busy]);

  // Lo que pasa en otra pestaña (docs/FIRMA_EN_XAMAN.md). En el celular, Xaman
  // suele volver en una pestaña nueva: esa abre la sesión y esta se quedaría
  // esperando. Aquí solo se lee la sesión que el servidor ya abrió para la misma
  // wallet: nada se da por bueno en el navegador.
  const mirando = useRef<Promise<string | null> | null>(null);
  const avisada = useRef(false); // otra pestaña avisó, quizá a media pregunta
  const resync = useCallback((): Promise<string | null> => {
    if (connector.practice || !connector.restore) return Promise.resolve(cuenta.current);
    mirando.current ??= (async () => {
      const conAviso = avisada.current;
      avisada.current = false;
      if (desfasada(connector)) await ponerseAlDia();
      const found = await connector.restore!(chain).catch(() => null);
      if (!found) {
        // Otra pestaña salió o está firmando de nuevo, o la firma venció.
        if (cuenta.current || conAviso) {
          setAccount(null);
          await yo();
        }
        return null;
      }
      if (found === cuenta.current) return found;
      if (unaFirma) {
        const data = await yo();
        if (!data?.member || esDeOtraWallet(found, data.member)) {
          if (cuenta.current) setAccount(null);
          return null;
        }
      }
      setError("");
      setAccount(found);
      if (soltar.current) anotar("sesion", "open in another tab");
      soltar.current?.(found);
      return found;
    })().finally(() => {
      mirando.current = null;
      if (avisada.current) void resync();
    });
    return mirando.current;
  }, [connector, chain, unaFirma, yo, ponerseAlDia]);

  useEffect(() => {
    if (connector.practice) return;
    const mira = () => void resync();
    const dejar = alVolver(mira, busy ? CADA_MIRADA : 0);
    const cambio = (e: StorageEvent) => {
      if (e.key === ABIERTA) avisada.current = true;
      if (e.key === null || e.key === CLAVE_DEL_COMPROBANTE || e.key === CLAVE_DE_LA_WALLET || e.key === CLAVE_DE_OTRA_WALLET || e.key === ABIERTA) mira();
    };
    window.addEventListener("storage", cambio);
    return () => { dejar(); window.removeEventListener("storage", cambio); };
  }, [connector, resync, busy]);

  // Las solicitudes de firma vencidas no se quedan en el navegador.
  useEffect(() => {
    void connector.tidy?.(async (txid, limite) => {
      // Casi nunca hace falta: la API no viaja con todas las páginas por esto.
      const [{ fetchVoteVerdict }, { resultadoDe }] = await Promise.all([import("@/lib/api"), import("@/lib/veredicto")]);
      return resultadoDe(await fetchVoteVerdict(chain.id, txid), limite) !== null;
    }).catch(() => {});
  }, [connector, chain]);

  const prepare = useCallback(() => {
    connector.prepare?.();
    // El reto se pide antes de tocar el botón: si la página espera al servidor
    // después del toque, algunos navegadores bloquean la ventana de Xaman.
    if (!unaFirma || porServidor || (account && member) || alcanza(reto.current, Date.now())) return;
    pidiendo.current ??= pedirReto().finally(() => { pidiendo.current = null; });
    pidiendo.current.then((r) => { reto.current = r; }).catch(() => {});
  }, [connector, unaFirma, porServidor, account, member]);

  /** Conecta con la wallet que hay ahora detrás de `connector`. */
  const conectar = useCallback(async () => {
    const este = ++intento.current;
    const vigente = () => intento.current === este;
    setBusy(true);
    setPaso("preparando");
    anotar("preparar", "started");
    setError("");
    setPrompt(null);
    const alAbrir = (enlace?: SignPrompt) => {
      if (!vigente()) return;
      setPaso("wallet");
      setPrompt(enlace ?? null);
      anotar("aprobar", enlace ? "request ready" : "wallet window open");
    };
    const firma = (async () => {
      try {
        let address: string;
        // Quien toca antes de saberse cómo se conecta espera a saberlo: si no, le saldría
        // la página de Xaman que aquí no se debe ver (docs/CUENTA.md, sección 2).
        let [una, servidor] = [unaFirma, porServidor];
        if (!rules && !connector.practice) {
          const sabido = await yo();
          if (!vigente()) return null;
          if (!sabido) throw new ForumProblem("no_server");
          una = Boolean(sabido.account?.single_signature && connector.signInOnce);
          servidor = Boolean(sabido.account?.server_requests && connector.viaServidor);
        }
        if (!una) {
          alAbrir();
          address = await connector.connect(chain);
          if (!vigente()) return null;
          setAccount(address);
          avisarAbierta();
        } else {
          let nonce = ""; // el servidor lleva el suyo
          if (!servidor) {
            const listo = alcanza(reto.current, Date.now()) ? reto.current : await (pidiendo.current ?? pedirReto());
            reto.current = null; // cada reto sirve para un intento
            nonce = listo.nonce;
          }
          if (!vigente()) return null;
          const firmado = await connector.signInOnce!(chain, nonce, alAbrir);
          if (!vigente()) return null;
          await abrir(firmado, nonce);
          address = firmado.address;
        }
        if (vigente()) setError("");
        if (address) medir("wallet_connected");
        return address;
      } catch (err) {
        if (vigente()) {
          setError(decir(err, sinConectar), (err as { rechazada?: Rechazada } | null)?.rechazada);
          say(familiaDe(err));
          anotar("aprobar", `ended ${err instanceof WalletProblem || err instanceof ForumProblem ? err.code : "error"}`);
        }
        return null;
      }
    })();
    // La espera termina con lo primero que pase: la firma, otra pestaña que ya
    // entró, la persona que cancela o el tope.
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const fuera = new Promise<string | null>((listo) => {
      soltar.current = (direccion) => { intento.current += 1; listo(direccion); };
      reloj = setTimeout(() => {
        const problema = new WalletProblem("tarda_conectar");
        setError(decir(problema)); say(familiaDe(problema)); anotar("aprobar", "no answer in time"); listo(null);
      }, TOPE_DE_CONEXION);
    });
    const suelta = soltar.current;
    const direccion = await Promise.race([firma, fuera]);
    clearTimeout(reloj);
    if (soltar.current === suelta) {
      soltar.current = null;
      setBusy(false);
      setPrompt(null);
      if (direccion) say("chico");
    }
    return direccion;
  }, [connector, chain, rules, unaFirma, porServidor, yo, abrir, decir, sinConectar]);

  const elegirWallet = useCallback(async () => {
    if (enPausa()) {
      setError(sinCuenta);
      return null;
    }
    setError("");
    setVentana(true);
    try {
      // Con una que no es Xaman la ventana se queda abierta: ahí se ve en qué va y, si algo falla, se elige otra vez.
      for (;;) {
        eleccion.current?.(null);
        const id = await new Promise<string | null>((listo) => { eleccion.current = listo; });
        eleccion.current = null;
        if (id === null) return null;
        if (id === "xaman") {
          connector.usar(null);
          elegirXaman();
          setVentana(false);
          return await conectar();
        }
        setError(""); // el de la que falló antes no se pasa a esta
        const nueva = await cargarOtra(id, idioma).catch(() => null);
        if (!nueva) {
          setError(decir(new ForumProblem("offline")));
          continue;
        }
        connector.usar(nueva);
        const direccion = await conectar();
        if (direccion) return direccion;
        connector.usar(null);
      }
    } finally {
      setVentana(false);
    }
  }, [connector, conectar, decir, idioma, sinCuenta]);

  const connect = useCallback(async () => {
    if (enPausa()) {
      setError(sinCuenta);
      return null;
    }
    return hayOtras && (enComputadora() || (hayParaElCelular(ofrecidas) && (!yaSeConecto() || usoOtra()))) ? elegirWallet() : conectar();
  }, [conectar, elegirWallet, hayOtras, ofrecidas, sinCuenta]);

  const cancelConnect = useCallback(() => {
    connector.cancelSignIn?.();
    if (soltar.current) { anotar("aprobar", "canceled by the fan"); say("vuelta"); }
    setError("");
    setBusy(false);
    soltar.current?.(null);
  }, [connector]);

  const dismissError = useCallback(() => setError(""), []);

  const disconnect = useCallback(async ({ conservar = false }: { conservar?: boolean } = {}) => {
    setError("");
    if (member) {
      await connector.release?.();
      try {
        await forumApi("sign-out", { method: "POST", body: {} });
        setMember(null);
      } catch {
        // Sin conexión la sesión sigue abierta en este navegador: se dice.
        setError(dicha(sinSalir, "error"));
        return;
      }
    }
    if (!conservar) olvidarLoSuyo();
    olvidarRecorrido();
    await connector.disconnect().catch(() => {});
    setAccount(null);
    say("vuelta");
  }, [connector, member, sinSalir]);

  const noAccount = useCallback(async () => {
    try {
      localStorage.setItem(PAUSA, String(Date.now() + 24 * 3_600_000));
    } catch {
      // Sin almacenamiento, el servidor vuelve a preguntar la próxima vez.
    }
    olvidarLoSuyo();
    anotarQueConecto(false);
    olvidarRecorrido();
    setMember(null); // el servidor ya cerró la sesión
    await connector.disconnect().catch(() => {});
    setAccount(null);
  }, [connector]);

  const accountDeleted = useCallback(async () => {
    try {
      // La foto de sus votos que Trove compara entre visitas.
      for (const almacen of [localStorage, sessionStorage]) {
        for (const clave of Object.keys(almacen)) if (clave.startsWith("vr-mis-votos:")) almacen.removeItem(clave);
      }
    } catch {
      // Sin almacenamiento no había nada que borrar.
    }
    olvidarLoSuyo();
    anotarQueConecto(false);
    olvidarRecorrido();
    setMember(null); // el servidor ya cerró las sesiones
    await connector.disconnect().catch(() => {});
    setAccount(null);
  }, [connector]);

  const voteIn = useCallback(async (req: VoteRequest, years: number | null, onPrompt?: (prompt: SignPrompt) => void, extras?: SignExtras) => {
    if (enPausa()) return { signed: false, noAccount: true };
    setError("");
    let r: VotedIn;
    try {
      r = await connector.signInVoting!(req, years, onPrompt, extras);
    } catch (err) {
      if (!(err instanceof ForumProblem) || err.code !== SIN_CUENTA) throw err;
      await noAccount();
      return { signed: false, noAccount: true };
    }
    if (r.member) {
      setMember(r.member);
      setAccount(r.member.address);
      anotar("sesion", "open");
      avisarAbierta();
      medir("wallet_connected");
    } else if (r.address) {
      // Su voto va en camino, y no espera por esto: la sesión la abrió la otra pestaña, o no se abrió.
      anotar("sesion", `failed ${r.refused ?? "unknown"}`);
      if (r.refused === "bad_challenge") void sesionDe(r.address).then((dentro) => { if (dentro) setAccount(dentro.address); });
    }
    return r;
  }, [connector, noAccount, setMember, sesionDe]);

  const askToPay = useCallback(async () => {
    if (connector.practice || !rules?.pay_permit || !account) return;
    await forumApi("account/payment-permit", { method: "POST", body: { address: account } });
  }, [connector, rules, account]);

  const state = estadoDeCuenta(account, member);
  const address = account ?? member?.address ?? null;
  const votesFrom = deDondeLeer(rules, member, address);
  // De 18 en adelante y con cuenta de verdad. El servidor lo vuelve a revisar siempre.
  const social = encendido && member?.age === "adult" && !member.practice;
  // Con una wallet en la lista de prueba, el servidor lo dice de ella: sin sesión no hay a quién ofrecérsela.
  const practiceVotes = practica && Boolean(member) && !member?.practice && !connector.practice;
  const practiceAhead = practica && ready && !address && !connector.practice;
  const value = useMemo(
    () => ({
      account, address, state, busy, step: busy ? paso ?? "preparando" : null, prompt: busy ? prompt : null, error, rechazada, chain, connector, connect, otra, hayOtras, ofrecidas, anunciadas, elegirWallet, votesIn, voteIn, cancelConnect, dismissError, resync, disconnect, prepare,
      member, setMember, rules, available, setAvailable, ready, quickReport, assistant, draws, cleanCount, social, practiceVotes, practiceAhead, league, votesFrom, refresh, askToPay, noAccount,
      accountDeleted,
    }),
    [account, address, state, busy, paso, prompt, error, rechazada, chain, connector, connect, otra, hayOtras, ofrecidas, anunciadas, elegirWallet, votesIn, voteIn, cancelConnect, dismissError, resync, disconnect, prepare,
     member, rules, available, ready, quickReport, assistant, draws, cleanCount, social, practiceVotes, practiceAhead, league, votesFrom, refresh, askToPay, noAccount, accountDeleted],
  );
  return (
    <WalletContext.Provider value={value}>
      {children}
      {ventana && <VentanaDeWallets alElegir={(id) => eleccion.current?.(id)} />}
    </WalletContext.Provider>
  );
}

export function useWallet(): Wallet {
  const wallet = useContext(WalletContext);
  if (!wallet) throw new Error("useWallet se usa dentro de <WalletProvider>");
  return wallet;
}

/**
 * Para los botones que conectan o firman: al acercarse el puntero, el dedo o
 * el foco, la wallet empieza a descargar lo que necesita (la librería de
 * Xaman no viaja con la página) y se pide el reto. Así, al tocar, ya está lista.
 */
export function useAlAcercarse() {
  const { prepare } = useWallet();
  return useMemo(() => ({ onPointerEnter: prepare, onFocus: prepare, onTouchStart: prepare }), [prepare]);
}
