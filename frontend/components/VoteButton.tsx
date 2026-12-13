"use client";
import { useState } from "react";
import { Xumm } from "xumm";
import { buildVoteMemo } from "@/lib/memo";
import { fetchWalletVotes, pretty } from "@/lib/api";

const API_KEY = process.env.NEXT_PUBLIC_XAMAN_API_KEY ?? "";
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
          options: { force_network: "TESTNET" },
        } as never,
        (event) => ("signed" in event.data ? event.data : undefined),
      );
      if (!result) return setStatus("Xaman no creó la solicitud");
      window.open(result.created.next.always, "_blank");
      const outcome = (await result.resolved) as { signed?: boolean } | undefined;
      setStatus(outcome?.signed ? "¡Voto enviado! Aparecerá cuando el lector lo lea." : "Firma cancelada");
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
