"""Las palabras de antes, para el sitio de antes. Se borra cuando el sitio ya hable con las nuevas.

El lector contesta con las palabras del glosario (docs/GLOSARIO.md): `/topics`,
`/jury-room`, `topic`, `galaxy`, `category`, `proposal`. El sitio publicado se
cambia después, en otro PR, y mientras tanto sigue preguntando con las de antes
(`/rankings`, `/foro`, `ranking`, `community`). Aquí se traduce una petición
vieja a la nueva y su respuesta a la forma vieja. Nada más en el lector sabe de
esto, y ninguna respuesta cambia para el sitio de hoy.

Las lecturas que conservan su dirección (`/home`, `/network`…) contestan con las
palabras nuevas a quien lo pide con `v=2`.
"""

from __future__ import annotations

import json
import re
from typing import Any
from urllib.parse import parse_qsl, urlencode

# Lo de antes (sin /foro/) -> lo de ahora (sin /jury-room/). `*` es un pedazo cualquiera
# y `~` uno que ya no va: la galaxia, que un tema no necesita decir.
_ROOMS = {
    "entrar/reto": "sign-in/challenge", "entrar/practica": "sign-in/practice",
    "entrar/comprobante/reto": "sign-in/receipt/challenge", "entrar/comprobante": "sign-in/receipt",
    "entrar": "sign-in", "salir": "sign-out", "yo": "me", "config": "config",
    "cuenta": "account", "cuenta/gustos": "account/tastes", "cuenta/idioma": "account/language",
    "cuenta/edad": "account/age", "cuenta/apodo": "account/nickname", "cuenta/foto": "account/photo",
    "cuenta/respuestas": "account/replies", "cuenta/votos": "account/votes", "cuenta/votos/~/*": "account/votes/*",
    "cuenta/misiones": "account/missions", "cuenta/votos-ocultos": "account/votes-hidden",
    "cuenta/ranking-de-fans": "account/fan-ranking", "cuenta/cintas/~/*": "account/ribbons/*",
    "cuenta/permiso-de-pago": "account/payment-permit",
    "duelo": "duel", "hilos": "threads", "hilos/*": "threads/*", "hilos/*/tarjeta": "threads/*/card",
    "hilos/*/mensajes": "threads/*/posts", "mensajes/*": "posts/*", "mensajes/*/reacciones": "posts/*/reactions",
    "mensajes/*/imagen": "posts/*/image", "imagenes/*/archivo": "images/*/file", "comentarios/*": "comments/*",
    "reportes": "reports", "senales": "quick-reports",
    "propuestas": "proposal-checks", "propuestas/revisar": "proposal-checks", "propuestas/*/persona": "proposal-checks/*/person",
    "moderacion": "moderation", "moderacion/cola": "moderation/queue", "moderacion/senales": "moderation/signals",
    "moderacion/senales/revisar": "moderation/signals/review", "moderacion/propuestas": "moderation/proposal-checks",
    "moderacion/propuestas/*": "moderation/proposal-checks/*", "moderacion/duelos": "moderation/duels",
    "moderacion/duelos/*/cancelar": "moderation/duels/*/cancel", "moderacion/apodo": "moderation/nickname",
    "moderacion/imagenes": "moderation/images", "moderacion/imagenes/*": "moderation/images/*",
    "moderacion/registro": "moderation/log", "equipo": "team", "pausas": "timeouts",
    "sanciones": "sanctions", "sanciones/origenes": "sanctions/funders", "sanciones/lista-negra/quitar": "sanctions/blacklist/remove",
    "rankings": "topics", "rankings/~/*/comentarios": "topics/*/comments", "rankings/~/*/defensas": "topics/*/defenses",
    "rankings/~/*/ciclo": "topics/*/cycle", "rankings/~/*/rondas": "topics/*/rounds",
    "rankings/~/*/rondas/cerrar": "topics/*/rounds/close", "rankings/~/*/rondas/*/huella": "topics/*/rounds/*/fingerprint",
    "rankings/~/*/postulaciones": "topics/*/proposals", "postulaciones/*/apoyo": "proposals/*/support",
    "postulaciones/*/retirar": "proposals/*/withdraw", "postulaciones/*/decision": "proposals/*/decision",
    "traducir": "translate", "traducciones": "translations", "contacto": "contact", "contacto/boleto": "contact/ticket",
    "contacto/bandeja": "contact/inbox", "contacto/bandeja/*": "contact/inbox/*",
    "medicion": "measure", "medicion/olvidar": "measure/forget", "medicion/resumen": "measure/summary",
}
_ROUTES = [(re.compile("/foro/" + re.sub(r"[*~]", lambda m: "([^/]+)" if m[0] == "*" else "[^/]+", old)), "/jury-room/" + new)
           for old, new in _ROOMS.items()]
_SAME_PLACE = re.compile(r"/(home|trends|timeline|network|search|past-votes|everyone|missions|fans|identities|config|votes/.+)")


def new_path(path: str, params: dict[str, str]) -> str | None:
    """La dirección de ahora para una petición de antes. None: ya viene con las palabras nuevas."""
    if path == "/rankings":
        return "/topics"
    if m := re.fullmatch(r"/rankings/[^/]+/(.+)", path):
        return f"/topics/{m[1]}"
    for old, new in _ROUTES:
        if m := old.fullmatch(path):
            parts = iter(m.groups())
            return re.sub(r"\*", lambda _: next(parts), new)
    return path if _SAME_PLACE.fullmatch(path) and params.get("v") != "2" else None


# ---- Lo que llega ----

_ASKS = {"community": "galaxy", "ranking": "topic"}
_KINDS_ASKED = {"ranking": "topic", "ranking_proposal": "topic_proposal", "nomination": "proposal"}


