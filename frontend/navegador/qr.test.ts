// Quien llega por el QR de un voto (voteranking.app/A o /B, docs/QR_DEL_VOTO.md) cae en la portada,
// y esa llegada se cuenta como una vista de página solo si la persona acepta la medición.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page, type Request } from "playwright";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3319;
const SITIO = `http://127.0.0.1:${PUERTO}`;

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

before(async () => {
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ,
    env: { ...process.env, NEXT_PUBLIC_INDEXER_URL: "http://127.0.0.1:9", NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  servidor.stdout?.on("data", (d) => { salida += String(d); });
  servidor.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`${SITIO}/en`, { redirect: "manual" })).status < 500) break;
    } catch { /* todavía no escucha */ }
    if (servidor.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 300));
  }
  navegador = await chromium.launch();
});

after(async () => {
  await navegador?.close();
  servidor?.kill();
});

type Enviado = { visitor: string; events: { name: string; path: string; detail: string }[] };

/** Una visita con lo que se manda a medir apuntado. `permiso`: lo que ya había elegido en este navegador. */
async function visita(permiso: string | null, prueba: (pagina: Page, enviados: Enviado[]) => Promise<void>) {
  const contexto = await navegador!.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", locale: "en-US" });
  const pagina = await contexto.newPage();
  pagina.setDefaultTimeout(10_000);
  const enviados: Enviado[] = [];
  // Se apunta al salir el pedido, antes de que nadie que lo espere siga: así lo apuntado ya está cuando se revisa.
  contexto.on("request", (pedido) => {
    if (pedido.url().endsWith("/api/forum/measure")) enviados.push(pedido.postDataJSON() as Enviado);
  });
  await contexto.route("**/api/forum/measure", (ruta) => ruta.fulfill({ json: { saved: 1, full: false } }));
  if (permiso) await pagina.addInitScript((valor) => localStorage.setItem("vr_medicion", valor), permiso);
  try {
    await prueba(pagina, enviados);
  } finally {
    await contexto.close();
  }
}

/** Ya en la portada, sin la marca. El sitio de prueba contesta el salto con otro nombre de máquina: se mira solo la ruta. */
const enLaPortada = (pagina: Page) => pagina.waitForURL((u) => u.pathname === "/en" && u.search === "");
const vistas = (enviados: Enviado[]) => enviados.flatMap((e) => e.events).filter((e) => e.name === "page_view").map((e) => e.path);
const mideLaLlegada = (por: string) => (pedido: Request) =>
  pedido.url().endsWith("/api/forum/measure") && (pedido.postDataJSON() as Enviado).events.some((e) => e.name === "page_view" && e.path === por);

test("las direcciones cortas del QR mandan a la portada con su marca", async () => {
  for (const [corta, destino] of [["/A", "/en?qr=a"], ["/B", "/en?qr=b"], ["/a", "/en?qr=a"]]) {
    const r = await fetch(`${SITIO}${corta}`, { redirect: "manual" });
    assert.equal(r.status, 307, corta);
    assert.equal(new URL(r.headers.get("location")!, SITIO).pathname + new URL(r.headers.get("location")!, SITIO).search, destino, corta);
  }
  // En el idioma del navegador; con uno elegido en el botón, en ese. Y lo que no es /A ni /B sigue como siempre.
  const es = await fetch(`${SITIO}/A`, { redirect: "manual", headers: { "accept-language": "es-MX,es;q=0.9,en;q=0.8" } });
  assert.match(es.headers.get("location")!, /\/es\?qr=a$/);
  const ja = await fetch(`${SITIO}/B`, { redirect: "manual", headers: { cookie: "vr-idioma=ja", "accept-language": "es-MX" } });
  assert.match(ja.headers.get("location")!, /\/ja\?qr=b$/);
  const otra = await fetch(`${SITIO}/C`, { redirect: "manual" });
  assert.match(otra.headers.get("location")!, /\/en\/C$/);
});

test("con permiso, la llegada por el QR se cuenta como una vista de su dirección corta", () =>
  visita(`si:${"ab".repeat(16)}`, async (pagina, enviados) => {
    const medida = pagina.waitForRequest(mideLaLlegada("/A"), { timeout: 20_000 });
    await pagina.goto(`${SITIO}/A`, { waitUntil: "networkidle" });
    // La marca se quita de la dirección: la persona ve la portada de siempre.
    await enLaPortada(pagina);
    await medida;
    const contadas = vistas(enviados);
    assert.equal(contadas.filter((p) => p === "/A").length, 1);
    assert.ok(contadas.includes("/en"));
    // Al seguir navegando no se vuelve a contar.
    await pagina.goto(new URL("/en/privacy", pagina.url()).href, { waitUntil: "networkidle" });
    await pagina.waitForRequest((p) => p.url().endsWith("/api/forum/measure"), { timeout: 20_000 }).catch(() => null);
    assert.equal(vistas(enviados).filter((p) => p === "/A" || p === "/B").length, 1);
  }));

test("sin permiso no se cuenta nada, y si lo da en esa visita, se cuenta entonces", () =>
  visita(null, async (pagina, enviados) => {
    await pagina.goto(`${SITIO}/B`, { waitUntil: "networkidle" });
    await enLaPortada(pagina);
    const si = pagina.getByRole("button", { name: "Yes, count my visits" });
    await si.waitFor();
    assert.deepEqual(enviados, []);
    const medida = pagina.waitForRequest(mideLaLlegada("/B"), { timeout: 20_000 });
    await si.click();
    await medida;
    assert.equal(vistas(enviados).filter((p) => p === "/B").length, 1);
  }));

test("quien dijo que no llega igual a la portada, y no se cuenta", () =>
  visita("no", async (pagina, enviados) => {
    await pagina.goto(`${SITIO}/A`, { waitUntil: "networkidle" });
    await enLaPortada(pagina);
    await pagina.waitForTimeout(1_500);
    assert.deepEqual(enviados, []);
  }));
