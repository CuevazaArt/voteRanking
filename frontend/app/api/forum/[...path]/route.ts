// Puente del foro: la web llama aquí y este servidor llama al lector.
//
// Decidido por el fundador (14 de diciembre de 2026): así la sesión vive en
// una cookie del propio sitio, HttpOnly, que el código de la página no puede
// leer. El token nunca llega al navegador como texto.
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { cabecerasDelPuente, conOtroIntento, cuerpoAnunciadoDemasiadoGrande, entregaImagen, MAX_CUERPO, MAX_IMAGEN, recibeImagen } from "@/lib/puente";
import { rutaDelLector } from "@/lib/rutasDelJurado";

const INDEXER = process.env.INDEXER_URL ?? process.env.NEXT_PUBLIC_INDEXER_URL ?? "";
const COOKIE = "vr_forum";
const COOKIE_PATH = "/api/forum";
const SIGN_IN = new Set(["sign-in", "sign-in/practice", "sign-in/receipt", "sign-in/wallet/check"]);

/** Lo que se espera al lector, un poco menos de lo que espera la página (lib/forumApi.ts). */
const TOPE = { leer: 15_000, escribir: 100_000 };

type Ctx = { params: Promise<{ path: string[] }> };

function fail(status: number, error: string, detail: string) {
  return NextResponse.json({ error, detail }, { status, headers: { "Cache-Control": "no-store" } });
}

/** Solo se aceptan escrituras desde este mismo sitio (protección contra CSRF). */
function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host);
  } catch {
    return false;
  }
}

async function relay(req: NextRequest, { params }: Ctx) {
  const parts = (await params).path ?? [];
  if (!parts.length || parts.some((p) => !p || p === ".." || p.includes("/"))) {
    return fail(404, "not_found", "That forum address doesn't exist");
  }
  if (!INDEXER) {
    return fail(503, "no_server", "The Jury Room opens once its server is up and running. Meanwhile, you can explore the topics.");
  }
  const write = req.method !== "GET";
  if (write && !sameOrigin(req)) return fail(403, "bad_origin", "This can only be done from voteRanking");
  const joined = parts.join("/");
  const imagen = req.method === "POST" && recibeImagen(joined);
  const tope = imagen ? MAX_IMAGEN : MAX_CUERPO;
  const grande = () => fail(413, imagen ? "image_too_big" : "too_big", "That's too long to send in one go");
  if (write && cuerpoAnunciadoDemasiadoGrande(req.headers, tope)) return grande();

  const lector = rutaDelLector(parts);
  if (lector === null) return fail(404, "not_found", "That forum address doesn't exist");
  const url = new URL(`/jury-room/${lector}`, INDEXER);
  url.search = req.nextUrl.search;
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: string | ArrayBuffer | undefined;
  if (imagen) {
    // Una imagen pasa tal cual, sin tocarla: el lector comprueba qué es (docs/IMAGENES.md).
    body = await req.arrayBuffer();
    if (body.byteLength > tope) return grande();
    headers["Content-Type"] = "application/octet-stream";
  } else if (write && req.method !== "DELETE") {
    body = await req.text();
    if (body.length > tope) return grande();
    headers["Content-Type"] = "application/json";
  }
  // El puente se identifica ante el lector y le dice desde dónde llega la persona,
  // para el límite por visitante (lib/puente.ts). También al leer: sin eso, todas las
  // lecturas del foro salían de la dirección de Vercel y gastaban un mismo cupo. El
  // contacto solo guarda de eso una huella que cambia cada día (docs/CONTACTO.md).
  Object.assign(headers, cabecerasDelPuente(process.env.VR_BRIDGE_KEY, req.headers));

  let upstream: Response;
  try {
    // Un solo tope para los dos intentos: la persona no espera más que antes.
    const signal = AbortSignal.timeout(write ? TOPE.escribir : TOPE.leer);
    upstream = await conOtroIntento(!write, () => fetch(url, { method: req.method, headers, body, cache: "no-store", signal }));
  } catch {
    // Salir siempre funciona en este navegador, aunque el servidor no conteste.
    if (joined === "sign-out") return signedOut(NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }));
    return fail(503, "no_server", "The Jury Room server isn't responding right now. Try again in a moment.");
  }
  // Una imagen en espera, para su autor o para quien revisa. Nunca se guarda en ninguna caché.
  if (upstream.ok && entregaImagen(joined) && upstream.headers.get("content-type") === "image/webp") {
    return new NextResponse(await upstream.arrayBuffer(), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
    });
  }
  const text = await upstream.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    return fail(502, "bad_server", "The Jury Room server sent a response we couldn't understand");
  }

  // Al entrar, el token pasa a la cookie y se quita de la respuesta.
  if (upstream.ok && SIGN_IN.has(joined) && data && typeof data === "object" && "token" in data) {
    const { token: fresh, expires_at, ...rest } = data as { token: string; expires_at: string };
    const res = NextResponse.json({ ...rest, expires_at }, { headers: { "Cache-Control": "no-store" } });
    res.cookies.set(COOKIE, fresh, {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: COOKIE_PATH,
      expires: new Date(expires_at),
    });
    return res;
  }
  const res = NextResponse.json(data, { status: upstream.status, headers: { "Cache-Control": "no-store" } });
  // Al salir, o si la sesión ya no vale, se borra la cookie.
  // Lo mismo si la cuenta se cerró por la edad o la persona la borró (docs/CUENTA.md).
  const expired = ["me", "account/age", "account"].includes(joined) && upstream.ok && token && (data as { member?: unknown } | null)?.member === null;
  return joined === "sign-out" || expired ? signedOut(res) : res;
}

function signedOut(res: NextResponse): NextResponse {
  res.cookies.set(COOKIE, "", { httpOnly: true, path: COOKIE_PATH, maxAge: 0 });
  return res;
}

export const GET = relay;
export const POST = relay;
export const DELETE = relay;
export const dynamic = "force-dynamic";
