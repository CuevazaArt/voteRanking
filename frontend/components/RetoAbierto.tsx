"use client";
import { useEffect, useState } from "react";
import { confirmar } from "@/lib/confirmar";
import { forumApi } from "@/lib/forumApi";
import { conIdioma } from "@/lib/traduccion";
import { MIS_RETOS, rutaDelTema, rutaDelVotoPreparado, rutaDeLaSala } from "@/lib/rutas";
import { diasQueQuedan, fraseDelReto, type Reto } from "@/lib/social";
import AvatarConFoto from "./AvatarConFoto";
import { Enlace, useDecir, useIdioma, useTextos } from "./Idioma";
import PostuladoImagen from "./PostuladoImagen";
import { MandarRespuesta, recordarReto, SignoDeReto } from "./Retos";
import { useMiVotoEn } from "./useVotados";
import { useWallet } from "./WalletProvider";

/**
 * La página que abre el amigo (docs/RETOS_Y_PERFIL.md): por quién votó quien retó, y dos
 * salidas. "Estoy con X" abre el voto preparado de siempre (lib/votoPreparado.ts); "otro
 * favorito", el tema. Aquí no se vota ni se pide ninguna firma.
 */
export default function RetoAbierto({ inicial }: { inicial: Reto }) {
  const t = useTextos().social;
  const alQuitar = useTextos().confirmar.respuesta;
  const idioma = useIdioma();
  const decir = useDecir();
  const { member, ready, social } = useWallet();
  const [reto, setReto] = useState(inicial);
  const [paso, setPaso] = useState("");
  const [no, setNo] = useState(false);
  const [dias, setDias] = useState<number | null>(null);
  const status = useMiVotoEn(undefined, reto.topic);
  const [nombres, setNombres] = useState<Record<string, string>>({});
  useEffect(() => { setDias(diasQueQuedan(inicial.expires_at, Date.now())); }, [inicial.expires_at]);

  // Con sesión, el lector dice además si es suyo o si ya contestó.
  const yo = ready ? member?.address : undefined;
  useEffect(() => {
    if (!yo) return;
    let vivo = true;
    forumApi<Reto>(conIdioma(`challenges/${inicial.code}`, idioma)).then((r) => { if (vivo) setReto(r); }).catch(() => { /* se queda lo que ya se ve */ });
    return () => { vivo = false; };
  }, [yo, inicial.code, idioma]);

  // Ya votó en este tema: solo falta decidir si lo cuenta.
  const voto = status?.free_vote?.candidate;
  useEffect(() => {
    if (!voto) return;
    if (voto === reto.candidate) { setNombres({ [voto]: reto.name }); return; }
    let vivo = true;
    void import("@/lib/api").then(({ fetchRanking }) => fetchRanking(reto.topic, "today", undefined, idioma)).then(async ({ data }) => {
      const { displayName } = await import("@/lib/explorer");
      const fila = data.find((r) => r.candidate === voto);
      if (vivo && fila) setNombres({ [voto]: displayName(fila) });
    });
    return () => { vivo = false; };
  }, [voto, reto.topic, reto.candidate, reto.name, idioma]);
  const nombreDelVoto = voto ? nombres[voto] : undefined;

  async function quitar() {
    // Quitar la respuesta la borra: pregunta antes.
    if (!(await confirmar({ accion: t.enlace.quitar, texto: alQuitar }))) return;
    try {
      await forumApi(`challenges/${reto.code}/answer`, { method: "DELETE" });
      setReto({ ...reto, answer: null });
      setPaso(t.enlace.quitada);
      setNo(true);
    } catch (err) {
      setPaso(decir(err));
    }
  }

  return (
    <article className="reto-pagina">
      <p className="reto-nombre"><SignoDeReto size={30} />{t.nombres.retos[fraseDelReto(reto.code)]}</p>
      <div className="reto-quien">
        <AvatarConFoto address={reto.avatar} foto={reto.photo} size={44} />
        <p>{t.enlace.voto(reto.nickname)}</p>
      </div>
      <PostuladoImagen slug={reto.candidate} size={132} />
      <h1 lang={reto.lang_of?.name}>{reto.name}</h1>
      <p className="lead" lang={reto.lang_of?.title}>{reto.title}</p>

      {reto.mine ? (
        <>
          <p>{t.enlace.propio}</p>
          {social && <p><Enlace href={MIS_RETOS} className="button-link">{t.enlace.verRespuestas}</Enlace></p>}
        </>
      ) : reto.answer ? (
        <div className="reto-resultado" data-juntos={reto.answer.together || undefined}>
          <p role="status"><strong>{reto.answer.together ? t.enlace.juntos : t.enlace.distintos(reto.nickname, reto.answer.name)}</strong></p>
          <p className="my-actions">
            <Enlace href={rutaDeLaSala(reto.topic)} className="button-link">{t.enlace.sala}</Enlace>
            <button type="button" className="link-button" onClick={() => void quitar()}>{t.enlace.quitar}</button>
          </p>
        </div>
      ) : nombreDelVoto ? (
        <>
          {/* Con 13 a 17 años ve si coinciden, sin mandarle nada a nadie. */}
          <p className="reto-resultado" data-juntos={voto === reto.candidate || undefined}>
            <strong>{voto === reto.candidate ? t.enlace.juntos : t.enlace.distintos(reto.nickname, nombreDelVoto)}</strong>
          </p>
          {!no && member?.age === "adult" && (
            <MandarRespuesta code={reto.code} apodo={reto.nickname} nombre={nombreDelVoto} alNo={() => setNo(true)}
                             alMandar={(r) => { setReto(r); setPaso(t.responder.enviada(r.nickname)); }} />
          )}
        </>
      ) : (
        <div className="reto-elige">
          <h2>{t.enlace.pregunta}</h2>
          <Enlace href={rutaDelVotoPreparado(reto.topic, reto.candidate)} className="button-link reto-si" onClick={() => recordarReto(reto)}>
            {t.enlace.contigo(reto.name)}
          </Enlace>
          <Enlace href={rutaDelTema(reto.topic)} className="button-link secondary" onClick={() => recordarReto(reto)}>{t.enlace.otro}</Enlace>
          <p className="note">{t.enlace.como}</p>
        </div>
      )}
      <p role="status" className="note">{paso}</p>
      {dias !== null && <p className="note">{t.enlace.termina(dias)}</p>}
    </article>
  );
}
