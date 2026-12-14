import Link from "next/link";
import SearchBox from "@/components/SearchBox";

export default function NotFound() {
  return (
    <>
      <h1>No encontramos esa página</h1>
      <p>Puede que el ranking no exista todavía o que la dirección tenga un error. Prueba a buscarlo:</p>
      <SearchBox />
      <p><Link href="/">Volver a la portada</Link></p>
    </>
  );
}
