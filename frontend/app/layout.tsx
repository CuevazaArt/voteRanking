import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";
import MotionRoot from "@/components/MotionRoot";
import SoundToggle from "@/components/SoundToggle";
import { ForumSessionProvider } from "@/components/ForumSession";
import { WalletChip, WalletProvider } from "@/components/WalletProvider";

export const metadata = {
  // Para que las imágenes de compartir tengan dirección completa.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "voteRanking", template: "%s · voteRanking" },
  description: "Los Óscar de los fans: públicos, abiertos y para siempre. Rankings votados por las comunidades, sobre XRPL.",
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
              <li><Link href="/#tendencias">Tendencias</Link></li>
              <li><Link href="/#rankings">Rankings</Link></li>
              <li><Link href="/red">La red</Link></li>
              <li><Link href="/buscar">Buscar</Link></li>
              <li><Link href="/foro">Foro</Link></li>
              <li><Link href="/guia/wallet">Guía de wallet</Link></li>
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
