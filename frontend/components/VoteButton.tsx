"use client";
import { useState } from "react";
import { Xumm } from "xumm";
import { buildVoteMemo } from "@/lib/memo";
import { fetchConfig, fetchWalletVotes, pretty } from "@/lib/api";
import { celebrate, powerForDrops } from "@/lib/celebrate";

const API_KEY = process.env.NEXT_PUBLIC_XAMAN_API_KEY ?? "";
// Prototipo experimental: los pagos se fuerzan a la Testnet de XRPL.
// No hay opción para la red principal.
const NETWORK = "TESTNET" as const;
let xumm: Xumm | null = null;
const getXumm = () => (xumm ??= new Xumm(API_KEY));

type Props = { community: string; ranking: string; candidate: string; projectAccount: string };

// Conecta Xaman y pide firmar un pago de voto en la Testnet de XRPL.
export default function VoteButton({ community, ranking, candidate, projectAccount }: Props) {
  const [status, setStatus] = useState<string>("");

  async function vote() {
    if (!API_KEY) return setStatus("Falta NEXT_PUBLIC_XAMAN_API_KEY en .env.local");
    if (!projectAccount) return setStatus("El lector no tiene configurada la cuenta del proyecto");
    try {
      const x = getXumm();
      setStatus("Conectando Xaman…");
      await x.authorize();
      const account = await x.user.account;
      if (!account) return setStatus("No se pudo leer tu wallet");

      const { data } = await fetchWalletVotes(community, ranking, account);
      // El primer voto es gratis, pero XRPL exige un pago de al menos 1 drop.
      const drops = Math.max(1, data.next_cost_drops);
      setStatus(`Firma en Xaman: voto #${data.votes + 1} por ${pretty(candidate)} (${drops} drops)`);

      const result = await x.payload?.createAndSubscribe(
        {
          txjson: {
            TransactionType: "Payment",
            Destination: projectAccount,
            Amount: String(drops),
            Memos: [buildVoteMemo(community, ranking, candidate)],
          },
          options: { force_network: NETWORK },
        } as never,
        (event) => ("signed" in event.data ? event.data : undefined),
      );
      if (!result) return setStatus("Xaman no creó la solicitud");
      window.open(result.created.next.always, "_blank");
      const outcome = (await result.resolved) as { signed?: boolean } | undefined;
      if (!outcome?.signed) return setStatus("Firma cancelada");

      // Primer tiempo: celebramos la firma.
      const { data: cfg } = await fetchConfig();
      const power = powerForDrops(drops, cfg.cost_unit_drops);
      celebrate(power);
      setStatus("¡Voto firmado! Esperando confirmación en el ledger…");

      // Segundo tiempo: celebración mayor cuando el lector ve el voto confirmado.
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        const { data: now } = await fetchWalletVotes(community, ranking, account);
        if (now.votes > data.votes) {
          celebrate(power + 2);
          return setStatus(`¡Voto confirmado! Llevas ${now.votes} en este ranking.`);
        }
      }
      setStatus("Voto firmado. El lector aún no lo ve; aparecerá en unos momentos.");
    } catch (err) {
      setStatus(`Error: ${(err as Error).message}`);
    }
  }

  return (
    <span className="vote">
      <button onClick={vote}>Votar</button>
      {status && <small>{status}</small>}
    </span>
  );
}
