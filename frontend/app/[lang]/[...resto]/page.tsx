import { notFound } from "next/navigation";

// Cualquier dirección que no sea una página del sitio: se responde con la
// página de "no existe" en el idioma de la ruta (not-found.tsx de al lado).
export default function Resto() {
  notFound();
}
