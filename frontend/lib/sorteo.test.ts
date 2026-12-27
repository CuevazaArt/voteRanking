import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import {
  ADJETIVOS, boletosEnOrden, comprobar, COSAS, dibujoDelTreasure, elegir, esHuella, horaDeLista, nombreDeLaPieza, rutaDelSorteo, selloDe, semilla,
  sha256Hex, textoDeLaLista, tonadaDe, walletCorta, type DetalleDelSorteo, type Entrante,
} from "./sorteo.ts";

// Los mismos ejemplos con los que se prueba el lector (indexer/tests/test_sorteo.py):
// si el navegador y el servidor no hicieran la misma cuenta, "Check it yourself" mentiría.
const SEMANA = "weekly-2027-01-04";
const BOLETOS = [`${"AB".repeat(32)}:1`, `${"CD".repeat(32)}:1`, `${"CD".repeat(32)}:2`, `${"0F".repeat(32)}:1`, `${"EE".repeat(32)}:1`];
const LISTA = "825409539df026fd7ed62f79f82e33aa725fc3a593c6eeb27437b39c609403ab"; // la calculó draws.py
const LEDGER = "9F".repeat(32);

test("la lista va en orden, un boleto por renglón, y su huella es la del lector", async () => {
  const texto = textoDeLaLista(SEMANA, "2027-01-04T00:00:00+00:00", BOLETOS);
  assert.equal(texto.split("\n")[0], "voteRanking/draw/v1|weekly-2027-01-04|2027-01-04T00:00:00Z|5");
  assert.deepEqual(texto.split("\n").slice(1), [BOLETOS[3], BOLETOS[0], BOLETOS[1], BOLETOS[2], BOLETOS[4]]);
  assert.equal(await sha256Hex(texto), LISTA);
  assert.equal(horaDeLista("2027-03-01T00:00:00.000Z"), "2027-03-01T00:00:00Z");
});

test("la cuenta del ganador es la misma que hace el lector", async () => {
  assert.equal(semilla(SEMANA, LISTA, LEDGER.toLowerCase()), `voteRanking/draw/v1|${SEMANA}|${LISTA}|${LEDGER}|1`);
  assert.deepEqual(await elegir(SEMANA, LISTA, LEDGER, 5), { lugar: 4, huella: "17966685b9afc8c3debb207442758852aa80e2cc350e449f8e80f1d802023124" });
  // Quien ya había ganado cede su turno: mismo ledger, intento siguiente.
  assert.deepEqual(await elegir(SEMANA, LISTA, LEDGER, 5, 2), { lugar: 2, huella: "92274f2b0e69982f38e536fb9b279375ab39a7bc0e0b49dae47036d12306b42e" });
  assert.equal((await elegir(SEMANA, LISTA, LEDGER, 5, 3)).lugar, 1);
  await assert.rejects(elegir(SEMANA, LISTA, LEDGER, 0));
});

// La llave de sellos de un sorteo de prueba y su huella, calculadas con Python (hashlib, hmac).
const LLAVE = "5f".repeat(32);
const HUELLA_DE_LA_LLAVE = createHash("sha256").update(LLAVE).digest("hex");
const REGLAS = { weeks_per_ticket: 3, min_people: 5, first_vote_days: 7, wait_ledgers: 1000, site_entries_only: true };
const entrante = (wallet: string, seal: string, left_out: Entrante["left_out"] = null): Entrante =>
  ({ wallet, tx: "AB".repeat(32), at: "2026-12-29T10:00:00Z", weeks: 3, tickets: left_out ? 0 : 1, left_out, seal });

const sorteo = (cambios: Partial<DetalleDelSorteo> = {}) => ({
  rules: REGLAS, seal_commit: HUELLA_DE_LA_LLAVE, seal_key: LLAVE as string | null, entrants: [] as Entrante[],
  id: SEMANA, kind: "weekly" as const, closes_at: "2027-01-04T00:00:00Z", list: [...BOLETOS].sort(), list_hash: LISTA, ledger_hash: LEDGER,
  winner: { wallet: "rFan", ticket: BOLETOS[4], position: 4, attempt: 1, withdrawn: false },
  treasure: { hash: "17966685b9afc8c3debb207442758852aa80e2cc350e449f8e80f1d802023124", name: "Velvet Garden", kind: "weekly" as const, season: 1, candidate: null },
  ...cambios,
});

