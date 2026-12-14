"use client";
import { useRouter } from "next/navigation";
import Chart from "./Chart";
import type { Network } from "@/lib/types";

const KINDS = [
  { key: "ranking", label: "Ranking", color: "#cf8e6d" },
  { key: "comunidad", label: "Comunidad", color: "#ffc66d" },
  { key: "categoria", label: "Categoría", color: "#6aab73" },
  { key: "dimension", label: "Dimensión", color: "#2aacb8" },
  { key: "candidato", label: "Candidato", color: "#c77dbb" },
];
const OTHER = { key: "otro", label: "Otro", color: "#9da5b0" };

// La red multidimensional: nodos, rankings y sus relaciones. Es una forma de
// verla; el bosque u otras formas de organizar caben en los mismos datos.
// Tocar un ranking lleva a su página.
export default function NetworkGraph({ network }: { network: Network }) {
  const router = useRouter();
  const categories = [...KINDS, OTHER];
  const index = (kind: string) => {
    const i = KINDS.findIndex((k) => k.key === kind);
    return i < 0 ? KINDS.length : i;
  };
  const degree = new Map<string, number>();
  for (const e of network.edges) {
    degree.set(e.source, (degree.get(e.source) ?? 0) + 1);
    degree.set(e.target, (degree.get(e.target) ?? 0) + 1);
  }
  const size = (id: string, base: number) => base + Math.min(24, (degree.get(id) ?? 0) * 2);
  const nodes = [
    ...network.rankings.map((r) => ({
      id: r.id, name: r.title, category: 0, symbol: "diamond", symbolSize: size(r.id, 18),
      href: `/r/${encodeURIComponent(r.community)}/${encodeURIComponent(r.slug)}`,
    })),
    ...network.nodes.map((n) => ({
      id: n.id, name: n.name, category: index(n.kind), symbolSize: size(n.id, n.kind === "candidato" ? 10 : 14),
      href: `/buscar?q=${encodeURIComponent(n.name)}`,
    })),
  ];
  const ids = new Set(nodes.map((n) => n.id));
  const option = {
    backgroundColor: "transparent",
    tooltip: { formatter: (p: { dataType: string; name: string; data: { type?: string } }) =>
      p.dataType === "edge" ? (p.data.type ?? "") : p.name },
    legend: { data: categories.map((c) => c.label), textStyle: { color: "#c9ccd2" }, bottom: 0 },
    color: categories.map((c) => c.color),
    series: [{
      type: "graph",
      layout: "force",
      roam: true,
      draggable: true,
      label: { show: true, position: "right", color: "#dfe1e5", fontSize: 11 },
      labelLayout: { hideOverlap: true },
      force: { repulsion: 140, edgeLength: [40, 110], gravity: 0.08 },
      categories: categories.map((c) => ({ name: c.label })),
      data: nodes,
      links: network.edges
        .filter((e) => ids.has(e.source) && ids.has(e.target))
        .map((e) => ({ source: e.source, target: e.target, type: e.type })),
      lineStyle: { color: "source", opacity: 0.45, curveness: 0.12 },
      emphasis: { focus: "adjacency", lineStyle: { width: 3 } },
    }],
  };
  const onEvents = {
    click: (params: { dataType?: string; data?: { href?: string } }) => {
      if (params.dataType === "node" && params.data?.href) router.push(params.data.href);
    },
  };
  return <Chart option={option} style={{ height: 560 }} onEvents={onEvents as Record<string, (p: never) => void>} />;
}
