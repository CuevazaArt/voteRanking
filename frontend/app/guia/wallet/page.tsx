import Link from "next/link";

export const metadata = {
  title: "Crea tu wallet de prueba",
  description: "Cómo tener una wallet Xaman en la Testnet de XRPL para votar en voteRanking, sin dinero real.",
};

// Guía corta para quien nunca ha usado una wallet. Los pasos son los de la
// ayuda oficial de Xaman (revisados el 14 de diciembre de 2026); si la app
// cambia, manda la ayuda oficial.
export default function WalletGuide() {
  return (
    <article className="guide">
      <h1>Crea tu wallet de prueba</h1>
      <p className="lead">
        Para votar necesitas una wallet. En esta etapa todo ocurre en la Testnet de XRPL: una red de
        ensayo donde el XRP es de prueba y no vale dinero. No necesitas comprar nada.
      </p>

      <section className="card" aria-labelledby="pasos-titulo">
        <h2 id="pasos-titulo">Seis pasos</h2>
        <ol>
          <li>
            Instala <strong>Xaman</strong> en tu celular desde la tienda de aplicaciones oficial y crea una
            cuenta nueva dentro de la app. Usa una cuenta nueva solo para pruebas, no una donde tengas XRP real.
          </li>
          <li>
            Xaman te dará unas palabras o números secretos para recuperar tu cuenta. Guárdalos en papel.
            <strong> Nunca los compartas</strong>: ni voteRanking ni nadie de soporte te los va a pedir.
          </li>
          <li>
            En Xaman abre <strong>Settings</strong>, luego <strong>Advanced</strong>, y enciende
            <strong> Developer mode</strong>.
          </li>
          <li>
            Vuelve al inicio, toca el botón de red (arriba a la derecha) y elige <strong>XRPL Testnet</strong>.
          </li>
          <li>
            Toca <strong>Activate your account</strong> y sigue las indicaciones. Al terminar verás XRP de
            prueba en tu cuenta. Si la app no te lo ofrece, puedes pedirlo en la{" "}
            <a href="https://xrpl.org/resources/xrp-faucets" rel="noopener noreferrer">llave de XRP de prueba de xrpl.org</a>.
          </li>
          <li>
            Regresa a voteRanking, abre un ranking y toca <strong>Votar</strong>. La página te pedirá
            conectar Xaman y firmar ahí tu voto.
          </li>
        </ol>
        <p className="note">
          Los nombres de los menús están en inglés porque así aparecen en Xaman. Si algo no coincide, sigue la{" "}
          <a href="https://help.xaman.app" rel="noopener noreferrer">ayuda oficial de Xaman</a>.
        </p>
      </section>

      <section className="card" aria-labelledby="dudas-titulo">
        <h2 id="dudas-titulo">Dudas comunes</h2>
        <h3>¿Cuesta algo votar?</h3>
        <p>
          Tu primer voto de cada temporada es gratis y lo puedes mover. Los votos extra se pagan con XRP de
          prueba, que no vale dinero. Cada voto es un pago mínimo en la Testnet con una nota que dice por
          quién votas: por eso cualquiera puede contar los votos.
        </p>
        <h3>¿Puedo explorar sin wallet?</h3>
        <p>Sí. Los rankings, las gráficas y la historia se ven sin conectar nada. La wallet solo se usa para votar.</p>
        <h3>¿Qué ve voteRanking de mi wallet?</h3>
        <p>
          Solo tu dirección pública y los votos que firmas. Nunca tus claves: la firma ocurre dentro de Xaman.
        </p>
      </section>

      <p><Link href="/#rankings" className="button-link">Ver los rankings</Link></p>
    </article>
  );
}
