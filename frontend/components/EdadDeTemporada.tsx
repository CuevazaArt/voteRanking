"use client";
import { useState } from "react";
import { anotar } from "@/lib/fases";
import type { Member } from "@/lib/forum";
import { forumApi, ForumProblem } from "@/lib/forumApi";
import EdadParaVotar from "./EdadParaVotar";
import { useDecir, useTextos } from "./Idioma";
import { useWallet } from "./WalletProvider";

/**
 * La edad se pregunta una vez por temporada, antes del primer voto, y va con la wallet: en
 * otro navegador no se repite (docs/CUENTA.md, sección 6). Decisión del 30 de diciembre de
 * 2026. Una respuesta menor que la anterior no se guarda sin que la persona diga que la
 * equivocada era la otra. Hasta que conteste vale lo que ya había dicho.
 */
export default function EdadDeTemporada({ alCerrar, sinCuenta }: {
  alCerrar(): void;
  /** Con esa edad no hay cuenta: el servidor ya la cerró. */
  sinCuenta(): void;
}) {
  const { member, setMember, noAccount } = useWallet();
  const todos = useTextos();
  const t = todos.cuenta.edad;
  const decir = useDecir();
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState("");
  const [menor, setMenor] = useState<number | null>(null); // lo que contestó y no cuadra con lo de antes

  async function mandar(anos: number, corrige = false) {
    setOcupado(true); setFallo("");
    try {
      const { member: nuevo } = await forumApi<{ member: Member | null }>("account/age", {
        method: "POST", body: { years: anos, ...(corrige ? {} : { season: true }) },
      });
      if (nuevo) {
        anotar("edad", "answered for this season");
        setMember({ ...member!, ...nuevo });
      } else {
        await noAccount();
        sinCuenta();
      }
    } catch (err) {
      setMenor(err instanceof ForumProblem && err.code === "age_lower" ? anos : null);
      setFallo(decir(err, t.fallo));
      setOcupado(false);
    }
  }

  return (
    <EdadParaVotar titulo={t.temporada} fallo={fallo} ocupado={ocupado} volver={todos.voto.hoja.cerrar} alVolver={alCerrar}
                   alEscribir={() => { setFallo(""); setMenor(null); }} alContestar={(anos) => void mandar(anos)}>
      {menor !== null && (
        <button type="button" className="link-button" disabled={ocupado}
                onClick={() => { anotar("edad", "corrected"); void mandar(menor, true); }}>{t.corregir}</button>
      )}
    </EdadParaVotar>
  );
}
