"use client";
import { useEffect, useId, useRef, useState } from "react";
import { fetchConfig } from "@/lib/api";
import { celebrateConfirmed, celebrateSigned, haptic, olvidarFiesta, prepareParty } from "@/lib/celebrate";
import { anotar, apuntarAsunto, ESTADO_DE_ESPERA, ESTADOS, esperaDe, otroVoto, sinFondos, vigilarLector, type Estado } from "@/lib/fases";
import { avisarHoja, seguirVoto, sumarAlVoto, terminarVoto, useEnLinea, useVotoEnCurso, verVoto } from "@/lib/votoEnCurso";
import { ELECCION_SIN_WALLET, elegir, olvidarEleccion } from "@/lib/eleccion";
import { tocaLaEdad } from "@/lib/cuenta";
import { Cancelada, conTope } from "@/lib/espera";
import { displayName, duration, pretty } from "@/lib/explorer";
import { despertarGuia, empezarGuia, useGuia } from "@/lib/guiaDelVoto";
import { colorEn } from "@/lib/palette";
import { rivalidad, tablaConfirmada } from "@/lib/rivalidad";
import { placeShown } from "@/lib/places";
import { destino, type Sugerencia } from "@/lib/siguiente";
import { familiaDe, familiaDeLaFrase, type Familia } from "@/lib/lenguaje";
import { say } from "@/lib/sound";
import { ForumProblem } from "@/lib/forumApi";
import type { RankingRow } from "@/lib/types";
import {
  celebrationPower, formatXrp, paymentDrops, rejectionText, voteChoices, walletLabel,
  type VoteChoice, type VoteVerdict, type WalletStatus,
} from "@/lib/vote";
import { NO_ENTRO, type Resultado } from "@/lib/veredicto";
import { WalletProblem, type SignExtras, type SignPrompt, type SignResult } from "@/lib/wallets";
import { numerosDelPago } from "@/lib/wallets/limite";
import AbrirXaman from "./AbrirXaman";
import CintaTrasVotar from "./CintaTrasVotar";
import { EscenaDelFan, PremioDelFan, useMomento } from "./MomentoDelFan";
import CierreDeTemporada from "./CierreDeTemporada";
import EdadDeTemporada from "./EdadDeTemporada";
import EdadParaVotar from "./EdadParaVotar";
import CompartirYForo from "./CompartirYForo";
import EstadoDelVoto from "./EstadoDelVoto";
import EnlacesDeXaman from "./EnlacesDeXaman";
import EscenaDelVoto from "./EscenaDelVoto";
import EsperaDeXaman from "./EsperaDeXaman";
import { Enlace, useDecir, useIdioma, useTextos } from "./Idioma";
import LogoDeWallet from "./LogoDeWallet";
import { Invitacion } from "./PiezasDeCleanCount";
import PostuladoImagen from "./PostuladoImagen";
import { AnuncioDePractica, OfrecerPractica, PracticaGuardada } from "./Practica";
import Precarga from "./Precarga";
import PrimeraVez from "./PrimeraVez";
import { CopiarDetalles, EnlaceAlXrpDePrueba, EsperaDelVoto, EstadoDelRecorrido } from "./Recorrido";
import Rico from "./Rico";
import { FraseDeRivalidad } from "./Rivalidad";
import LoQueSigue from "./LoQueSigue";
import { seComento, useYaDefendio } from "./Voces";
import VotoEnLaCadena from "./VotoEnLaCadena";
import { usePedirVotados } from "./useVotados";
import { useAlAcercarse, useWallet } from "./WalletProvider";
import { medir, MedicionTrasElVoto } from "./Medicion";
import { conForma, type FormaDelQr } from "@/lib/qrDelVoto";
import { logoDeXaman } from "@/lib/wallets/logos";
import { rutaDelTema, rutaDelVoto, TROVE } from "@/lib/rutas";

export type ConfirmRequest = { candidate: string; move: boolean; amount: number; txid?: string;
  /** El último ledger en el que el pago puede entrar, si se sabe. */
  limite?: number;
  /** Pasó un minuto y sigue sin saberse: se avisa, y se sigue preguntando. */
  alTardar?: () => void;
  /** Hasta qué ledger va el lector en cada pregunta; nada si no contestó. */
  alLeer?: (leido?: number | null) => void };

/** Lo que se le dice sobre los botones: por qué volvió a ellos. */
/** `familia`: con qué suena una falla (lib/lenguaje.ts). */
type Aviso = { estado: Estado; texto: string; familia?: Familia; red?: string } | null;

type Props = {
  row: RankingRow | null; // null: la hoja está cerrada
  rows: RankingRow[];
  galaxy: string;
  topic: string;
  title: string;
  season: number;
  seasonEndsAt?: string | null;
  status: WalletStatus;
  statusKnown: boolean; // false: el lector no respondió y el costo puede no ser exacto
  /** false: todavía se está preguntando cómo va esta wallet aquí. */
  statusReady?: boolean;
  now: number;
  projectAccount: string;
  cooldownSeconds: number;
  /** A dónde invitar cuando el voto queda confirmado (lib/siguiente.ts). */
  siguientes?: Sugerencia[];
  /** Los colores del tema entero (lib/palette.ts). */
  colores?: Record<string, string>;
  /** Espera a que el voto firmado quede confirmado. null: el lector aún no lo ve. */
  confirm(req: ConfirmRequest): Promise<Resultado | null>;
  /** ¿El lector ya cuenta un voto que no estaba en `before`? Falta si no se conoce el estado de la wallet. */
  visto?(candidate: string, before: WalletStatus): Promise<string | null>;
  /** El pago del voto sin precio si ya está con ese candidato, según el lector. */
  contado?(candidate: string): Promise<string | null>;
  /** En qué terminó un pago que quedó en camino, si el lector ya lo sabe. */
  resuelto?: SignExtras["settled"];
  /** El candidato venía ya elegido en un enlace (lib/votoPreparado.ts): se dice, y no se da por suyo hasta que lo toque. */
  preparada?: boolean;
  /** Cierra la hoja y lleva a la lista de candidatos, para elegir a otro. */
  alVerTodos?(): void;
  /** Para votar por otro candidato sin salir: la hoja de la barra vuelve a la lista. */
  alCambiar?(): void;
  onClose(): void;
};

