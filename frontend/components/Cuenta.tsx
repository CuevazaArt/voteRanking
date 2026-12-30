"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { confirmar } from "@/lib/confirmar";
import { alternarGusto, faltaLaEdad, idiomaDeLaCuenta, leerEdad } from "@/lib/cuenta";
import { anotar } from "@/lib/fases";
import { alPintar, elBotonDelMenu, enfocarElPrimero } from "@/lib/foco";
import type { Member } from "@/lib/forum";
import { forumApi, salirEnElRanking } from "@/lib/forumApi";
import { enOtroIdioma, GALLETA_DE_IDIOMA, IDIOMAS, VIDA_DE_LA_GALLETA } from "@/lib/i18n/idiomas";
import { TROVE } from "@/lib/rutas";
import { say } from "@/lib/sound";
import { walletLabel } from "@/lib/vote";
import { useVotoEnCurso } from "@/lib/votoEnCurso";
import AvatarConFoto from "./AvatarConFoto";
import Cofre from "./Cofre";
import { FotoDeCuenta } from "./Fotos";
import EsperaDeXaman from "./EsperaDeXaman";
import HojaDeConexion from "./HojaDeConexion";
import Interruptor from "./Interruptor";
import { cerrarMenu } from "./Menu";
import MiPerfil from "./MiPerfil";
import { precargarIdioma } from "./idiomas/precargar";
import { Enlace, useDecir, useIdioma, useTextos } from "./Idioma";
import { olvidarRetos } from "./useMisRetos";
import { useToqueGuardado } from "./useToqueGuardado";
import { olvidarToque } from "@/lib/toqueGuardado";
import { useAlAcercarse, useWallet } from "./WalletProvider";

// La cuenta del fan en la cabecera (docs/CUENTA.md): conectar, ver quién está
// dentro y en qué estado, y abrir la hoja de la cuenta con el apodo, la
// dirección completa y la salida. En el celular el botón vive en el menú, que se cierra:
// por eso las hojas y los avisos cuelgan del cuerpo de la página y no de él.

const nunca = () => () => {};
const useMontada = () => useSyncExternalStore(nunca, () => true, () => false);
const ANGOSTA = "(max-width: 719px)";
const alCambiarElAncho = (avisa: () => void) => {
  const m = window.matchMedia(ANGOSTA);
  m.addEventListener("change", avisa);
  return () => m.removeEventListener("change", avisa);
};
/** ¿La cuenta está dentro del menú? */
const useEnElMenu = () => useSyncExternalStore(alCambiarElAncho, () => window.matchMedia(ANGOSTA).matches, () => false);

