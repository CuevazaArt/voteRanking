import { LOGO_XRPL, LUGARES_DE_XRPL } from "@/lib/indicativos";

/**
 * El símbolo oficial de XRP Ledger, tal cual viene en su kit (docs/INDICATIVOS.md).
 * Va siempre junto al nombre escrito, así que a quien usa lector de pantalla no se
 * le repite. `lugar` dice dónde va y cuánto mide; el espacio libre que pide la
 * marca alrededor lo ponen los estilos de cada lugar (app/globals.css).
 */
export default function SimboloDeXrpl({ lugar }: { lugar: keyof typeof LUGARES_DE_XRPL }) {
  const { alto } = LUGARES_DE_XRPL[lugar];
  const ancho = Math.round((alto * LOGO_XRPL.ancho) / LOGO_XRPL.alto);
  return (
    <img className="simbolo-xrpl" data-lugar={lugar} src={LOGO_XRPL.archivo} width={ancho} height={alto} alt="" loading="lazy" />
  );
}
