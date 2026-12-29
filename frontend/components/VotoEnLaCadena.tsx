"use client";
import { enlaceDeTransaccion } from "@/lib/explorador";
import EnlaceAfuera from "./EnlaceAfuera";
import { useTextos } from "./Idioma";

/**
 * "Mira tu voto en la cadena": el pago del voto en el explorador público. No
 * sale si no hay transacción (un voto de práctica). El explorador enseña la
 * dirección de quien votó, así que lo dice antes; en una lista, el aviso va
 * una vez para toda la página (`sinAviso`).
 */
export default function VotoEnLaCadena({ cadena, tx, de, sinAviso }: {
  cadena: string; tx: string | null | undefined; de?: string; sinAviso?: boolean;
}) {
  const t = useTextos().cadena;
  const href = enlaceDeTransaccion(cadena, tx);
  if (!href) return null;
  return (
    <span className="voto-en-cadena">
      <EnlaceAfuera href={href}>
        {t.verVoto}
        {de && <span className="sr-only">: {de}</span>}
      </EnlaceAfuera>
      {!sinAviso && <span className="note">{t.aviso}</span>}
    </span>
  );
}
