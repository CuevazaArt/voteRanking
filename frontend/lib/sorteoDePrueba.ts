// Unos sorteos de mentira, completos y con las cuentas bien hechas, para las pruebas que
// levantan el sitio compilado (compilado/sorteo.test.ts, navegador/sorteo.test.ts). Nada de
// aquí sale en el sitio. La lista, su huella, el ganador y la pieza se calculan con las
// mismas funciones de lib/sorteo.ts, así que "Check it yourself" tiene que dar todo en verde.
import {
  elegir, nombreDeLaPieza, selloDe, semilla, sha256Hex, textoDeLaLista,
  type Acta, type DetalleDelSorteo, type Entrante, type MisSorteos, type ReglasDelSorteo, type Sorteo, type Sorteos,
} from "./sorteo.ts";

export const REGLAS: ReglasDelSorteo = { votes_per_ticket: 10, min_people: 5, first_vote_days: 7, wait_ledgers: 1000, site_entries_only: true };
const wallet = (nombre: string) => `rFan${nombre}`.padEnd(34, "X");
/** Quien tiene la sesión abierta en las pruebas de navegador. */
export const YO = wallet("DePrueba");
export const CUENTA_DEL_PROYECTO = "rProyectoDePruebaXXXXXXXXXXXXXXXXX";

/** La nota de un acta, hecha con el código del lector (draws.record_note): los datos y su imagen. */
export const NOTA_DEL_ACTA = "voteRanking  *  SEASON 1 RECORD\nSeason close: 2027-03-01T00:00:00Z\nDraws: 4  Drawn: 3  No draw: 1\nEntries: 65  Tickets: 118\nLucky ledger: 14203871\nLedger hash: A640DFF43662CC8D19462FF2FEED6424745F401555CE6CA92B307C5514925249\nRecord SHA-256: 6bb5af4b8c520e7eabd20867957cc731296af87b48753163f9801706e93dd702\nSeason Crown list SHA-256: 91d2d974dd756a9d4cc85123dd7698bce045e7e3e184be9071149021c487c502\nSeason Crown winning ticket: DE71690DBCBA1FF45B7C287F24C13387A8DBDB587FB465E5DCC26EDBBD4CE2F8:2\nPrizes have no cash value. voteRanking charges nothing.\n ..     +  '   '      '   '  +     ..\n      o       <>      <>       o\n      |\\      /\\      /\\      /|\n      | \\    /  \\    /  \\    / |\n      |  \\  /    \\  /    \\  /  |\n      |   \\/      \\/      \\/   |\n      |  +    x   <>   x    +  |\n      |________________________|\n      '========================'\n   ~ * ~  SEASON 1 IS CLOSED  ~ * ~\n Thank you, fans. On to the next one!\noo     o  '+' *        * '+'  o     oo\n       *.*'o              o'*.*";
const TEXTO_DEL_ACTA = "voteRanking/record/v1|season-close|2027-03-01T00:00:00Z|4\ncrown-2027-03-01|drawn|97|91d2d974dd756a9d4cc85123dd7698bce045e7e3e184be9071149021c487c502|14203871|A640DFF43662CC8D19462FF2FEED6424745F401555CE6CA92B307C5514925249|DE71690DBCBA1FF45B7C287F24C13387A8DBDB587FB465E5DCC26EDBBD4CE2F8:2\ntopic-2027-03-01-best-dessert|drawn|12|a03cb493243ad3fbec4f2b68f4e5d6b21443c85b333aee17589b98f5eda9f076|14203871|A640DFF43662CC8D19462FF2FEED6424745F401555CE6CA92B307C5514925249|21F32FC256127AB1C422D7825FBCBB1EF67C007ACAA558AFFB6470E72ED93646:1\ntopic-2027-03-01-best-season|void|-|-|-|-|-\ntopic-2027-03-01-greatest-volcano|drawn|9|d18ee842e18a703a05c0f3000c3bd45cea1e5326ee474d8e7b726832289f93c9|14203871|A640DFF43662CC8D19462FF2FEED6424745F401555CE6CA92B307C5514925249|01BA82C879877D351993752232CB0C5BFE140E44B6A9BF4C966151D30609C10A:1";

