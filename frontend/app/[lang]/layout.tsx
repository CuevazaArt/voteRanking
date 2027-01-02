import "../globals.css";
// Lo que cambia con el disfraz de la temporada (docs/DISFRACES.md).
import "../disfraces.css";
// Lo que se ve entre tocar un enlace y que llegue la página (docs/ABRIR_AL_TOQUE.md).
import "../abrir.css";
// El arte de las misiones y el momento del fan llevan su propia hoja (docs/MOMENTO_DEL_FAN.md).
import "../arte.css";
// La bienvenida y los dibujos explicativos llevan su propia hoja (docs/BIENVENIDA.md).
import "../bienvenida.css";
// El dibujo de en qué va el voto lleva su propia hoja (docs/FASES_DEL_VOTO.md).
import "../estados.css";
// El perfil público y los retos (docs/RETOS_Y_PERFIL.md).
import "../social.css";
// La barra de acceso rápido y la guía de después de votar (docs/ACCESO_RAPIDO.md).
import "../barra.css";
// Las puertas y el menú (docs/PUERTAS.md).
import "../puertas.css";
// El panel de IA de cada tema (docs/PANEL_DE_IA.md).
import "../panel.css";
// Clean Count: la galería, los casos y la señal (docs/CLEAN_COUNT.md).
import "../cleanCount.css";
// La liga de agentes (docs/LIGA_DE_AGENTES.md).
import "../liga.css";
// La guía dibujada del explorador y la ayuda del ledger (docs/MISIONES.md).
import "../ledger.css";
// El engranaje, la hoja de Ajustes y la invitación a poner el ícono en el teléfono (docs/EN_EL_CELULAR.md).
import "../ajustes.css";
// Los votos de práctica por wallet (docs/PRACTICA.md).
import "../practica.css";
import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import Silueta from "@/components/AbrirAlToque";
import Ajustes, { BotonDeAjustes } from "@/components/Ajustes";
import Ambiente from "@/components/Ambiente";
import BarraRapida from "@/components/BarraRapida";
import { AccountChip } from "@/components/Cuenta";
import EnlaceATrove, { TroveConAvatar } from "@/components/EnlaceATrove";
import EnlacesDelSitio from "@/components/EnlacesDelSitio";
import HojaDeConfirmar from "@/components/HojaDeConfirmar";
import FocoDeVuelta from "@/components/FocoDeVuelta";
import { Enlace, EnlaceAlTocar } from "@/components/Idioma";
import IdiomaProvider from "@/components/idiomas";
import Indicativos from "@/components/Indicativos";
import InvitacionAInstalar from "@/components/Instalar";
import Marca from "@/components/Marca";
import { AvisoDeMedicion, MedicionProvider } from "@/components/Medicion";
import OtroNavegador from "@/components/OtroNavegador";
import Menu from "@/components/Menu";
import MotionRoot from "@/components/MotionRoot";
import SelectorDeIdioma from "@/components/SelectorDeIdioma";
import { ForumSessionProvider } from "@/components/ForumSession";
import { WalletProvider } from "@/components/WalletProvider";
import { GUION_DE_ANIMACIONES } from "@/lib/animaciones";
import { GUION_DE_DISFRAZ } from "@/lib/disfraces";
import { ICONOS } from "@/lib/iconos";
import { alternativas, CODIGOS, esIdioma, textos } from "@/lib/i18n";
import { GUION_DE_INSTALAR } from "@/lib/instalar";
import { RUTAS_LEGALES, textosLegales } from "@/lib/legales";
import { GUION_DEL_PRIMER_TOQUE } from "@/lib/toqueGuardado";
import { VERBENA } from "@/lib/verbena";

