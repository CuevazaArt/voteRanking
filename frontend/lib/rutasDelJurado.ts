// Las direcciones de la Sala del jurado que atiende el puente (/api/forum/...).
// Son las mismas del lector (/jury-room/...). Lo que no está en esta lista no
// existe: el puente responde 404 sin preguntarle al lector.
//
// `:t` es un tema; `:n`, un número (hilo, mensaje, postulado, ronda); `:c`, el código de un
// perfil o de un reto (lib/social.ts).
import { esCodigo } from "./social.ts";

export const RUTAS_DEL_PUENTE = [
  "sign-in/challenge",
  "sign-in/practice",
  "sign-in/receipt/challenge",
  "sign-in/receipt",
  "sign-in/wallet",
  "sign-in/wallet/check",
  "sign-in/wallet/cancel",
  "sign-in/vote",
  "sign-in",
  "sign-out",
  "me",
  "account",
  "account/tastes",
  "account/language",
  "account/age",
  "account/nickname",
  "account/photo",
  "account/standing",
  "account/replies",
  "account/votes",
  "account/votes/:t",
  "account/missions",
  "account/ledger-reads",
  "account/follows",
  "account/draws",
  "account/votes-hidden",
  "account/fan-ranking",
  "account/profile",
  "account/challenges",
  "account/challenges/:c",
  "account/ribbons/:t",
  "account/payment-permit",
  "wallet-requests",
  "wallet-requests/check",
  "wallet-requests/cancel",
  "config",
  "duel",
  "profiles/:c",
  "challenges/:c",
  "challenges/:c/answer",
  "threads",
  "threads/:n",
  "threads/:n/posts",
  "posts/:n",
  "posts/:n/reactions",
  "posts/:n/image",
  "images/:n/file",
  "reports",
  "quick-reports",
  "clean-signals",
  "proposal-checks",
  "proposal-checks/:n/person",
  "moderation",
  "moderation/queue",
  "moderation/signals",
  "moderation/signals/review",
  "moderation/clean-signals",
  "moderation/proposal-checks",
  "moderation/proposal-checks/:n",
  "moderation/duels",
  "moderation/duels/:n/cancel",
  "moderation/nickname",
  "moderation/images",
  "moderation/images/:n",
  "moderation/log",
  "team",
  "timeouts",
  "sanctions",
  "sanctions/funders",
  "sanctions/cases/:n",
  "sanctions/blacklist/remove",
  "topics",
  "topics/:t/comments",
  "topics/:t/defenses",
  "topics/:t/cycle",
  "topics/:t/rounds",
  "topics/:t/rounds/close",
  "topics/:t/rounds/:n/fingerprint",
  "topics/:t/proposals",
  "comments/:n",
  "proposals/:n/support",
  "proposals/:n/withdraw",
  "proposals/:n/decision",
  "translate",
  "translations",
  "contact",
  "contact/ticket",
  "contact/inbox",
  "contact/inbox/:n",
  "measure",
  "measure/forget",
  "measure/summary",
] as const;

const MOLDES = RUTAS_DEL_PUENTE.map((ruta) => ruta.split("/"));

/**
 * La dirección del lector para una ruta del puente ya partida en pedazos sin
 * codificar. null si no existe. ["threads", "7", "posts"] -> "threads/7/posts".
 */
export function rutaDelLector(partes: readonly string[]): string | null {
  const existe = MOLDES.some((molde) => molde.length === partes.length && molde.every((pedazo, i) =>
    (pedazo === ":n" ? /^\d{1,12}$/.test(partes[i]) : pedazo === ":t" ? partes[i] !== "" : pedazo === ":c" ? esCodigo(partes[i]) : pedazo === partes[i])));
  return existe ? partes.map(encodeURIComponent).join("/") : null;
}
