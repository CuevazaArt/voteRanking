// Las imágenes de los fans en un navegador de verdad (docs/IMAGENES.md): mandar
// un fan art y una foto de avatar, y revisarlos en la bandeja. El puente
// /api/forum es el de verdad; detrás contesta un lector de mentira, así que se
// prueba también que el archivo cruce sin cambiar. El lector de verdad se prueba
// en indexer/tests/test_imagenes.py.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { decirQueNo, decirQueSi, laPregunta } from "./confirmar.ts";
import { abrirMenu } from "./menu.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3203;
const LECTOR = 3204;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const PUBLICO = "https://images.example.org";
const CAPTURAS = process.env.CAPTURAS;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce",
};

const ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";
const LEO = "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe";
const JEFE = "rFundadorAdminXXXXXXXXXXXXXXX";
const APODOS: Record<string, string> = { [ANA]: "Violet Axolotl", [LEO]: "Sunny Otter", [JEFE]: "Golden Quetzal" };
const hace = (horas: number) => new Date(Date.now() - horas * 3_600_000).toISOString();

const OFERTA = {
  kinds: ["avatar", "fan_art"], types: ["image/jpeg", "image/png", "image/webp"], max_bytes: 4 * 1024 * 1024,
  per_day: 3, min_age_days: 7, min_side: 128, all_reviewed: true, reviewer: "admin", blocked: null as string | null,
};
const mensaje = (id: number, author: string, body: string, mas: object = {}) => ({
  id, author, author_role: "fan", lang: "en", created_at: hace(30 - id), edited_at: null, reply_to: null, branch: null,
  hidden: false, deleted: false, body, mine: author === ANA, author_sanctioned: false, folded: false, pending: false,
  removed: false, ...mas,
});

type Mundo = {
  oferta: typeof OFERTA | null;
  foto: { url: string | null; latest: object | null };
  posts: ReturnType<typeof mensaje>[];
  espera: Record<string, unknown>[];
  /** Lo que llegó: archivos con su ruta, y decisiones. */
  archivos: { ruta: string; bytes: Buffer }[];
  decisiones: { id: string; decision: string; reason: string }[];
};
let mundo: Mundo;
let dibujo: Buffer = Buffer.alloc(0);

function nuevoMundo(): Mundo {
  return {
    oferta: { ...OFERTA }, foto: { url: null, latest: null }, archivos: [], decisiones: [],
    posts: [
      mensaje(1, LEO, "Draw your favorite planet. I'll start."),
      mensaje(2, LEO, "Saturn, with the rings a bit too big.", {
        image: { id: 1, status: "published", url: `${PUBLICO}/fan-art/saturn.webp`, width: 640, height: 640, alt: "Saturn with huge rings on a night sky" },
      }),
    ],
    espera: [
      { id: 31, kind: "fan_art", status: "waiting", width: 640, height: 640, alt: "A planet with rings", created_at: hace(3),
        author: ANA, nickname: APODOS[ANA], post_id: 2, thread_id: 7, excerpt: "My planet for the contest.", decided_at: null },
      { id: 32, kind: "avatar", status: "waiting", width: 256, height: 256, alt: "", created_at: hace(1),
        author: LEO, nickname: APODOS[LEO], post_id: null, thread_id: null, excerpt: "", decided_at: null },
    ],
  };
}

