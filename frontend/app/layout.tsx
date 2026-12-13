import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "voteRanking",
  description: "Los fans votan el orden de las cosas, sobre XRPL",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>
        {children}
        <footer className="footer">
          <strong>Prototipo experimental, solo en la Testnet de XRPL.</strong> No usa dinero
          real. Se ofrece tal cual, sin garantías. No es una oferta, una apuesta ni una
          inversión.{" "}
          voteRanking no tiene relación con los dueños de los personajes, obras o marcas que
          aparecen en los rankings. Los nombres se usan solo como opinión de los fans; las
          imágenes oficiales solo con licencia y el fan art siempre como fan art.
        </footer>
      </body>
    </html>
  );
}
