import "./globals.css";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import Marca from "@/components/Marca";
import MotionRoot from "@/components/MotionRoot";
import SoundToggle from "@/components/SoundToggle";
import { ForumSessionProvider } from "@/components/ForumSession";
import { WalletChip, WalletProvider } from "@/components/WalletProvider";
import { NAVEGACION, SITIO } from "@/lib/textos";
import { APOYO } from "@/lib/textos-apoyo";
import { VERBENA } from "@/lib/verbena";

// Las dos letras de la identidad (docs/IDENTIDAD.md), con licencia libre (OFL).
// Next las descarga al compilar y las sirve desde el propio sitio: quien entra
// no hace ninguna petición a Google.
const letraDeTitulos = Bricolage_Grotesque({
  subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-display",
});
const letraDeTexto = Atkinson_Hyperlegible_Next({
  subsets: ["latin"], display: "swap", variable: "--font-text",
});

export const metadata = {
  // Para que las imágenes de compartir tengan dirección completa.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${SITIO.nombre}: ${SITIO.lema.toLowerCase()}`, template: `%s · ${SITIO.nombre}` },
  description: SITIO.descripcion,
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: VERBENA.noche };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${letraDeTitulos.variable} ${letraDeTexto.variable}`}>
      <body>
        <a href="#contenido" className="skip">Saltar al contenido</a>
        <WalletProvider>
        <ForumSessionProvider>
        <header className="site-header">
          <Link href="/" className="brand" aria-label="voteRanking, inicio">
            <Marca /> voteRanking
          </Link>
          <nav aria-label="Principal">
            <ul>
              {NAVEGACION.map((n) => (
                <li key={n.href}><Link href={n.href}>{n.texto}</Link></li>
              ))}
            </ul>
          </nav>
          <div className="header-tools">
            <Link href="/apoyar" className="support-link">
              <span aria-hidden="true">♥</span> {APOYO.boton}
            </Link>
            <WalletChip />
            <SoundToggle />
          </div>
        </header>
        <main id="contenido" tabIndex={-1}><MotionRoot>{children}</MotionRoot></main>
        </ForumSessionProvider>
        </WalletProvider>
        <footer className="footer">
          <p>
            <strong>Prototipo experimental, solo en la Testnet de XRPL.</strong> No usa dinero real.
            Se ofrece tal cual, sin garantías. No es una oferta, una apuesta ni una inversión.
          </p>
          <p>
            voteRanking no tiene relación con los dueños de los personajes, obras o marcas que aparecen
            en los rankings. Los nombres se usan solo como opinión de los fans; las imágenes oficiales solo
            con licencia y el fan art siempre como fan art.
          </p>
          <p>
            <Link href="/apoyar">{APOYO.enlaceDelPie}</Link>
            {" · "}
            <Link href="/identidad">Cómo se ve y cómo suena voteRanking</Link>
          </p>
        </footer>
      </body>
    </html>
  );
}