// Las dos letras de la identidad (docs/IDENTIDAD.md), con licencia libre (OFL).
// Next las descarga al compilar y las sirve desde el propio sitio: quien entra
// no hace ninguna petición a Google. El japonés y el coreano usan la letra
// del sistema de cada quien (app/globals.css), sin descargar nada más.
// La de los títulos es Bricolage Grotesque en un solo ancho, el del sitio: pesa la mitad que la de
// todos los anchos, y es lo primero que descarga un celular. Se hace con herramientas/letras/angosta.py.
// Conserva su nombre porque los dibujos del teatro y de la marimba la piden por él.
const letraDeTitulos = localFont({
  src: "../../letras/bricolage-75.woff2", weight: "200 800", display: "swap", variable: "--font-display",
  declarations: [{ prop: "font-family", value: "\"Bricolage Grotesque\"" }, { prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }],
});
// Las letras de otros alfabetos latinos (ł, ő, ş…): solo se descarga si la página trae alguna.
const letraDeTitulosExt = localFont({
  src: "../../letras/bricolage-75-ext.woff2", weight: "200 800", display: "swap", variable: "--font-display-ext", preload: false, adjustFontFallback: false,
  declarations: [{ prop: "font-family", value: "\"Bricolage Grotesque\"" }, { prop: "unicode-range", value: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
});
// adjustFontFallback: false porque Next no trae las medidas de esta letra para
// ajustar la de reserva: al compilar escribía "Failed to find font override
// values" como error (el "1 error" del registro de Vercel) y de todos modos no
// ajustaba nada. Mientras carga se ve la letra de reserva de --font-cuerpo.
const letraDeTexto = Atkinson_Hyperlegible_Next({
  subsets: ["latin"], display: "swap", variable: "--font-text", adjustFontFallback: false,
});

type Props = { children: ReactNode; params: Promise<{ lang: string }> };

// Una copia de cada página por idioma (docs/IDIOMAS.md).
export function generateStaticParams() {
  return CODIGOS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { lang } = await params;
  const t = textos(lang);
  const imagen = { url: `/${lang}/image`, width: 1200, height: 630, alt: t.sitio.titulo };
  return {
    // Para que las imágenes de compartir tengan dirección completa.
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    title: { default: t.sitio.titulo, template: `%s · ${t.sitio.nombre}` },
    description: t.sitio.descripcion,
    // La portada en cada idioma; las demás páginas dicen las suyas.
    alternates: { languages: alternativas("/") },
    // La tarjeta al pegar el enlace en redes y mensajeros (docs/COMPARTIR.md).
    // Las páginas que traen la suya, como cada tema, la reemplazan.
    openGraph: { siteName: t.sitio.nombre, type: "website", images: [imagen] },
    twitter: { card: "summary_large_image", images: [imagen.url] },
    // El ícono del sitio: el podio con gemas (lib/iconos.ts).
    icons: ICONOS,
    // En la pantalla de inicio de un iPhone, el nombre bajo el ícono y la barra de arriba en
    // negro (docs/EN_EL_CELULAR.md). Lo demás lo dice el manifiesto (app/manifest.ts).
    appleWebApp: { capable: true, title: t.sitio.nombre, statusBarStyle: "black" },
  };
}

export const viewport = { width: "device-width", initialScale: 1, themeColor: VERBENA.noche };

export default async function RootLayout({ children, params }: Props) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const t = textos(lang);
  const nav = t.cabecera.navegacion;
  // Los enlaces del pie a soporte, términos y privacidad (docs/LEGALES.md).
  const legales = textosLegales(lang).enlaces;
  return (
    // El guion de abajo le pone a <html> la pausa de animaciones que la persona
    // guardó (lib/animaciones.ts), antes de pintar: por eso React no debe
    // extrañarse de ese atributo. El otro guion le pone el disfraz de la
    // temporada (lib/disfraces.ts), también antes de pintar. El tercero guarda el
    // aviso del navegador de que puede poner el ícono (lib/instalar.ts). El último
    // guarda el toque de quien no esperó a que cargara la página (lib/toqueGuardado.ts).
    <html lang={lang} className={`${letraDeTitulos.variable} ${letraDeTitulosExt.variable} ${letraDeTexto.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: GUION_DE_ANIMACIONES }} />
        <script dangerouslySetInnerHTML={{ __html: GUION_DE_DISFRAZ }} />
        <script dangerouslySetInnerHTML={{ __html: GUION_DE_INSTALAR }} />
        <script dangerouslySetInnerHTML={{ __html: GUION_DEL_PRIMER_TOQUE }} />
      </head>
      <body>
        <IdiomaProvider idioma={lang}>
        {/* Alrededor de todo: la hoja del voto también se abre desde la barra, que va fuera de <main>. */}
        <MedicionProvider>
        <a href="#contenido" className="skip">{t.cabecera.saltar}</a>
        <Silueta texto={t.comun.cargando} />
        <WalletProvider>
        <ForumSessionProvider>
        <header className="site-header">
          <EnlaceAlTocar href="/" className="brand" aria-label={t.cabecera.inicio}>
            <Marca /> voteRanking
          </EnlaceAlTocar>
          <Menu>
            <nav aria-label={t.cabecera.principal}>
              <ul>
                <li><Enlace href="/#tendencias">{nav.tendencias}</Enlace></li>
                <li><Enlace href="/#topics">{nav.topics}</Enlace></li>
                <li><Enlace href="/galaxy">{nav.red}</Enlace></li>
                <li><Enlace href="/search">{nav.buscar}</Enlace></li>
                <li><Enlace href="/jury-room">{nav.foro}</Enlace></li>
                <li><Enlace href="/guide/wallet">{nav.guia}</Enlace></li>
              </ul>
            </nav>
            <div className="header-tools">
              <Enlace href="/contribute" className="support-link">
                <span aria-hidden="true">♥</span> <span>{t.apoyo.boton}</span>
              </Enlace>
              <SelectorDeIdioma />
              <BotonDeAjustes className="ajustes-en-la-computadora" />
              <EnlaceATrove />
              <AccountChip />
            </div>
            {/* Lo demás, solo en el celular: en pantallas anchas está en la puerta del pie. */}
            <nav className="solo-en-el-menu" aria-label={t.cabecera.masDelSitio}><EnlacesDelSitio t={t} ayuda={legales.soporte} /></nav>
          </Menu>
          <Ambiente />
          {/* En el celular, Trove y el engranaje van afuera del menú, junto a la pausa. El sonido va en la barra. */}
          <TroveConAvatar className="trove-del-celular" size={28} />
          <BotonDeAjustes className="ajustes-en-el-celular" />
          <Ajustes />
        </header>
        <main id="contenido" tabIndex={-1}><OtroNavegador /><MotionRoot>{children}</MotionRoot><AvisoDeMedicion /></main>
        <footer className="footer">
          <Indicativos t={t.indicativos} />
          <p>
            <strong>{t.pie.prototipoFuerte}</strong> {t.pie.prototipo}
          </p>
          <p>{t.pie.marcas}</p>
          <details className="pie-mas">
            <summary>{t.cabecera.masDelSitio}</summary>
            <EnlacesDelSitio t={t} />
          </details>
          <p className="pie-legales">
            <EnlaceAlTocar href={RUTAS_LEGALES.soporte}>{legales.soporte}</EnlaceAlTocar>
            {" · "}
            <EnlaceAlTocar href={RUTAS_LEGALES.terminos}>{legales.terminos}</EnlaceAlTocar>
            {" · "}
            <EnlaceAlTocar href={RUTAS_LEGALES.privacidad}>{legales.privacidad}</EnlaceAlTocar>
          </p>
        </footer>
        <InvitacionAInstalar />
        <BarraRapida />
        {/* La pregunta antes de borrar: una sola hoja para todo el sitio (lib/confirmar.ts). */}
        <HojaDeConfirmar />
        <FocoDeVuelta />
        </ForumSessionProvider>
        </WalletProvider>
        </MedicionProvider>
        </IdiomaProvider>
      </body>
    </html>
  );
}
