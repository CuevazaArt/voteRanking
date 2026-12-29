import MuestraDeTeatro from "@/components/MuestraDeTeatro";
import { alternativas, textos } from "@/lib/i18n";

type Params = Promise<{ lang: string }>;
type SearchParams = Promise<{ view?: string | string[]; ver?: string | string[]; pieces?: string | string[] }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  // Solo la abre el admin (components/SoloElAdmin.tsx): para los demás es la página de "no existe",
  // y ese es el título que manda el servidor. No se ofrece a los buscadores.
  return { title: textos(lang).noEncontrado.titulo, robots: { index: false, follow: false }, alternates: { languages: alternativas("/theater") } };
}

// El teatro de prueba, con una contienda inventada. Aquí solo se pasa lo que
// pide la dirección (`?view=calm`, `?pieces=1000`): la muestra se arma en el
// navegador y solo para el admin (components/MuestraDeTeatro.tsx).
export default async function TeatroDePrueba({ searchParams }: { searchParams: SearchParams }) {
  const { view, ver, pieces } = await searchParams;
  return <MuestraDeTeatro view={view} ver={ver} pieces={pieces} />;
}
