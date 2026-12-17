"use client";
import { useRouter } from "next/navigation";
import Chart from "./Chart";
import type { Network } from "@/lib/types";
import { GRAFICA } from "@/lib/verbena";
import { useRuta, useTextos } from "./Idioma";

const COLORS = [
  { key: "ranking", color: "#ff8a4c" },
  { key: "comunidad", color: "#ffb52e" },
  { key: "categoria", color: "#bde84a" },
  { key: "dimension", color: "#2fd6c3" },
  { key: "candidato", color: "#ff5fa8" },
  { key: "otro", color: GRAFICA.textoTenue },
] as const;

// La red multidimensional: nodos, rankings y sus relaciones. Es una forma de
// verla; el bosque u otras formas de organizar caben en los mismos datos.
// Tocar un ranking lleva a su página.
export default function NetworkGraph({ network }: { network: Network }) {
  const router = useRouter();
  const t = useTextos().red.tipos;
  const ruta = useRuta();
  const categories = COLORS.map((c) => ({ ...c, label: t[c.key] }));
  const index = (kind: string) => {
    const i = COLORS.findIndex((k) => k.key === kind);
    return i < 0 ? COLORS.length - 1 : i;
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
      href: ruta(`/r/${encodeURIComponent(r.community)}/${encodeURIComponent(r.slug)}`),
    })),
    ...network.nodes.map((n) => ({
      id: n.id, name: n.name, category: index(n.kind), symbolSize: size(n.id, n.kind === "candidato" ? 10 : 14),
      href: ruta(`/search?q=${encodeURIComponent(n.name)}`),
    })),
  ];
  const ids = new Set(nodes.map((n) => n.id));
  const option = {
    backgroundColor: "transparent",
    tooltip: { formatter: (p: { dataType: string; name: string; data: { type?: string } }) =>
      p.dataType === "edge" ? (p.data.type ?? "") : p.name },
    legend: { data: categories.map((c) => c.label), textStyle: { color: GRAFICA.textoTenue }, bottom: 0 },
    color: categories.map((c) => c.color),
    series: [{
      type: "graph",
      layout: "force",
      // Deja libre la franja de abajo para que la leyenda no tape nodos.
      top: 8, bottom: 48,
      roam: true,
      draggable: true,
      label: { show: true, position: "right", color: GRAFICA.texto, fontSize: 11 },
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
