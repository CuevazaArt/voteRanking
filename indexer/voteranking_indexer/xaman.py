"""Las solicitudes de firma de Xaman, creadas por este servidor.

Decidido por el fundador el 24 de diciembre de 2026: al conectar, la persona no
debe ver nunca la página en blanco de Xaman. Esa página (su OAuth2) era la que
daba permiso al navegador para pedir firmas. Aquí las pide el servidor, con el
"API Secret" de Xaman, y el navegador solo enseña el enlace. La persona sigue
firmando todo en su Xaman: este servidor nunca puede firmar por ella.

Qué se puede pedir, y nada más:
- entrar (`SignIn`, que nunca toca la cadena);
- entrar y votar con una sola firma (`start_vote_sign_in`): el voto sin precio de
  quien todavía no ha entrado;
- un pago a la cuenta del proyecto con la nota de un voto o de un apoyo;
- la entrada a un sorteo de piezas únicas (draws.py), si el sorteo está encendido;
- publicar la huella de una lista, si quien pide es del equipo.
El navegador dice qué quiere, no la transacción: el destino, la nota y la red
los pone el servidor.

Entrar. El número de un solo uso (`nonce`) se queda en el navegador que pidió
entrar. No viaja en el enlace ni en el código QR, así que quien solo vio el
enlace no puede recoger la sesión. Lo contrario no se puede cerrar del todo:
alguien puede pedir entrar en su navegador y mandarle el enlace a otra persona.
Por eso la solicitud vive poco y dice dentro de Xaman qué es y de qué sitio.

De quién es cada solicitud no se guarda: va escrito en ella misma, sellado con el
secreto (`custom_meta.identifier`). De las que votan y entran a la vez se guarda
solo su número, hasta un día después de vencer (`settle_votes`). Ver docs/CUENTA.md.

Cómo va cada firma lo avisa Xaman, y aquí se contesta de memoria (xaman_watch.py).
"""

from __future__ import annotations

import hashlib
import hmac
import json
import logging
import re
import secrets
import threading
import time
from datetime import datetime, timezone
from typing import Any, Callable, Literal

from . import account, auth, firma
from .arte import VoteArt
from .qr_del_voto import FORM, VoteQr
from .forum import Forum, ForumError
from .gracias import support_memo
from .memo import VoteMemo, build_memo, is_slug
from .receipts import XAMAN_NETWORKS
from .traduccion import Translations, clean_lang
from .xaman_watch import UUID, XamanDown, XamanWatch

log = logging.getLogger(__name__)

API = "https://xumm.app/api/v1/platform/payload"
# Lo que vive una solicitud en Xaman, en minutos. Sin esto dura un día. La de los
# pagos es la misma que espera la web (frontend/lib/wallets/solicitud.ts).
SIGN_IN_MINUTES = 5
PAYMENT_MINUTES = 10
# Cuántos ledgers tiene un pago para entrar (docs/FIRMA_EN_XAMAN.md, regla 4). Xaman
# suma al ledger del momento los números menores que 32570.
LEDGERS_TO_ENTER = 100
# Cuántas solicitudes de votar y entrar se le preguntan a Xaman de una vez cuando llega
# el voto de una wallet sin cuenta, y entre cuántas se busca primero la que nombró un aviso
# (settle_votes).
SETTLE_LOOKS = 10
SETTLE_AMONG = 100
# Cuántos segundos se recuerda la temporada que corre en un tema, para el sello del arte (arte.py).
SEASON_KEPT = 600
# Cuánto se puede volver a pedir la sesión recién abierta (`_open`): lo mismo que vive el número.
SESSION_KEPT = auth.CHALLENGE_TTL
# El voto gratis paga el mínimo de la red; más que eso es un voto pagado.
FREE_DROPS = 1
MAX_DROPS = 1_000_000_000  # 1000 XRP, el tope del apoyo en la web

# Con qué vuelve la dirección de regreso. La web la quita al llegar (lib/wallets/otroNavegador.ts).
FROM_XAMAN = "back=xaman"

_PATH = re.compile(r"/(?!/)[A-Za-z0-9/_.~%-]{0,300}")

