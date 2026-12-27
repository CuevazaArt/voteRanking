import { trazos, type DeQuien } from "@/lib/avatar";

/**
 * El avatar de una wallet: su criatura, recortada en círculo (lib/avatar.ts,
 * docs/CUENTA.md). Es un dibujo de acompañamiento: el nombre va escrito al
 * lado, así que para el lector de pantalla no existe. Si va solo, pásale
 * `nombre`. Donde la dirección no se enseña se le pasa su número (`numeroDe`). Con `null` sale la silueta de quien no tiene cuenta. Sirve en el servidor y en el navegador, sin pedir nada.
 */
export default function Avatar({ address, size = 32, nombre, className }: {
  address: DeQuien | null; size?: number; nombre?: string; className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64" width={size} height={size} className={`avatar ${className ?? ""}`}
      {...(nombre ? { role: "img", "aria-label": nombre } : { "aria-hidden": true })}
    >
      {trazos(address).map((t, i) => (
        <path key={i} d={t.d} fill={t.fill ?? "none"} stroke={t.stroke} strokeWidth={t.width} strokeLinecap="round" />
      ))}
    </svg>
  );
}
