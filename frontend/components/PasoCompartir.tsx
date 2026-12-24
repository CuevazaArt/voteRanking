"use client";
import { useEffect, useState } from "react";
import { avanzarGuia, type Votado } from "@/lib/guiaDelVoto";
import { rutaDelVoto } from "@/lib/rutas";
import { cue } from "@/lib/sound";
import Chispa from "./Chispa";
import { HojaDeCompartir, IconoCompartir, useCompartir } from "./Compartir";
import { useTextos } from "./Idioma";
import { medir } from "./Medicion";

/**
 * El paso de compartir de la guía, en la mitad del voto de la barra. En el
 * teléfono abre el menú del sistema con la imagen de "Voté por X"; en la
 * computadora, la hoja con las redes. Al cerrar cualquiera de los dos, la guía
 * sigue: compartir es opcional.
 */
export default function PasoCompartir({ voto, alTerminar }: {
  voto: Votado;
  /** Este botón se va: quien lo puso decide a dónde pasa el foco. */
  alTerminar(): void;
}) {
  const todos = useTextos();
  const t = todos.acceso;
  const que = { destino: rutaDelVoto(voto.topic, voto.candidate), texto: todos.voto.hoja.compartir(voto.name) };
  const { modo, preparar, alAcercarse, abrir } = useCompartir(que);
  const [abierta, setAbierta] = useState(false);
  // La guía acaba de señalarlo: la imagen se va pidiendo, para que el menú abra al tocar.
  useEffect(() => { if (modo === "menu") void preparar(); }, [modo, preparar]);
  const seguir = () => { avanzarGuia("compartir"); alTerminar(); };
  async function compartir() {
    cue("tap");
    if (modo === "enlace") return setAbierta(true);
    medir("share", "menu");
    const resultado = await abrir();
    if (resultado === "falla" || resultado === "repetir") setAbierta(true);
    else seguir();
  }
  return (
    <>
      <button type="button" className="barra-voto destello" data-ev="aqui" onClick={() => void compartir()} {...alAcercarse}>
        <span className="barra-sello" aria-hidden="true"><IconoCompartir /></span>
        <span className="barra-texto">
          <span className="barra-ceja">{t.siguientePaso}</span>{" "}
          <span className="barra-dice">{t.sigue.compartelo}</span>
        </span>
        <Chispa />
      </button>
      <HojaDeCompartir {...que} abierta={abierta} sobre={voto.name} onClose={() => { setAbierta(false); seguir(); }} />
    </>
  );
}