Kind = Literal["vote", "support", "fingerprint", "draw"]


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
                 vote_sign_in: bool = True, art: VoteArt | None = None, qr: VoteQr | None = None,
                 only_connected: Any | None = None) -> None:
        self.forum = forum
        self.translations = translations
        # El arte de cada voto (arte.py). Sin él, o apagado, el voto va con su sola nota.
        self.art = art
        # El QR del voto (qr_del_voto.py): los votos de sus wallets llevan el arte y, en otra nota, un QR en bits.
        self.qr = qr
        # Para qué wallets la solicitud dice quién puede firmarla. El mismo interruptor de siempre (Social, profiles.py).
        self.only_connected = only_connected
        self._seasons: dict[str, tuple[float, int | None]] = {}
        # La sesión recién abierta de cada entrada, por si su respuesta no llegó al teléfono (`_open`).
        self._opened: dict[tuple[str, str], tuple[datetime, dict]] = {}
        self._opening = [threading.Lock() for _ in range(32)]
        # El sorteo de piezas únicas (draws.py). Lo pone api.py; sin él no se piden entradas.
        self.draws: Any | None = None
        # Todo lo que se le pide a Xaman pasa por aquí: recuerda cómo va cada solicitud.
        self.api = XamanWatch(api, secret=secret) if api is not None else None
        self._key = hashlib.sha256(f"voteranking-solicitudes:{secret}".encode()).digest()
        # Solo hay solicitudes en las redes de prueba (receipts.py).
        self.network = XAMAN_NETWORKS.get(forum.chain)
        self.enabled = api is not None and self.network is not None
        # Entrar y votar con una sola firma. Se apaga con VR_VOTAR_AL_ENTRAR=0.
        self.vote_sign_in = self.enabled and vote_sign_in and bool(forum.project_account)

    # ---- De quién es cada solicitud ----

    def _seal(self, *parts: str) -> str:
        return hmac.new(self._key, "\n".join(parts).encode(), hashlib.sha256).hexdigest()

    def _entry(self, nonce: str) -> str:
        """El sello de una entrada. Xaman admite 40 letras y no repite ninguno."""
        return "e" + self._seal("entrar", nonce)[:39]

    def _vote_entry(self, nonce: str, age: str) -> str:
        """El sello de una entrada que además vota. Lleva dentro el rango de edad que se
        contestó antes de firmar: así no hay que guardarlo, y a Xaman no le dice nada."""
        return "v" + self._seal("entrar y votar", nonce, age)[:39]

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
                push: str | None = None, instruction: str | None = None, signer: str | None = None) -> dict:
        options: dict = {"force_network": self.network, "expire": minutes}
        if signer:
            # Xaman solo ofrece esa cuenta, aunque la persona tenga otra abierta, y si no la tiene lo dice
            # y no deja firmar (docs/FIRMA_EN_XAMAN.md, sección 7).
            options["signers"] = [signer]
        back = self._return_to(host, path)
        if back:
            # Las dos iguales a propósito: Xaman abre una u otra, nunca las dos.
            options["return_url"] = {"app": back, "web": back}
        body: dict = {"txjson": txjson, "options": options, "custom_meta": {"identifier": identifier}}
        if instruction:
            body["custom_meta"]["instruction"] = instruction
        if push and UUID.fullmatch(push):
            body["user_token"] = push  # le avisa a su teléfono; si ya no vale, Xaman lo ignora
        try:
            made = self._on().create(body)
        except XamanDown as exc:
            # El número dice si es la clave (401, 403), el límite (429) o que no contesta (0).
            log.warning("Xaman no creó la solicitud: %s", exc.status)
            raise ForumError(503, "xaman_unavailable", "Xaman isn't answering right now. Try again in a moment.") from None
        uuid, link = made.get("uuid"), (made.get("next") or {}).get("always")
        if not (isinstance(uuid, str) and UUID.fullmatch(uuid) and isinstance(link, str) and link.startswith("https://")):
            log.warning("Xaman contestó sin la solicitud")
            raise ForumError(503, "xaman_unavailable", "Xaman isn't answering right now. Try again in a moment.")
        qr = (made.get("refs") or {}).get("qr_png")
        return {"uuid": uuid, "link": link, "qr": qr if isinstance(qr, str) else None, "pushed": bool(made.get("pushed"))}

    def _return_to(self, host: str | None, path: str | None) -> str | None:
        """La página donde estaba la persona, solo si es de este sitio."""
        host = (host or "").strip().lower()
        if not path or host not in self.forum.sites or not _PATH.fullmatch(path):
            return None
        # La marca no abre nada: solo deja que la página note que Xaman la abrió en otro
        # navegador, donde no está la sesión (docs/FIRMA_EN_XAMAN.md, regla 5).
        return f"https://{host}{path}?{FROM_XAMAN}"

    def notice(self, timestamp: str, signature: str, body: bytes) -> bool:
        """Un aviso de Xaman. False si no es suyo. No abre ni cuenta nada (xaman_watch.py)."""
        return self._on().notice(timestamp, signature, body)

    @property
    def notices(self) -> str | None:
        """Si los avisos de Xaman están llegando; None si este servidor no pide firmas."""
        return self.api.notices if self.enabled else None

    def _look(self, uuid: str, moved: bool, ours: Callable[[dict], bool]) -> dict:
        """La solicitud, solo si es de quien pregunta (`ours`). A los demás no se les dice ni
        que existe. Si ya se recuerda se comprueba antes de mirar: quien solo vio el enlace no
        le gasta miradas a su dueño."""
        known = self._on().peek(uuid) if UUID.fullmatch(uuid) else {}
        if known is not None and not ours(known):
            raise ForumError(404, "no_request", "That request doesn't exist")
        seen = self._fetch(uuid, moved)
        if not ours(seen):
            raise ForumError(404, "no_request", "That request doesn't exist")
        return seen

    def _fetch(self, uuid: str, moved: bool) -> dict:
        try:
            return self._on().get(uuid, moved=moved)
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

    def start_vote_sign_in(self, topic: str, candidate: str, years: int, *, host: str | None = None,
                           path: str | None = None, lang: str | None = None, now: datetime | None = None) -> dict:
        """Entrar y votar con la misma firma: el pago del voto sin precio, sin decir de
        qué wallet, atado al número de este navegador. Quien lo firma entra y vota.

        La edad se contesta antes, porque después de firmar el voto ya va en camino. Con
        menos de 13 no se pide nada ni queda anotado: contesta sin cuenta, como `set_age`."""
        self._on()
        if not self.vote_sign_in:
            raise ForumError(404, "single_off", "Voting and signing in with one signature isn't set up on this server")
        if not 1 <= years <= account.MAX_AGE:
            raise ForumError(422, "bad_age", "Write your age in years, using numbers")
        age = account.age_range(years)
        if age is None:
            return {"member": None}
        said = self._names(topic, candidate, clean_lang(lang)) if is_slug(topic) and is_slug(candidate) else None
        if said is None:
            raise ForumError(404, "not_found", "That topic or candidate doesn't exist")
        ticket = self.forum.new_sign_in_nonce(now)
        site = auth.site_for(host, self.forum.sites)
        # Vive lo que una entrada, no lo que un voto: también abre la sesión.
        # De quien entra votando no se sabe la wallet: su voto lleva arte, o el QR de la prueba, solo si van para todos.
        tx, form = self._vote_payment_and_qr(topic, candidate, FREE_DROPS, now=now)
        made = self._create(tx, self._vote_entry(ticket["nonce"], age),
                            minutes=SIGN_IN_MINUTES, host=host, path=path,
                            instruction=firma.vote_sign_in(site, drops=FREE_DROPS, lang=clean_lang(lang), **said))
        # Para `settle_votes`: si firma y no vuelve al navegador, su voto no se queda esperando.
        with self.forum.pool.connection() as conn:
            conn.execute("UPDATE auth_challenges SET request_uuid = %s WHERE nonce = %s", (made["uuid"], ticket["nonce"]))
        return {**made, "nonce": ticket["nonce"], **({"vote_qr": form} if form else {})}

    def _sign_in_request(self, nonce: str, uuid: str, moved: bool = False) -> tuple[dict, str | None]:
        """La solicitud de entrar que pidió quien tiene el número, y el rango de edad si
        además vota. Cada sello vale para lo suyo: un voto no pasa por una entrada."""
        def which(seen: dict) -> tuple[str | None] | None:
            given = str((seen.get("custom_meta") or {}).get("identifier") or "").encode()
            kind = (seen.get("payload") or {}).get("tx_type")
            if kind == "SignIn" and hmac.compare_digest(given, self._entry(nonce).encode()):
                return (None,)
            if kind == "Payment":
                for age in account.AGE_RANGES:
                    if hmac.compare_digest(given, self._vote_entry(nonce, age).encode()):
                        return (age,)
            return None

        seen = self._look(uuid, moved, lambda seen: which(seen) is not None)
        return seen, which(seen)[0]

    def check_sign_in(self, nonce: str, uuid: str, now: datetime | None = None, *, look_only: bool = False, moved: bool = False) -> dict:
        """Cómo va la entrada. Si ya se firmó, abre la sesión, una sola vez. Con `look_only`
        solo dice cómo va, y qué wallet la firmó: en el mismo navegador pudo entrar otra.
        `moved`: la página vio que algo pasó, y conviene mirar ya en Xaman."""
        seen, age = self._sign_in_request(nonce, uuid, moved)
        state = self._state(seen)
        if not state["meta"]["signed"]:
            return state
        if look_only:
            return {**state, "address": (seen.get("response") or {}).get("account")}
        response = seen.get("response") or {}
        node = response.get("environment_nodetype")
        if node and str(node).upper() != self.network:
            raise ForumError(401, "wrong_network",
                             "Your wallet is on another network. Switch to Testnet in Xaman and try again.")
        address = response.get("account")
        if not isinstance(address, str) or not address:
            raise ForumError(401, "bad_receipt", "Xaman didn't say which account signed")
        proof = hashlib.sha256(f"xaman:{uuid}".encode()).hexdigest()
        try:
            session = self._open(nonce, uuid, address, proof, now, age)
        except ForumError as exc:
            # Si además votó, su voto ya va en camino aunque la sesión no se abra: se
            # dicen las dos cosas. Lo pasajero se vuelve a preguntar.
            if age is None or exc.status == 503:
                raise
            return {**state, "address": address, "refused": {"error": exc.code, "detail": exc.message}}
        push = (seen.get("application") or {}).get("issued_user_token")
        return {**state, **session, "push": push if isinstance(push, str) and UUID.fullmatch(push) else None}

    def _open(self, nonce: str, uuid: str, address: str, proof: str, now: datetime | None, age: str | None) -> dict:
        """Abre la sesión una sola vez, y la vuelve a entregar a quien tiene el número.

        En el celular Xaman regresa a la misma pestaña que esperaba la firma: la página se
        recarga con la respuesta en camino, y la sesión se perdía sin que nadie la usara. La
        página nueva pregunta con el mismo número y recibe la misma sesión, nunca otra. Vive
        solo en memoria y un rato; si la persona salió, ya no se entrega. Decisión del 30 de
        diciembre de 2026 (docs/FIRMA_EN_XAMAN.md, sección 4)."""
        at, key = now or datetime.now(timezone.utc), (nonce, uuid)
        # Las dos páginas pueden preguntar a la vez: la segunda espera a que la primera termine de abrir.
        with self._opening[hash(nonce) % len(self._opening)]:
            kept = self._opened.get(key)
            if kept and at < kept[0] and (member := self.forum.session(kept[1]["token"], at)) is not None:
                return {**kept[1], "member": self.forum.me(member, at)}
            session = self.forum.open_signed(nonce, address, proof, now, voting=age)
            for old in [k for k, (until, _) in list(self._opened.items()) if until <= at]:
                self._opened.pop(old, None)
            self._opened[key] = (at + SESSION_KEPT, session)
            return session

    def settle_votes(self, tx_hashes: list[str]) -> list[str]:
        """Votos que el lector acaba de leer de wallets sin cuenta: si alguno se firmó para
        votar y entrar a la vez (`start_vote_sign_in`), abre esa cuenta, y el voto cuenta.

        Hace falta cuando la persona firma en su teléfono y no vuelve a la página: quien
        abre la sesión es el navegador, y sin él el voto esperaría a la siguiente visita.
        La sesión no se abre aquí. Devuelve los pagos que quedaron resueltos."""
        if not self.vote_sign_in or not tx_hashes:
            return []
        with self.forum.pool.connection() as conn:
            asked = conn.execute(
                "SELECT DISTINCT c.nonce, c.request_uuid, c.created_at FROM auth_challenges c "
                "JOIN chain_votes cv ON cv.chain = c.chain AND cv.tx_hash = ANY(%s) "
                # La red cierra cada ledger con hasta 10 segundos de redondeo.
                "  AND cv.close_time BETWEEN c.created_at - interval '15 seconds' AND c.expires_at "
                "WHERE c.chain = %s AND c.request_uuid IS NOT NULL AND c.used_at IS NULL "
                "ORDER BY c.created_at DESC LIMIT %s",
                (tx_hashes, self.forum.chain, SETTLE_AMONG)).fetchall()
        wanted, done = {tx.upper(): tx for tx in tx_hashes}, []
        # Primero las que Xaman ya avisó con uno de estos pagos. De las que no se sabe nada se
        # miran pocas, y ninguna si ya se le está preguntando mucho.
        told = {ask["request_uuid"]: self.api.told(ask["request_uuid"]) for ask in asked}
        named = [ask for ask in asked if told[ask["request_uuid"]] in wanted]
        silent = [ask for ask in asked if told[ask["request_uuid"]] is None][:SETTLE_LOOKS]
        for ask in [*named, *silent]:
            if len(done) == len(wanted) or (told[ask["request_uuid"]] is None and not self.api.room()):
                break
            try:
                seen, age = self._sign_in_request(ask["nonce"], ask["request_uuid"], moved=True)
            except ForumError:
                continue  # Xaman no contestó, o ya no la tiene
            response = seen.get("response") or {}
            tx = wanted.get(str(response.get("txid") or "").upper())
            address = response.get("account")
            if tx is None or age is None or not (seen.get("meta") or {}).get("signed") or not isinstance(address, str):
                continue
            with self.forum.pool.connection() as conn:
                own = conn.execute(
                    "SELECT 1 FROM chain_votes cv JOIN wallets w ON w.id = cv.wallet_id "
                    "WHERE cv.chain = %s AND cv.tx_hash = %s AND w.address = %s", (self.forum.chain, tx, address)).fetchone()
            if own is None:
                continue
            try:
                self.forum.open_voted(address, age)
            except ForumError:
                log.info("No se abrió la cuenta de un voto que esperaba")
            done.append(tx)
        return done

    def cancel_sign_in(self, nonce: str, uuid: str) -> dict:
        self._sign_in_request(nonce, uuid)
        return self._drop(uuid)

    # ---- Votos, apoyos y la huella de una lista ----

    def create(self, member: dict | None, kind: Kind, *, topic: str = "", candidate: str = "", move: bool = False,
               amount: int = 0, number: int = 0, draw: str = "", push: str | None = None,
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
        if kind == "draw":
            # La entrada a un sorteo: el sorteo, el destino, el monto y las notas los pone
            # este servidor (draws.py). El navegador solo dice a cuál sorteo.
            if self.draws is None:
                raise ForumError(404, "draws_off", "The Piece Draw isn't open on this server")
            tx, reading = self.draws.entry_request(member, draw, lang, now, names=self._topic_name)
        elif kind == "fingerprint":
            memo = self.forum.list_memo(member, topic, number)
            tx = {"TransactionType": "AccountSet", "Account": project, "Memos": [memo]}
        else:
            if not FREE_DROPS <= amount <= MAX_DROPS:
                raise ForumError(422, "bad_amount", "That amount isn't valid")
            if kind == "vote" and not (is_slug(topic) and is_slug(candidate)):
                raise ForumError(404, "not_found", "That topic or candidate doesn't exist")
            if kind == "support" or amount > FREE_DROPS:
                self.forum.payment_permit(member, address)  # 18 años para pagar
            if kind == "vote":
                tx, form = self._vote_payment_and_qr(topic, candidate, amount, move, address=address, now=now)
                reading = self._reading(topic, candidate, "boost" if amount > FREE_DROPS else "move" if move else "vote", amount, lang)
            else:
                tx = {"TransactionType": "Payment", "Destination": project, "Amount": str(amount), "Memos": [support_memo()]}
                reading = firma.reading("support", drops=amount, lang=lang)
        # Los pagos los firma la wallet conectada. El acta de una lista no: esa la firma la cuenta del proyecto.
        only = address if kind != "fingerprint" and self.only_connected is not None and self.only_connected.wants(address) else None
        made = self._create(tx, self._own(address), minutes=PAYMENT_MINUTES, host=host, path=path, push=push,
                            instruction=reading, signer=only)
        # `vote_qr`: con qué forma del QR va este voto. La web lo usa para medir cada forma (docs/QR_DEL_VOTO.md).
        # `only`: la única cuenta que puede firmarla. La web lo dice junto al botón que abre Xaman.
        return {**made, **({"vote_qr": form} if form else {}), **({"only": only} if only else {})}

    def _vote_payment_and_qr(self, topic: str, candidate: str, amount: int, move: bool = False, *, address: str = "",
                             now: datetime | None = None) -> tuple[dict, str | None]:
        """El pago de un voto, igual para quien ya entró y para quien entra votando. No dice
        de qué wallet es: la pone quien firma. Aquí van sus notas: la del voto (memo.py) y,
        si lo lleva, su arte (arte.py). De quien entra votando no se sabe la wallet: su voto
        lleva arte solo si va para todos.

        Devuelve también con qué forma lleva el QR, si está en la prueba (qr_del_voto.py)."""
        vote = build_memo(VoteMemo(topic, candidate, move))
        extra, form = self._art(address, topic, candidate, vote, now)
        return {"TransactionType": "Payment", "Destination": self.forum.project_account, "Amount": str(amount),
                "Memos": [vote, *extra], "LastLedgerSequence": LEDGERS_TO_ENTER}, form

    def _topic_name(self, title: str, lang: str | None) -> str:
        """El nombre de un tema en ese idioma, para lo que se lee al firmar una entrada al sorteo."""
        if not self.translations:
            return title
        return self.translations.localize({"title": title}, lang)["title"]

    def _names(self, topic: str, candidate: str, lang: str | None) -> dict | None:
        """Cómo se llaman el candidato (`name`) y el tema (`topic`) en ese idioma."""
        with self.forum.pool.connection() as conn:
            row = conn.execute(
                "SELECT t.title, n.name FROM topics t JOIN topic_candidates c ON c.topic_id = t.id "
                "JOIN nodes n ON n.id = c.node_id WHERE t.slug = %s AND n.slug = %s", (topic, candidate)).fetchone()
        if row is None:
            return None
        said = self.translations.localize(dict(row), lang) if self.translations else row
        return {"name": said["name"], "topic": said["title"]}

    def _reading(self, topic: str, candidate: str, kind: str, drops: int, lang: str | None) -> str | None:
        """Lo que se lee al firmar un voto. Es una ayuda: si no se puede armar, el voto se pide igual."""
        try:
            said = self._names(topic, candidate, lang)
        except Exception:
            log.warning("No se pudo armar el texto de una firma", exc_info=True)
            return None
        return said and firma.reading(kind, drops=drops, lang=lang, **said)

    def has_art(self, member: dict | None) -> bool:
        """Si los votos de esta cuenta llevan arte: la web lo usa para enseñarlo en Trove."""
        address = (member or {}).get("address") or ""
        return bool(self.enabled and any(
            source is not None and (source.everyone or (member is not None and source.wants(address)))
            for source in (self.art, self.qr)))

    def _art(self, address: str, topic: str, candidate: str, vote_memo: dict, now: datetime | None) -> tuple[list[dict], str | None]:
        """Lo que va después de la nota del voto, que no se toca: el arte (arte.py) y, para las wallets
        que llevan QR, el arte y su QR en bits (qr_del_voto.py). Devuelve las notas y la forma del QR,
        si lleva. Es un adorno: apagado, sin pieza o si algo falla, el voto se pide sin él."""
        art, qr = self.art, self.qr
        with_qr = qr is not None and qr.wants(address)
        if not with_qr and (art is None or not art.wants(address) or f"{topic}/{candidate}" not in art.pieces):
            return [], None
        try:
            moment = now or datetime.now(timezone.utc)
            day = (moment.astimezone(timezone.utc) if moment.tzinfo else moment).date()
            season = self._season(topic)
            if with_qr:
                memos = qr.memos(topic, candidate, vote_memo, season=season, day=day)
                if memos is not None:
                    return memos, FORM
            # Sin QR, o si no pudo ir: el arte de siempre, para quien lo tiene encendido.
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
                    "SELECT s.number, extract(epoch FROM s.ends_at - now()) AS left_for FROM seasons s JOIN topics t ON t.id = s.topic_id WHERE t.slug = %s "
                    "AND s.starts_at <= now() AND (s.ends_at IS NULL OR s.ends_at > now()) "
                    "ORDER BY s.starts_at DESC LIMIT 1", (topic,)).fetchone()
        except Exception:  # sin temporada, el sello va sin ella
            log.warning("No se pudo leer la temporada de un tema", exc_info=True)
            return None
        number = row["number"] if row is not None else None
        # Nunca más allá de su cierre: el arte del primer voto de una temporada traía el número de la anterior.
        left = row["left_for"] if row is not None else None
        self._seasons[topic] = (time.monotonic() + min(SEASON_KEPT, SEASON_KEPT if left is None else max(0.0, float(left))), number)
        return number

    def _own_request(self, member: dict | None, uuid: str, moved: bool = False) -> dict:
        """La solicitud, si la pidió esta wallet. A los demás no se les dice ni que existe."""
        address = self.forum._require(member)["address"]
        return self._look(uuid, moved, lambda seen: self._is_own((seen.get("custom_meta") or {}).get("identifier"), address))

    def check(self, member: dict | None, uuid: str, *, moved: bool = False) -> dict:
        return self._state(self._own_request(member, uuid, moved))

    def cancel(self, member: dict | None, uuid: str) -> dict:
        self._own_request(member, uuid)
        return self._drop(uuid)
