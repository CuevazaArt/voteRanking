"use client";
import dynamic from "next/dynamic";
import { useWallet } from "./WalletProvider";

// Dónde se anuncia que se puede votar con más wallets que Xaman: la portada, la guía y el pie
// (docs/OTHER_WALLETS.md, sección 4). Sale de lo que contesta el servidor, así que el sitio nunca
// anuncia una que todavía no abre: con todo cerrado no se descarga nada y no se nombra ninguna.
const AnuncioDeWallets = dynamic(() => import("./AnuncioDeWallets"), { ssr: false });

export default function MasWallets({ donde }: { donde: "portada" | "guia" | "pie" }) {
  const { anunciadas } = useWallet();
  return anunciadas ? <AnuncioDeWallets donde={donde} cuales={anunciadas} /> : null;
}
