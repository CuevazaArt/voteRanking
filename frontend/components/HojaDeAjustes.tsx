"use client";
import { useEffect, useId, useState } from "react";
import { pausarAnimaciones } from "@/lib/animaciones";
import { cerrarAjustes, guardarYSalir } from "@/lib/instalar";
import { useAnimacionesEnPausa } from "@/lib/motion";
import {
  cue, lowVolume, onSoundChange, setLowVolume, setUiSoundEnabled, SOUND_DEFAULTS, soundEnabled, switchSound, uiSoundEnabled,
} from "@/lib/sound";
import Hoja from "./Hoja";
import { useTextos } from "./Idioma";
import Interruptor from "./Interruptor";
import PonerElIcono from "./PonerElIcono";
import { ListaDeIdiomas } from "./SelectorDeIdioma";
import { useWallet } from "./WalletProvider";

// La hoja de Ajustes (docs/EN_EL_CELULAR.md). La abre el engranaje de la
// cabecera (components/Ajustes.tsx). Reúne lo que cada quien acomoda a su gusto
// en este aparato: voteRanking como ícono en el teléfono, que es lo nuevo, y lo
// que ya vivía en la cabecera, el sonido, las animaciones y el idioma. No
// guarda nada por su cuenta: cada ajuste sigue viviendo donde vivía, y los
// botones de la cabecera dicen lo mismo que estos interruptores. Por eso el
// botón «Guardar y salir» del pie no tiene nada pendiente que guardar: cierra la
// hoja y avisa al engranaje, que confirma que todo quedó guardado.
//
// Lo de la cuenta (apodo, foto, privacidad, wallet) no se repite aquí: se abre
// su hoja, la de siempre.

/** Toca el botón de la cuenta de la cabecera, que es quien abre su hoja (components/Cuenta.tsx). */
function abrirLaCuenta() {
  cerrarAjustes();
  // Un momento después: primero se quita esta hoja, para no abrir una encima de otra.
  setTimeout(() => document.querySelector<HTMLButtonElement>(".site-header .account-chip")?.click(), 60);
}

export default function HojaDeAjustes({ onClose }: { onClose(): void }) {
  const todos = useTextos();
  const t = todos.ajustes;
  const c = todos.cabecera;
  const id = useId();
  const { address } = useWallet();
  const [sonido, setSonido] = useState(SOUND_DEFAULTS.sound);
  const [toques, setToques] = useState(SOUND_DEFAULTS.ui);
  const [bajo, setBajo] = useState(false);
  const pausa = useAnimacionesEnPausa() === true;
  // Lo que sigue a la ruta (?vista=barras, #topics): se conserva al cambiar de idioma.
  const [cola, setCola] = useState("");

  useEffect(() => {
    const mira = () => { setSonido(soundEnabled()); setToques(uiSoundEnabled()); setBajo(lowVolume()); };
    mira();
    setCola(window.location.search + window.location.hash);
    return onSoundChange(mira);
  }, []);

  return (
    <Hoja titulo={t.titulo} onClose={onClose}>
      <div className="ajustes">
        <section className="ajustes-icono" aria-labelledby={`${id}-icono`}>
          <h3 id={`${id}-icono`}>
            {/* El ícono de la app, tal como queda en la pantalla de inicio. */}
            <img src="/icons/icon-192.png" alt="" width={36} height={36} />
            {t.icono.titulo}
          </h3>
          <PonerElIcono />
        </section>

        <section className="ajustes-ambiente" aria-label={c.ambiente}>
          <Interruptor
            titulo={c.sonido} que={t.sonido} prendido={sonido} fallo={todos.foro.errores.error} callado
            guardar={async (on) => { switchSound(on); return on ? c.sonidoEncendido : c.sonidoApagado; }}
          />
          <Interruptor
            titulo={t.volumen.titulo} que={t.volumen.que} prendido={sonido && bajo} fallo={todos.foro.errores.error}
            impedido={sonido ? undefined : t.toques.primero}
            guardar={async (on) => { setLowVolume(on); return ""; }}
          />
          {/* Vivía solo en la prueba de la fiesta de la portada, detrás de una puerta cerrada: ahí quedaba apagado sin que nadie supiera por qué. */}
          <Interruptor
            titulo={t.toques.titulo} que={t.toques.que} prendido={sonido && toques} fallo={todos.foro.errores.error}
            impedido={sonido ? undefined : t.toques.primero}
            guardar={async (on) => { setUiSoundEnabled(on); if (on) cue("switch"); return ""; }}
          />
          <Interruptor
            titulo={c.animaciones} que={t.animaciones} prendido={!pausa} fallo={todos.foro.errores.error}
            guardar={async (on) => { pausarAnimaciones(!on); return on ? c.animacionesEnMarcha : c.animacionesEnPausa; }}
          />
        </section>

        <section aria-labelledby={`${id}-idioma`}>
          <h3 id={`${id}-idioma`}>{todos.idioma.boton}</h3>
          <ListaDeIdiomas cola={cola} className="idioma-lista ajustes-idiomas" />
        </section>

        {address && (
          <section aria-labelledby={`${id}-cuenta`}>
            <h3 id={`${id}-cuenta`}>{t.cuenta.titulo}</h3>
            <p className="note">{t.cuenta.que}</p>
            <p><button type="button" className="secondary" onClick={abrirLaCuenta}>{t.cuenta.abrir}</button></p>
          </section>
        )}

        {/* Siempre a la vista, al pie de la hoja. No hay nada pendiente que guardar, porque cada
            ajuste se guarda al tocarlo: es la salida clara, y al salir se dice que quedó guardado. */}
        <div className="ajustes-pie">
          <button type="button" onClick={() => { cue("switch"); guardarYSalir(); }}>{t.guardar.boton}</button>
          <p className="note">{t.guardar.nota}</p>
        </div>
      </div>
    </Hoja>
  );
}