test("repetir la cuenta dice si todo cuadra, y qué no", async () => {
  const bien = await comprobar(sorteo());
  assert.deepEqual([bien.lista, bien.ganador, bien.pieza, bien.lugar, bien.boleto], [true, true, true, 4, BOLETOS[4]]);
  // Una lista con un boleto de más ya no tiene la huella anunciada.
  const otraLista = await comprobar(sorteo({ list: [...BOLETOS, `${"11".repeat(32)}:1`] }));
  assert.deepEqual([otraLista.lista, otraLista.ganador], [false, false]);
  // Otro ganador que el que señala la cuenta.
  const otro = await comprobar(sorteo({ winner: { wallet: "rOtro", ticket: BOLETOS[0], position: 0, attempt: 1, withdrawn: false } }));
  assert.deepEqual([otro.lista, otro.ganador], [true, false]);
  // Otra pieza que la que sale de la huella.
  assert.equal((await comprobar(sorteo({ treasure: { ...sorteo().treasure, hash: "0".repeat(64) } }))).pieza, false);
  // Sin sortear todavía: solo se comprueba la lista.
  const antes = await comprobar(sorteo({ winner: null, ledger_hash: null, treasure: null }));
  assert.deepEqual([antes.lista, antes.ganador, antes.pieza], [true, null, null]);
});

test("con la llave publicada se sabe qué entradas nacieron en el sitio", async () => {
  // El mismo sello que calcula el lector: hmac.new(bytes.fromhex("5f" * 32), b"rFan01", "sha256").hexdigest()[:16]
  assert.equal(await selloDe(LLAVE, "rFan01"), "8e73b9f5f7cc3b13");
  await assert.rejects(selloDe("no-es-llave", "rFan01"));
  const [uno, dos] = [await selloDe(LLAVE, "rUno"), await selloDe(LLAVE, "rDos")];
  const bien = [entrante("rUno", uno), entrante("rDos", "", "not_from_site"), entrante("rTres", uno, "not_from_site"),
    entrante("rExpulsada", "", "banned"), entrante("rCuatro", await selloDe(LLAVE, "rCuatro"), "no_ticket")];
  assert.equal((await comprobar(sorteo({ entrants: bien }))).sellos, true);
  // Quedó fuera "por no venir del sitio" una entrada que sí traía su sello.
  assert.equal((await comprobar(sorteo({ entrants: [entrante("rDos", dos, "not_from_site")] }))).sellos, false);
  // Entró a la lista un pago directo.
  assert.equal((await comprobar(sorteo({ entrants: [entrante("rUno", "")] }))).sellos, false);
  // La llave publicada no es la que se anunció.
  assert.equal((await comprobar(sorteo({ entrants: bien, seal_commit: "0".repeat(64) }))).sellos, false);
  // Con la lista abierta todavía no hay llave; y donde valía cualquier entrada, no hay nada que comprobar.
  assert.equal((await comprobar(sorteo({ seal_key: null }))).sellos, null);
  assert.equal((await comprobar(sorteo({ rules: { ...REGLAS, site_entries_only: false } }))).sellos, null);
});

