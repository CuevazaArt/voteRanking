"use client";
import { tarjetaDeLaEstanteria, type Misiones as Datos } from "@/lib/misiones";
import { MISIONES, rutaDelTema } from "@/lib/rutas";
import Avatar from "./Avatar";
import BotonCompartir from "./Compartir";
import { SellosKeenEye } from "./EstadoDeCuenta";
import EsperaDeXaman from "./EsperaDeXaman";
import { Fecha } from "./Fecha";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import Rico from "./Rico";
import Tesoros from "./Tesoros";
import { useMisiones } from "./useMisiones";
import { useAlAcercarse, useWallet } from "./WalletProvider";

// Los trofeos (docs/MISIONES.md): un sello por temporada cerrada y uno por cada
// tema donde votó. Son de quien tiene la sesión abierta.

export default function Trofeos() {
  const todos = useTextos();
  const t = todos.misiones;
  const estado = useMisiones();
  if (estado.fase === "visita") return <Puerta />;
  if (estado.fase === "cargando") return <p className="note" aria-live="polite">{t.estanteria.cargando}</p>;
  if (estado.fase === "falla") {
    return (
      <>
        <p className="sheet-error" role="alert" data-suena="error">{t.estanteria.sinLector}</p>
        <p className="my-actions"><button type="button" onClick={estado.reintentar}>{todos.acceso.elegir.otraVez}</button></p>
      </>
    );
  }
  if (estado.datos.banned) return <p className="sanction-notice" role="status">{t.estanteria.sancionada}</p>;
  return (
    <>
      <Temporadas datos={estado.datos} />
      <SellosKeenEye />
      <Sellos datos={estado.datos} />
      {/* Los Treasures del sorteo (docs/SORTEO.md): con el sorteo apagado no sale nada. */}
      <Tesoros />
    </>
  );
}

function Puerta() {
  const todos = useTextos();
  const wallet = useWallet();
  const acercarse = useAlAcercarse();
  const enPractica = Boolean(wallet.address && wallet.connector.practice);
  return (
    <section className="card my-door">
      <p>{enPractica ? todos.momento.practica : todos.misiones.trofeos.sinWallet}</p>
      {!enPractica && (
        <p className="my-actions">
          <button type="button" disabled={wallet.busy} onClick={() => void wallet.connect()} {...acercarse}>
            {wallet.busy ? todos.wallet.conectando : wallet.address ? todos.cuenta.estado.vencida
              : wallet.connector.practice ? todos.wallet.practica : todos.wallet.conectar}
          </button>
          <EsperaDeXaman />
        </p>
      )}
      {wallet.error && <p className="sheet-error" role="alert">{wallet.error}</p>}
    </section>
  );
}

/** Un sello por temporada cerrada, con la imagen de la estantería de ese día. */
function Temporadas({ datos }: { datos: Datos }) {
  const t = useTextos().misiones;
  const idioma = useIdioma();
  return (
    <section className="card" aria-labelledby="temporadas-titulo">
      <h2 id="temporadas-titulo">{t.temporadas.titulo}</h2>
      <p>{t.temporadas.entrada}</p>
      {datos.seasons.length === 0 && datos.season_ends_at && (
        <p className="note"><Rico frase={t.temporadas.primero} con={{ fecha: <Fecha iso={datos.season_ends_at} hora /> }} /></p>
      )}
      {datos.seasons.length > 0 && (
        <ul className="sellos-temporada">
          {datos.seasons.map((s) => (
            <li key={s.closed}>
              <span className="sello-temporada" aria-hidden="true">{s.season}</span>
              <div>
                <h3>{t.temporadas.sello(s.season)}</h3>
                <p className="note"><Fecha iso={s.ends_at} /></p>
                <p>{t.temporadas.detalle(s.topics, s.votes)}</p>
                <BotonCompartir
                  breve sobre={t.temporadas.sello(s.season)} etiqueta={t.temporadas.compartir(s.season)}
                  destino={`${MISIONES}?piece=shelf`} imagen={tarjetaDeLaEstanteria(s.closed, idioma)}
                  texto={t.compartir.estanteria(s.season)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Un sello por cada tema donde votó, con su avatar y su favorito. */
function Sellos({ datos }: { datos: Datos }) {
  const t = useTextos().misiones;
  const { address } = useWallet();
  if (!address) return null;
  return (
    <section className="card" aria-labelledby="sellos-titulo">
      <h2 id="sellos-titulo">{t.sellos.titulo}</h2>
      <p>{datos.stamps.length ? t.sellos.entrada : t.trofeos.vacio}</p>
      {datos.stamps.length > 0 && <ul className="sellos">
        {datos.stamps.map((s) => (
          <li key={`${s.galaxy}/${s.topic}`}>
            <span className="sello-dibujo">
              <PostuladoImagen slug={s.candidate} size={64} />
              <Avatar address={address} size={30} />
            </span>
            <Enlace href={rutaDelTema(s.topic)}>{s.title}</Enlace>
            <span className="note"><Rico frase={t.sellos.favorito} con={{ nombre: <strong>{s.name}</strong> }} /></span>
          </li>
        ))}
      </ul>}
    </section>
  );
}
