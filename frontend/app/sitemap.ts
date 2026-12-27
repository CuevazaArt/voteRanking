import type { MetadataRoute } from "next";
import { fetchTopics } from "@/lib/api";
import { mapaDelSitio } from "@/lib/mapaDelSitio";

// Un tema nuevo aparece en el mapa en menos de una hora.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data, demo } = await fetchTopics();
  // Sin servidor llegan temas de ejemplo: no se anuncian páginas que no existen.
  return mapaDelSitio(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000", demo ? [] : data.map((t) => t.topic));
}
