// Aviso cuando la página muestra datos de ejemplo porque el lector no responde.
export default function DemoNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p className="demo" role="status">
      Datos de ejemplo: el lector de la cadena no está conectado todavía, así que estos votos son inventados.
    </p>
  );
}
