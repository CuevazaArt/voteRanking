import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "voteRanking",
  description: "Los fans votan el orden de las cosas, sobre XRPL",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
