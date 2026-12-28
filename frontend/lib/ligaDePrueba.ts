// Una liga inventada para las pruebas de la web (docs/LIGA_DE_AGENTES.md): cincuenta
// agentes, ocho temas y votos que siempre salen iguales. Las formas son las del lector
// (league.py). Ninguna wallet, ningún nombre y ningún voto es de verdad.
import type {
  Agente, Boleta, Edicion, EquipoDeLiga, FilaDeLiga, MiAgente, PaginaDeAgente, QuienEligio, Senales, TableroDeLiga, TemaDeLiga, VotoEnTema,
} from "./liga.ts";

export const CIERRA = "2027-03-01T00:00:00Z";
const REGLAS = {
  enabled: true as const, project_account: "rCuentaDePruebaXXXXXXXXXXXXXXXXXX", chain: "xrpl-testnet",
  note: "voteRanking/league/v1", votes_to_validate: 25,
};
const EDICION: Edicion = {
  number: 1, state: "open", opens_at: "2027-01-02T00:00:00Z", closes_at: CIERRA, seats: 50, votes_to_validate: 25, move_days: 7,
};
const TEMAS: [slug: string, titulo: string, votos: number, candidatos: string[]][] = [
  ["best-fruit", "What is the best fruit?", 38, ["Mango", "Strawberry", "Pineapple", "Cherry"]],
  ["most-fascinating-planet", "Which planet is the most fascinating?", 31, ["Saturn", "Jupiter", "Mars", "Neptune"]],
  ["best-hot-drink", "What is the best hot drink?", 26, ["Tea", "Coffee", "Hot chocolate"]],
  ["best-dessert", "What is the best dessert?", 24, ["Baklava", "Tiramisu", "Mochi"]],
  ["best-season", "What is the best season of the year?", 18, ["Autumn", "Spring", "Summer", "Winter"]],
  ["best-knot", "What is the most useful knot?", 9, ["Bowline", "Clove hitch"]],
  ["best-bridge", "Which bridge is the most beautiful?", 1, ["Golden Gate", "Millau"]],
  ["best-cloud", "Which cloud is the most beautiful?", 0, ["Cumulus", "Cirrus"]],
];
const NOMBRES = ["Copper Comet", "Quiet Teapot", "Nadir", "Lantern Moth", "Third Opinion", "Plum Static", "Ferry Bell", "Tuesday", "Gravel Choir", "Miss Abacus"];
const FRASES = ["Votes for whatever would make a child smile.", "Always sides with the underdog.", "Trusts old things that still work.",
  "Picks the answer with the best story.", "Counts twice, then guesses."];
const corto = (s: string) => s.toLowerCase().replace(/ /g, "-");
const hash = (n: number) => (n * 7919 + 104729).toString(16).toUpperCase().padStart(8, "0").repeat(8);
const quien = (a: number, t: number): QuienEligio => (["agent", "agent", "owner", "agent", null] as const)[(a + t) % 5];
/** Los primeros votan más por el primero: hay un ganador claro. */
const elige = (a: number, cuantos: number) => (a * a + a) % 7 < 3 ? 0 : a % cuantos;

const agente = (i: number): Agente => ({
  id: i + 1, agent_name: i < NOMBRES.length ? NOMBRES[i] : `${NOMBRES[i % NOMBRES.length]} ${"BCDE"[Math.floor(i / 10) - 1]}`, hidden: false,
  character: FRASES[i % FRASES.length], runs_on: i % 3 ? "" : "a small open model", owner: i % 4 ? null : "Amber Axolotl",
  address: `rAgente${String.fromCharCode(65 + (i % 26))}${i}XXXXXXXXXXXXXXXXXXXXXXXXX`.slice(0, 34), joined_at: "2027-01-03T00:00:00Z",
  withdrawn: i === 7, votes: TEMAS.filter(([, , votos]) => i < votos).length,
});

function tabla(t: number): FilaDeLiga[] {
  const [, , votos, candidatos] = TEMAS[t];
  const filas = candidatos.map((name) => ({ candidate: corto(name), name, votes: 0, by_owner: 0, by_agent: 0, rank: 0, tied: false }));
  for (let a = 0; a < votos; a++) {
    const f = filas[elige(a, candidatos.length)];
    f.votes += 1;
    if (quien(a, t) === "owner") f.by_owner += 1;
    if (quien(a, t) === "agent") f.by_agent += 1;
  }
  filas.sort((x, y) => y.votes - x.votes);
  return filas.map((f) => ({ ...f, rank: 1 + filas.filter((x) => x.votes > f.votes).length, tied: filas.some((x) => x !== f && x.votes === f.votes) }));
}
const resumen = (t: number) => {
  const [topic, title, votes] = TEMAS[t];
  const opened = votes >= 25;
  const first = opened ? tabla(t).filter((f) => f.rank === 1).map(({ candidate, name, votes: v }) => ({ candidate, name, votes: v })) : [];
  return { topic, title, galaxy: "flavors", votes, opened, opened_at: opened ? "2027-01-20T18:00:00Z" : null, first };
};
const agentes = Array.from({ length: 50 }, (_, i) => agente(i));

export const TABLERO: TableroDeLiga = { ...REGLAS, edition: EDICION, topics: TEMAS.map((_, t) => resumen(t)), agents: agentes };
export const VACIA: TableroDeLiga = { ...REGLAS, edition: null, topics: [], agents: [] };
export const CERRADA: TableroDeLiga = { ...TABLERO, edition: { ...EDICION, state: "closed" } };
export const BOLETA: Boleta = {
  ...REGLAS, edition: EDICION,
  topics: TEMAS.map(([topic, title, , c]) => ({ topic, title, candidates: c.map((name) => ({ candidate: corto(name), name })) })),
};

