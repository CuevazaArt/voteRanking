"use client";
import { useEffect, useState } from "react";
import { extracto } from "@/lib/comentarios";
import { forumApi } from "@/lib/forumApi";
import { direccionDeRespuesta } from "@/lib/respuestas";
import { rutaDelTema } from "@/lib/rutas";
import type { MensajeDelPerfil, Perfil } from "@/lib/social";
import AvatarConFoto from "./AvatarConFoto";
import { Fecha } from "./Fecha";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import PiezaDeMision from "./PiezaDeMision";
import PostuladoImagen from "./PostuladoImagen";
import Rico from "./Rico";
import { useWallet } from "./WalletProvider";

/**
 * La página pública de un fan (docs/RETOS_Y_PERFIL.md): solo las partes que prendió. Llega del
 * servidor como la ve quien no ha entrado, con la estantería en sombra; con sesión se vuelve a
 * pedir, y salen las formas a las que quien mira ya llegó.
 */
export default function PerfilPublico({ inicial }: { inicial: Perfil }) {
  const todos = useTextos();
  const t = todos.social.pagina;
  const idioma = useIdioma();
  const { member, ready } = useWallet();
  const [perfil, setPerfil] = useState(inicial);
  const yo = ready ? member?.address : undefined;
  useEffect(() => {
    if (!yo) { setPerfil(inicial); return; }
    let vivo = true;
    forumApi<Perfil>(`profiles/${inicial.code}?lang=${idioma}`).then((p) => { if (vivo) setPerfil(p); }).catch(() => { /* se queda como la ve quien no ha entrado */ });
    return () => { vivo = false; };
  }, [yo, inicial, idioma]);

  const { jury, seasons, shelf, votes } = perfil;
  const nada = !jury && !seasons && !shelf && !votes;
  return (
    <div className="perfil">
      <header className="perfil-cabeza">
        <AvatarConFoto address={perfil.avatar} foto={perfil.photo} size={96} />
        <div>
          <p className="perfil-nombre">{todos.social.nombres.perfil}</p>
          <h1>{perfil.nickname}</h1>
          {perfil.wallet && <code>{perfil.wallet}</code>}
        </div>
      </header>
      {perfil.mine && <p className="perfil-tuya">{t.tuya}{shelf && <> {t.tuyaEstanteria}</>}</p>}
      {nada && <p className="card">{t.nada}</p>}
      {jury && (
        <section className="card" aria-labelledby="perfil-jurado">
          <h2 id="perfil-jurado">{t.jurado.titulo}</h2>
          {jury.length === 0 ? <p>{t.jurado.vacio}</p> : <ul className="mis-dichos">{jury.map((m) => <Mensaje key={m.id} m={m} />)}</ul>}
        </section>
      )}
      {votes && (
        <section className="card" aria-labelledby="perfil-votos">
          <h2 id="perfil-votos">{t.votos.titulo}</h2>
          {votes.rows.length === 0 && <p>{t.votos.vacio}</p>}
          <ul className="perfil-votos">
            {votes.rows.map((v) => (
              <li key={v.topic}>
                <PostuladoImagen slug={v.candidate} size={64} />
                <span>
                  <strong lang={v.lang_of?.name}>{v.name}</strong>
                  <Enlace href={rutaDelTema(v.topic)}><span lang={v.lang_of?.title}>{v.title}</span></Enlace>
                </span>
              </li>
            ))}
          </ul>
          {votes.total > votes.rows.length && <p className="note">{t.votos.mas(votes.total - votes.rows.length)}</p>}
        </section>
      )}
      {shelf && <Repisas shelf={shelf} sinEntrar={ready && !member} mine={perfil.mine} apodo={perfil.nickname} />}
      {seasons && (
        <section className="card" aria-labelledby="perfil-sellos">
          <h2 id="perfil-sellos">{t.sellos.titulo}</h2>
          {seasons.length === 0 && <p>{t.sellos.vacio}</p>}
          <ul className="sellos-temporada perfil-sellos">
            {seasons.map((s) => (
              <li key={s.closed}>
                <span className="sello-temporada" aria-hidden="true">{s.season}</span>
                <div>
                  <h3>{t.sellos.sello(s.season)}</h3>
                  <p className="note"><Fecha iso={s.closed} /></p>
                  <p>{t.sellos.temas(s.topics)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!perfil.mine && <p className="note"><Enlace href="/contact">{t.reportar}</Enlace></p>}
    </div>
  );
}

function Mensaje({ m }: { m: MensajeDelPerfil }) {
  const t = useTextos().social.pagina.jurado;
  return (
    <li className="mi-dicho">
      {m.topic && <p className="note" lang={m.topic.lang_of?.title}>{m.topic.title}</p>}
      <p lang={m.lang}>{extracto(m.excerpt, 280)}</p>
      <p className="mi-dicho-pie">
        {m.backs && <span><Rico frase={t.defiende} con={{ nombre: <strong lang={m.backs.lang_of?.name}>{m.backs.name}</strong> }} /></span>}
        {m.support > 0 && <span>{t.apoyos(m.support)}</span>}
        <Enlace href={direccionDeRespuesta({ ...m, topic: m.topic && { slug: m.topic.topic } })}>{t.leer}</Enlace>
      </p>
    </li>
  );
}

/** La estantería "según quien mira": una forma a la que quien mira no ha llegado sale en sombra, sin decir cuál es. */
function Repisas({ shelf, sinEntrar, mine, apodo }: { shelf: NonNullable<Perfil["shelf"]>; sinEntrar: boolean; mine: boolean; apodo: string }) {
  const todos = useTextos();
  const t = todos.social.pagina.estanteria;
  const m = todos.misiones;
  const hay = shelf.some((p) => p.stage === null);
  return (
    <section className="card" aria-labelledby="perfil-estanteria">
      <h2 id="perfil-estanteria">{t.titulo}</h2>
      {shelf.length === 0 && <p>{t.vacio}</p>}
      {/* Primero de quién son las piezas y por qué hay sombras: si no, parece hablar de la estantería de quien mira. */}
      {hay && !mine && <p className="note">{(sinEntrar ? t.entra : t.nota)(apodo)}</p>}
      <ul className="repisas">
        {shelf.map((p) => (
          <li key={p.piece}>
            {/* La sombra usa siempre la primera forma: el dibujo tampoco delata hasta dónde llegó. */}
            <PiezaDeMision pieza={p.piece} etapa={p.stage ?? 1} size={72} quieta velada={p.stage === null} />
            <span className="repisa-nombre">{m.piezas[p.piece].nombre}</span>
            <span className="repisa-etapa">{p.stage === null ? t.sombra : m.pieza.forma(p.stage)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
