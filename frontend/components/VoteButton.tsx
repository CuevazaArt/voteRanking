"use client";
import { useState } from "react";
import { fetchConfig, fetchWalletVotes, pretty } from "@/lib/api";
import { celebrate, powerForDrops } from "@/lib/celebrate";
import { getChain } from "@/lib/chains";
import { WALLETS } from "@/lib/wallets";

type Props = {
  community: string;
  ranking: string;
  candidate: string;
  label?: string; // nombre visible del candidato
  projectAccount: string;
  chainId?: string;
};

// Conecta la wallet de la cadena elegida y pide firmar un pago de voto.
// Por ahora la única cadena es la Testnet de XRPL, con Xaman.
export default function VoteButton({ community, ranking, candidate, label, projectAccount, chainId }: Props) {
  const name = label ?? pretty(candidate);
  const [status, setStatus] = useState<string>("");
  const chain = getChain(chainId);
  const wallet = WALLETS[chain.family];

  async function vote() {
    if (!projectAccount) return setStatus("El lector no tiene configurada la cuenta del proyecto");
    try {
      setStatus("Conectando tu wallet…");
      const account = await wallet.connect(chain);

      const { data } = await fetchWalletVotes(community, ranking, account, chain.id);
      // El primer voto es gratis, pero la cadena puede exigir un pago mínimo.
      const amount = Math.max(chain.minPayment, data.next_cost_drops);
      setStatus(
        `Firma en tu wallet: voto #${data.votes + 1} por ${name} (${amount} ${chain.unit})`,
      );

      const signed = await wallet.signVote({
        chain, projectAccount, community, ranking, candidate, amount,
      });
      if (!signed) return setStatus("Firma cancelada");

      // Primer tiempo: celebramos la firma.
      const { data: cfg } = await fetchConfig();
      const power = powerForDrops(amount, cfg.cost_unit_drops);
      celebrate(power);
      setStatus("¡Voto firmado! Esperando confirmación en la cadena…");

      // Segundo tiempo: celebración mayor cuando el lector ve el voto confirmado.
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        const { data: now } = await fetchWalletVotes(community, ranking, account, chain.id);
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
      <button type="button" onClick={vote} aria-label={`Votar por ${name}`}>Votar</button>
      <small role="status" aria-live="polite">{status}</small>
    </span>
  );
}