/** El lector de mentira. La sesión es el nombre de quien entra. */
const lector: Server = createServer((req, res) => {
  const url = new URL(req.url!, "http://lector");
  const quien = (req.headers.authorization ?? "").replace("Bearer ", "");
  const trozos: Buffer[] = [];
  req.on("data", (d) => trozos.push(d));
  req.on("end", () => {
    const cuerpo = Buffer.concat(trozos);
    const json = (dato: unknown, status = 200) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(dato));
    };
    const ruta = `${req.method} ${url.pathname.replace("/jury-room/", "")}`;
    const address = quien === "admin" ? JEFE : ANA;
    if (ruta === "GET me") {
      return json({
        member: quien ? { address, role: quien === "admin" ? "admin" : "fan", muted_until: null, practice: false, nickname: APODOS[address],
                          nickname_custom: false, age: "adult", votes_hidden: false, photo: mundo.oferta && mundo.foto } : null,
        account: { single_signature: true, pay_permit: true, owner_votes: true, images: mundo.oferta },
      });
    }
    if (ruta === "GET threads/7") {
      return json({
        id: 7, kind: "discussion", lang: "en", title: "Planet drawing contest", author: LEO, author_role: "fan", created_at: hace(30),
        last_post_at: hace(1), post_count: mundo.posts.length, hidden: false, locked: false, topic: null, proposal: null, posts: mundo.posts,
      });
    }
    if (ruta === "POST threads/7/posts") {
      mundo.posts.push(mensaje(12, ANA, (JSON.parse(cuerpo.toString()) as { body: string }).body));
      return json({ id: 12, thread_id: 7, pending: false });
    }
    if (ruta === "POST posts/12/image") {
      mundo.archivos.push({ ruta: `${ruta}${url.search}`, bytes: cuerpo });
      const image = { id: 33, status: "waiting", width: 640, height: 640, alt: url.searchParams.get("alt") };
      mundo.posts = mundo.posts.map((p) => (p.id === 12 ? { ...p, image } : p));
      return json(image);
    }
    if (ruta === "POST account/photo") {
      mundo.archivos.push({ ruta: `${ruta}${url.search}`, bytes: cuerpo });
      mundo.foto = { url: null, latest: { id: 34, status: "waiting", width: 256, height: 256, alt: "" } };
      return json({ photo: mundo.foto });
    }
    if (/^GET images\/\d+\/file$/.test(ruta) && quien) {
      res.writeHead(200, { "Content-Type": "image/webp" });
      return res.end(dibujo);
    }
    if (quien === "admin") {
      if (ruta === "GET moderation/images") {
        const images = url.searchParams.get("status") === "published" ? [] : mundo.espera;
        return json({ on: OFERTA.kinds, counts: { waiting: mundo.espera.length, published: 0, sealed: 0 }, images });
      }
      const decide = /^POST moderation\/images\/(\d+)$/.exec(ruta);
      if (decide) {
        mundo.decisiones.push({ id: decide[1], ...(JSON.parse(cuerpo.toString()) as { decision: string; reason: string }) });
        mundo.espera = mundo.espera.filter((i) => String(i.id) !== decide[1]);
        return json({ ok: true });
      }
      if (ruta === "GET moderation/signals") {
        return json({ enabled: false, keep_days: 30, targets_total: 0, people_last_day: 0, targets: [] });
      }
      if (ruta === "GET sanctions") return json({ clusters: [], sanctions: [], blacklist: [], funders_pending: 0, min_cluster: 3 });
    }
    if (["GET moderation/queue", "GET moderation/log", "GET team"].includes(ruta)) return json([]);
    return json({ error: "not_found", detail: "" }, 404);
  });
});

async function abrir(ruta: string, quien: "fan" | "admin", opciones: BrowserContextOptions): Promise<Page> {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en" });
  await contexto.addCookies([{ name: "vr_forum", value: quien, url: `${SITIO}/api/forum`, httpOnly: true }]);
  await contexto.route("**/identities?**", (route) => route.fulfill({
    json: { identities: Object.fromEntries(Object.entries(APODOS).map(([a, nickname]) => [a, { nickname }])) },
  }));
  await contexto.route(`${PUBLICO}/**`, (route) => route.fulfill({ body: dibujo, contentType: "image/webp" }));
  const pagina = await contexto.newPage();
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200);
  return pagina;
}

