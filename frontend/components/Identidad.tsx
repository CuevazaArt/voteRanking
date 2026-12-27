"use client";
import { useEffect, useState } from "react";
import { fetchIdentities } from "@/lib/api";
import { rutaDelPerfil } from "@/lib/rutas";
import { shortAddress } from "@/lib/vote";
import AvatarConFoto from "./AvatarConFoto";
import { Enlace } from "./Idioma";
import { useWallet } from "./WalletProvider";

// Cómo se muestra una persona en el sitio: su avatar y su apodo, en lugar de la
// dirección (docs/CUENTA.md). Se usa así, sin saber nada más de la persona:
//
//   <Identidad address={post.author} />
//
// El apodo se pide al lector una sola vez por wallet y en grupos: una página
// con cien comentarios hace una o dos consultas. Quien no tiene cuenta (o si el
// lector no contesta) sale con su dirección abreviada, como antes. Sin cuenta
// tampoco lleva criatura: quien borró la suya se lleva también su avatar.

const VIDA = 5 * 60_000;
const POR_CONSULTA = 50;
const guardados = new Map<string, { apodo: string | null; foto: string | null; perfil: string | null; sinCuenta: boolean; hasta: number }>();
const porPedir = new Set<string>();
const oyentes = new Set<() => void>();
let cita: ReturnType<typeof setTimeout> | null = null;

async function pedir(): Promise<void> {
  cita = null;
  const todas = [...porPedir];
  porPedir.clear();
  for (let i = 0; i < todas.length; i += POR_CONSULTA) {
    const grupo = todas.slice(i, i + POR_CONSULTA);
    const llegan = await fetchIdentities(grupo);
    // Si el lector no contestó, se vuelve a preguntar pronto.
    const hasta = Date.now() + (llegan ? VIDA : 20_000);
    for (const a of grupo) guardados.set(a, {
      apodo: llegan?.[a]?.nickname ?? null, foto: llegan?.[a]?.photo ?? null, perfil: llegan?.[a]?.profile ?? null, sinCuenta: llegan !== null && !llegan[a], hasta,
    });
  }
  for (const avisar of oyentes) avisar();
}

/** El apodo de una wallet; null mientras llega o si no tiene. */
export function useApodo(address: string): string | null {
  const { member } = useWallet();
  const [, repintar] = useState(0);
  useEffect(() => {
    const avisar = () => repintar((n) => n + 1);
    oyentes.add(avisar);
    const visto = guardados.get(address);
    if ((!visto || visto.hasta < Date.now()) && address.startsWith("r")) {
      porPedir.add(address);
      cita ??= setTimeout(() => void pedir(), 30);
    }
    return () => { oyentes.delete(avisar); };
  }, [address]);
  // El propio sale de la sesión: al cambiarlo se ve al instante en toda la página.
  if (member?.address === address && member.nickname) return member.nickname;
  return guardados.get(address)?.apodo ?? null;
}

/** La foto publicada de una wallet, si tiene. Se llama junto a `useApodo`, que la pide. */
function useFoto(address: string): string | null {
  const { member } = useWallet();
  if (member?.address === address && member.photo) return member.photo.url;
  return guardados.get(address)?.foto ?? null;
}

/** La dirección de la página de una wallet, si su dueño la abrió (docs/RETOS_Y_PERFIL.md). Se llama junto a `useApodo`. */
export function usePerfilDe(address: string): string | null {
  const codigo = guardados.get(address)?.perfil;
  return codigo ? rutaDelPerfil(codigo) : null;
}

/** Cómo nombrar a alguien dentro de una frase: su apodo o su dirección abreviada. */
export function useNombre(address: string): string {
  return useApodo(address) ?? shortAddress(address);
}

/**
 * Avatar y apodo de una wallet, en línea con el texto. `conDireccion` agrega la
 * dirección abreviada: solo para el equipo, que la necesita para moderar.
 * Con `enlaza`, el nombre lleva a su página si la tiene abierta; no se usa dentro
 * de otro enlace ni de un botón.
 */
export default function Identidad({ address, size = 24, conDireccion = false, enlaza = false }: {
  address: string; size?: number; conDireccion?: boolean; enlaza?: boolean;
}) {
  const apodo = useApodo(address);
  const foto = useFoto(address);
  const perfil = usePerfilDe(address);
  const sinCuenta = !apodo && Boolean(guardados.get(address)?.sinCuenta);
  const nombre = <strong className="identidad-apodo">{apodo}</strong>;
  return (
    <span className="identidad">
      <AvatarConFoto address={sinCuenta ? null : address} foto={foto} size={size} />
      {apodo ? (enlaza && perfil ? <Enlace href={perfil} className="identidad-enlace">{nombre}</Enlace> : nombre) : <code>{shortAddress(address)}</code>}
      {apodo && conDireccion && <code>{shortAddress(address)}</code>}
    </span>
  );
}

/** Solo la cara de una wallet: su foto o su criatura, o la silueta de quien ya no tiene cuenta. Es adorno: el nombre va aparte. */
export function Cara({ address, size = 24 }: { address: string; size?: number }) {
  const apodo = useApodo(address);
  const foto = useFoto(address);
  const sinCuenta = !apodo && Boolean(guardados.get(address)?.sinCuenta);
  return <AvatarConFoto address={sinCuenta ? null : address} foto={foto} size={size} />;
}
