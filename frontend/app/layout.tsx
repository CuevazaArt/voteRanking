import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";
import MotionRoot from "@/components/MotionRoot";
import SoundToggle from "@/components/SoundToggle";
import { ForumSessionProvider } from "@/components/ForumSession";
import { WalletChip, WalletProvider } from "@/components/WalletProvider";
import { NAVEGACION, SITIO } from "@/lib/textos";

export const metadata = {
  // Para que las imágenes de compartir tengan dirección completa.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${SITIO.nombre}: ${SITIO.lema.toLowerCase()}`, template: `%s · ${SITIO.nombre}` },
  description: SITIO.descripcion,
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#1e1f22" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>
        <a href="#contenido" className="skip">Saltar al contenido</a>
        <WalletProvider>
        <ForumSessionProvider>
        <header className="site-header">
          <Link href="/" className="brand" aria-label="voteRanking, inicio">
            <span aria-hidden="true" className="brand-mark">▲</span> voteRanking
          </Link>
          <nav aria-label="Principal">
            <ul>
              {NAVEGACION.map((n) => (
                <li key={n.href}><Link href={n.href}>{n.texto}</Link></li>
              ))}
            </ul>
          </nav>
          <div className="header-tools">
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
        </footer>
      </body>
    </html>
  );
}