test("los boletos de cada wallet salen de las semanas que se publican", () => {
  const e = (tx: string, weeks: number | null, tickets: number | null, left_out: Entrante["left_out"] = null): Entrante =>
    ({ wallet: `r${tx}`, tx, at: "2027-01-01T00:00:00Z", weeks, tickets, left_out, seal: "" });
  const lista = ["A:1", "B:1", "B:2"];
  const bien = [e("A", 5, 1), e("B", 6, 2), e("C", 2, 0, "no_ticket"), e("D", 9, 0, "same_person")];
  const mira = (entrants: Entrante[], list = lista, kind: "weekly" | "topic" = "weekly") => boletosEnOrden({ kind, rules: REGLAS, entrants, list });
  assert.equal(mira(bien), true);
  // Un boleto de más, una semana que no alcanza o alguien fuera que sale en la lista.
  assert.equal(mira([e("A", 5, 1), e("B", 5, 2)]), false);
  assert.equal(mira(bien, [...lista, "A:2"]), false);
  assert.equal(mira(bien, [...lista, "D:1"]), false);
  // En la pieza de un tema, uno por persona.
  assert.equal(mira([e("A", 13, 1)], ["A:1"], "topic"), true);
  // Con la lista abierta todavía no se sabe.
  assert.equal(mira([e("A", null, null)], []), null);
});

test("la pieza es la del diseño: mismo dibujo, mismo nombre", () => {
  // Las huellas de muestra del diseño, con la huella SHA-256 del SVG que dibuja su página.
  const muestras: [string, string, string][] = [
    ["B3945C2C16EC1F89FBA2F8FDDC4DB488BD05BB491E9234D2A62C864900E3A040", "Electric Orbit", "95bc3802da9a2810326b83a522bc8d989c8ef3530e23171a56624404e298fa42"],
    ["cdd708a030ac8967721b72ac38ddadc1e9182025ecc4718b1c84211e8d6cd263", "Velvet Seed", "e6553c1392efb8c64f07228dc0f057dfa72cca6ef87a7d857b185063b930a1ef"],
    ["3a2392063f703a94c5bef29d77084a46a204c90639a7af46dbe7656dfcca7f44", "Coral Prism", "3986459dd935882babea0da326ad679ae5fbb96b37911b1eb82eeefcc05a95c8"],
  ];
  for (const [huella, nombre, dibujo] of muestras) {
    assert.equal(nombreDeLaPieza(huella), nombre);
    const svg = dibujoDelTreasure(huella, "t1", `Treasure "${nombre}" <1>`);
    assert.equal(createHash("sha256").update(svg).digest("hex"), dibujo);
    assert.match(svg, /aria-label="Treasure &quot;[A-Za-z ]+&quot; &lt;1&gt;"/);
  }
  assert.equal(nombreDeLaPieza("17966685b9afc8c3debb207442758852aa80e2cc350e449f8e80f1d802023124"), "Velvet Garden"); // como draws.py
  assert.equal(new Set(ADJETIVOS).size, 16);
  assert.equal(new Set(COSAS).size, 16);
  // El identificador del degradado no puede traer nada raro.
  assert.match(dibujoDelTreasure(muestras[0][0], 'a"><script>', "x"), /id="ascript"/);
});

test("lo que no es una huella no dibuja nada", () => {
  for (const mal of ["", "abc", "z".repeat(64), "a".repeat(63), `${"a".repeat(64)}"`]) {
    assert.equal(esHuella(mal), false);
    assert.throws(() => dibujoDelTreasure(mal, "t", "x"));
    assert.throws(() => nombreDeLaPieza(mal));
  }
  assert.equal(esHuella(undefined), false);
});

test("la tonada son nueve notas que salen de la huella", () => {
  const notas = tonadaDe("B3945C2C16EC1F89FBA2F8FDDC4DB488BD05BB491E9234D2A62C864900E3A040");
  assert.equal(notas.length, 9);
  assert.ok(notas.every((n) => n >= 523.25 && n <= 523.25 * 2 ** (19 / 12) + 0.01));
  assert.notDeepEqual(notas, tonadaDe("cdd708a030ac8967721b72ac38ddadc1e9182025ecc4718b1c84211e8d6cd263"));
});

test("las direcciones y las wallets cortas", () => {
  assert.equal(rutaDelSorteo("topic-2027-03-01-sky-01"), "/lucky-draw/topic-2027-03-01-sky-01");
  assert.equal(walletCorta("raceZThMXYzKxwMRyNjAou6NhoUFZ7wbKe"), "raceZT…wbKe");
  assert.equal(walletCorta("rCorta"), "rCorta");
});
