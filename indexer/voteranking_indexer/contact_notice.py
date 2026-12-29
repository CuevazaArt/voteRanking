"""El aviso por correo de que llegó un mensaje de contacto (docs/CONTACTO.md).

Decisión del 29 de diciembre de 2026. Está APAGADO mientras falte VR_AVISO_CONTACTO=1
o uno solo de sus datos (`Settings.contact_notice_missing`).

- **No lleva datos de nadie.** Van el folio, el motivo y la hora. El nombre, el correo y
  el texto de quien escribe se quedan en la bandeja del sitio: esta clase ni los recibe.
- **El mensaje va primero.** Se avisa cuando ya está guardado y la persona ya tiene su
  folio. Si el aviso falla, el mensaje no se pierde ni la persona se entera.
- **Un solo destino.** La dirección es una variable del servidor. No está en el código, no
  sale en los registros y nadie la puede cambiar desde el formulario.
- **Tope por día.** Una avalancha de mensajes no se vuelve una avalancha de correos: el
  último del día dice que ya no llegan más y que hay que abrir la bandeja.
- **La clave no sale hacia ningún otro sitio**: https, sin proxy y sin seguir redirecciones.

Escrito con la documentación del servicio, leída el 29 de diciembre de 2026, y probado
contra un servidor de mentira que contesta como ella dice.
"""

from __future__ import annotations

import json
import logging
import threading
import time
import urllib.error
import urllib.request
from collections import deque
from datetime import datetime, timezone
from typing import Callable

log = logging.getLogger(__name__)

API = "https://api.cloudflare.com/client/v4/"
TIMEOUT = 10.0
# Lo que se espera antes de cada intento. Repetir un aviso no hace daño; perderlo, sí.
PAUSES = (0.0, 3.0, 15.0)
PER_DAY = 20
TESTS_PER_DAY = 10  # las pruebas de quien administra no gastan los avisos de los demás
DAY = 24 * 3600.0
MAX_BODY = 100_000

# Los motivos del formulario (contact.py), como los lee quien administra.
REASONS = {
    "privacy": "Mis datos",
    "takedown": "Retirar un contenido",
    "press": "Prensa y colaboraciones",
    "support": "Algo no funciona",
    "other": "Otro asunto",
}


class _NoRedirects(urllib.request.HTTPRedirectHandler):
    """Una redirección mandaría la clave a otro sitio: no se sigue, y cuenta como error."""

    def redirect_request(self, *args, **kwargs):
        return None


def _numbers(raw: bytes) -> str:
    """Los números de error que contestó el servicio. Su texto no se registra: puede traer direcciones."""
    try:
        found = [e.get("code") for e in json.loads(raw)["errors"]]
    except (ValueError, KeyError, TypeError, AttributeError):
        return "sin número"
    return ", ".join(str(n) for n in found if type(n) is int) or "sin número"


