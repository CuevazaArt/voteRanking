"use client";
import { CLEAN_COUNT } from "@/lib/cleanCount";
import { Fecha } from "./Fecha";
import { Enlace, useTextos } from "./Idioma";
import Rico from "./Rico";
import { useWallet } from "./WalletProvider";

/** Un día de Clean Count, sin la hora: "1 de marzo de 2027 (UTC)". */
export const Dia = ({ iso }: { iso: string }) => <Fecha iso={iso} hora={false} />;

/** Una frase del diccionario con sus fechas: en cada `{marca}` va la suya. */
export function ConFechas({ frase, ...fechas }: { frase: string } & Record<string, string>) {
  return <Rico frase={frase} con={Object.fromEntries(Object.entries(fechas).map(([k, iso]) => [k, <Dia key={k} iso={iso} />]))} />;
}

/** El enlace del pie. Con Clean Count apagado no sale: la página no existe. */
export function EnlaceACleanCount({ antes }: { antes: string }) {
  const { cleanCount } = useWallet();
  const { nombre } = useTextos().limpio;
  return cleanCount ? <><Enlace href={CLEAN_COUNT}>{nombre}</Enlace>{antes}</> : null;
}

/**
 * La única invitación a dejarlo, para la propia wallet (docs/CLEAN_COUNT.md):
 * qué se vio, hasta cuándo vale, qué hacer y cómo explicar un error. Sin Clean
 * Count la advertencia no trae fecha y sigue saliendo la de antes. `breve`: al
 * votar, lo esencial y el enlace a lo demás.
 */
export function Invitacion({ enTrove = false, breve = false }: { enTrove?: boolean; breve?: boolean }) {
  const t = useTextos().limpio.invitacion;
  const { member } = useWallet();
  const s = member?.sanction;
  if (s?.status !== "warned" || !s.until) return null;
  return (
    <div className="sanction-notice invitacion" role="status">
      <p><strong>{t.titulo(s.wallets ?? 1)}</strong></p>
      <p>{s.one_vote ? t.unVoto : <ConFechas frase={t.privada} fecha={s.until} />}</p>
      {breve ? <p><Enlace href="/trove#standing">{t.cuenta}</Enlace></p> : (
        <>
          {s.reason && <p>{t.motivo.replace("{motivo}", () => s.reason!)}</p>}
          <p>{t.bien}</p>
          <p>{t.siSigue}</p>
          <p className="my-actions">
            <Enlace href="/contact" className="button-link">{t.explicar}</Enlace>
            {!enTrove && <Enlace href="/trove#standing">{t.cuenta}</Enlace>}
          </p>
        </>
      )}
    </div>
  );
}
