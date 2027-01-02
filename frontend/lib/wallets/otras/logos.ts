// Los logos que publican las wallets que no son Xaman y que su kit de marca deja usar
// (docs/INDICATIVOS.md, "Wallets"). La que no está aquí va con su nombre, o con el ícono que ella misma
// entrega si está instalada (icono.ts).
import type { LogoPublicado } from "../logos.ts";

export const LOGOS: Readonly<Record<string, LogoPublicado>> = {};

export const logoDe = (id: string): string | undefined => LOGOS[id]?.archivo;
