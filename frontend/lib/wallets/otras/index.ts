// Las wallets que no son Xaman. Todo esto viaja en su propio pedazo: solo lo descarga
// quien abre la ventana para elegir wallet o ya usaba otra aquí (docs/OTHER_WALLETS.md).
import type { Idioma } from "../../i18n/idiomas.ts";
import type { TextosDeWallets } from "../../i18n/wallets/es.ts";
import type { LaQueFirmaAqui } from "../cualWallet.ts";
import type { WalletConnector } from "../types.ts";
import { crearConector } from "./conector.ts";
import { crossmark } from "./crossmark.ts";
import { ghostsig } from "./ghostsig.ts";
import { joey } from "./joey.ts";
import { metamask } from "./metamask.ts";
import { otsu } from "./otsu.ts";
import type { Firmante } from "./tipos.ts";
import { xyra } from "./xyra.ts";

/** En el orden en que se ofrecen. */
export const FIRMANTES: readonly Firmante[] = [xyra, ghostsig, joey, crossmark, otsu, metamask];

const TEXTOS: Record<Idioma, () => Promise<TextosDeWallets>> = {
  en: async () => (await import("../../i18n/wallets/en.ts")).WALLETS_EN,
  es: async () => (await import("../../i18n/wallets/es.ts")).WALLETS_ES,
  ja: async () => (await import("../../i18n/wallets/ja.ts")).WALLETS_JA,
  ko: async () => (await import("../../i18n/wallets/ko.ts")).WALLETS_KO,
  pt: async () => (await import("../../i18n/wallets/pt.ts")).WALLETS_PT,
  de: async () => (await import("../../i18n/wallets/de.ts")).WALLETS_DE,
};
export const textosDeWallets = (idioma: Idioma): Promise<TextosDeWallets> => TEXTOS[idioma]();

/** Una wallet lista para usarse, con sus textos en ese idioma. Null si ya no se ofrece. */
export async function conectorDe(id: string, idioma: Idioma): Promise<(WalletConnector & LaQueFirmaAqui) | null> {
  const firmante = FIRMANTES.find((f) => f.id === id);
  if (!firmante) return null;
  const textos = await textosDeWallets(idioma);
  const { donde, avisaDeRed, seQueda, logo } = firmante;
  return { ...crearConector(firmante, textos), textos, donde, avisaDeRed, seQueda, logo };
}
