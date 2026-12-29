import MuestraDeEscenas from "@/components/MuestraDeEscenas";
import { alternativas, textos } from "@/lib/i18n";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  // Solo la abre el admin (components/SoloElAdmin.tsx): para los demás es la página de "no existe",
  // y ese es el título que manda el servidor. No se ofrece a los buscadores.
  return { title: textos(lang).noEncontrado.titulo, robots: { index: false, follow: false }, alternates: { languages: alternativas("/animations") } };
}

// Las animaciones de prueba, con datos inventados. La muestra se arma en el
// navegador y solo para el admin (components/MuestraDeEscenas.tsx).
export default function AnimacionesDePrueba() {
  return <MuestraDeEscenas />;
}