export function AccountChip() {
  const { account, address, member, state, busy, error, connector, connect, dismissError, ready } = useWallet();
  const todos = useTextos();
  const t = todos.cuenta;
  const acercarse = useAlAcercarse();
  useIdiomaDeLaCuenta();
  const root = useRef<HTMLSpanElement>(null);
  const used = useRef(false); // la persona acaba de usar el botón: el foco se queda en él
  const [abierta, setAbierta] = useState(false);
  const [desdeAqui, setDesdeAqui] = useState(false); // la conexión empezó en la cabecera
  const montada = useMontada();
  const enElMenu = useEnElMenu();

  // Quien tocó "Connect wallet" antes de que cargara la página conecta ahora, si no resulta que ya había entrado.
  useToqueGuardado(root, ready && (Boolean(account) || !member), { vale: !address });

  // Al conectar o salir, el botón que tenía el foco desaparece: se pasa al que lo reemplaza.
  useEffect(() => {
    // Salir desde la hoja de la cuenta la quita sin cerrarla: si no se apunta, se abriría sola al volver a conectar.
    if (!address && abierta) { setAbierta(false); used.current = true; }
    if (!used.current) return;
    used.current = false;
    if (!document.querySelector("dialog[open]")) enfocarElPrimero(root.current?.querySelector("button"), elBotonDelMenu());
  }, [address]);

  // El menú abierto taparía el aviso de lo que falló al salir.
  useEffect(() => {
    if (!error || abierta) return;
    used.current = false;
    cerrarMenu();
  }, [error, abierta]);

  // Un aviso de lo que falló aquí no acompaña a la persona a la página siguiente.
  const ruta = usePathname();
  const vista = useRef(ruta);
  useEffect(() => {
    if (vista.current === ruta) return;
    vista.current = ruta;
    dismissError();
  }, [ruta, dismissError]);

  const nombre = member?.nickname ?? (address ? walletLabel(address) : "");
  const estado = state === "vencida" ? t.estado.vencida : connector.practice ? t.estado.practica : t.estado.dentro;

  const cerrada = () => {
    setAbierta(false);
    used.current = true;
    // El botón que la abrió se quedó en el menú cerrado: el foco vuelve al del menú.
    if (enElMenu) requestAnimationFrame(() => { if (document.activeElement === document.body) elBotonDelMenu()?.focus(); });
  };
  // Conectar desde la cabecera no tenía dónde decir qué falló.
  const avisos = (
    <>
      {busy && desdeAqui && <span className="account-error account-espera"><EsperaDeXaman /></span>}
      {error && !busy && !abierta && (
        <span className="account-error account-fallo">
          <span role="alert">{error}</span>
          <button type="button" className="account-quitar" onClick={() => {
            dismissError();
            setTimeout(() => enfocarElPrimero(root.current?.querySelector("button"), elBotonDelMenu()), 0);
          }}>
            <span aria-hidden="true">✕</span><span className="sr-only">{t.cerrar}</span>
          </button>
        </span>
      )}
    </>
  );

  return (
    <span ref={root} className="wallet-slot" data-toques>
      {!address ? (
        <button type="button" className="wallet-chip" data-toque disabled={busy} {...acercarse}
                onClick={() => { olvidarToque(); used.current = !enElMenu; cerrarMenu(); setDesdeAqui(true); void connect().finally(() => setDesdeAqui(false)); }}>
          {busy ? todos.wallet.conectando : connector.practice ? todos.wallet.practica : todos.wallet.conectar}
        </button>
      ) : (
        <button type="button" className="wallet-chip account-chip" aria-haspopup="dialog" data-estado={state}
                onClick={() => setAbierta(true)}>
          <AvatarConFoto address={address} foto={member?.photo?.url} size={32} />
          <span className="account-who">
            <span className="sr-only">{t.abrir}{todos.comun.punto}</span>
            <span className="account-name">{nombre}</span>
            <span className="account-state">
              <span className="account-dot" aria-hidden="true" />
              {busy ? todos.wallet.conectando : estado}
            </span>
          </span>
        </button>
      )}
      {/* En el celular, salir está a un toque del menú (decisión del 30 de diciembre de 2026). El foco
          pasa al botón de conectar, que ocupa su lugar. */}
      {address && enElMenu && <Salir alSalir={() => { used.current = true; }} />}
      {enElMenu ? montada && createPortal(avisos, document.body) : avisos}
      {montada && createPortal(
        <>
          {address && (
            <HojaDeCuenta abierta={abierta} address={address} nombre={nombre} estado={estado} puedeVotar={Boolean(account)} onClose={cerrada} />
          )}
          <HojaDeConexion />
          <PreguntaDeEdad />
        </>, document.body)}
    </span>
  );
}

/** "Sign out". Vive arriba en la hoja de la cuenta y, en el celular, también junto a la cuenta en el menú. */
function Salir({ alSalir, nota }: { alSalir?(): void; nota?: string }) {
  const { disconnect } = useWallet();
  const t = useTextos().cuenta;
  const [saliendo, setSaliendo] = useState(false);
  return (
    <button type="button" className="secondary account-salir" disabled={saliendo} aria-describedby={nota}
            onClick={() => { alSalir?.(); setSaliendo(true); void disconnect().finally(() => setSaliendo(false)); }}>
      {saliendo ? t.saliendo : t.salir}
    </button>
  );
}