async function cumple(pagina: Page, donde: string) {
  const r = await new AxeBuilder({ page: pagina }).withTags(ETIQUETAS).analyze();
  const fallas = r.violations.map((v) => `- [${v.impact}] ${v.id}: ${v.help}\n    ${v.nodes.slice(0, 5).map((n) => n.target.join(" ")).join("\n    ")}`);
  assert.equal(fallas.length, 0, `axe encontró problemas en ${donde}:\n${fallas.join("\n")}`);
  const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${donde} se sale ${sobra} px de lado`);
}

const foto = async (pagina: Page, nombre: string) => {
  if (CAPTURAS) await pagina.screenshot({ path: join(CAPTURAS, `imagenes-${nombre}.png`) });
};
const archivo = () => ({ name: "planeta.webp", mimeType: "image/webp", buffer: dibujo });

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

before(async () => {
  if (CAPTURAS) mkdirSync(CAPTURAS, { recursive: true });
  await new Promise<void>((listo) => { lector.listen(LECTOR, "127.0.0.1", listo); });
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, INDEXER_URL: `http://127.0.0.1:${LECTOR}`, NEXT_TELEMETRY_DISABLED: "1" },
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
  // Un dibujo propio del sitio, vuelto WebP por el navegador: así hay algo de verdad que mandar.
  const svg = readFileSync(join(RAIZ, "public/candidates/saturn.svg"), "utf8");
  const hoja = await navegador.newPage();
  const datos = await hoja.evaluate(async (texto) => {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(texto)}`;
    await img.decode();
    const lienzo = document.createElement("canvas");
    lienzo.width = lienzo.height = 640;
    const pincel = lienzo.getContext("2d")!;
    pincel.fillStyle = "#251d45";
    pincel.fillRect(0, 0, 640, 640);
    pincel.drawImage(img, 0, 0, 640, 640);
    return lienzo.toDataURL("image/webp", 0.9).split(",")[1];
  }, svg);
  dibujo = Buffer.from(datos, "base64");
  await hoja.close();
});

after(async () => {
  await navegador?.close();
  servidor?.kill();
  lector.close();
});

for (const [nombre, opciones] of [["computadora", ESCRITORIO], ["celular", CELULAR]] as const) {
  test(`mandar un fan art con el mensaje, en ${nombre}`, async () => {
    mundo = nuevoMundo();
    const pagina = await abrir("/en/jury-room/thread/7", "fan", opciones);
    try {
      const publicada = pagina.getByRole("img", { name: "Saturn with huge rings on a night sky" });
      await publicada.waitFor();
      await pagina.getByRole("button", { name: "Add fan art" }).click();
      await pagina.getByLabel("Reply to the thread").fill("Here is mine.");
      const publicar = pagina.locator("form.card").getByRole("button", { name: "Post reply" });
      await publicar.click();
      assert.match(await pagina.locator("form.card .sheet-error").innerText(), /Choose an image/);
      assert.equal(mundo.posts.length, 2, "sin imagen completa no se publica nada");

      await pagina.getByLabel("Choose your drawing").setInputFiles(archivo());
      await pagina.getByLabel("Describe the image").fill("A planet with rings");
      await publicar.click();
      assert.match(await pagina.locator("form.card .sheet-error").innerText(), /Check the box/);
      await pagina.getByRole("checkbox").check();
      assert.equal(await pagina.locator("form.card .sheet-error").count(), 0, "al corregir, el aviso viejo se va");
      await pagina.locator(".image-preview").evaluate((i) => i.scrollIntoView({ block: "center" }));
      await cumple(pagina, `el formulario con imagen (${nombre})`);
      await foto(pagina, `subir-${nombre}`);
      await publicar.click();

      const mia = pagina.getByRole("img", { name: "A planet with rings" });
      await mia.waitFor();
      assert.equal(mundo.archivos.length, 1);
      assert.equal(mundo.archivos[0].ruta, "POST posts/12/image?declared=true&alt=A+planet+with+rings");
      assert.ok(mundo.archivos[0].bytes.equals(dibujo), "el archivo cruzó el puente sin cambiar");
      // La que espera se lee con la sesión, por el puente.
      assert.match((await mia.getAttribute("src"))!, /^\/api\/forum\/images\/33\/file$/);
      assert.ok(await mia.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth === 640)));
      await pagina.getByText("Waiting for review. For now, only you can see it.").waitFor();
      await publicada.evaluate((i) => i.scrollIntoView({ block: "center" }));
      await cumple(pagina, `el hilo con fan art (${nombre})`);
      await foto(pagina, `hilo-${nombre}`);
    } finally {
      await pagina.context().close();
    }
  });

  test(`la foto de avatar, en ${nombre}`, async () => {
    mundo = nuevoMundo();
    const pagina = await abrir("/en/jury-room/thread/7", "fan", opciones);
    try {
      await abrirMenu(pagina);
      await pagina.locator(".account-chip").click();
      const hoja = pagina.locator(".account-sheet");
      await hoja.getByRole("button", { name: "Add a photo" }).click();
      await hoja.getByLabel("Choose an image").setInputFiles({ name: "x.gif", mimeType: "image/gif", buffer: Buffer.from("GIF89a") });
      await hoja.getByRole("button", { name: "Send for review" }).click();
      assert.match(await hoja.locator(".sheet-error").innerText(), /JPG, PNG, or WebP/);
      await hoja.getByLabel("Choose an image").setInputFiles(archivo());
      assert.equal(await hoja.locator(".sheet-error").count(), 0, "al corregir, el aviso viejo se va");
      await hoja.getByRole("checkbox").check();
      await cumple(pagina, `la hoja de la cuenta con foto (${nombre})`);
      await foto(pagina, `foto-${nombre}`);
      await hoja.getByRole("button", { name: "Send for review" }).click();
      await hoja.getByText("Waiting for review. For now, only you can see it.").waitFor();
      assert.equal(mundo.archivos[0].ruta, "POST account/photo?declared=true");
      await hoja.getByRole("button", { name: "Delete photo" }).waitFor();
    } finally {
      await pagina.context().close();
    }
  });

  test(`la bandeja de revisión, en ${nombre}`, async () => {
    mundo = nuevoMundo();
    const pagina = await abrir("/en/jury-room/moderation", "admin", opciones);
    try {
      const tarjetas = pagina.locator(".image-card");
      await tarjetas.first().waitFor();
      assert.equal(await tarjetas.count(), 2);
      assert.equal(await tarjetas.locator("img:not(.avatar)").count(), 0, "cada imagen llega tapada");
      const primera = tarjetas.first();
      assert.equal(await primera.getByRole("button", { name: "Approve" }).isDisabled(), true, "no se aprueba a ciegas");
      await primera.getByRole("button", { name: /Show image/ }).click();
      await primera.getByRole("img", { name: "A planet with rings" }).waitFor();
      await primera.scrollIntoViewIfNeeded();
      await cumple(pagina, `la bandeja (${nombre})`);
      await foto(pagina, `bandeja-${nombre}`);
      await primera.getByRole("button", { name: "Approve" }).click();
      await pagina.getByText("Published.", { exact: true }).waitFor();

      const segunda = tarjetas.first();
      await segunda.getByRole("button", { name: "Reject" }).click();
      await segunda.getByRole("button", { name: "Reject" }).click();
      assert.match(await segunda.locator(".sheet-error").innerText(), /Choose a reason/);
      await segunda.getByLabel("Reason").selectOption("child_abuse");
      await segunda.getByText(/Don't download, copy, or forward it/).waitFor();
      await cumple(pagina, `el rechazo (${nombre})`);
      await foto(pagina, `rechazo-${nombre}`);
      // Con el motivo elegido, rechazar pregunta antes. La que se sella no se borra, y la pregunta lo dice.
      await segunda.getByRole("button", { name: "Reject" }).click();
      const pregunta = await laPregunta(pagina, "Reject image");
      assert.match(await pregunta.innerText(), /it isn't erased because the law may require keeping it/);
      await cumple(pagina, `la pregunta antes de rechazar (${nombre})`);
      await decirQueNo(pagina);
      assert.equal(mundo.decisiones.length, 1, "decir que no la rechazó");
      await segunda.getByRole("button", { name: "Reject" }).click();
      await decirQueSi(pagina, "Reject image");
      await pagina.getByText("No images are waiting.").waitFor();
      assert.deepEqual(mundo.decisiones, [
        { id: "31", decision: "publish", reason: "" }, { id: "32", decision: "reject", reason: "child_abuse" },
      ]);
    } finally {
      await pagina.context().close();
    }
  });
}

test("con las imágenes apagadas no se ve nada de esto", async () => {
  mundo = nuevoMundo();
  mundo.oferta = null;
  mundo.posts = mundo.posts.slice(0, 1);
  const hilo = await abrir("/en/jury-room/thread/7", "fan", ESCRITORIO);
  await hilo.getByLabel("Reply to the thread").waitFor();
  assert.equal(await hilo.getByRole("button", { name: "Add fan art" }).count(), 0);
  await hilo.locator(".account-chip").click();
  assert.equal(await hilo.locator(".account-photo").count(), 0);
  await hilo.context().close();
  const equipo = await abrir("/en/jury-room/moderation", "admin", ESCRITORIO);
  await equipo.getByRole("heading", { level: 1 }).waitFor();
  assert.equal(await equipo.getByText("Fan images").count(), 0);
  await equipo.context().close();
});
