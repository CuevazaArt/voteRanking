// TEMPORAL: compara dos versiones ya compiladas del sitio. node medir.mjs antes=<carpeta> despues=<carpeta>
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { createRequire } from "node:module";
const versiones = process.argv.slice(2).map((v) => v.split("="));
const { chromium } = createRequire(`${versiones[0][1]}/package.json`)("playwright");
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
let DEMORA = 120;
const LECTOR = 4100,  ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh", PROYECTO = "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" };
const dia = (n) => new Date(Date.now() + n * 864e5).toISOString();
const titulo = (t) => `Which one is ${t}?`;
const hermano = (t, n) => `${t.split("-").slice(0, -1).join("-")}-${n}`;
const NOMBRES = ["merlin", "gandalf", "dumbledore", "rincewind", "zatanna", "circe", "morgana", "prospero"];
const filas = NOMBRES.map((c, i) => ({ candidate: c, name: c[0].toUpperCase() + c.slice(1), position: i + 1, rank: i + 1, tied: false, votes: 20 - i, free_votes: 20 - i, paid_votes: 0, fans: 20 - i }));
function contesta(camino) {
  const [, raiz, t, que] = camino.split("/");
  if (raiz === "config") return { project_account: PROYECTO, cost_unit_drops: 1000, move_cooldown_seconds: 604800, chains: ["xrpl-testnet"], paradigm: { season_months: 3, move_cooldown_seconds: 604800, new_member_round: { proposal_days: 14 }, max_paid_votes: 10, candidate_price_scale: null } };
  if (raiz === "trends") return { days: 7, topics: [] };
  if (camino === "/topics") return versiones.flatMap(([v]) => [...Array(8)].map((_, i) => `w${i}${v}-1`)).map((x) => ({ galaxy: "wizards", topic: x, title: titulo(x), votes: 5, season: 1 }));
  if (raiz !== "topics" || !t) return null;
  if (!que) return filas;
  if (que === "history") return { season: 1, changes: [] };
  if (que === "radar") return { axes: [], candidates: [] };
  if (que !== "info") return null;
  return { galaxy: "wizards", galaxy_name: "Wizards", topic: t, title: titulo(t), description: "Test.", status: "consolidated", main: null, dimension: null, dimension_name: null, region: null,
    siblings: [], cost_unit: 1000, max_paid_votes: 10, move_cooldown_seconds: 604800, price_scale: null, seasons: [{ number: 1, starts_at: dia(-20), ends_at: dia(60), snapshot_hash: null }],
    dimensions: [0, 1].map((n) => hermano(t, n)).filter((x) => x !== t).map((x) => ({ topic: x, title: titulo(x), dimension: x, dimension_name: x })) };
}
createServer(async (q, r) => {
  await pausa(DEMORA);
  const c = contesta(new URL(q.url, "http://l").pathname);
  r.writeHead(c ? 200 : 404, { "content-type": "application/json", ...CORS }).end(JSON.stringify(c));
}).listen(LECTOR, "127.0.0.1");
const jwt = () => { const p = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"); const a = Math.floor(Date.now() / 1000); return `${p({ alg: "RS256" })}.${p({ sub: ANA, iat: a, exp: a + 86400, network_type: "TESTNET" })}.f`; };

const navegador = await chromium.launch();
async function telefono(sitio) {
  const x = await navegador.newContext({ locale: "en-US", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "no-preference" });
  await x.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  await x.addInitScript((c) => localStorage.setItem("XummPkceJwt", c), JSON.stringify({ jwt: jwt(), me: { sub: ANA } }));
  const m = { txid: null, candidato: null };
  await x.route("**/api/forum/**", (r) => {
    const c = new URL(r.request().url()).pathname.replace("/api/forum/", "");
    if (c === "me") return r.fulfill({ json: { member: { address: ANA, role: "fan", muted_until: null, practice: false, nickname: "Violet Axolotl", nickname_custom: false, age: "adult", votes_hidden: false, tastes: [], language: "en" }, account: { single_signature: true, pay_permit: true, owner_votes: true } } });
    if (c.startsWith("account/votes/")) {
      const v = m.txid, a = Math.floor(Date.now() / 1000);
      return r.fulfill({ json: { votes: v ? 1 : 0, paid_votes: 0, max_paid_votes: 10, next_cost_drops: v ? 1000 : 0, season: 1, free_vote: v ? { candidate: m.candidato, cast_at: a, can_move_at: a + 600 } : null, by_candidate: v ? [{ candidate: m.candidato, votes: 1, free: true, last_tx: m.txid }] : [] } });
    }
    return r.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  await x.route(`http://127.0.0.1:${LECTOR}/votes/**`, async (r) => {
    await pausa(DEMORA);
    return r.fulfill({ headers: CORS, json: m.txid ? { found: true, accepted: true, reason: null, kind: "free", moved: false, moved_from: null, vote_number: 1, cost_drops: 0, candidate: m.candidato, position: 1, rank: 1, candidate_votes: 21 } : { found: false } });
  });
  await x.route("https://oauth2.xumm.app/**", (r) => r.fulfill({ json: { sub: ANA, account: ANA }, headers: CORS }));
  await x.route("https://xumm.app/**", (r) => {
    const q = r.request(), dar = (json) => r.fulfill({ json, headers: CORS }), fin = new URL(q.url()).pathname.split("/").at(-1);
    if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    if (fin === "ping") return dar({ client_id: "app", usertoken_uuidv4: "u", sub: ANA });
    if (fin === "payload") {
      m.candidato = JSON.parse(Buffer.from(q.postDataJSON().txjson.Memos[0].Memo.MemoData, "hex").toString()).c;
      return dar({ uuid: "s1", next: { always: "https://xumm.app/sign/s1" }, refs: { qr_png: "https://xumm.app/qr.png" }, pushed: true });
    }
    return dar({ meta: { uuid: "s1", signed: Boolean(m.txid), resolved: Boolean(m.txid), cancelled: false, expired: false, app_opened: true }, response: { txid: m.txid, dispatched_result: null } });
  });
  await x.routeWebSocket(/xumm\.app/, () => {});
  const p = await x.newPage();
  p.setDefaultTimeout(15000);
  const cdp = await x.newCDPSession(p);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 100, downloadThroughput: 4e6 / 8, uploadThroughput: 1e6 / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  return { x, p, m };
}
/** Del toque a la primera señal, y del toque a tener el tema en pantalla. */
const toque = (p, selector, meta) => p.evaluate(([s, meta]) => new Promise((listo) => {
  const a = document.querySelector(s), t0 = performance.now(); let senal = null;
  const mira = () => {
    const t = performance.now() - t0, llego = document.querySelector("main h1")?.textContent === meta;
    if (senal === null && (llego || a.querySelector(".en-camino") || document.querySelector(".silueta"))) senal = t;
    if (llego) requestAnimationFrame(() => listo({ senal, pagina: performance.now() - t0 }));
    else if (t > 20000) listo({ senal, pagina: null });
    else requestAnimationFrame(mira);
  };
  a.click(); mira();
}), [selector, meta]);
const res = {};
let fallos = 0;
const anota = (v, que, ms) => ((res[v] ??= {})[que] ??= []).push(ms);
let puerto = 4200;
const sitios = [];
for (const [v, carpeta] of versiones) {
  const sitio = `http://127.0.0.1:${++puerto}`;
  const s = spawn(process.execPath, [`${carpeta}/node_modules/next/dist/bin/next`, "start", "-p", String(puerto), "-H", "127.0.0.1"], { cwd: carpeta, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", VR_PAGINAS_EN_MEMORIA: "1" }, stdio: "inherit" });
  for (;;) { try { if ((await fetch(`${sitio}/en/privacy`)).ok) break; } catch {} await pausa(300); }
  sitios.push([v, sitio, s]);
}
const VUELTAS = 0;
for (let i = 0; i < VUELTAS; i++) {
  for (const [v, sitio] of i % 2 ? sitios : [...sitios].reverse()) {
    try {
      const { x, p, m } = await telefono(sitio);
      const de = `v${i}${v}-0`, a = `v${i}${v}-1`;
      const t0 = Date.now();
      await p.goto(`${sitio}/en/topic/${de}`, { waitUntil: "commit" });
      await p.locator("main h1").waitFor();
      anota(v, "1 abrir un tema desde fuera", Date.now() - t0);
      await p.waitForLoadState("networkidle");
      await pausa(500);
      const n = await toque(p, `nav.family a[href="/en/topic/${a}"]`, titulo(a));
      anota(v, "2 del toque a la primera señal", n.senal);
      anota(v, "3 del toque al tema en pantalla", n.pagina);
      // Votar en ese tema, y seguir al siguiente. El siguiente de esta prueba es uno que nadie abrió.
      const b = `w${i}${v}-0`, c = `w${i}${v}-1`;
      await p.goto(`${sitio}/en/topic/${b}`, { waitUntil: "networkidle" });
      await p.getByRole("button", { name: /^Vote for / }).first().click();
      const hoja = p.locator("dialog.sheet[open]");
      await hoja.getByRole("button", { name: /^Give my vote to/ }).click();
      await hoja.getByRole("link", { name: "Open Xaman to sign" }).waitFor();
      await pausa(1000);
      const t1 = Date.now();
      m.txid = "AB".repeat(32);
      await p.evaluate(() => window.dispatchEvent(new Event("focus")));
      await hoja.getByRole("heading", { name: "Vote confirmed!" }).waitFor();
      anota(v, "4 volver firmado (ya contado) a Voto confirmado", Date.now() - t1);
      await pausa(6000); // la fiesta
      if (i % 2) {
        const h = await p.evaluate(() => new Promise((listo) => {
          const b = [...document.querySelectorAll("dialog[open] .sigue button")].find((x) => /^\s*Next:/.test(x.textContent));
          if (!b) return listo(null);
          const t0 = performance.now();
          const mira = () => (document.querySelector(".elegir-candidato") ? requestAnimationFrame(() => listo(performance.now() - t0)) : performance.now() - t0 > 20000 ? listo(null) : requestAnimationFrame(mira));
          b.click(); mira();
        }));
        anota(v, "7 tras votar, de Siguiente tema a la hoja para votar", h);
        await x.unrouteAll({ behavior: "ignoreErrors" }); await x.close();
        continue;
      }
      const s = await toque(p, `.next-card[href="/en/topic/${c}"]`, titulo(c));
      anota(v, "5 tras votar, del toque a la primera señal", s.senal);
      anota(v, "6 tras votar, del toque al siguiente tema", s.pagina);
      await x.unrouteAll({ behavior: "ignoreErrors" });
      await x.close();
    } catch (e) { console.log("FALLO", v, i, String(e).slice(0, 600)); if (++fallos > 3) process.exit(1); }
  }
}
for (const que of Object.keys(res[versiones[0][0]] ?? {}).sort()) {
  console.log("MEDIDO", que);
  for (const [v] of versiones) {
    const s = (res[v][que] ?? []).filter((x) => x !== null).sort((a, b) => a - b);
    console.log("MEDIDO    ", v.padEnd(8), "mediana", Math.round(s[s.length >> 1]), "ms, de", Math.round(s[0]), "a", Math.round(s.at(-1)), `(${s.length})`);
  }
}
{
  const { x, p } = await telefono(sitios.at(-1)[1]);
  await p.goto(`${sitios.at(-1)[1]}/en/topic/foto-0`, { waitUntil: "networkidle" });
  const foto = async (n) => { const b = (await p.screenshot({ type: "jpeg", quality: 40 })).toString("base64"); for (let i = 0; i < b.length; i += 4000) console.log(`FOTO${n} ${b.slice(i, i + 4000)}`); };
  await foto(1);
  DEMORA = 4000;
  await p.locator('nav.family a[href="/en/topic/foto-1"]').click({ noWaitAfter: true });
  await p.locator(".silueta").waitFor();
  await pausa(700);
  await foto(2);
}
await navegador.close();
for (const [, , s] of sitios) s.kill();
process.exit(0);