/** Quien entra en un navegador donde nunca eligió idioma llega al de su cuenta. */
function useIdiomaDeLaCuenta() {
  const { member } = useWallet();
  const idioma = useIdioma();
  const ruta = usePathname() ?? "/";
  const router = useRouter();
  useEffect(() => {
    const elegidoAqui = document.cookie.split("; ").some((c) => c.startsWith(`${GALLETA_DE_IDIOMA}=`));
    const suyo = idiomaDeLaCuenta(member, idioma, elegidoAqui);
    if (!suyo) return;
    document.cookie = `${GALLETA_DE_IDIOMA}=${suyo}; path=/; max-age=${VIDA_DE_LA_GALLETA}; samesite=lax`;
    precargarIdioma(suyo);
    router.replace(enOtroIdioma(ruta, suyo) + window.location.search + window.location.hash, { scroll: false });
  }, [member, idioma, ruta, router]);
}

/** Abre o cierra un <dialog> según `abierta`. */
function useHoja(abierta: boolean): RefObject<HTMLDialogElement | null> {
  const hoja = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = hoja.current;
    if (!d) return;
    if (abierta && !d.open) d.showModal();
    if (!abierta && d.open) d.close();
  }, [abierta]);
  return hoja;
}

function HojaDeCuenta({ abierta, address, nombre, estado, puedeVotar, onClose }: {
  abierta: boolean; address: string; nombre: string; estado: string; puedeVotar: boolean; onClose(): void;
}) {
  const { member, social, rules, connector, state, busy, error, connect } = useWallet();
  const todos = useTextos();
  const t = todos.cuenta;
  const acercarse = useAlAcercarse();
  const hoja = useHoja(abierta);
  const id = useId();
  const [copiada, setCopiada] = useState<"" | "si" | "no">("");
  useEffect(() => { if (abierta) setCopiada(""); }, [abierta]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(address);
      setCopiada("si");
    } catch {
      setCopiada("no");
    }
  }

  return (
    <dialog ref={hoja} className="sheet account-sheet" aria-labelledby={`${id}-titulo`} onClose={onClose}
            onClick={(e) => { if (e.target === hoja.current) hoja.current?.close(); }}>
      {abierta && (
        <div className="sheet-body">
          <button type="button" className="sheet-close" onClick={() => hoja.current?.close()}>
            <span aria-hidden="true">✕</span><span className="sr-only">{t.cerrar}</span>
          </button>
          <div className="account-head">
            <AvatarConFoto address={address} foto={member?.photo?.url} size={88} />
            <div>
              <h2 id={`${id}-titulo`}>{nombre}</h2>
              <p className="account-state" data-estado={state}><span className="account-dot" aria-hidden="true" />{estado}</p>
              <Salir nota={`${id}-salir`} />
            </div>
          </div>
          <p id={`${id}-salir`} className="note">{t.salirNota}</p>
          {error && <p className="sheet-error" role="alert">{error}</p>}

          {!puedeVotar && (
            <div className="account-again">
              <p>{t.vencida}</p>
              <button type="button" onClick={() => void connect()} disabled={busy} {...acercarse}>
                {busy ? todos.wallet.conectando : t.estado.vencida}
              </button>
              <EsperaDeXaman />
            </div>
          )}

          {member && "nickname" in member && <Apodo member={member} />}
          {member && <FotoDeCuenta member={member} />}
          {member && !member.practice && rules?.max_tastes && (
            <section aria-labelledby={`${id}-gustos`}>
              <h3 id={`${id}-gustos`}>{t.gustos.titulo}</h3>
              <Gustos member={member} tope={rules.max_tastes} />
            </section>
          )}
          {member && !member.practice && rules?.max_tastes && <IdiomaGuardado member={member} />}
          {member && !member.practice && typeof member.votes_hidden === "boolean" && <VotosOcultos member={member} />}
          {member && !member.practice && rules?.fan_ranking && <EnElRankingDeFans member={member} />}
          {member && social && <MiPerfil member={member} />}

          <section aria-labelledby={`${id}-wallet`}>
            <h3 id={`${id}-wallet`}>{t.direccion.titulo}</h3>
            <p className="account-address"><code>{connector.practice ? walletLabel(address) : address}</code></p>
            {!connector.practice && (
              <p className="account-copy">
                <button type="button" className="secondary" onClick={() => void copiar()}>{t.direccion.copiar}</button>
                <span role="status">{copiada === "si" ? t.direccion.copiada : copiada === "no" ? t.direccion.sinCopiar : ""}</span>
              </p>
            )}
            <p className="note">{connector.practice ? todos.voto.hoja.conectar.practica : t.direccion.publica}</p>
          </section>

          <div className="sheet-actions">
            <Enlace href={TROVE} className="button-link" aria-label={todos.trove.abrir} onClick={() => hoja.current?.close()}>
              <Cofre size={22} />{todos.trove.nombre}
            </Enlace>
          </div>
          {member && !member.practice && rules?.max_tastes && <BorrarCuenta />}
        </div>
      )}
    </dialog>
  );
}