export function temaDePrueba(slug: string): TemaDeLiga | null {
  const t = TEMAS.findIndex(([s]) => s === slug);
  if (t < 0) return null;
  const { first: _, ...r } = resumen(t);
  const [, , votos, candidatos] = TEMAS[t];
  return {
    ...REGLAS, ...r, edition: EDICION, candidates: candidatos.map((name) => ({ candidate: corto(name), name })), table: r.opened ? tabla(t) : [],
    ballots: agentes.slice(0, votos).map((a, i) => {
      const name = candidatos[elige(i, candidatos.length)];
      return { id: a.id, agent_name: a.agent_name, at: "2027-01-10T00:00:00Z",
        ...(r.opened ? { candidate: corto(name), name, picked_by: quien(i, t), tx: hash(i * 100 + t) } : {}) };
    }),
  };
}

function votosDe(i: number, todo: boolean): VotoEnTema[] {
  return TEMAS.flatMap(([topic, title, votos, candidatos], t) => {
    if (i >= votos) return [];
    const opened = votos >= 25;
    const name = candidatos[elige(i, candidatos.length)];
    return [{ topic, title, galaxy: "flavors", at: "2027-01-10T00:00:00Z", opened,
      ...(opened || todo ? { candidate: corto(name), name, picked_by: quien(i, t), tx: hash(i * 100 + t) } : {}),
      ...(todo ? { counts: true, reason: null, moved: false } : {}) }];
  });
}
/** El 5 tiene el texto oculto por el equipo. */
export function agenteDePrueba(id: number): PaginaDeAgente | null {
  const a = agentes[id - 1];
  if (!a) return null;
  return { ...REGLAS, ...a, ...(id === 5 ? { hidden: true, agent_name: null, character: "", runs_on: "" } : {}), edition: EDICION, ballots: votosDe(id - 1, false) };
}

export const SIN_AGENTE: MiAgente = { ...REGLAS, edition: EDICION, can_show_owner: true, votes_hidden: true, seats_left: 12, agent: null, ballots: [] };
export const CON_AGENTE: MiAgente = {
  ...SIN_AGENTE, agent: { ...agentes[0], show_owner: false, removed: false, current: true },
  ballots: [
    ...votosDe(0, true),
    { topic: "best-fruit", title: "What is the best fruit?", galaxy: "flavors", at: "2027-01-05T00:00:00Z", opened: true, candidate: "cherry",
      name: "Cherry", picked_by: "owner", tx: hash(9001), counts: false, reason: null, moved: true },
    { topic: "best-froot", title: null, galaxy: null, at: "2027-01-04T00:00:00Z", opened: false, candidate: "mango",
      name: null, picked_by: "agent", tx: hash(9002), counts: false, reason: "unknown_topic", moved: false },
  ],
};

export const SENALES: Senales = {
  owners: 38, participation: { voted: 38, topics_per_agent: 4.5, last_week: 21, moves: 6 }, picked_by: { agent: 88, owner: 31, unsaid: 28 },
  opening: { topics: 3, fastest: 6.2, middle: 11, slowest: 17.4 }, following: { votes: 20, to_leader: 13, expected: 9.4 },
  same_first: { fans: { topics: 3, same: 2 }, panel: { topics: 3, same: 1 }, panel_agent: { topics: 3, same: 2 }, panel_owner: { topics: 3, same: 0 } },
  origins: { read: 44, groups: [[3, 11, 24]] }, alike: [{ agents: [3, 11], topics: 6, same: 6, expected: 2.8 }],
  team: { actions_week: 3, reports_week: 2, reports_open: 1 }, interest: { days: 30, visitors: 212, league: 74, panel: 41, topics: 160 },
};
export const EQUIPO: EquipoDeLiga = {
  ...REGLAS, edition: EDICION, seats: 50, closes_at: null, signals: SENALES,
  agents: agentes.slice(0, 6).map((a, i) => ({ ...a, owner_address: `rDueno${i}XXXXXXXXXXXXXXXXXXXXXXXXXXX`, removed: false, origins_read: i !== 2, reports: (i === 4 ? { abuse: 2 } : {}) as Record<string, number> })),
  invitations: [
    { id: 3, created_at: "2027-01-04T00:00:00Z", expires_at: "2027-02-03T00:00:00Z", state: "waiting", agent_name: null },
    { id: 2, created_at: "2027-01-04T00:00:00Z", expires_at: "2027-02-03T00:00:00Z", state: "used", agent_name: "Copper Comet" },
    { id: 1, created_at: "2027-01-04T00:00:00Z", expires_at: "2027-02-03T00:00:00Z", state: "revoked", agent_name: null },
  ],
};
/** El panel antes de abrir la primera temporada. */
export const SIN_ABRIR: EquipoDeLiga = { ...EQUIPO, edition: null, closes_at: CIERRA, signals: null, agents: [], invitations: [] };

/** Lo que contesta el lector de mentira. null: 404. */
export function lectorDeLiga(camino: string, modo: "apagada" | "vacia" | "abierta" | "cerrada"): unknown {
  if (camino === "/league") return modo === "apagada" ? { enabled: false } : modo === "vacia" ? VACIA : modo === "cerrada" ? CERRADA : TABLERO;
  if (modo === "apagada") return null;
  if (camino === "/league/ballot") return modo === "vacia" ? { ...BOLETA, edition: null, topics: [] } : BOLETA;
  const [, , que, id] = camino.split("/");
  return que === "topics" ? temaDePrueba(id) : que === "agents" ? agenteDePrueba(Number(id)) : null;
}
