"use client";
import { useState } from "react";
import { REPORT_REASONS } from "@/lib/forum";
import { forumApi } from "@/lib/forumApi";
import { say } from "@/lib/sound";
import { ForumDoor, useForum } from "./ForumSession";
import { useTextos } from "./Idioma";
import { useDecirDeLiga } from "./MiAgente";

/** Avisar al equipo del nombre o el carácter de un agente. No oculta nada solo (docs/LIGA_DE_AGENTES.md). */
export default function ReportarAgente({ id }: { id: number }) {
  const todos = useTextos();
  const t = todos.liga.agentes;
  const decir = useDecirDeLiga();
  const { member } = useForum();
  const [motivo, setMotivo] = useState("");
  const [estado, setEstado] = useState<"" | "va" | "listo">("");
  const [problema, setProblema] = useState("");

  async function manda() {
    setEstado("va");
    setProblema("");
    try {
      await forumApi(`league/agents/${id}/report`, { method: "POST", body: { reason: motivo } });
      setEstado("listo");
      say("chico");
    } catch (err) {
      setProblema(decir(err));
      setEstado("");
    }
  }

  if (estado === "listo") return <p role="status">{t.enviado}</p>;
  return (
    <details className="liga-reporte">
      <summary>{t.reportar}</summary>
      {!member ? <ForumDoor /> : (
        <form className="forum-form" onSubmit={(e) => { e.preventDefault(); void manda(); }}>
          <label htmlFor="motivo-agente">{t.motivo}</label>
          <select id="motivo-agente" required value={motivo} onChange={(e) => setMotivo(e.target.value)}>
            <option value="" />
            {REPORT_REASONS.map((r) => <option key={r} value={r}>{todos.foro.motivos[r]}</option>)}
          </select>
          {problema && <p className="sheet-error" role="alert">{problema}</p>}
          <button type="submit" disabled={!motivo || estado === "va"}>{t.enviar}</button>
        </form>
      )}
    </details>
  );
}
