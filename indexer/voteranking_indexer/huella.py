"""La huella diaria de un visitante: contar personas sin guardar su dirección.

La usan el formulario de contacto (contact.py), la traducción a pedido
(traduccion.py) y el reporte de un toque (quick_reports.py). Reglas:

1. **La dirección nunca se guarda.** Se guarda un HMAC-SHA256 de ella.
2. **Rota de verdad.** Además de la fecha entra una sal al azar de ese día
   (tabla `daily_salts`), que se borra a los dos días como mucho. Solo con la
   fecha no bastaba: hay unos 4 mil millones de direcciones IPv4, y quien
   tuviera la llave del servidor (que nunca cambia) podía probarlas todas y
   deshacer cualquier huella vieja. Sin la sal ya no se puede.
3. **Cada uso tiene la suya.** El propósito entra en la cuenta, así un reporte
   no se puede unir con el nombre y el correo de un mensaje de contacto.
4. **IPv6 cuenta por casa.** Un solo aparato puede cambiar de dirección dentro
   de su red /64 cuantas veces quiera: se usa la red, no la dirección completa.

Límite conocido: quien comparte conexión (una escuela, una red de celular)
cuenta como una sola persona, y quien cambia de red cuenta otra vez.
"""

from __future__ import annotations

import hashlib
import hmac
import ipaddress
import secrets
from datetime import date, datetime, timedelta

from psycopg import Connection


def network_of(visitor: str) -> str:
    """La dirección tal como cuenta: IPv4 entera, IPv6 recortada a su red /64."""
    text = (visitor or "").strip()
    try:
        address = ipaddress.ip_address(text)
    except ValueError:
        return text
    if address.version == 6:
        if address.ipv4_mapped is not None:
            return str(address.ipv4_mapped)
        return str(ipaddress.ip_network((address.packed[:8] + bytes(8), 64)))
    return str(address)


def forget_old_salts(conn: Connection, now: datetime) -> int:
    """Borra las sales de antes de ayer: sus huellas ya no se pueden deshacer."""
    return conn.execute("DELETE FROM daily_salts WHERE day < %s", (now.date() - timedelta(days=1),)).rowcount


class DailyPrint:
    def __init__(self, secret: str, purpose: str) -> None:
        self._secret = secret.encode()
        self.purpose = purpose

    @staticmethod
    def _salt(conn: Connection, day: date) -> bytes:
        conn.execute("INSERT INTO daily_salts (day, salt) VALUES (%s, %s) ON CONFLICT (day) DO NOTHING",
                     (day, secrets.token_bytes(32)))
        return bytes(conn.execute("SELECT salt FROM daily_salts WHERE day = %s", (day,)).fetchone()["salt"])

    def _print(self, salt: bytes, day: date, visitor: str) -> str:
        text = f"{self.purpose}:{day.isoformat()}:{network_of(visitor)}".encode()
        return hmac.new(self._secret, salt + text, hashlib.sha256).hexdigest()[:32]

    def today(self, conn: Connection, visitor: str, now: datetime) -> str:
        """La huella de hoy (día UTC). De paso, olvida las sales viejas."""
        forget_old_salts(conn, now)
        return self._print(self._salt(conn, now.date()), now.date(), visitor)

    def last_day(self, conn: Connection, visitor: str, now: datetime) -> list[str]:
        """La de hoy y, si aún se puede calcular, la de ayer: para un límite de 24 horas."""
        out = [self.today(conn, visitor, now)]
        day = now.date() - timedelta(days=1)
        row = conn.execute("SELECT salt FROM daily_salts WHERE day = %s", (day,)).fetchone()
        if row is not None:
            out.append(self._print(bytes(row["salt"]), day, visitor))
        return out
