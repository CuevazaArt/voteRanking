"use client";
import { useEffect, useRef, useState } from "react";
import { celebrate, celebrateConfirmed } from "@/lib/celebrate";
import { etapasDe } from "@/lib/misiones/dibujos";
import type { Premio } from "@/lib/misiones/premio";
import { notasDePieza } from "@/lib/misiones/sonidos";
import { tiemposDelMomento, type Fase } from "@/lib/momento";
import { useReducedMotion } from "@/lib/motion";
import { audition, soundEnabled } from "@/lib/sound";
import { useTextos } from "./Idioma";
import { EscenaDelFan, PremioDelFan, type Momento } from "./MomentoDelFan";

// La muestra del momento del fan en la página de prueba de las fiestas
// (/parties): lo mismo que sale en la hoja del voto al confirmarse, con datos
// inventados, para verlo sin votar. Nada de aquí vota ni escribe.

const FAN = { address: "rMuestraDeVoteRankingXXXXXXXXXXXXXX", apodo: "Whistling Parrot" };
const FAVORITO = { slug: "axolotl", nombre: "Axolotl" };
const SIN_PREMIO: Premio = { subieron: [], cuantas: 0, avance: null, sello: null, completo: false };
// Las piezas de la muestra van al principio de su camino, o en sombra: la
// evolución de cada pieza es secreta. La página abre solo para el admin desde el
// 28 de diciembre de 2026, pero su código viaja con el del sitio: siguen así.
const CASOS = {
  crece: {
    ...SIN_PREMIO, cuantas: 1, subieron: [{ piece: "evolve", de: 1, a: 2, next: { stage: 3, at: 11, missing: 5 } }],
    sello: {
      galaxy: "animals", galaxy_name: "Animals", topic: "most-amazing", title: "Which animal is the most amazing?",
      first_vote: "2026-12-22T00:00:00Z", last_vote: "2026-12-22T00:00:00Z", votes: 1, candidate: FAVORITO.slug, name: FAVORITO.nombre, season: 1,
    },
  },
  termina: { ...SIN_PREMIO, cuantas: 1, completo: true, subieron: [{ piece: "arrive", de: etapasDe("arrive") - 1, a: etapasDe("arrive"), next: null }] },
  cerca: { ...SIN_PREMIO, avance: { piece: "build", stage: 2, next: { stage: 3, at: 4, missing: 1 }, antes: 2, ahora: 3 } },
} satisfies Record<string, Premio>;
type Caso = keyof typeof CASOS;

export default function MomentoDeMuestra() {
  const t = useTextos().fiestasPrueba.momento;
  const quieto = useReducedMotion();
  const [caso, setCaso] = useState<Caso | null>(null);
  const [fase, setFase] = useState<Fase>("espera");
  const citas = useRef<ReturnType<typeof setTimeout>[]>([]);
  const limpia = () => { citas.current.forEach(clearTimeout); citas.current = []; };
  useEffect(() => limpia, []);

  function sale(cual: Caso) {
    limpia();
    setCaso(cual);
    const premio = CASOS[cual];
    const alPremio = () => {
      setFase("premio");
      // Como en la hoja del voto: si una pieza se terminó, la fiesta sube de nivel; si creció, suena su tonada.
      const [primera] = premio.subieron;
      if (premio.completo) void celebrate(5);
      else if (primera && soundEnabled()) audition(notasDePieza(primera.piece, primera.a));
    };
    if (quieto) return alPremio();
    setFase("espera");
    void celebrateConfirmed(1);
    const { avatar, premio: cuando } = tiemposDelMomento(1);
    citas.current = [setTimeout(() => setFase("entra"), avatar * 1000), setTimeout(alPremio, cuando * 1000)];
  }

  const momento: Momento = { fase, premio: caso && CASOS[caso], frase: "", ponFrase: () => undefined, otroVoto: () => false };
  return (
    <>
      <ul className="fiestas-voto fiestas-momento">
        {(Object.keys(CASOS) as Caso[]).map((c) => (
          <li key={c}><button type="button" onClick={() => sale(c)}>{t[c]}</button></li>
        ))}
      </ul>
      {caso && (
        <div className="momento-muestra" key={caso}>
          <EscenaDelFan momento={momento} slug={FAVORITO.slug} nombre={FAVORITO.nombre} color="var(--rosa)" muestra={FAN} />
          <PremioDelFan momento={momento} topic="most-amazing" candidate={FAVORITO.slug} nombre={FAVORITO.nombre}
                        practica={false} alSalir={() => undefined} muestra={FAN} />
        </div>
      )}
    </>
  );
}