def ask(data: dict) -> dict:
    """Los datos de una petición de antes, con las palabras nuevas."""
    out = {_ASKS.get(k, k): v for k, v in data.items()}
    if isinstance(out.get("kind"), str):
        out["kind"] = _KINDS_ASKED.get(out["kind"], out["kind"])
    if isinstance(out.get("ids"), str):
        out["ids"] = out["ids"].replace("topic:", "ranking:").replace("ranking:", "topic:")
    return out


# ---- Lo que se contesta ----

_KEYS = {
    "galaxy": "community", "galaxy_name": "community_name", "galaxies": "communities", "topic": "ranking", "topics": "rankings",
    "proposal": "nomination", "proposals": "nominations", "proposals_close_at": "nominations_close_at",
    "proposed_by": "nominated_by", "proposal_days": "nomination_days", "proposals_per_day": "nominations_per_day",
}
_KINDS = {"galaxy": "comunidad", "category": "categoria", "class": "clase", "type": "tipo", "candidate": "candidato",
          "cohort": "cohorte", "proposal": "nomination", "topic_proposal": "ranking_proposal", "topic": "ranking"}
_EDGES = {"belongs-to": "pertenece-a", "connected-to": "relacionado-con", "competes-in": "compite-en", "topic-of": "se-ancla-en",
          "measures": "mide", "dimension-of": "dimension-de", "from-region": "de-region", "region-of": "hermano-en"}
_CODES = {"unknown_topic": "unknown_ranking", "archived_topic": "archived_ranking", "grouping_topic": "grouping_ranking",
          "not_taking_proposals": "not_nominating"}


def _ref(value: str) -> str:
    return "ranking:" + value[6:] if value.startswith("topic:") else value


def answer(data: Any, path: str) -> Any:
    """Una respuesta de ahora, con la forma que tenía antes."""
    if isinstance(data, list):
        return [answer(x, path) for x in data]
    if not isinstance(data, dict):
        return data
    out = {}
    for key, value in data.items():
        if key == "i18n" and isinstance(value, dict) or key == "lang_of" and isinstance(value, dict):
            value = {_KEYS.get(k, k): v for k, v in value.items()}
        elif key == "main":
            if path != "/search":  # la búsqueda nunca lo dijo
                out["general"] = value if data.get("dimension") else None
            out["group"] = value if data.get("region") else None
            continue
        elif key == "category" and path == "/home":
            key = "topic_"  # la fila de una categoría: el tema que la representa
            value = answer(value, path)
        elif key == "category" and "is_group" in data:
            key, value = "anchor", value or data.get("galaxy")
        elif key == "kind" and isinstance(value, str) and path in ("/network", "/search"):
            value = _KINDS.get(value, value)
        elif key in ("kind", "target_kind") and path.startswith("/jury-room"):
            value = {"proposal_check": "proposal"}.get(value) or (value if value in ("candidate", "type") else _KINDS.get(value, value))
        elif key == "action" and data.get("target_kind") == "proposal_check":
            value = value.replace("check_", "proposal_")
        elif key == "action" and data.get("target_kind") == "proposal":
            value = value.replace("proposal_", "nomination_")
        elif key == "action" and value == "topic_created":
            value = "ranking_created"
        elif key in ("status", "stage", "phase") and value == "proposal":
            value = "nomination"
        elif key == "type" and path == "/network":
            value = _EDGES.get(value, value)
        elif key in ("reason", "error") and isinstance(value, str):
            value = _CODES.get(value, value)
        elif key == "label" and value == "Main" and "dimension" in data:
            value = "General"
        elif key in ("id", "source", "target") and isinstance(value, str) and path in ("/network", "/search"):
            value = _ref(value)
        else:
            value = answer(value, path)
        out[_KEYS.get(key, key)] = value
    if "topic_" in out:
        out["topic"] = out.pop("topic_")
    return out


# ---- La puerta ----

class OldWords:
    """Traduce lo de antes a la entrada y a la salida, por fuera de todo lo demás."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        params = dict(parse_qsl(scope["query_string"].decode(), keep_blank_values=True))
        path = new_path(scope["path"], params)
        if path is None:
            return await self.app(scope, receive, send)
        scope = {**scope, "path": path, "raw_path": path.encode(), "query_string": urlencode(ask(params)).encode()}
        headers = {k: v for k, v in scope["headers"]}
        if b"json" in headers.get(b"content-type", b""):
            body, more = b"", True
            while more:
                message = await receive()
                body, more = body + message.get("body", b""), message.get("more_body", False)
            try:
                data = json.loads(body)
                body = json.dumps(ask(data)).encode() if isinstance(data, dict) else body
            except ValueError:
                pass  # que el lector diga qué tiene de malo
            scope["headers"] = [(k, str(len(body)).encode() if k == b"content-length" else v) for k, v in scope["headers"]]
            sent = False

            async def receive_new():
                nonlocal sent
                if sent:
                    return await receive()
                sent = True
                return {"type": "http.request", "body": body, "more_body": False}
        else:
            receive_new = receive

        start, chunks = None, []

        async def send_old(message):
            nonlocal start
            if message["type"] == "http.response.start":
                if not any(k == b"content-type" and b"json" in v for k, v in message["headers"]):
                    return await send(message)
                start = message
            elif start is None:
                await send(message)
            else:
                chunks.append(message.get("body", b""))
                if message.get("more_body"):
                    return
                out = b"".join(chunks)
                if out:
                    out = json.dumps(answer(json.loads(out), path), ensure_ascii=False, separators=(",", ":")).encode()
                start["headers"] = [(k, str(len(out)).encode() if k == b"content-length" else v) for k, v in start["headers"]]
                await send(start)
                await send({"type": "http.response.body", "body": out})

        await self.app(scope, receive_new, send_old)
