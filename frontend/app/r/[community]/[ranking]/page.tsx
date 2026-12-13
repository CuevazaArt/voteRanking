import Link from "next/link";
import RankingBars from "@/components/RankingBars";
import VoteButton from "@/components/VoteButton";
import { fetchConfig, fetchRanking, pretty, voteCostDrops } from "@/lib/api";

export const dynamic = "force-dynamic";

type Params = Promise<{ community: string; ranking: string }>;

export default async function RankingPage({ params }: { params: Params }) {
  const { community, ranking } = await params;
  const [rows, config] = await Promise.all([fetchRanking(community, ranking), fetchConfig()]);
  const unit = config.data.cost_unit_drops;
  return (
    <main>
      <Link href="/">← Todos los rankings</Link>
      <h1>{pretty(ranking)}</h1>
      <p>Comunidad: {pretty(community)}</p>
      {rows.demo && <p className="demo">Datos de ejemplo: el lector en Python no está corriendo.</p>}

      <section className="card">
        <RankingBars rows={rows.data} />
      </section>

      <section className="card">
        <h2>Votar</h2>
        <p>
          Tu primer voto en este ranking es gratis. Revotar cuesta cada vez más:{" "}
          {[2, 3, 4, 5].map((n) => `voto ${n}: ${voteCostDrops(n, unit)} drops`).join(" · ")}.
        </p>
        <table>
          <tbody>
            {rows.data.map((r) => (
              <tr key={r.candidate}>
                <td>#{r.position}</td>
                <td>{pretty(r.candidate)}</td>
                <td>{r.votes} votos</td>
                <td>
                  <VoteButton
                    community={community}
                    ranking={ranking}
                    candidate={r.candidate}
                    projectAccount={config.data.project_account}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
