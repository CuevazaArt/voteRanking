// Un perfil y un reto inventados, para las pruebas del sitio compilado y del navegador
// (docs/RETOS_Y_PERFIL.md). No los usa el sitio.
import { numeroDe } from "./avatar.ts";
import type { MiPerfil, MiReto, MisRetos, Perfil, Reto } from "./social.ts";

export const CODIGO_DEL_PERFIL = "fan2345abcde";
export const CODIGO_DEL_RETO = "ret2345abcde";
/** Un código para cada una de las tres frases, en su orden. */
export const CODIGOS_POR_FRASE = [CODIGO_DEL_RETO, "ret2345abcdc", "ret2345abcdd"] as const;
export const YO = "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX";
const en = (dias: number) => new Date(Date.now() + dias * 86_400_000).toISOString();
const TEMA = { topic: "most-powerful", title: "Which wizard is the most powerful?" };

/** Como lo ve quien no ha entrado (la estantería en sombra) o, `dentro`, quien ya llegó a algunas formas. */
export const perfilDePrueba = (dentro = false, con: Partial<Perfil> = {}): Perfil => ({
  code: CODIGO_DEL_PERFIL, nickname: "Violet Axolotl", avatar: numeroDe("rAlguien"), photo: null, mine: false,
  jury: [
    { id: 31, thread_id: 7, kind: "comments", lang: "en", created_at: en(-3), support: 7, topic: TEMA, backs: { candidate: "merlin", name: "Merlin" },
      excerpt: "He raised a king. Nobody else can say that, and he did it without a single dragon." },
    { id: 12, thread_id: 4, kind: "discussion", lang: "en", created_at: en(-9), support: 1, topic: null, backs: null, excerpt: "What if every wizard had to cook for the others?" },
  ],
  votes: { total: 5, rows: [
    { ...TEMA, candidate: "merlin", name: "Merlin" },
    { topic: "most-fearsome", title: "Which kaiju is the most fearsome?", candidate: "mothra", name: "Mothra" },
    { topic: "greatest-planet", title: "Which planet is the greatest?", candidate: "saturn", name: "Saturn" },
  ] },
  shelf: [
    { piece: "evolve", stage: dentro ? 3 : null }, { piece: "arrive", stage: dentro ? 2 : null }, { piece: "open", stage: dentro ? 1 : null },
    { piece: "climb", stage: null }, { piece: "distill", stage: null },
  ],
  seasons: [{ season: 2, closed: "2026-12-01", topics: 9 }, { season: 1, closed: "2026-09-01", topics: 1 }],
  ...con,
});

export const retoDePrueba = (con: Partial<Reto> = {}): Reto => ({
  ...TEMA, code: CODIGO_DEL_RETO, candidate: "merlin", name: "Merlin", nickname: "Violet Axolotl", avatar: numeroDe("rAlguien"), photo: null,
  created_at: en(-2), expires_at: en(27.5), mine: false, answer: null, ...con,
});

const persona = (nickname: string) => ({ nickname, avatar: numeroDe(nickname), photo: null });
export const miRetoDePrueba = (con: Partial<MiReto> = {}): MiReto => ({
  ...TEMA, code: CODIGO_DEL_RETO, candidate: "merlin", name: "Merlin", created_at: en(-2), expires_at: en(27.5), answers: [], ...con,
});
export const misRetosDePrueba = (): MisRetos => {
  const uno = en(-0.1), otro = en(-1);
  return {
    available: true, answers_at: uno, challenges: [
      miRetoDePrueba({ answers: [
        { ...persona("Copper Otter"), candidate: "merlin", name: "Merlin", together: true, at: uno },
        { ...persona("Lunar Capybara"), candidate: "gandalf", name: "Gandalf", together: false, at: otro },
      ] }),
      miRetoDePrueba({ code: "ret2345abcdf", topic: "most-fearsome", title: "Which kaiju is the most fearsome?", candidate: "mothra", name: "Mothra", expires_at: en(0.4) }),
    ],
  };
};

export const miPerfilDePrueba = (con: Partial<MiPerfil> = {}): MiPerfil => ({
  available: true, open: false, code: null, parts: { jury: false, seasons: false, shelf: false, votes: false }, votes_hidden: false, ...con,
});