function Apodo({ member }: { member: Member }) {
  const { setMember } = useWallet();
  const t = useTextos().cuenta.apodo;
  const alBorrar = useTextos().confirmar.apodo;
  const decir = useDecir();
  const id = useId();
  const [texto, setTexto] = useState(member.nickname ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [nota, setNota] = useState("");
  const [problema, setProblema] = useState("");
  useEffect(() => { setTexto(member.nickname ?? ""); }, [member.nickname]);

  async function cambiar(method: "POST" | "DELETE") {
    setOcupado(true); setNota(""); setProblema("");
    try {
      const { member: nuevo } = await forumApi<{ member: Member }>("account/nickname", {
        method, body: method === "POST" ? { nickname: texto } : undefined,
      });
      setMember({ ...member, ...nuevo });
      setNota(method === "POST" ? t.guardado : t.borrado(nuevo.nickname ?? ""));
      say("chico");
    } catch (err) {
      setProblema(decir(err, t.fallo));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form className="account-nick" onSubmit={(e: FormEvent) => { e.preventDefault(); void cambiar("POST"); }}>
      <label htmlFor={`${id}-apodo`}>{t.campo}</label>
      <div className="account-row">
        <input id={`${id}-apodo`} type="text" value={texto} maxLength={24} autoComplete="off" spellCheck={false}
               aria-describedby={`${id}-reglas`} aria-invalid={problema ? true : undefined}
               onChange={(e) => { setTexto(e.target.value); setProblema(""); setNota(""); }} />
        <button type="submit" disabled={ocupado || !texto.trim() || texto.trim() === member.nickname}>{t.guardar}</button>
      </div>
      <p id={`${id}-reglas`} className="note">{t.reglas}</p>
      <p className="account-copy">
        {/* Borrar el apodo que eligió pregunta antes; pedir otro de los automáticos no borra nada suyo. */}
        <button type="button" className="link-button" disabled={ocupado} onClick={async () => {
          if (!member.nickname_custom || await confirmar({ accion: t.borrar, texto: alBorrar })) void cambiar("DELETE");
        }}>
          {member.nickname_custom ? t.borrar : t.otro}
        </button>
      </p>
      <p role="status" className="account-note">{nota}</p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </form>
  );
}

/** "Hidden on voteRanking": un interruptor para toda la cuenta (docs/VOTO_OCULTO.md). */
function VotosOcultos({ member }: { member: Member }) {
  const { setMember, social } = useWallet();
  const todos = useTextos();
  const t = todos.cuenta.oculto;
  return (
    <Interruptor
      titulo={t.titulo} prendido={Boolean(member.votes_hidden)} fallo={t.fallo}
      que={<>{t.que} {t.enXrpl}{member.fan_ranking && <> {todos.fans.cuenta.alOcultar}</>}
        {social && !member.votes_hidden && <> {todos.social.cuenta.alOcultar}</>}</>}
      guardar={async (hidden) => {
        const { member: nuevo } = await forumApi<{ member: Member }>("account/votes-hidden", { method: "POST", body: { hidden } });
        setMember({ ...member, ...nuevo });
        olvidarRetos(); // ocultarlos los borra
        return nuevo.votes_hidden ? t.prendido : t.apagado;
      }}
    />
  );
}

/** Salir o no en el ranking de fans (docs/RANKING_DE_FANS.md). Apagado de origen. */
function EnElRankingDeFans({ member }: { member: Member }) {
  const { setMember } = useWallet();
  const todos = useTextos();
  const t = todos.fans.cuenta;
  return (
    <Interruptor
      titulo={t.titulo} prendido={Boolean(member.fan_ranking)} fallo={todos.fans.mio.fallo}
      impedido={member.votes_hidden ? t.conOculto : undefined}
      que={<>{t.que}{member.votes_hidden && <> {t.conOculto}</>}</>}
      guardar={async (on) => {
        const nuevo = await salirEnElRanking(on);
        setMember({ ...member, ...nuevo });
        return nuevo.fan_ranking ? t.prendido : t.apagado;
      }}
    />
  );
}

/** Hasta tres temas del catálogo, privados. Cada toque se guarda; "borrar" los quita todos. */
function Gustos({ member, tope }: { member: Member; tope: number }) {
  const { setMember } = useWallet();
  const idioma = useIdioma();
  const t = useTextos().cuenta.gustos;
  const alBorrar = useTextos().confirmar.gustos;
  const decir = useDecir();
  const id = useId();
  const [temas, setTemas] = useState<{ slug: string; name: string }[] | null>(null);
  const [nota, setNota] = useState("");
  const [problema, setProblema] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const gustos = member.tastes ?? [];
  const lleno = gustos.length >= tope;

  useEffect(() => {
    let alive = true;
    forumApi<{ options: { slug: string; name: string }[] }>(`account/tastes?lang=${idioma}`)
      .then((r) => { if (alive) setTemas(r.options); })
      .catch((err) => { if (alive) setProblema(decir(err, t.fallo)); });
    return () => { alive = false; };
    // Solo cambia con el idioma: `decir` es otra función en cada pintada.
  }, [idioma]);

  async function guardar(nuevos: string[]) {
    if (ocupado) return;
    setOcupado(true); setNota(""); setProblema("");
    try {
      const { member: nuevo } = await forumApi<{ member: Member }>("account/tastes", { method: "POST", body: { tastes: nuevos } });
      setMember({ ...member, ...nuevo });
      setNota(nuevos.length ? t.van(nuevos.length, tope) : t.borrados);
      say("chico");
    } catch (err) {
      setProblema(decir(err, t.fallo));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="account-tastes">
      <p id={`${id}-que`} className="note">{t.que(tope)}</p>
      {temas && (
        <ul className="chips" aria-describedby={`${id}-que`}>
          {temas.map((o) => {
            const puesto = gustos.includes(o.slug);
            return (
              <li key={o.slug}>
                <button type="button" className="chip" aria-pressed={puesto} aria-disabled={(!puesto && lleno) || undefined}
                        onClick={() => {
                          if (!puesto && lleno) setNota(t.lleno(tope));
                          else void guardar(alternarGusto(gustos, o.slug, tope));
                        }}>
                  {puesto && <span aria-hidden="true">✓ </span>}{o.name}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <p role="status" className="account-note">{nota}</p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      {gustos.length > 0 && (
        <p className="account-copy">
          <button type="button" className="link-button" onClick={async () => {
            if (await confirmar({ accion: t.borrar, texto: alBorrar })) void guardar([]);
          }}>{t.borrar}</button>
        </p>
      )}
    </div>
  );
}

/** El idioma que recuerda la cuenta: sale del que ya usa el sitio, y se puede borrar. */
function IdiomaGuardado({ member }: { member: Member }) {
  const { setMember } = useWallet();
  const idioma = useIdioma();
  const t = useTextos().cuenta.idioma;
  const alBorrar = useTextos().confirmar.idioma;
  const decir = useDecir();
  const id = useId();
  const [problema, setProblema] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const guardado = IDIOMAS.find((i) => i.codigo === member.language);
  const actual = IDIOMAS.find((i) => i.codigo === idioma) ?? IDIOMAS[0];

  async function guardar(lang: string | null) {
    if (ocupado) return;
    setOcupado(true); setProblema("");
    try {
      const { member: nuevo } = await forumApi<{ member: Member }>("account/language", { method: "POST", body: { lang } });
      setMember({ ...member, ...nuevo });
    } catch (err) {
      setProblema(decir(err, t.fallo));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section aria-labelledby={`${id}-idioma`}>
      <h3 id={`${id}-idioma`}>{t.titulo}</h3>
      <p role="status">{guardado ? <strong lang={guardado.codigo}>{guardado.nombre}</strong> : t.sin}</p>
      <p className="note">{t.que}</p>
      <p className="account-copy">
        <button type="button" className="link-button" onClick={async () => {
          if (!guardado) void guardar(actual.codigo);
          else if (await confirmar({ accion: t.borrar, texto: alBorrar })) void guardar(null);
        }}>
          {guardado ? t.borrar : t.guardar(actual.nombre)}
        </button>
      </p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </section>
  );
}

/**
 * Borrar la cuenta: dice qué se va y qué se queda antes de hacerlo. Lo pregunta en la
 * misma hoja con que pregunta todo el sitio (lib/confirmar.ts); antes lo hacía en un
 * recuadro propio dentro de la hoja de la cuenta.
 */
function BorrarCuenta() {
  const { accountDeleted, connector, rules, social } = useWallet();
  const { cuenta: { borrar: t }, social: { cuenta: delPerfil } } = useTextos();
  const decir = useDecir();
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState("");

  async function borrar() {
    setProblema("");
    const si = await confirmar({
      titulo: t.titulo, accion: t.confirmar, quedarse: t.cancelar,
      texto: (
        <ul>
          <li>{t.seVa}</li>
          {rules?.images && <li>{t.imagenes}</li>}
          {social && <li>{delPerfil.alBorrar}</li>}
          <li>{t.votos}</li>
          <li>{t.mensajes}</li>
          <li>{t.edad}</li>
        </ul>
      ),
    });
    if (!si) return;
    setOcupado(true);
    try {
      // Un voto sin firmar no se queda vivo en Xaman: se cancela con la sesión todavía abierta.
      await connector.release?.();
      await forumApi("account", { method: "DELETE" });
      await accountDeleted();
    } catch (err) {
      setProblema(decir(err, t.fallo));
      setOcupado(false);
    }
  }

  return (
    <>
      <p className="account-copy">
        <button type="button" className="link-button" disabled={ocupado} onClick={() => void borrar()}>{t.boton}</button>
      </p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
    </>
  );
}

/**
 * La edad, una vez, al abrir la cuenta. La pregunta es neutral: no dice qué
 * respuesta deja pasar ni para qué se usa cada una. Se escribe un número y el
 * servidor guarda solo el rango (docs/CUENTA.md).
 */
function PreguntaDeEdad() {
  const { member, setMember, disconnect, noAccount, rules } = useWallet();
  const idioma = useIdioma();
  const { cuenta, voto } = useTextos();
  const t = cuenta.edad;
  // Si llegó desde la hoja del voto, se le dice que su elección sigue ahí.
  const { hojaAbierta } = useVotoEnCurso();
  const mientras = voto.hoja.recorrido.mientrasLaEdad;
  const decir = useDecir();
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState("");
  const [sinCuenta, setSinCuenta] = useState(false);
  // Recién abierta la cuenta se ofrecen los gustos, una sola vez y sin insistir.
  const [conGustos, setConGustos] = useState(false);
  const falta = faltaLaEdad(member);
  useEffect(() => { if (falta) { anotar("edad", "asked"); say("toca"); } }, [falta]);
  const eligiendo = conGustos && Boolean(member && rules?.max_tastes);
  const hoja = useHoja(falta || sinCuenta || eligiendo);
  const paso = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (eligiendo) paso.current?.focus(); }, [eligiendo]);
  useEffect(() => { if (falta) { setTexto(""); setProblema(""); } }, [falta]);

  async function contestar(e: FormEvent) {
    e.preventDefault();
    const edad = leerEdad(texto);
    if (!edad.ok || !member) {
      setProblema(t.numero);
      campo.current?.focus();
      return;
    }
    setOcupado(true); setProblema("");
    try {
      const { member: nuevo } = await forumApi<{ member: Member | null }>("account/age", { method: "POST", body: { years: edad.anos } });
      if (nuevo) {
        anotar("edad", "answered");
        setMember({ ...member, ...nuevo });
        if (rules?.max_tastes) {
          setConGustos(true);
          // El idioma sale del sitio: no se pregunta (y se borra desde la cuenta).
          const { member: conIdioma } = await forumApi<{ member: Member }>("account/language", { method: "POST", body: { lang: idioma } })
            .catch(() => ({ member: null }));
          if (conIdioma) setMember({ ...member, ...conIdioma });
        }
      } else {
        setSinCuenta(true);
        await noAccount();
      }
    } catch (err) {
      setProblema(decir(err, t.fallo));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <dialog ref={hoja} className="sheet age-sheet" aria-labelledby={`${id}-titulo`}
            // El botón de conectar ya no está: el foco pasa a la hoja que esperaba debajo, o al menú o la cuenta.
            onClose={() => alPintar(() => {
              if (document.activeElement !== document.body) return;
              enfocarElPrimero(document.querySelector<HTMLElement>("dialog[open] h2"), document.querySelector<HTMLElement>(".wallet-chip"), elBotonDelMenu());
            })}
            // Escape es "ahora no": sin contestar no queda una cuenta a medias.
            onCancel={(e) => {
              e.preventDefault();
              if (sinCuenta) setSinCuenta(false);
              else if (eligiendo) setConGustos(false);
              else if (!ocupado) void disconnect({ conservar: true });
            }}>
      {sinCuenta ? (
        <div className="sheet-body">
          <h2 id={`${id}-titulo`}>{t.sinCuenta.titulo}</h2>
          <p>{t.sinCuenta.texto}</p>
          <div className="sheet-actions">
            <button type="button" onClick={() => setSinCuenta(false)}>{t.sinCuenta.seguir}</button>
          </div>
        </div>
      ) : eligiendo && member ? (
        <div className="sheet-body">
          <h2 id={`${id}-titulo`} ref={paso} tabIndex={-1}>{cuenta.gustos.pregunta}</h2>
          <Gustos member={member} tope={rules!.max_tastes!} />
          <p className="note">{cuenta.gustos.idioma}</p>
          <div className="sheet-actions">
            <button type="button" className={member.tastes?.length ? undefined : "secondary"} onClick={() => setConGustos(false)}>
              {member.tastes?.length ? cuenta.gustos.listo : cuenta.gustos.saltar}
            </button>
          </div>
        </div>
      ) : falta && (
        <form className="sheet-body" onSubmit={(e) => void contestar(e)} noValidate>
          <h2 id={`${id}-titulo`}>{t.titulo}</h2>
          <p className="edad-mundo">{t.mundo}</p>
          <label htmlFor={`${id}-edad`}>{t.campo}</label>
          <input id={`${id}-edad`} ref={campo} className="age-field" type="text" inputMode="numeric" autoComplete="off"
                 maxLength={3} value={texto} aria-describedby={`${id}-nota${problema ? ` ${id}-problema` : ""}`}
                 aria-invalid={problema ? true : undefined}
                 onChange={(e) => { setTexto(e.target.value); setProblema(""); }} />
          <p id={`${id}-nota`} className="note">{t.nota}{hojaAbierta && ` ${mientras}`}</p>
          {problema && <p id={`${id}-problema`} className="sheet-error" role="alert">{problema}</p>}
          <div className="sheet-actions">
            <button type="submit" disabled={ocupado}>{t.seguir}</button>
            <button type="button" className="secondary" disabled={ocupado} onClick={() => void disconnect({ conservar: true })}>{t.ahoraNo}</button>
          </div>
        </form>
      )}
    </dialog>
  );
}