class ContactNotice:
    """Avisa por correo, a una sola dirección, que llegó un mensaje de contacto."""

    def __init__(self, *, account: str, key: str, sender: str, to: str, base: str = API, per_day: int = PER_DAY,
                 pauses: tuple[float, ...] = PAUSES, timeout: float = TIMEOUT,
                 clock: Callable[[], float] = time.monotonic, sleep: Callable[[float], None] = time.sleep) -> None:
        # La clave solo viaja cifrada. Sin cifrar, solo hacia esta misma máquina, en las pruebas.
        if not base.startswith(("https://", "http://127.0.0.1:")):
            raise ValueError("El aviso por correo se pide por https")
        self._url = f"{base.rstrip('/')}/accounts/{account}/email/sending/send"
        self._key, self._sender, self._to = key, sender, to
        self._per_day, self._pauses, self._timeout = per_day, pauses, timeout
        self._clock, self._sleep = clock, sleep
        self._opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), _NoRedirects())
        self._lock = threading.Lock()
        self._sent: deque[float] = deque()
        self._tests: deque[float] = deque()

    def __repr__(self) -> str:  # ni la clave ni la dirección salen en un registro
        return "ContactNotice()"

    def _place(self, test: bool = False) -> int:
        """Qué número de aviso es este en las últimas 24 horas, o 0 si ya no cabe."""
        with self._lock:
            now = self._clock()
            sent, most = (self._tests, TESTS_PER_DAY) if test else (self._sent, self._per_day)
            while sent and now - sent[0] >= DAY:
                sent.popleft()
            if len(sent) >= most:
                return 0
            sent.append(now)
            return len(sent)

    def _mail(self, folio: str, reason: str, received_at: str, last: bool, test: bool = False) -> dict:
        at = datetime.fromisoformat(received_at).astimezone(timezone.utc)
        lines = [
            "ES UNA PRUEBA: la mandó la wallet de administración." if test
            else "Llegó un mensaje por el formulario de contacto de voteRanking.", "",
            f"Folio: {folio}",
            f"Motivo: {REASONS.get(reason, REASONS['other'])}",
            f"Hora: {at:%d/%m/%Y %H:%M} UTC", "",
            "Para leerlo, entra al sitio con tu wallet de administración y abre la bandeja de contacto.",
        ]
        if last:
            lines += ["", f"Este es el aviso {self._per_day} en 24 horas y por ahora es el último. "
                          "Los mensajes que sigan llegando se guardan igual: míralos en la bandeja."]
        return {"to": self._to, "from": {"address": self._sender, "name": "voteRanking"},
                "subject": f"{'[Prueba] ' if test else ''}Mensaje de contacto {folio}", "text": "\n".join(lines)}

    def _try(self, mail: dict) -> tuple[str, bool]:
        """(qué falló, si vale la pena repetir). Sin falla, el primero va vacío."""
        request = urllib.request.Request(self._url, data=json.dumps(mail, ensure_ascii=False).encode(), method="POST",
                                         headers={"Authorization": f"Bearer {self._key}",
                                                  "Content-Type": "application/json", "Accept": "application/json"})
        try:
            with self._opener.open(request, timeout=self._timeout) as response:
                raw = response.read(MAX_BODY)
        except urllib.error.HTTPError as exc:
            with exc:
                raw = exc.read(MAX_BODY)
            # 409: el dominio todavía se está preparando. 429 y 5xx: de momento no puede.
            return f"contestó {exc.code} (error {_numbers(raw)})", exc.code in (409, 429) or exc.code >= 500
        except OSError as exc:  # sin conexión, o tardó demasiado
            return f"no contestó ({type(exc).__name__})", True
        try:
            result = json.loads(raw)["result"]
            taken = bool(result.get("delivered") or result.get("queued"))
        except (ValueError, KeyError, TypeError, AttributeError):
            return "contestó algo que no se entiende", False
        return ("", False) if taken else ("rechazó la dirección de destino", False)

    def send(self, *, folio: str, reason: str, received_at: str, test: bool = False) -> bool:
        """Manda el aviso. Nunca lanza un error: el mensaje ya está guardado."""
        try:
            place = self._place(test)
            if not place:
                log.warning("Aviso de contacto %s sin mandar: ya salieron %s en 24 horas", folio,
                            TESTS_PER_DAY if test else self._per_day)
                return False
            mail = self._mail(folio, reason, received_at, last=not test and place == self._per_day, test=test)
            for pause in self._pauses:
                if pause:
                    self._sleep(pause)
                failure, again = self._try(mail)
                if not failure:
                    return True
                if not again:
                    break
            log.warning("Aviso de contacto %s sin mandar: el servicio de correo %s", folio, failure)
        except Exception as exc:  # noqa: BLE001  un aviso nunca tumba nada
            log.warning("Aviso de contacto %s sin mandar: %s", folio, type(exc).__name__)
        return False