// "earlier": no se firmó nada nuevo; se espera a saber qué pasó con un voto anterior.
// "practiced": guardó un voto de práctica (docs/PRACTICA.md); no se pidió ni se firmó nada.
type Step = "choose" | "sign" | "earlier" | "signed" | "done" | "rejected" | "late" | "practiced";
const STAGES: { label: "elegir" | "firmar" | "confirmar"; steps: Step[] }[] = [
  { label: "elegir", steps: ["choose"] },
  { label: "firmar", steps: ["sign", "earlier"] },
  { label: "confirmar", steps: ["signed", "done", "rejected", "late"] },
];

// La hoja del voto: sube desde abajo en el celular. Lleva al fan por tres
// pasos (elegir, firmar, confirmar) y celebra en dos tiempos: un destello al
// firmar y la fiesta grande cuando la cadena confirma.
export default function VoteSheet({
  row, rows, galaxy, topic, title, season, seasonEndsAt, status, statusKnown, statusReady = true, now, projectAccount,
  cooldownSeconds, siguientes = [], colores, confirm, visto, contado, resuelto, preparada = false, alVerTodos, alCambiar, onClose,
}: Props) {
  const wallet = useWallet();
  const acercarse = useAlAcercarse();
  // Abrir la hoja ya dice que se va a votar: la wallet empieza a descargar lo suyo.
  useEffect(() => { wallet.connector.prepare?.(); }, [wallet.connector]);
  const todos = useTextos();
  const t = todos.voto.hoja;
  const p = todos.permanencia;
  const decir = useDecir();
  const idioma = useIdioma();
  const guia = useGuia();
  const cual = useId();
  const espera = duration(cooldownSeconds, todos.tiempo);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const votarAsi = useRef<HTMLButtonElement>(null);
  const run = useRef(0); // cada intento de voto; al cerrar la hoja, el intento deja de pintar
  const corte = useRef<AbortController | null>(null); // cancela la solicitud de firma abierta
  const [cancelando, setCancelando] = useState(false);
  const [step, setStep] = useState<Step>("choose");
  const [conMas, setConMas] = useState(false); // abrió "Más" con el voto confirmado
  const [prompt, setPrompt] = useState<SignPrompt | null>(null);
  const [verdict, setVerdict] = useState<VoteVerdict | null>(null);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [abierta, setAbierta] = useState(false); // la persona ya abrió la solicitud en Xaman
  const [volvio, setVolvio] = useState(false); // acaba de regresar de Xaman: se está preguntando qué pasó
  const { voto: enCurso } = useVotoEnCurso();
  const enLinea = useEnLinea();
  const [fiestaAcabo, setFiestaAcabo] = useState(false); // la cinta espera a que termine para empezar a moverse
  const [tx, setTx] = useState<string | undefined>(undefined); // el pago del voto, para verlo en la cadena
  const [recienElegido, setRecienElegido] = useState(false); // la elección sin wallet se celebra una sola vez
  const [conEdad, setConEdad] = useState(false); // va a votar y conectar con una sola firma: falta su edad
  const [sinSesion, setSinSesion] = useState(""); // el voto va en camino, pero con esa firma no se abrió la cuenta
  const [libre, setLibre] = useState(false); // el voto en curso es el que no tiene precio
  const [aceptada, setAceptada] = useState(false); // tocó un botón para votar por quien traía el enlace
  const esSuya = !preparada || aceptada;

  const candidate = row?.candidate ?? null;
  // Para la guía de después: a quien ya dijo por qué no se le vuelve a preguntar. Se lee al confirmarse el voto.
  const yaLoDijo = useRef<boolean | null>(null);
  yaLoDijo.current = useYaDefendio(candidate && wallet.available ? topic : null, candidate ?? "");
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    run.current += 1;
    if (candidate && !d.open) {
      setStep("choose"); setPrompt(null); setVerdict(null); setAviso(null); setTx(undefined); setFiestaAcabo(false);
      setRecienElegido(false); setConEdad(false); setSinSesion(""); setAceptada(false);
      // Con un voto firmado en camino, los detalles siguen siendo los de ese.
      if (!verVoto().voto || verVoto().voto?.final) otroVoto({ topic, candidate });
      anotar("elegir", "sheet open");
      d.showModal();
      medir("vote_open");
      prepareParty();
      retomar();
    }
    // Cerrar la hoja cancela la solicitud sin firmar: no queda una suelta en Xaman.
    if (!candidate) corte.current?.abort();
    if (!candidate && d.open) d.close();
    avisarHoja(cual, Boolean(candidate));
  }, [candidate]);
  // Si la persona se va a otra página, aquí ya nadie pinta: la barra sigue el voto firmado.
  useEffect(() => () => {
    run.current += 1;
    avisarHoja(cual, false);
  }, [cual]);

  // Al abrir, al cambiar de paso y al conectar la wallet, el foco va al título:
  // el lector de pantalla lo anuncia y el teclado no se queda en un botón que ya no existe.
  const connected = Boolean(wallet.account);
  useEffect(() => {
    if (candidate) heading.current?.focus();
  }, [step, candidate, connected]);
  // Al conectar desde aquí se dice que ya entró; el aviso que lo pedía sobra.
  const conectando = useRef(false);
  // "Sigue votando" no propone un tema donde ya votó: se sabe al confirmarse el voto, y si no se sabe, van todos.
  const pedirVotados = usePedirVotados();
  const [votados, setVotados] = useState<Set<string> | null>(null);
  const termino = step === "done" && Boolean(verdict);
  useEffect(() => {
    if (!termino) return;
    let vivo = true;
    void pedirVotados().then((v) => { if (vivo) setVotados(v); }, () => {});
    return () => { vivo = false; };
  }, [termino, pedirVotados]);
  const porVotar = votados ? siguientes.filter((s) => !votados.has(s.topic)) : siguientes;
  if (wallet.busy) conectando.current = true;
  // La espera que empezó en esta hoja termina con ella: cerrarla la dejaba sin verse y sin cómo cancelarla.
  const [desdeAqui, setDesdeAqui] = useState(false);
  const conectar = (como: () => Promise<string | null> = wallet.connect) => { setDesdeAqui(true); void como().finally(() => setDesdeAqui(false)); };
  // Con una wallet que firma en esta página no hay enlace, ni código, ni a dónde volver (docs/OTHER_WALLETS.md).
  const propia = wallet.otra;
  const esperando = step === "sign" || (desdeAqui && wallet.busy);
  useEffect(() => {
    if (!connected) return;
    setAviso(candidate && conectando.current && !practice ? { estado: "conectado", texto: t.recorrido.conectado } : null);
    conectando.current = false;
  }, [connected]);

  // Al regresar de Xaman se le está preguntando qué pasó (lib/wallets/solicitud.ts): se dice.
  const firmando = step === "sign" && prompt !== null;
  useEffect(() => {
    if (!firmando) return;
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const mira = () => {
      if (document.visibilityState === "hidden") return;
      anotar("firmar", "back on the page");
      setVolvio(true);
      clearTimeout(reloj);
      reloj = setTimeout(() => setVolvio(false), 3_000);
    };
    document.addEventListener("visibilitychange", mira);
    return () => { document.removeEventListener("visibilitychange", mira); clearTimeout(reloj); setVolvio(false); };
  }, [firmando]);

  const practice = wallet.connector.practice;
  const momento = useMomento({
    abierta: Boolean(candidate), activo: step === "done" && Boolean(verdict), fuerza: verdict ? celebrationPower(verdict) : 1,
    galaxy, topic, fiestaAcabo, practica: Boolean(practice),
  });
  const name = row ? displayName(row) : "";

  // La diversión primero (docs/BIENVENIDA.md): sin wallet, tocar Votar guarda
  // la elección en este navegador y la hoja dice que todavía no cuenta.
  const sinWallet = ELECCION_SIN_WALLET && !wallet.account && !wallet.address;
  useEffect(() => {
    if (!candidate || !sinWallet || !esSuya) return;
    if (elegir({ galaxy, topic, season, candidate, name, title, lang: idioma })) {
      setRecienElegido(true);
      say("toca"); // guardada, pero todavía no cuenta: falta su firma
      haptic([15]);
    }
    // El nombre y el título acompañan al candidato: se guarda al abrir la hoja o al saberse que no hay wallet.
  }, [candidate, sinWallet, esSuya, galaxy, topic, season]);
  const nameOf = (slug: string | null | undefined) => {
    const found = rows.find((r) => r.candidate === slug);
    return found ? displayName(found) : pretty(slug ?? "");
  };
  // Mover antes de tiempo no es una opción: cuándo se podrá lo dice el estado, arriba.
  const choices = row ? voteChoices(status, row.candidate, now).filter((c) => c.action !== "move" || c.available) : [];

  const temporada = choices.length > 0 && tocaLaEdad(wallet.member); // falta la pregunta de esta temporada
  const preguntaba = useRef(false);
  useEffect(() => {
    // Al contestar, la pregunta se va con el foco: pasa a lo que ya se puede hacer.
    if (preguntaba.current && !temporada) dialog.current?.querySelector<HTMLElement>(".choices button")?.focus();
    preguntaba.current = temporada;
  }, [temporada]);

  /** Un voto que quedó a medio firmar (la página se recargó) sigue donde iba. */
  function retomar(): boolean {
    const voto = wallet.account || wallet.votesIn ? wallet.connector.pendingVote?.(wallet.account) : null;
    if (!voto || voto.galaxy !== galaxy || voto.topic !== topic || voto.candidate !== candidate) return false;
    void cast(voto.move ? { action: "move", from: "", available: true, availableAt: 0, costDrops: 0 }
      : voto.amount > wallet.chain.minPayment ? { action: "paid", number: 2, costDrops: voto.amount, available: true, left: 1 }
        : { action: "free", costDrops: 0 }, true);
    return true;
  }

  /** Este voto no se firmó: había otro firmado antes y todavía no se sabe qué pasó
   * con él. Se dice así, sin dar el nuevo por enviado, y al saberse se puede votar. */
  async function esperarAlAnterior(
    antes: NonNullable<SignResult["before"]>, { limite, ...pago }: Omit<ConfirmRequest, "limite" | "alTardar"> & { limite: number | null }, live: () => boolean,
  ) {
    if (live()) setStep("earlier");
    anotar("pedir", "an earlier vote is still on its way");
    const outcome = await confirm({ ...pago, ...(limite === null ? {} : { limite }) });
    if (outcome) wallet.connector.voteSettled?.();
    if (!live()) return;
    setStep("choose");
    const deAqui = antes.target?.galaxy === galaxy && antes.target.topic === topic;
    setAviso(!outcome ? { estado: "tarda", texto: t.anterior.espera }
      : outcome === NO_ENTRO ? { estado: "no_entro", texto: t.anterior.noEntro }
        : { estado: "conectado", texto: outcome.accepted && deAqui ? t.yaEntro(nameOf(antes.target!.candidate)) : t.anterior.resuelto });
  }

  /** `anos`: la edad de quien vota y conecta con esta misma firma (docs/CUENTA.md, sección 2). */
  async function cast(choice: VoteChoice, retomado = false, anos: number | null = null) {
    if (!row) return;
    const id = ++run.current;
    const live = () => run.current === id;
    if (!practice && !projectAccount) {
      // Sin la cuenta en la página hay dos causas: el servidor no contestó al armarla, o de verdad no está puesta.
      const hay = await fetchConfig();
      if (live()) setAviso({ estado: "falla", texto: hay.demo || hay.data.project_account ? todos.foro.errores.no_server : t.errores.sinCuenta });
      return;
    }
    const entrando = !wallet.account && wallet.votesIn;
    const move = choice.action === "move";
    const amount = paymentDrops(choice, wallet.chain.minPayment);
    setConEdad(false); setSinSesion(""); setLibre(choice.action === "free");
    setStep("sign"); setPrompt(null); setAviso(null); setTx(undefined); setFiestaAcabo(false); setCancelando(false); setAbierta(false);
    let seguido = 0; // el número con que la barra sigue este voto, ya firmado
    let red: string | undefined; // lo que dijo la red puede llegar antes que ese número
    const terminar = (final: Parameters<typeof terminarVoto>[1]) => terminarVoto(seguido, final, live());
    anotar("pedir", retomado ? "resuming the request" : `asked for a ${choice.action} vote`);
    const { signal } = (corte.current = new AbortController());
    const antes = status;
    // Cuando el voto lleva QR (docs/QR_DEL_VOTO.md) el servidor dice con qué forma va: cada paso
    // que se mide la lleva en su detalle, para distinguir los votos con QR de los demás.
    let forma: FormaDelQr | null = null;
    const paso = (detalle: string) => conForma(detalle, forma);
    // Al retomar no hay un "antes" con qué comparar: la página pudo abrirse cuando el lector ya
    // contaba este voto. El voto sin precio se reconoce por dónde está; un Empujón, no.
    const mira = retomado ? (choice.action === "paid" ? undefined : contado && (() => contado(row.candidate)))
      : visto && (() => visto(row.candidate, antes));
    try {
      // El servidor confirma que esta cuenta puede pagar (docs/CUENTA.md).
      if (choice.action === "paid" && !retomado) {
        await conTope(wallet.askToPay(), 20_000, () => new WalletProblem("tarda"), signal);
      }
      const pedido = { chain: wallet.chain, projectAccount, galaxy, topic, candidate: row.candidate, amount, move };
      const alPedir = (p: SignPrompt) => {
        anotar("pedir", "request ready"); anotar("firmar", p.abrir ? "waiting for the tap that opens the wallet" : "waiting for the fan");
        if (p.qrDelVoto && !forma) { forma = p.qrDelVoto; medir("vote_open", `qr-${forma}`); }
        if (live()) setPrompt(p);
      };
      const extras: SignExtras = {
        opened: () => { anotar("firmar", "open in the wallet"); if (live()) setAbierta(true); },
        dispatched: (dijo, servidor) => { red = dijo; anotar("enviar", `network said ${dijo}${servidor ? ` (sent to ${servidor})` : ""}`); sumarAlVoto(seguido, { red }); },
        signal, resumeOnly: retomado, seen: mira, settled: resuelto,
        unanswered: (porque) => anotar("pedir", `the wallet service didn't answer: ${porque}`),
      };
      let result: SignResult;
      if (entrando) {
        const entro = await wallet.voteIn(pedido, anos, alPedir, extras);
        if (entro.noAccount) {
          // Con esa edad no se abre cuenta. No se pidió ninguna firma, y no se dice por qué.
          if (live()) { setStep("choose"); setAviso({ estado: "cancelado", texto: todos.cuenta.edad.sinCuenta.texto }); }
          return;
        }
        if (entro.refused && entro.refused !== "bad_challenge" && live()) setSinSesion(decir(new ForumProblem(entro.refused)));
        result = entro;
      } else result = await wallet.connector.signVote(pedido, alPedir, extras);
      if (result.nothing) {
        // La pestaña de antes ya lo terminó mientras Xaman abría esta: no se canceló nada.
        if (live()) setStep("choose");
        return;
      }
      if (!result.signed) {
        medir("vote_failed", paso("cancelled"));
        anotar("firmar", result.open ? "canceled here, still open in the wallet" : "canceled or expired");
        if (live()) {
          setStep("choose");
          setAviso(result.open ? { estado: "te_toca", texto: todos.wallet.errores.sigue_abierta }
            : result.expired ? { estado: "falla", texto: todos.wallet.errores.tarda_firma, familia: "fallo" }
              : { estado: "cancelado", texto: t.errores.cancelada });
        }
        return;
      }
      const { limite = null, secuencia, comision } = numerosDelPago(result.hex);
      if (result.before) return await esperarAlAnterior(result.before, { candidate: row.candidate, move, amount, txid: result.txid, limite }, live);
      // Primer tiempo: el voto quedó firmado.
      medir("vote_signed", paso(choice.action));
      anotar("firmar", "signed");
      anotar("entrar", "waiting for the network");
      apuntarAsunto({ candidate: row.candidate, txid: result.txid, limite, secuencia, comision });
      seguido = practice ? 0 : seguirVoto({ topic, candidate: row.candidate, nombre: name, href: base });
      if (red) sumarAlVoto(seguido, { red });
      const quieto = vigilarLector();
      if (live()) { setTx(result.txid); setStep("signed"); celebrateSigned(choice.action === "paid" ? choice.number : 1); }
      const outcome = await confirm({
        candidate: row.candidate, move, amount, txid: result.txid,
        ...(limite === null ? {} : { limite, alTardar: () => { anotar("entrar", "taking longer than a minute"); sumarAlVoto(seguido, { tarda: true }); } }),
        alLeer: (leido) => {
          if (leido != null) apuntarAsunto({ leido });
          const atrasado = quieto(leido);
          if (atrasado) anotar("contar", "the counter is not moving");
          if (Boolean(verVoto().voto?.camino.atrasado) !== atrasado) sumarAlVoto(seguido, { atrasado });
        },
      });
      if (outcome) wallet.connector.voteSettled?.();
      if (outcome === NO_ENTRO || !outcome?.accepted) olvidarFiesta();
      if (outcome === NO_ENTRO) {
        // La red no lo tomó a tiempo y ya no puede entrar: se puede votar otra vez.
        medir("vote_failed", paso("late"));
        anotar("entrar", "expired without entering");
        terminar("no_entro");
        if (live()) { setStep("choose"); setTx(undefined); setAviso({ estado: "no_entro", red, texto: sinFondos(red) ? t.recorrido.tira.sin_fondos(name) : t.errores.noEntro }); }
        return;
      }
      const reservado = outcome?.reason === "private"; // llegó, y sin su sesión no se dice si contó
      anotar("contar", !outcome ? "no answer in time" : reservado ? "only its owner can see it" : outcome.accepted ? "counted" : `not counted: ${outcome.reason ?? "unknown"}`);
      terminar(!outcome || reservado ? "sin_saber" : outcome.accepted ? "exito" : "no_conto");
      if (outcome && outcome.accepted) {
        olvidarEleccion(galaxy, topic); // el voto ya cuenta: la elección en espera se cumple
        // Qué hacer después, paso por paso (lib/guiaDelVoto.ts). Con la hoja abierta, espera a que acabe la fiesta.
        empezarGuia({ galaxy, topic, title, candidate: row.candidate, name, cercanos: siguientes }, { quieta: live(), sinComentar: !wallet.available || yaLoDijo.current === true });
      }
      if (!live()) return;
      if (!outcome) { medir("vote_failed", paso("late")); return setStep("late"); }
      setVerdict(outcome);
      if (reservado) return setStep("late");
      if (!outcome.accepted) { medir("vote_failed", paso("rejected")); return setStep("rejected"); }
      // Segundo tiempo: la cadena lo confirmó.
      setStep("done");
      anotar("celebrar", "shown");
      medir(choice.action === "paid" ? "vote_paid" : "vote_free", paso(choice.action));
      // Con la fiesta encima entra su avatar y sale lo que ganó (MomentoDelFan); al terminar, el Ribbon.
      void celebrateConfirmed(celebrationPower(outcome), momento.otroVoto()).then(() => { despertarGuia(topic); if (live()) setFiestaAcabo(true); });
    } catch (err) {
      medir("vote_failed", paso("error"));
      if (err instanceof WalletProblem && err.code === "reconectar") void wallet.resync();
      anotar("pedir", `failed ${err instanceof WalletProblem ? err.code : err instanceof Cancelada ? "canceled" : "error"}`);
      if (live()) {
        setStep("choose");
        setAviso(err instanceof Cancelada ? { estado: "cancelado", texto: t.errores.cancelada }
          : { estado: "falla", texto: decir(err, t.errores.firma), familia: familiaDe(err), red: (err as { red?: string }).red });
      }
    }
  }

  // Lo que se comparte: antes de votar, el tema con el nombre del candidato;
  // después de votar, la página "Voté por X" (docs/COMPARTIR.md).
  const base = rutaDelTema(topic);
  const votado = row ? rutaDelVoto(topic, row.candidate) : base;
  /** Ya tiene un voto suyo aquí: lo que comparte es ese voto, no una invitación a darlo. */
  const yaVoto = Boolean(row && status.by_candidate.some((v) => v.candidate === row.candidate));

  // Los detalles salen cuando algo no va como siempre: ahí es cuando sirven.
  const conDetalles = !practice && (step === "late" || step === "rejected"
    || (step === "signed" && Boolean(enCurso?.camino.tarda || enCurso?.camino.atrasado || enCurso?.camino.red === "terQUEUED" || sinFondos(enCurso?.camino.red)))
    || (aviso ? ESTADOS[aviso.estado].interrumpe : Boolean(wallet.error && !wallet.account)));

  const falloAlConectar: Estado | null = wallet.error && !wallet.account
    ? (wallet.error === todos.wallet.errores.cancelada ? "cancelado" : "falla") : null;
  /** El estado que se dibuja: el mismo que dicen los textos de abajo. */
  const escena = practice ? null : estadoDeLaHoja();
  function estadoDeLaHoja(): Estado | null {
    switch (step) {
      case "practiced": return null;
      case "sign": return prompt?.aqui ? "te_toca" : !prompt || volvio ? "cargando" : abierta ? "abierto" : "te_toca";
      case "signed": return ESTADO_DE_ESPERA[esperaDe(enCurso?.camino ?? {}, enLinea)];
      case "earlier": case "late": return "tarda";
      case "rejected": return "no_conto";
      case "done": return "exito";
    }
    if (wallet.busy) return wallet.step === "wallet" ? "te_toca" : "conectando";
    if (aviso) return aviso.estado;
    return wallet.account && !statusReady ? "cargando" : falloAlConectar;
  }

  const stage = STAGES.findIndex((s) => s.steps.includes(step));

  // La rivalidad del candidato: antes de votar, con la tabla como está; al
  // confirmarse, con los votos que trae el veredicto (la tabla nueva llega después). Si esa tabla
  // contradice el lugar del veredicto, de los demás no se dice nada hasta que llegue la nueva.
  const tabla = row && step === "done" && verdict ? tablaConfirmada(rows, row.candidate, verdict) : rows;
  const rival = row && tabla ? rivalidad(tabla, row.candidate) : null;
  // Al salir hacia otra página, la hoja se cierra: no debe seguir abierta sobre otro tema.
  const salir = () => dialog.current?.close();
  const queSigue = row && (
    <LoQueSigue topic={topic} candidate={row.candidate} nombre={name} destino={votado} texto={t.compartir(name)} alSalir={salir}
                alComentar={() => {
                  // Con el campo para su frase a la vista, ahí mismo; si no, en la hoja del Jury Room.
                  const campo = dialog.current?.querySelector<HTMLInputElement>(".frase input");
                  campo?.scrollIntoView({ block: "center" });
                  campo?.focus();
                  return Boolean(campo);
                }}
                mas={step === "done" && verdict && (
                  // Decisión del 28 de diciembre de 2026: con el voto confirmado quedan a la vista el ledger,
                  // compartir una vez y el siguiente tema. Lo demás está aquí, completo.
                  <>
                    <PremioDelFan parte="tocar" momento={momento} topic={topic} candidate={row.candidate} nombre={name}
                                  practica={Boolean(practice)} alSalir={salir}
                                  alComentar={() => seComento({ galaxy, topic, title, candidate: row.candidate, name, lang: idioma })} />
                    {/* Tras un Empujón no: la cinta habla de lugares, y no se movió ninguno. */}
                    {verdict.kind !== "paid" && tabla && (
                      <CintaTrasVotar
                        rows={tabla} votado={row.candidate}
                        mios={status.by_candidate.map((v) => v.candidate)} empieza={fiestaAcabo && conMas} colores={colores}
                        destino={`${base}#my-ribbon`} alSalir={salir}
                      />
                    )}
                    <section className="sheet-next" aria-labelledby="sigue-votando">
                      <h3 id="sigue-votando">{p.siguiente.titulo}</h3>
                      {porVotar.length > 0 && <Precarga href={destino(porVotar[0])} />}
                      {porVotar.length > 0 && (
                        <ul className="next-list">
                          {porVotar.map((s) => (
                            <li key={`${s.galaxy}/${s.topic}`}>
                              <Enlace href={destino(s)} className="next-card" onClick={salir}>
                                <span className="next-title">{s.title}</span>
                                <span className="next-why">
                                  {s.motivo === "tendencia" ? p.siguiente.motivos.tendencia(s.recientes ?? 0) : p.siguiente.motivos[s.motivo]}
                                </span>
                              </Enlace>
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="next-more">
                        <Enlace href={TROVE} onClick={salir}>{p.siguiente.misVotos}</Enlace>
                        <button type="button" className="link-button" onClick={() => { setStep("choose"); setVerdict(null); }}>{t.acciones.otraVez}</button>
                      </p>
                    </section>
                  </>
                )}
                alAbrirMas={setConMas} />
  );

  return (
    <dialog
      ref={dialog}
      className={step === "done" ? "sheet sheet-done" : "sheet"}
      aria-labelledby="voto-titulo"
      aria-describedby={preparada && step === "choose" ? "voto-preparado" : undefined}
      // La hoja de compartir se abre encima de esta y React sube su cierre hasta aquí: no es el de esta hoja.
      onClose={(e) => {
        if (e.target !== dialog.current) return;
        if (desdeAqui && wallet.busy) wallet.cancelConnect();
        corte.current?.abort(); // la solicitud sin firmar se cancela, aunque esta hoja se quite de la página al cerrarla
        onClose();
      }}
      // A medio firmar, ni Escape ni un toque en el fondo cierran: cancelarían la solicitud que se está
      // aprobando en el teléfono. Quedan la ✕ y "Cancelar esta solicitud", que dicen lo que hacen.
      onCancel={(e) => { if (e.target === dialog.current && esperando) e.preventDefault(); }}
      onClick={(e) => { if (e.target === dialog.current && !esperando) dialog.current?.close(); }}
    >
      {row && (
        <div className="sheet-body">
          <button type="button" className="sheet-close" onClick={() => dialog.current?.close()}>
            <span aria-hidden="true">✕</span><span className="sr-only">{t.cerrar}</span>
          </button>
          {/* Dos grupos: lo que pasó con el voto y lo que sigue. En pantallas anchas, con el voto
              confirmado, se ponen lado a lado para que "Sigue votando" se vea sin desplazarse;
              en el resto no pintan caja y la hoja queda en una sola columna. */}
          <div className="sheet-main">
          {step !== "practiced" && <ol className="steps" aria-label={t.pasos.etiqueta}>
            {STAGES.map((s, i) => (
              <li key={s.label} aria-current={i === stage ? "step" : undefined} data-done={i < stage || step === "done"}>
                {(i < stage || step === "done") && <><span aria-hidden="true">✓ </span><span className="sr-only">{t.pasos.listo}</span></>}
                {t.pasos[s.label]}
              </li>
            ))}
          </ol>}
          {step === "done" && verdict
            ? <EscenaDelFan momento={momento} slug={row.candidate} nombre={name} color={colorEn(colores, row.candidate)} />
            : <span className="sheet-img"><PostuladoImagen slug={row.candidate} size={96} /></span>}
          <h2 id="voto-titulo" ref={heading} tabIndex={-1}>
            {step === "done" ? (verdict?.kind === "paid" ? t.titulo.empujon : t.titulo.confirmado) : step === "rejected" ? t.titulo.rechazado : step === "practiced" ? todos.practica.titulo : t.titulo.votarPor(name)}
          </h2>
          <p className="sheet-ranking">{title}</p>
          {preparada && step === "choose" && (
            <div className="voto-preparado">
              <p id="voto-preparado"><Rico frase={t.preparado.aviso} con={{ nombre: <strong>{name}</strong> }} /></p>
              <button type="button" className="link-button" onClick={() => { salir(); alVerTodos?.(); }}>{t.preparado.todos}</button>
            </div>
          )}
          {step === "choose" && <CierreDeTemporada endsAt={seasonEndsAt} season={season} espera={statusKnown && statusReady && !status.free_vote && !status.hidden} />}
          {/* La invitación de Clean Count, donde de verdad se ve: al votar. */}
          {step === "choose" && <Invitacion breve />}
          {/* Lo primero que se lee, antes de cualquier botón: cómo va su voto en este tema. */}
          {step === "choose" && wallet.account && !status.hidden && statusReady && (practice || statusKnown) && (
            <EstadoDelVoto status={status} topic={topic} candidate={row.candidate} nombre={name}
                           nombreDe={nameOf} now={now} color={colorEn(colores, status.free_vote?.candidate ?? row.candidate)} alSalir={salir} />
          )}
          {step === "choose" && rival && (
            <p className="sheet-rival"><FraseDeRivalidad de={rival} nombre={name} nombreDe={nameOf} t={p.rivalidad} /></p>
          )}

          {/* Uno solo para toda la hoja: así la papeleta viaja de un estado al otro. */}
          {escena && <EscenaDelVoto estado={escena} conFiesta wallet={propia?.label} causa={aviso ? aviso.familia : familiaDeLaFrase(wallet.error)} />}
          {/* A cuál ir a firmar, con su logo: así se reconoce su ventana. Fuera de la región viva, que solo dice el estado. */}
          {step === "sign" && !practice && prompt && (
            <p className="quien-firma"><LogoDeWallet de={propia ? propia.logo : logoDeXaman} tam={36} /><strong lang="en">{propia?.label ?? "Xaman"}</strong></p>
          )}
          <div role="status" aria-live="polite" className="sheet-status">
            {step === "sign" && (practice ? (
              <p>{t.firma.practica}</p>
            ) : !prompt ? (
              <EstadoDelRecorrido estado="cargando" texto={propia?.t.voto.preparando ?? t.recorrido.preparando} />
            ) : prompt.aqui && propia ? (
              <EstadoDelRecorrido estado="te_toca" texto={prompt.abrir ? propia.t.voto.listo : propia.t.voto.teToca(propia.label)}>
                <p>{propia.avisaDeRed ? propia.t.voto.avisoDeRed(propia.label, formatXrp(prompt.monto ?? 0))
                  : (prompt.abrir ? propia.t.voto.abre : propia.donde === "usb" ? propia.t.voto.enElAparato : propia.t.voto.que)(propia.label)}</p>
                {/* Si ya firmó o si falta algo allá, lo dice esta página: la ventana de la wallet no siempre. */}
                {!prompt.abrir && <p>{(propia.seQueda ? propia.t.voto.seQueda : propia.t.voto.sigueSola)(propia.label)}</p>}
                {propia.donde === "extension" && <p className="note">{propia.t.conectar.noSale(propia.label)}</p>}
              </EstadoDelRecorrido>
            ) : volvio ? <EstadoDelRecorrido estado="cargando" texto={t.recorrido.volviste} />
              : abierta ? <EstadoDelRecorrido estado="abierto" texto={t.recorrido.abierto} />
                : (
                  <EstadoDelRecorrido estado="te_toca" texto={t.recorrido.teToca}>
                    <p>{prompt.pushed ? t.firma.enviada : t.firma.abre}</p>
                  </EstadoDelRecorrido>
                ))}
            {step === "earlier" && (
              <EstadoDelRecorrido estado="tarda" texto={t.anterior.buscando}>
                <p>{t.anterior.espera}</p>
              </EstadoDelRecorrido>
            )}
            {step === "signed" && (
              practice ? (
                <>
                  <p className="signed-line">{t.firmado.linea}</p>
                  <p className="waiting">{t.firmado.practica}</p>
                </>
              ) : <EsperaDelVoto camino={enCurso?.camino ?? {}} />
            )}
            {step === "done" && verdict && (
              <>
                <p className="stamp" aria-hidden="true">{verdict.kind === "paid" ? t.hecho.selloEmpujon : t.hecho.sello}</p>
                <p>
                  {verdict.moved
                    ? t.hecho.movido(nameOf(verdict.moved_from), name)
                    : verdict.kind === "paid" ? t.hecho.pagado(name) : t.hecho.gratis(name, espera)}
                </p>
                {/* Un Empujón no mueve lugares: se dice cuántos lleva, sin lugar ni ventaja. */}
                {verdict.kind === "paid" && verdict.candidate_boosts != null && (
                  <p className="standing">
                    <Rico
                      frase={t.hecho.empujones(verdict.candidate_boosts)}
                      con={{ nombre: name, empujones: <strong>{todos.comun.numero(verdict.candidate_boosts)}</strong> }}
                    />
                  </p>
                )}
                {verdict.kind !== "paid" && placeShown(verdict) != null && verdict.candidate_votes != null && (
                  <p className="standing">
                    <Rico
                      frase={t.hecho.posicion(verdict.candidate_votes)}
                      con={{
                        nombre: name,
                        lugar: <strong>{placeShown(verdict)}</strong>,
                        votos: <strong>{todos.comun.numero(verdict.candidate_votes)}</strong>,
                      }}
                    />
                  </p>
                )}
                {/* Con los demás en cero, "1 voto de ventaja" repetiría la línea de arriba. */}
                {verdict.kind !== "paid" && rival && !(rival.tipo === "lider" && rival.ventaja === verdict.candidate_votes) && (
                  <p className="sheet-rival">
                    <FraseDeRivalidad de={rival} nombre={name} nombreDe={nameOf} t={p.rivalidad} />
                  </p>
                )}
                {practice && <p className="note">{t.hecho.practica}</p>}
                {/* En Xaman se elige con qué cuenta firmar: si no fue la que está conectada aquí, se dice de quién es el voto. */}
                {!practice && wallet.address && verdict.wallet && verdict.wallet !== wallet.address && (
                  <p className="sheet-error otra-cuenta"><Rico frase={t.hecho.otraCuenta} con={{ cuenta: <strong>{walletLabel(verdict.wallet)}</strong> }} /></p>
                )}
              </>
            )}
            {/* El voto sin precio solo queda corto si esa wallet ya lo había usado aquí. */}
            {step === "rejected" && <EstadoDelRecorrido estado="no_conto" texto={libre && verdict?.reason === "underpaid" ? t.unaFirma.yaUsado : rejectionText(verdict?.reason, todos.voto.rechazos)} />}
            {step === "late" && (
              <EstadoDelRecorrido estado="tarda" texto={verdict?.reason === "private" ? todos.voto.rechazos.private : t.tarde} />
            )}
            {aviso && !ESTADOS[aviso.estado].interrumpe && <EstadoDelRecorrido estado={aviso.estado} texto={aviso.texto} />}
            {sinSesion && !wallet.account && <p className="note">{sinSesion}</p>}
          </div>
          {/* El enlace, el código y el botón van fuera de la región viva, como en EsperaDeXaman:
              dentro, el lector de pantalla los repetía cada vez que cambiaba el estado. */}
          {step === "sign" && !practice && (
            <div className="sheet-status sheet-firma">
              {prompt && !prompt.aqui && (
                <>
                  <AbrirXaman link={prompt.link} texto={t.firma.abrir} vista={abierta} solo={prompt.solo}
                              alTocar={() => anotar("firmar", "tapped the button that opens the wallet")} />
                  <p className="note firma-vuelta">{t.firma.vuelta}</p>
                  {prompt.qr && (
                    <figure className="qr">
                      <img src={prompt.qr} width={220} height={220} alt={t.firma.qrAlt} />
                      <figcaption>{t.firma.qrPie}</figcaption>
                    </figure>
                  )}
                </>
              )}
              {prompt?.abrir && propia && <button type="button" onClick={prompt.abrir}>{propia.t.conectar.abrir(propia.label)}</button>}
              <button type="button" className="secondary" disabled={cancelando}
                      onClick={() => { setCancelando(true); corte.current?.abort(); }}>
                {cancelando ? todos.wallet.cancelando : propia?.t.voto.cancelar ?? t.firma.cancelar}
              </button>
            </div>
          )}
          {/* Lo que salió mal se dice en el momento, fuera de la región que espera su turno. */}
          <div role="alert" className="sheet-status">
            {aviso && ESTADOS[aviso.estado].interrumpe && <EstadoDelRecorrido estado={aviso.estado} texto={aviso.texto} />}
            {falloAlConectar && <EstadoDelRecorrido estado={falloAlConectar} texto={wallet.error} />}
          </div>
          {!practice && <EnlaceAlXrpDePrueba red={step === "signed" ? enCurso?.camino.red : aviso?.red} />}
          {conDetalles && <CopiarDetalles />}

          {step === "done" && verdict && (
            <PremioDelFan parte="ganado" momento={momento} topic={topic} candidate={row.candidate} nombre={name}
                          practica={Boolean(practice)} alSalir={salir} />
          )}

          {(step === "done" || step === "rejected" || step === "late") && (
            <VotoEnLaCadena cadena={wallet.chain.id} tx={tx} />
          )}

          {step === "choose" && !wallet.account && (
            <div className="choices">
              {sinWallet && esSuya && (
                <div className={recienElegido ? "eleccion eleccion-nueva" : "eleccion"}>
                  <p className="eleccion-sello"><span aria-hidden="true">♥ </span>{t.conectar.elegido(name)}</p>
                  <p className="eleccion-aviso">{wallet.votesIn ? t.unaFirma.sinContar : t.conectar.sinContar}</p>
                </div>
              )}
              {conEdad ? (
                <EdadParaVotar alVolver={() => { setConEdad(false); setTimeout(() => votarAsi.current?.focus(), 0); }}
                               alContestar={(anos) => void cast({ action: "free", costDrops: 0 }, false, anos)} />
              ) : (
                <>
                  <p>{t.conectar.gratis}{!wallet.votesIn && ` ${practice ? t.conectar.practica : t.conectar.xaman}`}</p>
                  {wallet.votesIn ? (
                    <PrimeraVez votarAsi={votarAsi} alConectar={() => { setAceptada(true); conectar(); }}
                                alElegirOtra={() => { setAceptada(true); conectar(wallet.elegirWallet); }}
                                // La solicitud que ya contestó su edad sigue donde iba.
                                alVotar={() => { setAceptada(true); setAviso(null); if (!retomar()) setConEdad(true); }} />
                  ) : (
                    <button type="button" onClick={() => { setAceptada(true); conectar(); }} disabled={wallet.busy} {...acercarse}>
                      {wallet.busy ? t.conectar.conectando : practice ? t.conectar.usarPractica : t.conectar.conectarXaman}
                    </button>
                  )}
                  <EsperaDeXaman sinDibujo />
                  <AnuncioDePractica conectar={() => { setAceptada(true); conectar(); }} />
                </>
              )}
              {sinWallet && esSuya && <p className="note">{t.conectar.guardado}</p>}
              <p className="note"><Enlace href="/guide/wallet">{t.conectar.guia}</Enlace></p>
              <EnlacesDeXaman />
            </div>
          )}

          {/* Con el voto oculto, el sitio no sabe qué ofrecerle a quien no abrió su
              sesión: ofrecer "gratis" a ciegas mandaría un pago que no cuenta. */}
          {step === "choose" && wallet.account && status.hidden && (
            <div className="choices">
              <p>{todos.cuenta.oculto.entra}</p>
              <button type="button" onClick={() => conectar()} disabled={wallet.busy} {...acercarse}>
                {wallet.busy ? t.conectar.conectando : todos.cuenta.estado.vencida}
              </button>
              <EsperaDeXaman sinDibujo />
              {wallet.error && <p className="sheet-error" role="alert">{wallet.error}</p>}
            </div>
          )}

          {/* Sin saber si ya usó su voto no se ofrece nada: podría pagar creyendo que es el primero. */}
          {step === "choose" && wallet.account && !statusReady && <p className="waiting" role="status">{t.estado.cargando}</p>}

          {step === "choose" && wallet.account && !status.hidden && statusReady && temporada && (
            <EdadDeTemporada alCerrar={() => dialog.current?.close()}
                             sinCuenta={() => setAviso({ estado: "cancelado", texto: todos.cuenta.edad.sinCuenta.texto })} />
          )}

          {step === "choose" && wallet.account && !status.hidden && statusReady && !temporada && (
            <ul className="choices">
              {!practice && !statusKnown && (
                <li className="note">{t.opciones.sinLector}</li>
              )}
              {choices.map((choice) => (
                <li key={choice.action}>
                  {choice.action === "free" && (
                    <>
                      <button type="button" onClick={() => void cast(choice)}>{t.opciones.gratis(name)}</button>
                      <p className="note">{t.opciones.gratisNota(espera)}</p>
                    </>
                  )}
                  {choice.action === "move" && (
                    <button type="button" onClick={() => void cast(choice)}>{t.opciones.mover}</button>
                  )}
                  {choice.action === "paid" && (wallet.member?.age === "teen" ? (
                    <p className="note">{todos.cuenta.edad.sinPagos}</p>
                  ) : choice.available ? (
                    <>
                      {/* El Empujón nunca es el botón principal: primero, que se entienda que es otro voto y se paga. */}
                      <p className="extra-vote">{t.estado.extra}</p>
                      <button type="button" className="secondary" onClick={() => void cast(choice)}>
                        {t.opciones.pagado(formatXrp(choice.costDrops))}
                      </button>
                      <p className="note">
                        {t.opciones.pagadoNota(choice.number - 1, status.max_paid_votes, name)}
                      </p>
                      {!practice && <p className="note">{t.opciones.pagadoSinContar}</p>}
                    </>
                  ) : (
                    <p className="note">{t.opciones.pagadoTope(status.max_paid_votes)}</p>
                  ))}
                </li>
              ))}
            </ul>
          )}

          {/* Practicar va después de las opciones de verdad, y solo con su cuenta abierta. */}
          {step === "choose" && <OfrecerPractica topic={topic} candidate={row.candidate} nombre={name} nombreDe={nameOf} alGuardar={() => { setAviso(null); setStep("practiced"); }} />}
          {step === "practiced" && <PracticaGuardada topic={topic} nombre={name} alVotar={() => setStep("choose")} />}
          </div>
          <div className="sheet-side">
          {step === "done" && queSigue}
          {/* Se pregunta una sola vez, y a la vista: detrás de "Más" casi nadie la vería (docs/MEDICION.md). */}
          {step === "done" && verdict && !practice && <MedicionTrasElVoto />}
          {step === "choose" && alCambiar && (
            <button type="button" className="secondary sheet-otro" onClick={alCambiar}>{todos.acceso.elegir.cambiar}</button>
          )}
          {/* Si acaba de votar aquí y volvió a abrir la hoja, lo que sigue continúa donde iba. */}
          {step === "choose" && (guia?.voto.topic === topic && guia.voto.candidate === candidate ? queSigue : (
            <CompartirYForo topic={topic} destino={yaVoto ? votado : base} sobre={name}
                            texto={yaVoto ? t.compartir(name) : todos.compartir.textoCandidato(name, title)} alSalir={salir} />
          ))}

          {(step === "rejected" || step === "late") && (
            <div className="sheet-actions">
              <button type="button" className="secondary" onClick={() => { setStep("choose"); setVerdict(null); }}>
                {t.acciones.volver}
              </button>
              <button type="button" className="secondary" onClick={() => dialog.current?.close()}>{t.cerrar}</button>
            </div>
          )}
          {step === "signed" && !practice && <p className="note">{t.recorrido.puedesCerrar}</p>}
          {/* Las dos esperas también se cierran con un botón, no solo con la ✕: lo firmado sigue su camino. */}
          {(step === "signed" || step === "earlier") && (
            <div className="sheet-actions">
              <button type="button" className="secondary" onClick={() => dialog.current?.close()}>{t.cerrar}</button>
            </div>
          )}
          </div>
        </div>
      )}
    </dialog>
  );
}
