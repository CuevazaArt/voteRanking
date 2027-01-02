"use client";
import { ANUNCIO } from "@/lib/i18n/wallets/anuncio";
import type { Anunciadas } from "@/lib/wallets/cualWallet";
import { logoDeXaman } from "@/lib/wallets/logos";
import { FICHAS } from "@/lib/wallets/otras/fichas";
import { logoDe } from "@/lib/wallets/otras/logos";
import EnlaceAfuera from "./EnlaceAfuera";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import LogoDeWallet from "./LogoDeWallet";
import Rico from "./Rico";
import { useAlAcercarse, useWallet } from "./WalletProvider";
import "./anuncioDeWallets.css";

// Con qué wallets se puede votar, dicho en tres lugares con las mismas palabras: la portada, la guía y
// la tira del pie. Dice dónde sirve cada una, porque las extensiones son de computadora, y cuál está en
// mantenimiento. Los logos salen de donde su marca lo permite (docs/INDICATIVOS.md); la que no, va con su nombre.
export default function AnuncioDeWallets({ donde, cuales }: { donde: "portada" | "guia" | "pie"; cuales: Anunciadas }) {
  const { address, busy, connect } = useWallet();
  const t = ANUNCIO[useIdioma()];
  const sitio = useTextos();
  const acercarse = useAlAcercarse();
  const abiertas = FICHAS.filter((f) => cuales.open.includes(f.id));
  const enPausa = FICHAS.filter((f) => cuales.paused.includes(f.id) && !cuales.open.includes(f.id));

  if (donde === "pie") {
    return [...abiertas, ...enPausa].map((f) => {
      const pausa = enPausa.includes(f);
      return (
        <li key={f.id}>
          <EnlaceAfuera sinFlecha className="indicativo" data-estado={pausa ? "pausa" : "activo"} href={f.sitio}>
            <LogoDeWallet de={LOGO[f.id]} tam={28}><span className="indicativo-punto" aria-hidden="true" /></LogoDeWallet>
            <span className="indicativo-texto">
              <span><Rico frase={pausa ? "{nombre}" : t.pie.frase} con={{ nombre: <strong lang="en">{f.nombre}</strong> }} /><span className="sr-only">. </span></span>
              <span className="indicativo-estado">{pausa ? t.mantenimiento : t.pie.computadora}</span>
            </span>
          </EnlaceAfuera>
        </li>
      );
    });
  }

  const una = (id: string, nombre: string, de: (() => string | undefined) | undefined, nota: string, pausa = false) => (
    <li key={id} className="anuncio-wallet" data-pausa={pausa || undefined}>
      <LogoDeWallet de={de} tam={36} />
      <span><strong lang="en">{nombre}</strong><span className="sr-only">. </span><span className="anuncio-nota">{nota}</span></span>
    </li>
  );
  const lista = (
    <ul className="anuncio-lista">
      {donde === "portada" && una("xaman", "Xaman", logoDeXaman, t.portada.donde.ambas)}
      {abiertas.map((f) => una(f.id, f.nombre, LOGO[f.id], t.portada.donde.computadora))}
      {enPausa.map((f) => una(f.id, f.nombre, LOGO[f.id], t.mantenimiento, true))}
    </ul>
  );

  if (donde === "guia") {
    return (
      <div className="anuncio-de-wallets" data-donde="guia">
        <h3>{t.guia.titulo}</h3>
        <p><Rico frase={t.guia.texto} con={{ b: (texto) => <strong>{texto}</strong> }} /></p>
        {lista}
      </div>
    );
  }
  return (
    <section className="anuncio-de-wallets" data-donde="portada" aria-labelledby="anuncio-wallets-titulo">
      <p className="anuncio-etiqueta">{t.portada.etiqueta}</p>
      <h2 id="anuncio-wallets-titulo">{t.portada.titulo}</h2>
      <p>{t.portada.texto}</p>
      {lista}
      <p className="note">{t.prueba}</p>
      {!address && (
        <p className="anuncio-acciones">
          <button type="button" disabled={busy} {...acercarse} onClick={() => void connect()}>{busy ? sitio.wallet.conectando : sitio.wallet.conectar}</button>
          <Enlace href="/guide/wallet">{t.portada.guia}</Enlace>
        </p>
      )}
    </section>
  );
}

/** Una función fija por wallet: LogoDeWallet vuelve a mirar solo si cambia. */
const LOGO: Record<string, () => string | undefined> = Object.fromEntries(FICHAS.map((f) => [f.id, () => logoDe(f.id)]));
