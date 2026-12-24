import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const SITIO = "http://127.0.0.1:3277";
mkdirSync("capturas", { recursive: true });
const hace = (h) => new Date(Date.now() - h * 3_600_000).toISOString();
const T = {
  es: { planeta: "¿Cuál es el planeta más fascinante?", ciencia: "Ciencia y cosmos", fruta: "¿Cuál es la mejor fruta?", sabores: "Sabores",
    a: ["¿Saturno o Júpiter?", "Los anillos ganan cualquier discusión."], b: ["Ceres para el tema de los planetas", "También es un planeta enano, como Plutón."],
    c: ["¿Cuál es el mejor juego de mesa?", "Todos tenemos uno que acaba en pelea."], d: ["El mango debería contar doble", "Escúchenme antes de decir que no."], busca: "animal", gran: "compiten las categorías" },
  en: { planeta: "What is the most fascinating planet?", ciencia: "Science and the cosmos", fruta: "What is the best fruit?", sabores: "Flavors",
    a: ["Saturn or Jupiter?", "The rings win any argument."], b: ["Ceres for the planets topic", "It is a dwarf planet too, like Pluto."],
    c: ["What is the best board game?", "We all have one that ends in a fight."], d: ["Mango should count double", "Hear me out."], busca: "animal", gran: "categories compete" },
};
const nav = await chromium.launch();
for (const l of ["es", "en"]) {
  const t = T[l];
  const planeta = { community: "science", community_name: t.ciencia, slug: "most-fascinating-planet", title: t.planeta };
  const fruta = { community: "flavors", community_name: t.sabores, slug: "best-fruit", title: t.fruta };
  const hilo = (id, kind, [title, excerpt], ranking, mas) => ({ id, kind, lang: l, title, excerpt, author: "rMuestra000000000000000000000000001", author_role: "fan",
    created_at: hace(30 + id), last_post_at: hace(id), post_count: 6, hidden: false, locked: false, ranking, nomination: null, candidates: [], people: 4,
    posts_today: 0, support: 2, face: null, waiting: false, comment: null, ...mas });
  const lista = [hilo(1, "discussion", t.a, planeta, { face: "saturn" }), hilo(2, "nomination", t.b, planeta), hilo(3, "ranking_proposal", t.c, null), hilo(4, "discussion", t.d, fruta, { face: "mango" })];
  const c = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce", locale: l, timezoneId: "America/Mexico_City" });
  await c.addInitScript(() => localStorage.setItem("vr-bienvenida", "oculta"));
  await c.route("**/api/forum/**", (r) => {
    const camino = new URL(r.request().url()).pathname.replace("/api/forum/", "");
    if (camino === "me") return r.fulfill({ json: { member: null } });
    if (camino === "threads") return r.fulfill({ json: lista });
    return r.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  const p = await c.newPage();
  const foto = (n) => p.screenshot({ path: `capturas/${l}-${n}.jpg`, type: "jpeg", quality: 82 });
  const ir = async (ruta) => { await p.goto(`${SITIO}/${l}${ruta}`, { waitUntil: "networkidle" }); await p.waitForTimeout(800); };
  const hasta = async (texto, margen = 150) => {
    await p.getByText(texto).first().evaluate((e, m) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - m), margen); await p.waitForTimeout(700);
  };
  await ir(""); await p.getByRole("button", { name: l === "es" ? "No, gracias" : /^No/ }).first().click(); await p.waitForTimeout(400);
  const arriba = async (m = 60) => { await p.locator("main h1").first().evaluate((e, m) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - m), m); await p.waitForTimeout(700); };
  await hasta(t.gran, 170); await foto("1-gran-ranking");
  await hasta(l === "es" ? "Todos los temas" : "All topics", 60); await foto("2-todos-los-temas");
  await ir("/r/nature/most-amazing-animal"); await arriba(); await foto("3-tema");
  await ir(`/search?q=${l === "es" ? "flor" : "flo"}`); await arriba(); await foto("4-buscar");
  await ir("/forum"); await hasta(l === "es" ? "Conversaciones" : "Conversations", 40); await foto("5-sala-del-jurado");
  await ir("/galaxy"); await arriba(); await foto("6-galaxia");
  await c.close();
}
await nav.close();
