import Link from "next/link";
import TimelineChart from "@/components/TimelineChart";
import CelebrationDemo from "@/components/CelebrationDemo";
import { fetchRankings, fetchTimeline, pretty } from "@/lib/api";
import { colorFor } from "@/lib/palette";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [rankings, timeline] = await Promise.all([fetchRankings(), fetchTimeline()]);
  const demo = rankings.demo || timeline.demo;
  return (
    <main>
      <h1>voteRanking</h1>
      <p>El Polymarket del rankeo: las comunidades de fans votan el orden de las cosas. Votos en XRPL Testnet.</p>
      <p><CelebrationDemo /></p>
      {demo && <p className="demo">Datos de ejemplo: el lector en Python no está corriendo.</p>}

      <section className="card">
        <h2>Línea de tiempo mundial</h2>
        <TimelineChart votes={timeline.data} />
      </section>

      <section className="card">
        <h2>Rankings</h2>
        <div className="grid">
          {rankings.data.map((r) => (
            <Link
              key={`${r.community}/${r.ranking}`}
              href={`/r/${r.community}/${r.ranking}`}
              className="tile"
              style={{ background: `linear-gradient(135deg, ${colorFor(r.community)}, #2b1055)` }}
            >
              <small>{pretty(r.community)}</small>
              <h3 style={{ margin: "4px 0" }}>{pretty(r.ranking)}</h3>
              <span>{r.votes} votos</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
