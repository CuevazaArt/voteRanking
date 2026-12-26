"""Las solicitudes de firma de Xaman, creadas por este servidor.

Decidido por el fundador el 24 de diciembre de 2026: al conectar, la persona no
debe ver nunca la página en blanco de Xaman. Esa página (su OAuth2) era la que
daba permiso al navegador para pedir firmas. Aquí las pide el servidor, con el
"API Secret" de Xaman, y el navegador solo enseña el enlace. La persona sigue
firmando todo en su Xaman: este servidor nunca puede firmar por ella.

Qué se puede pedir, y nada más:
- entrar (`SignIn`, que nunca toca la cadena);
- un pago a la cuenta del proyecto con la nota de un voto o de un apoyo;
- publicar la huella de una lista, si quien pide es del equipo.
El navegador dice qué quiere, no la transacción: el destino, la nota y la red
los pone el servidor.

Entrar. El número de un solo uso (`nonce`) se queda en el navegador que pidió
entrar. No viaja en el enlace ni en el código QR, así que quien solo vio el
enlace no puede recoger la sesión. Lo contrario no se puede cerrar del todo:
alguien puede pedir entrar en su navegador y mandarle el enlace a otra persona.
Por eso la solicitud vive poco y dice dentro de Xaman qué es y de qué sitio.

No se guarda nada nuevo: de quién es cada solicitud va escrito en ella misma,
sellado con el secreto (`custom_meta.identifier`). Ver docs/CUENTA.md.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import logging
import re
import secrets
import time
from datetime import datetime, timezone
from typing import Any, Callable, Literal

from . import auth, firma
from .arte import VoteArt
from .qr_del_voto import VoteQr
from .forum import Forum, ForumError
from .memo import MEMO_TYPE_SUPPORT, VoteMemo, build_memo, is_slug, to_hex
from .receipts import XAMAN_NETWORKS
from .traduccion import Translations, clean_lang

log = logging.getLogger(__name__)

API = "https://xumm.app/api/v1/platform/payload"
# Lo que vive una solicitud en Xaman, en minutos. Sin esto dura un día. La de los
# pagos es la misma que espera la web (frontend/lib/wallets/solicitud.ts).
SIGN_IN_MINUTES = 5
PAYMENT_MINUTES = 10
# Cuántos ledgers tiene un pago para entrar (docs/FIRMA_EN_XAMAN.md, regla 4). Xaman
# suma al ledger del momento los números menores que 32570.
LEDGERS_TO_ENTER = 100
# Cuántos segundos se recuerda la temporada que corre en un tema, para el sello del arte (arte.py).
SEASON_KEPT = 600
# El voto gratis paga el mínimo de la red; más que eso es un voto pagado.
FREE_DROPS = 1
MAX_DROPS = 1_000_000_000  # 1000 XRP, el tope del apoyo en la web

_UUID = re.compile(r"[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}")
_PATH = re.compile(r"/(?!/)[A-Za-z0-9/_.~%-]{0,300}")

Kind = Literal["vote", "support", "fingerprint"]


class XamanDown(Exception):
    """Xaman no contestó, o no aceptó lo que se le pidió. `status` es 0 sin respuesta."""

    def __init__(self, status: int = 0) -> None:
        super().__init__(f"Xaman {status or 'no contesta'}")
        self.status = status


class XamanApi:
    """La API de Xaman para servidores: crear, mirar y cancelar solicitudes."""

    def __init__(self, key: str, secret: str) -> None:
        self._headers = {"X-API-Key": key, "X-API-Secret": secret, "Accept": "application/json",
                         "Content-Type": "application/json", "User-Agent": "voteRanking-indexer"}

    def _call(self, method: str, path: str = "", body: dict | None = None) -> dict:
        from urllib.error import HTTPError
        from urllib.request import Request, urlopen

        data = json.dumps(body).encode() if body is not None else None
        try:
            with urlopen(Request(API + path, data=data, headers=self._headers, method=method), timeout=8) as response:
                out = json.loads(response.read(500_000))
        except HTTPError as exc:
            raise XamanDown(exc.code) from None
        except (OSError, ValueError):
            raise XamanDown() from None
        if not isinstance(out, dict):
            raise XamanDown()
        return out

    def create(self, body: dict) -> dict:
        return self._call("POST", "", body)

    def get(self, uuid: str) -> dict:
        return self._call("GET", f"/{uuid}")

    def cancel(self, uuid: str) -> dict:
        return self._call("DELETE", f"/{uuid}")


class WalletRequests:
    """Pide firmas a nombre de voteRanking y dice en qué van."""

    def __init__(self, forum: Forum, api: Any | None, *, secret: str = "", translations: Translations | None = None,
                 art: VoteArt | None = None, qr: VoteQr | None = None) -> None:
        self.forum = forum
        self.translations = translations
        # El arte de cada voto (arte.py). Sin él, o apagado, el voto va con su sola nota.
        self.art = art
        # La prueba del QR (qr_del_voto.py): los votos de sus wallets llevan el arte con un QR, en letras o en bits.
        self.qr = qr
        self._seasons: dict[str, tuple[float, int | None]] = {}
        self.api = api
        self._key = hashlib.sha256(f"voteranking-solicitudes:{secret}".encode()).digest()
        # Solo hay solicitudes en las redes de prueba (receipts.py).
        self.network = XAMAN_NETWORKS.get(forum.chain)
        self.enabled = api is not None and self.network is not None

    # ---- De quién es cada solicitud ----

    def _seal(self, *parts: str) -> str:
        return hmac.new(self._key, "\n".join(parts).encode(), hashlib.sha256).hexdigest()

    def _entry(self, nonce: str) -> str:
        """El sello de una entrada. Xaman admite 40 letras y no repite ninguno."""
        return "e" + self._seal("entrar", nonce)[:39]

    def _own(self, address: str, salt: str | None = None) -> str:
        """El sello de un pago de esta wallet."""
        salt = salt or secrets.token_hex(6)
        return "p" + salt + self._seal("pago", salt, address)[:27]

    def _is_own(self, identifier: object, address: str) -> bool:
        return isinstance(identifier, str) and identifier.startswith("p") and len(identifier) == 40 \
            and hmac.compare_digest(identifier.encode(), self._own(address, identifier[1:13]).encode())

    # ---- Hablar con Xaman ----

    def _on(self) -> Any:
        if not self.enabled:
            raise ForumError(404, "single_off", "This server doesn't ask Xaman for signatures")
        return self.api

    def _create(self, txjson: dict, identifier: str, *, minutes: int, host: str | None, path: str | None,
                push: str | None = None, instruction: str | None = None) -> dict:
        options: dict = {"force_network": self.network, "expire": minutes}
        back = self._return_to(host, path)
        if back:
            # Las dos iguales a propósito: Xaman abre una u otra, nunca las dos.
            options["return_url"] = {"app": back, "web": back}
        body: dict = {"txjson": txjson, "options": options, "custom_meta": {"identifier": identifier}}
        if instruction:
            body["custom_meta"]["instruction"] = instruction
        if push and _UUID.fullmatch(push):
            body["user_token"] = push  # le avisa a su teléfono; si ya no vale, Xaman lo ignora
        try:
            made = self._on().create(body)
        except XamanDown as exc:
            # El número dice si es la clave (401, 403), el límite (429) o que no contesta (0).
            log.warning("Xaman no creó la solicitud: %s", exc.status)
            raise ForumError(503, "xaman_unavailable", "Xaman isn't answering right now. Try again in a moment.") from None
        uuid, link = made.get("uuid"), (made.get("next") or {}).get("always")
        if not (isinstance(uuid, str) and _UUID.fullmatch(uuid) and isinstance(link, str) and link.startswith("https://")):
            log.warning("Xaman contestó sin la solicitud")
            raise ForumError(503, "xaman_unavailable", "Xaman isn't answering right now. Try again in a moment.")
        qr = (made.get("refs") or {}).get("qr_png")
        return {"uuid": uuid, "link": link, "qr": qr if isinstance(qr, str) else None, "pushed": bool(made.get("pushed"))}

    def _return_to(self, host: str | None, path: str | None) -> str | None:
        """La página donde estaba la persona, solo si es de este sitio."""
        host = (host or "").strip().lower()
        if not path or host not in self.forum.sites or not _PATH.fullmatch(path):
            return None
        return f"https://{host}{path}"

    def _look(self, uuid: str) -> dict:
        if not _UUID.fullmatch(uuid):
            raise ForumError(404, "no_request", "That request doesn't exist")
        try:
            return self._on().get(uuid)
        except XamanDown as exc:
            if exc.status == 404:
                raise ForumError(404, "no_request", "That request doesn't exist") from None
            log.warning("Xaman no dijo cómo va una solicitud: %s", exc.status)
            raise ForumError(503, "xaman_unavailable", "Xaman isn't answering right now. Try again in a moment.") from None

    def _drop(self, uuid: str) -> dict:
        try:
            result = self._on().cancel(uuid).get("result") or {}
        except XamanDown:
            raise ForumError(503, "xaman_unavailable", "Xaman isn't answering right now. Try again in a moment.") from None
        return {"result": {"cancelled": bool(result.get("cancelled"))}}

    @staticmethod
    def _state(seen: dict) -> dict:
        """Solo lo que la web necesita, con los nombres de Xaman."""
        meta, response = seen.get("meta") or {}, seen.get("response") or {}
        return {"meta": {k: bool(meta.get(k)) for k in ("signed", "resolved", "cancelled", "expired", "app_opened")},
                "response": {k: response.get(k) for k in ("txid", "hex", "dispatched_result", "dispatched_to")}}

    # ---- Entrar ----

    def start_sign_in(self, *, host: str | None = None, path: str | None = None, lang: str | None = None,
                      now: datetime | None = None) -> dict:
        self._on()
        ticket = self.forum.new_sign_in_nonce(now)
        site = auth.site_for(host, self.forum.sites)
        made = self._create({"TransactionType": "SignIn"}, self._entry(ticket["nonce"]), minutes=SIGN_IN_MINUTES,
                            host=host, path=path, instruction=firma.sign_in(site, clean_lang(lang)))
        return {**made, "nonce": ticket["nonce"]}

    def _sign_in_request(self, nonce: str, uuid: str) -> dict:
        seen = self._look(uuid)
        given = str((seen.get("custom_meta") or {}).get("identifier") or "")
        if not hmac.compare_digest(given.encode(), self._entry(nonce).encode()) \
                or (seen.get("payload") or {}).get("tx_type") != "SignIn":
            raise ForumError(404, "no_request", "That request doesn't exist")
        return seen

    def check_sign_in(self, nonce: str, uuid: str, now: datetime | None = None) -> dict:
        """Cómo va la entrada. Si ya se firmó, abre la sesión, una sola vez."""
        seen = self._sign_in_request(nonce, uuid)
        state = self._state(seen)
        if not state["meta"]["signed"]:
            return state
        response = seen.get("response") or {}
        node = response.get("environment_nodetype")
        if node and str(node).upper() != self.network:
            raise ForumError(401, "wrong_network",
                             "Your wallet is on another network. Switch to Testnet in Xaman and try again.")
        address = response.get("account")
        if not isinstance(address, str) or not address:
            raise ForumError(401, "bad_receipt", "Xaman didn't say which account signed")
        session = self.forum.open_signed(nonce, address, hashlib.sha256(f"xaman:{uuid}".encode()).hexdigest(), now)
        push = (seen.get("application") or {}).get("issued_user_token")
        return {**state, **session, "push": push if isinstance(push, str) and _UUID.fullmatch(push) else None}

    def cancel_sign_in(self, nonce: str, uuid: str) -> dict:
        self._sign_in_request(nonce, uuid)
        return self._drop(uuid)

    # ---- Votos, apoyos y la huella de una lista ----

    def create(self, member: dict | None, kind: Kind, *, topic: str = "", candidate: str = "", move: bool = False,
               amount: int = 0, number: int = 0, push: str | None = None,
               host: str | None = None, path: str | None = None, lang: str | None = None,
               now: datetime | None = None) -> dict:
        self._on()
        member = self.forum._require(member)
        if member.get("method") == "practice":
            raise ForumError(403, "signature_required", "Practice accounts can't sign anything")
        address, project = member["address"], self.forum.project_account
        lang = clean_lang(lang) or member.get("language")
        reading, form = None, None
        if not project:
            raise ForumError(503, "no_chain", "The project account isn't set up")
        if kind == "fingerprint":
            memo = self.forum.list_memo(member, topic, number)
            tx: dict = {"TransactionType": "AccountSet", "Account": project, "Memos": [memo]}
        else:
            if not FREE_DROPS <= amount <= MAX_DROPS:
                raise ForumError(422, "bad_amount", "That amount isn't valid")
            if kind == "vote":
                if not (is_slug(topic) and is_slug(candidate)):
                    raise ForumError(404, "not_found", "That topic or candidate doesn't exist")
                memo = build_memo(VoteMemo(topic, candidate, move))
            else:
                memo = {"Memo": {"MemoType": to_hex(MEMO_TYPE_SUPPORT), "MemoData": to_hex("{}")}}
            if kind == "support" or amount > FREE_DROPS:
                self.forum.payment_permit(member, address)  # 18 años para pagar
            tx = {"TransactionType": "Payment", "Destination": project, "Amount": str(amount), "Memos": [memo]}
            if kind == "vote":
                tx["LastLedgerSequence"] = LEDGERS_TO_ENTER
                reading = self._reading(topic, candidate, "boost" if amount > FREE_DROPS else "move" if move else "vote", amount, lang)
                extra, form = self._art(address, topic, candidate, memo, now)
                tx["Memos"] += extra
            else:
                reading = firma.reading("support", drops=amount, lang=lang)
        made = self._create(tx, self._own(address), minutes=PAYMENT_MINUTES, host=host, path=path, push=push,
                            instruction=reading)
        # `vote_qr`: con qué forma del QR va este voto. La web lo usa para medir cada forma (docs/QR_DEL_VOTO.md).
        return {**made, "vote_qr": form} if form else made

    def _reading(self, topic: str, candidate: str, kind: str, drops: int, lang: str | None) -> str | None:
        """Lo que se lee al firmar un voto. Es una ayuda: si no se puede armar, el voto se pide igual."""
        try:
            with self.forum.pool.connection() as conn:
                row = conn.execute(
                    "SELECT t.title, n.name FROM topics t JOIN topic_candidates c ON c.topic_id = t.id "
                    "JOIN nodes n ON n.id = c.node_id WHERE t.slug = %s AND n.slug = %s", (topic, candidate)).fetchone()
            if row is None:
                return None
            said = self.translations.localize(dict(row), lang) if self.translations else row
        except Exception:
            log.warning("No se pudo armar el texto de una firma", exc_info=True)
            return None
        return firma.reading(kind, drops=drops, lang=lang, name=said["name"], topic=said["title"])

    def has_art(self, member: dict | None) -> bool:
        """Si los votos de esta cuenta llevan arte: la web lo usa para enseñarlo en Trove."""
        address = (member or {}).get("address") or ""
        return bool(self.enabled and any(
            source is not None and (source.everyone or (member is not None and source.wants(address)))
            for source in (self.art, self.qr)))

    def _art(self, address: str, topic: str, candidate: str, vote_memo: dict, now: datetime | None) -> tuple[list[dict], str | None]:
        """Lo que va después de la nota del voto, que no se toca: el arte (arte.py) y, para las wallets
        de la prueba del QR, el arte con su QR en la forma que toque (qr_del_voto.py). Devuelve las notas
        y la forma del QR, si lleva. Es un adorno: apagado, sin pieza o si algo falla, el voto se pide sin él."""
        art, qr = self.art, self.qr
        with_qr = qr is not None and qr.wants(address)
        if not with_qr and (art is None or not art.wants(address) or f"{topic}/{candidate}" not in art.pieces):
            return [], None
        try:
            moment = now or datetime.now(timezone.utc)
            day = (moment.astimezone(timezone.utc) if moment.tzinfo else moment).date()
            season = self._season(topic)
            if with_qr:
                form = qr.turn(address)
                memos = qr.memos(form, topic, candidate, vote_memo, season=season, day=day)
                if memos is not None:
                    return memos, form
            # Sin QR, o si esa forma no pudo ir: el arte de siempre, para quien lo tiene encendido.
            memo = art.memo(address, topic, candidate, vote_memo, season=season, day=day) if art is not None else None
        except Exception:
            log.warning("No se pudo armar el arte de un voto", exc_info=True)
            return [], None
        return ([memo] if memo is not None else []), None

    def _season(self, topic: str) -> int | None:
        """El número de la temporada que corre en un tema, para el sello del arte. Se recuerda
        unos minutos: así el arte no le suma una consulta a cada voto."""
        kept = self._seasons.get(topic)
        if kept is not None and kept[0] > time.monotonic():
            return kept[1]
        try:
            with self.forum.pool.connection() as conn:
                row = conn.execute(
                    "SELECT s.number FROM seasons s JOIN topics t ON t.id = s.topic_id WHERE t.slug = %s "
                    "AND s.starts_at <= now() AND (s.ends_at IS NULL OR s.ends_at > now()) "
                    "ORDER BY s.starts_at DESC LIMIT 1", (topic,)).fetchone()
        except Exception:  # sin temporada, el sello va sin ella
            log.warning("No se pudo leer la temporada de un tema", exc_info=True)
            return None
        number = row["number"] if row is not None else None
        self._seasons[topic] = (time.monotonic() + SEASON_KEPT, number)
        return number

    def _own_request(self, member: dict | None, uuid: str) -> dict:
        """La solicitud, si la pidió esta wallet. A los demás no se les dice ni que existe."""
        address = self.forum._require(member)["address"]
        seen = self._look(uuid)
        if not self._is_own((seen.get("custom_meta") or {}).get("identifier"), address):
            raise ForumError(404, "no_request", "That request doesn't exist")
        return seen

    def check(self, member: dict | None, uuid: str) -> dict:
        return self._state(self._own_request(member, uuid))

    def cancel(self, member: dict | None, uuid: str) -> dict:
        self._own_request(member, uuid)
        return self._drop(uuid)
