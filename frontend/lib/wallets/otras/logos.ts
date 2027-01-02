// Los logos que publican las wallets que no son Xaman y que su kit de marca deja usar
// (docs/INDICATIVOS.md, "Wallets"). La que no está aquí va con su nombre, o con el ícono que ella misma
// entrega si está instalada (icono.ts).
import type { LogoPublicado } from "../logos.ts";

export const LOGOS: Readonly<Record<string, LogoPublicado>> = {
  // "xyra-icon.svg", de su kit (https://www.xyra.now/integrate), recibido el 2 de enero de 2027. Su guía pide dejar
  // alrededor la mitad de su alto: lo que separa cada lugar lo revisa lib/indicativos.test.ts.
  xyra: { archivo: "/brands/wallets/xyra.svg", sha256: "6e36688935e287c40c3c95aebb48fc6e37ef5d96835ef353054819a472301f22" },
  // "secondary_128x128.png", de su paquete de medios (https://docs.crossmark.io/branding), del mismo día. Se llama 128
  // y mide 512. Es el claro: el oscuro se pierde en nuestro fondo morado y pesa siete veces más.
  crossmark: { archivo: "/brands/wallets/crossmark.png", sha256: "645503e3a8a27930cdeaa16a11bd8261ed7774ddca50a9adb381a7e70a47a282" },
};

export const logoDe = (id: string): string | undefined => LOGOS[id]?.archivo;