const base = (id: string, kind: Sorteo["kind"], con: Partial<Sorteo>): Sorteo => ({
  id, kind, state: "open", void_reason: null, opens_at: "2027-01-04T00:00:00Z", closes_at: "2027-01-11T00:00:00Z", season: 1, topic: null,
  rules: REGLAS, entries: 0, people: null, tickets: null, list_hash: null, seal_commit: "", seal_key: null, closing_ledger: null,
  lucky_ledger: null, ledger_hash: null, drawn_at: null, winner: null, treasure: null, ...con,
});

export type SorteosDePrueba = {
  /** Lo que contesta el lector en /draws. */
  sorteos: Sorteos;
  /** Lo que contesta en /draws/<id>, por id. */
  detalles: Record<string, DetalleDelSorteo>;
  /** Lo que contesta, con sesión, en /jury-room/account/draws. */
  mio: MisSorteos;
  /** El sorteo ya hecho, con su ganador y su pieza. */
  hecho: DetalleDelSorteo;
};

export async function sorteosDePrueba(): Promise<SorteosDePrueba> {
  const tx = async (n: number) => (await sha256Hex(`entrada de prueba ${n}`)).toUpperCase();
  const llave = "5f".repeat(32);
  const huellaDeLaLlave = await sha256Hex(llave);
  const otraLlave = await sha256Hex("la llave de un sorteo abierto: todavía no se publica");

  // El sorteo ya hecho: seis fans del sitio y un pago mandado directo a la red, que no participa.
  const ID = "weekly-2027-01-04";
  const CIERRA = "2027-01-04T00:00:00Z";
  const fans: [string, number][] = [[YO, 34], [wallet("Quetzal"), 21], [wallet("Narwhal"), 10], [wallet("Capybara"), 47], [wallet("Otter"), 12], [wallet("Axolotl"), 30]];
  const entrantes: Entrante[] = [];
  const boletos: string[] = [];
  const dueño = new Map<string, string>();
  for (const [i, [quien, votos]] of fans.entries()) {
    const entrada = await tx(i);
    const cuantos = Math.floor(votos / REGLAS.votes_per_ticket);
    entrantes.push({ wallet: quien, tx: entrada, at: `2027-01-0${1 + (i % 3)}T1${i}:00:00Z`, own_votes: votos, tickets: cuantos, left_out: null, seal: await selloDe(llave, quien) });
    for (let k = 1; k <= cuantos; k++) { boletos.push(`${entrada}:${k}`); dueño.set(`${entrada}:${k}`, quien); }
  }
  entrantes.push({ wallet: wallet("Directo"), tx: await tx(99), at: "2027-01-03T09:30:00Z", own_votes: 15, tickets: null, left_out: "not_from_site", seal: "" });
  const lista = [...boletos].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const textoLista = textoDeLaLista(ID, CIERRA, lista);
  const huellaLista = await sha256Hex(textoLista);
  const huellaLedger = (await sha256Hex("el ledger de la suerte de la prueba")).toUpperCase();
  const { lugar, huella } = await elegir(ID, huellaLista, huellaLedger, lista.length, 1);
  const hecho: DetalleDelSorteo = {
    ...base(ID, "weekly", {
      state: "drawn", opens_at: "2026-12-28T00:00:00Z", closes_at: CIERRA, entries: entrantes.length, people: fans.length, tickets: lista.length,
      list_hash: huellaLista, seal_commit: huellaDeLaLlave, seal_key: llave, closing_ledger: 14_200_000, lucky_ledger: 14_201_000,
      ledger_hash: huellaLedger, drawn_at: "2027-01-04T01:05:00Z",
      winner: { wallet: dueño.get(lista[lugar])!, ticket: lista[lugar], position: lugar, attempt: 1, withdrawn: false },
      treasure: { hash: huella, name: nombreDeLaPieza(huella), kind: "weekly", season: 1, candidate: null },
    }),
    entrants: entrantes, list: lista, list_text: textoLista, seed: semilla(ID, huellaLista, huellaLedger, 1), record: null,
  };

  const semanal = base("weekly-2027-01-11", "weekly", { entries: 4, seal_commit: otraLlave });
  const delTema = base("topic-2027-03-01-best-dessert", "topic", {
    opens_at: "2027-02-15T00:00:00Z", closes_at: "2027-03-01T00:00:00Z", topic: { slug: "best-dessert", title: "What's the best dessert?" }, entries: 2, seal_commit: otraLlave,
  });
  const corona = base("crown-2027-03-01", "crown", { opens_at: "2027-02-15T00:00:00Z", closes_at: "2027-03-01T00:00:00Z", entries: 9, seal_commit: otraLlave });
  const enEspera = base("weekly-2026-12-28", "weekly", {
    state: "closed", opens_at: "2026-12-21T00:00:00Z", closes_at: "2026-12-28T00:00:00Z", entries: 6, people: 6, tickets: 11,
    list_hash: await sha256Hex("una lista que espera su ledger"), seal_commit: huellaDeLaLlave, seal_key: llave, closing_ledger: 14_100_000, lucky_ledger: 14_101_000,
  });
  const sinSorteo = base("weekly-2026-12-21", "weekly", {
    state: "void", void_reason: "not_enough_people", opens_at: "2026-12-14T00:00:00Z", closes_at: "2026-12-21T00:00:00Z", entries: 3, people: 3, tickets: 4,
    list_hash: await sha256Hex("una lista corta"), seal_commit: huellaDeLaLlave, seal_key: llave,
  });
  const { entrants: _e, list: _l, list_text: _t, seed: _s, record: _r, ...hechoEnLista } = hecho;

  const acta: Acta = {
    closes_at: "2026-12-01T00:00:00Z", text: TEXTO_DEL_ACTA, hash: await sha256Hex(TEXTO_DEL_ACTA), account: null, tx: null, ledger: null, validated_at: null,
    note: NOTA_DEL_ACTA,
  };
  const sorteos: Sorteos = {
    enabled: true, chain: "xrpl-testnet", project_account: CUENTA_DEL_PROYECTO, rules: { ...REGLAS, season_close_days: 14, adults_only: true }, entry_drops: 1,
    record_account: null, open: [semanal, delTema, corona], waiting: [enEspera], recent: [hechoEnLista, sinSorteo], records: [acta],
  };
  const mio: MisSorteos = {
    own_votes: 34, votes_per_ticket: REGLAS.votes_per_ticket, tickets: 3, first_vote_at: "2026-12-05T18:00:00Z", banned: false, votes_hidden: true, adults_only: true,
    draws: [
      { ...semanal, mine: { entered: false, tx: null, tickets: 3, can_enter: true, why_not: null } },
      { ...delTema, mine: { entered: true, tx: await tx(7), tickets: 1, can_enter: false, why_not: null } },
      { ...corona, mine: { entered: false, tx: null, tickets: 3, can_enter: false, why_not: "too_new" } },
    ],
    treasures: [hechoEnLista],
  };
  const abierto: DetalleDelSorteo = { ...semanal, entrants: [], list: [], list_text: null, seed: null, record: null };
  return { sorteos, detalles: { [ID]: hecho, [semanal.id]: abierto }, mio, hecho };
}

/** Lo que contesta el lector de mentira a una dirección, o null si no la conoce. `encendido`: si el sorteo está prendido. */
export function respuestaDelLector(datos: SorteosDePrueba, camino: string, encendido: boolean): unknown {
  if (camino === "/draws") {
    return encendido ? datos.sorteos : { ...datos.sorteos, enabled: false, open: [], waiting: [], recent: [], records: [] };
  }
  const id = /^\/draws\/([a-z0-9-]+)$/.exec(camino)?.[1];
  return encendido && id ? datos.detalles[id] ?? null : null;
}
