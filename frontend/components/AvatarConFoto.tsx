"use client";
import { useState } from "react";
import type { DeQuien } from "@/lib/avatar";
import Avatar from "./Avatar";

/** La foto de una wallet si tiene, y si no, o si la foto no carga, su criatura
 * (docs/IMAGENES.md). */
export default function AvatarConFoto({ address, foto, size = 32 }: { address: DeQuien | null; foto?: string | null; size?: number }) {
  const [rota, setRota] = useState("");
  if (!foto || rota === foto) return <Avatar address={address} size={size} />;
  return (
    <img src={foto} alt="" width={size} height={size} className="avatar avatar-photo" decoding="async"
         referrerPolicy="no-referrer" onError={() => setRota(foto)} />
  );
}
