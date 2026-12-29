import MuestraDeFiestas from "@/components/MuestraDeFiestas";
import { alternativas, textos } from "@/lib/i18n";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  // Solo la abre el admin (components/SoloElAdmin.tsx): para los demás es la página de "no existe",
  // y ese es el título que manda el servidor. No se ofrece a los buscadores.
  return { title: textos(lang).noEncontrado.titulo, robots: { index: false, follow: false }, alternates: { languages: alternativas("/parties") } };
}

// Las fiestas de prueba, con números de ejemplo. La muestra se arma en el
// navegador y solo para el admin (components/MuestraDeFiestas.tsx).
export default function FiestasDePrueba() {
  return <MuestraDeFiestas />;
}
