import type { Member } from "./forum";

// La llamada al puente del foro (/api/forum/...), donde también vive la cuenta
// del fan. La sesión va en una cookie del sitio que esta página no puede leer.

/** Un error del foro. `code` dice qué pasó; la frase para la persona sale del
 * diccionario del idioma (`useDecir()`), y si ese idioma no la trae, se usa
 * `message`: lo que escribió el servidor del foro. */
export class ForumProblem extends Error {
  readonly origen = "foro";
  code: string;
  status: number;
  constructor(code: string, message = "", status = 0) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

/** Lo que se espera al puente. Al escribir es más: traducir o preguntarle a una IA tarda. */
const tope = (escribe: boolean) => AbortSignal.timeout?.(escribe ? 110_000 : 20_000);

/** Llama al puente del foro. Lanza ForumProblem si algo falla. */
export async function forumApi<T>(path: string, init?: {
  method?: string; body?: unknown;
  /** Un archivo, que viaja tal cual en lugar de `body`. */
  file?: Blob;
  /** Que llegue aunque la página se esté cerrando. */
  keepalive?: boolean;
}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/forum/${path}`, {
      method: init?.method ?? "GET",
      headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init?.file ?? (init?.body !== undefined ? JSON.stringify(init.body) : undefined),
      credentials: "same-origin",
      cache: "no-store",
      keepalive: init?.keepalive,
      signal: tope((init?.method ?? "GET") !== "GET"),
    });
  } catch (err) {
    // Pasado el tope hay red, y quien no contesta es el servidor.
    throw new ForumProblem((err as Error)?.name === "TimeoutError" ? "no_server" : "offline");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = data?.detail;
    const code = typeof data?.error === "string" ? data.error : Array.isArray(detail) ? "bad_data" : "error";
    throw new ForumProblem(code, typeof detail === "string" ? detail : "", res.status);
  }
  return data as T;
}

/** Entra al ranking de fans o se sale (docs/RANKING_DE_FANS.md). Devuelve la cuenta como quedó. */
export async function salirEnElRanking(show: boolean): Promise<Member> {
  return (await forumApi<{ member: Member }>("account/fan-ranking", { method: "POST", body: { show } })).member;
}
