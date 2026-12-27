"""Cómo va cada firma sin preguntarle a Xaman a cada rato (docs/AVISOS_DE_XAMAN.md).

Decidido por el fundador el 27 de diciembre de 2026: que Xaman avise cuando una firma
está lista, en vez de preguntarle sin parar. Xaman frena a quien pregunta demasiado (de
60 a 200 llamadas por minuto entre todos), y cada persona firmando gastaba unas 12.

La web sigue preguntando a este servidor cada pocos segundos. Lo que cambia es que él
contesta de memoria, y solo mira la solicitud en Xaman cuando hay motivo:

1. **Llegó un aviso de Xaman** (`notice`): firmaron o rechazaron.
2. **La página vio moverse algo** (`moved`): Xaman le dijo por su canal, o la persona
   acaba de volver de su app. Con tope por solicitud, porque eso lo dice un navegador.
3. **De respaldo**, por si el aviso se perdió: pocas veces, y ninguna si ya se le está
   preguntando mucho. Mientras no conste que los avisos llegan, más seguido, como antes.

Un aviso solo hace mirar antes: lo que pasó con la firma lo dice siempre la solicitud,
leída de Xaman con el secreto. Por eso uno falso, repetido, tardío o en desorden no abre
una sesión ni cuenta nada. Y un voto cuenta cuando el lector lo ve en la red, como siempre.

Vive en memoria, como limits.py: hay un solo lector. Si se reinicia, la primera pregunta
por cada solicitud vuelve a mirarla en Xaman.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import logging
import re
import time
from collections import OrderedDict, deque
from threading import Lock
from typing import Any

log = logging.getLogger(__name__)

# Entre dos miradas a la misma solicitud, aunque haya motivo.
GAP_SECONDS = 2.0
# Las miradas de respaldo a una solicitud: con avisos que llegan, y mientras no consta.
BACKUP_SECONDS = 30.0
BACKUP_WITHOUT_NOTICES = 4.0
# Con cuántas llamadas en el último minuto, entre todos, ya no se mira de respaldo. Deja
# libre la mitad de lo menos que Xaman admite, para pedir firmas y mirar las que ya están.
BACKUP_ROOM = 30
# Lo mismo para una solicitud que este servidor no recuerda (tras un reinicio, o inventada) y
# para la que lleva un minuto sin mirarse. Con dos minutos se mira aunque no haya lugar: si a
# alguien se le perdieron todos los avisos, no se queda esperando porque otros firman.
MORE_ROOM = 45
OVERDUE_SECONDS = 60.0
FORGOTTEN_SECONDS = 120.0
# Miradas porque la página dijo que algo se movió, por solicitud.
MOVED_LOOKS = 12
# Tras un aviso, cuántas veces se mira si Xaman todavía no lo refleja.
NOTICE_LOOKS = 3
# Firmada, pero sin saber qué contestó la red: cuándo se vuelve a mirar. Es un detalle que
# la página enseña si llega; el voto no lo espera.
NETWORK_LOOKS = (3.0, 6.0)
# Si Xaman dice que ya son demasiadas llamadas, lo que se espera sin mirar de respaldo.
QUIET_SECONDS = 20.0
# Y lo que se espera antes de volver a llamar para lo mismo, aunque haya motivo: insistir
# gasta el lugar de los demás. Pedir y mirar van aparte, porque Xaman frena antes las
# solicitudes nuevas (unas 30 por minuto): quien ya firmó no debe esperar por quien empieza.
PAUSE_SECONDS = 3.0
# Una firma que se supo sin su aviso, pasado esto, dice que los avisos no están llegando.
# Xaman reintenta a los 10 y a los 60 segundos.
MISSED_SECONDS = 90.0
# Lo que se recuerda una solicitud (la más larga vive 10 minutos) y cuántas como mucho.
KEPT_SECONDS = 1200.0
MAX_KEPT = 5000
# Un aviso mide menos de 2 KB.
MAX_NOTICE = 32_768

UUID = re.compile(r"[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}")
_TX = re.compile(r"[0-9A-Fa-f]{64}")


class XamanDown(Exception):
    """Xaman no contestó, o no aceptó lo que se le pidió. `status` es 0 sin respuesta."""

    def __init__(self, status: int = 0) -> None:
        super().__init__(f"Xaman {status or 'no contesta'}")
        self.status = status


def genuine(secret: str, timestamp: str, signature: str, body: bytes) -> bool:
    """¿El aviso lo mandó Xaman? Lo firma con el "API Secret", que solo tenemos los dos.

    HMAC-SHA1 de la hora y el cuerpo. Su documentación le quita al secreto solo el primer
    guion (`secret.replace('-', '')` en JavaScript), que puede ser un descuido del ejemplo:
    se acepta también sin ninguno. Y ella firma el JSON vuelto a escribir, así que se
    prueba tal como llegó y vuelto a escribir. Para cualquiera de las cuatro formas hace
    falta el secreto, así que aceptar las cuatro no debilita nada."""
    if not secret or not timestamp or not signature:
        return False
    texts = [body]
    try:
        again = json.dumps(json.loads(body), ensure_ascii=False, separators=(",", ":")).encode()
    except (ValueError, RecursionError):
        return False
    if again != body:
        texts.append(again)
    given = signature.strip().lower().encode()
    keys = {secret.replace("-", "", 1), secret.replace("-", "")}
    return any([hmac.compare_digest(hmac.new(key.encode(), timestamp.encode() + text, hashlib.sha1).hexdigest().encode(), given)
                for key in keys for text in texts])


class _Known:
    """Lo que se sabe de una solicitud."""

    __slots__ = ("born", "looked_at", "looked", "seen", "owed", "moved", "network_looks", "noticed", "told_tx", "lock")

    def __init__(self, now: float, seen: dict | None) -> None:
        self.born = self.looked_at = now
        self.looked = False  # recién pedida, todavía no se ha mirado
        self.seen = seen
        self.owed = 0  # miradas que se le deben, porque algo se movió
        self.moved = 0  # cuántas veces lo dijo la página
        self.network_looks = 0
        self.noticed = False
        self.told_tx: str | None = None  # el pago del que habló su aviso
        self.lock = Lock()

    def flag(self, name: str) -> bool:
        return bool(self.seen and self.seen["meta"].get(name))


def _keep(seen: dict) -> dict:
    """Solo lo que este servidor usa de una solicitud."""
    meta, response = seen.get("meta") or {}, seen.get("response") or {}
    return {
        "meta": {k: meta.get(k) for k in ("signed", "resolved", "cancelled", "expired", "app_opened")},
        "response": {k: response.get(k) for k in ("account", "txid", "hex", "dispatched_result", "dispatched_to", "environment_nodetype")},
        "custom_meta": {"identifier": (seen.get("custom_meta") or {}).get("identifier")},
        "payload": {"tx_type": (seen.get("payload") or {}).get("tx_type")},
        "application": {"issued_user_token": (seen.get("application") or {}).get("issued_user_token")},
    }


class XamanWatch:
    """Las solicitudes abiertas: qué se sabe de cada una y cuándo toca mirarla en Xaman."""

    def __init__(self, api: Any, *, secret: str = "", clock=time.monotonic) -> None:
        self.api = api
        self._secret = secret
        self._clock = clock
        self._known: OrderedDict[str, _Known] = OrderedDict()
        self._calls: deque[float] = deque()  # cuándo se llamó a Xaman en el último minuto
        self._quiet_until = self._quiet_said = 0.0
        self._paused: dict[str, float] = {}  # hasta cuándo no se pide (`create`) o no se mira (`get`)
        self._last_notice: float | None = None
        self._missed_since: float | None = None
        self._strange_until = 0.0
        self._lock = Lock()

    # ---- Los avisos ----

    def notice(self, timestamp: str, signature: str, body: bytes) -> bool:
        """Un aviso que dice ser de Xaman. False si no lo es. Solo apunta que hay que mirar."""
        now = self._clock()
        if not genuine(self._secret, timestamp, signature, body):
            if now >= self._strange_until:  # uno por minuto: cualquiera puede llamar aquí
                self._strange_until = now + 60
                log.warning("Llegó un aviso que no está firmado con el secreto de Xaman: no se le hizo caso")
            return False
        data = json.loads(body)
        parts = [data.get(k) if isinstance(data, dict) else None for k in ("payloadResponse", "meta")]
        said, meta = (p if isinstance(p, dict) else {} for p in parts)
        uuid = said.get("payload_uuidv4") or meta.get("payload_uuidv4")
        if not isinstance(uuid, str) or not UUID.fullmatch(uuid):
            return True  # es suyo, pero no habla de una solicitud
        with self._lock:
            if self._last_notice is None:
                log.info("Primer aviso de Xaman: ya no hace falta preguntarle a cada rato")
            self._last_notice, self._missed_since = now, None
            known = self._remember(uuid, None, now)
            known.noticed = True
            tx = said.get("txid")
            known.told_tx = tx.upper() if said.get("signed") is True and isinstance(tx, str) and _TX.fullmatch(tx) else None
            if not known.flag("signed"):
                known.owed = NOTICE_LOOKS
        return True

    @property
    def notices(self) -> str:
        """Si los avisos están llegando: `working`, `missing` o `not_seen` (desde que arrancó)."""
        if self._last_notice is None:
            return "not_seen"
        missed = self._missed_since
        return "missing" if missed is not None and self._clock() - missed > MISSED_SECONDS else "working"

    def told(self, uuid: str) -> str | None:
        """El pago del que habló el aviso de esta solicitud, si llegó."""
        known = self._known.get(uuid)
        return known.told_tx if known else None

    # ---- Pedir, mirar y cancelar ----

    def peek(self, uuid: str) -> dict | None:
        """Lo que se recuerda de una solicitud, sin mirar nada."""
        known = self._known.get(uuid)
        return known.seen if known else None

    def create(self, body: dict) -> dict:
        made = self._call("create", body)
        uuid = made.get("uuid")
        if isinstance(uuid, str) and UUID.fullmatch(uuid):
            # Recién pedida se sabe todo de ella: nadie la ha firmado.
            seen = _keep({"custom_meta": body.get("custom_meta"), "payload": {"tx_type": body["txjson"].get("TransactionType")}})
            with self._lock:
                self._remember(uuid, seen, self._clock())
        return made

    def cancel(self, uuid: str) -> dict:
        out = self._call("cancel", uuid)
        known = self._known.get(uuid)
        if known is not None:
            with known.lock:
                if (out.get("result") or {}).get("cancelled") and known.seen and not known.flag("signed"):
                    known.seen["meta"].update(cancelled=True, resolved=True)
                else:
                    known.owed = max(known.owed, 1)  # si no se dejó, algo pasó con ella
        return out

    def get(self, uuid: str, *, moved: bool = False) -> dict:
        """Cómo va una solicitud, con los nombres de Xaman. `moved`: hay motivo para mirar ya."""
        now = self._clock()
        with self._lock:
            known = self._known.get(uuid)
            if known is None or known.born <= now - KEPT_SECONDS:
                if not self.room(MORE_ROOM) or now < self._quiet_until:
                    raise XamanDown(429)
                known = self._remember(uuid, None, now)
        if moved and known.moved < MOVED_LOOKS:
            known.moved += 1
            known.owed = max(known.owed, 1)
        with known.lock:  # dos pestañas a la vez: una mira, y las dos lo saben
            if known.seen is not None and not self._due(known):
                return known.seen
            return self._look(uuid, known)

    def room(self, calls: int = BACKUP_ROOM) -> bool:
        """¿Se le ha llamado a Xaman menos que esto en el último minuto?"""
        old = self._clock() - 60
        while self._calls and self._calls[0] <= old:
            try:
                self._calls.popleft()
            except IndexError:  # otro hilo la acaba de quitar
                break
        return len(self._calls) < calls

    # ---- Por dentro ----

    def _remember(self, uuid: str, seen: dict | None, now: float) -> _Known:
        """La ficha de una solicitud; la crea si no estaba. Con `_lock` tomado."""
        known = self._known.get(uuid)
        if known is not None and known.born > now - KEPT_SECONDS:
            if known.seen is None:
                known.seen = seen  # su aviso se adelantó a la respuesta de pedirla
            return known
        self._known.pop(uuid, None)
        while self._known and (len(self._known) >= MAX_KEPT or next(iter(self._known.values())).born <= now - KEPT_SECONDS):
            self._known.popitem(last=False)
        known = self._known[uuid] = _Known(now, seen)
        return known

    def _due(self, known: _Known) -> bool:
        now = self._clock()
        since = now - known.looked_at
        if known.flag("signed"):
            # Lo firmado ya no cambia. Solo puede faltar qué contestó la red a un pago.
            looks = known.network_looks
            return (looks < len(NETWORK_LOOKS) and since >= NETWORK_LOOKS[looks] and known.seen["payload"]["tx_type"] != "SignIn"
                    and not known.seen["response"].get("dispatched_result") and self.room())
        if known.owed:
            return since >= GAP_SECONDS or not known.looked
        # Vencida no es cerrada: quien ya la tenía abierta en su Xaman todavía puede firmarla.
        if known.flag("cancelled") or known.flag("resolved"):
            return False
        wait = BACKUP_SECONDS if self.notices == "working" else BACKUP_WITHOUT_NOTICES
        if since >= FORGOTTEN_SECONDS:
            return True
        return since >= wait and now >= self._quiet_until and self.room(MORE_ROOM if since >= OVERDUE_SECONDS else BACKUP_ROOM)

    def _look(self, uuid: str, known: _Known) -> dict:
        was_signed = known.flag("signed")
        reason = known.owed > 0 and not was_signed
        known.looked_at, known.looked = self._clock(), True
        try:
            seen = _keep(self._call("get", uuid))
        except XamanDown as exc:
            if exc.status == 404 or known.seen is None:
                with self._lock:
                    if self._known.get(uuid) is known and not known.noticed:
                        del self._known[uuid]
                raise
            if reason:
                raise  # algo se movió y no se sabe qué: se dice, y se vuelve a preguntar
            return known.seen
        if was_signed:
            known.network_looks += 1
            if not seen["meta"]["signed"]:
                return known.seen  # una respuesta atrasada no deshace una firma
        known.seen = seen
        known.owed = 0 if seen["meta"]["signed"] or seen["meta"]["resolved"] else max(0, known.owed - 1)
        if seen["meta"]["signed"] and not was_signed and not known.noticed:
            with self._lock:
                if self._missed_since is None:
                    self._missed_since = self._clock()
        return seen

    def _call(self, what: str, *args) -> dict:
        now = self._clock()
        if now < self._paused.get(what, 0.0):
            raise XamanDown(429)
        self._calls.append(now)
        try:
            return getattr(self.api, what)(*args)
        except XamanDown as exc:
            if exc.status == 429:
                now = self._clock()
                self._paused[what] = now + PAUSE_SECONDS
                if what != "create":
                    self._quiet_until = now + QUIET_SECONDS
                if now >= self._quiet_said:  # una vez por minuto
                    self._quiet_said = now + 60
                    log.warning("Xaman dice que ya son demasiadas llamadas: %d en el último minuto", len(self._calls))
            raise
