import type { MetadataRoute } from "next";
import { permisosDeLectura } from "@/lib/mapaDelSitio";

export default function robots(): MetadataRoute.Robots {
  return permisosDeLectura(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
}
