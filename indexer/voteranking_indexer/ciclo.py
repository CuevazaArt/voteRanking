"""El ciclo de vida de un ranking, en funciones puras (sin base de datos).

Ciclo decidido el 13 de diciembre de 2026 (DISENO.md, sección 3 bis):

1. **Postulación** en el foro, abierta por un periodo.
2. **Curación y discusión** en el foro.
3. **Lista final**: se cierra la lista, se calcula su huella y se puede
   publicar en XRPL para que nadie diga que se cambió.
4. **Votación** en la cadena, por temporadas.
5. **Consolidado**: se vota para siempre; al inicio de cada temporada hay
   una ronda de miembros nuevos, que entran desde abajo.

Todo aquí son fechas y reglas: dado un momento, en qué fase está una ronda y
qué etapa le toca a un ranking. Así el foro, el lector y las pruebas usan la
misma regla, y cambiar una duración es cambiar `paradigma.py`.
"""

from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from . import paradigma

LIST_MEMO_TYPE = "voteRanking/lista/v1"
LIST_HASH_PREFIX = "voteRanking/lista/v1"

# Fases de una ronda, en orden.
NOMINATION = "nomination"   # postulación abierta
CURATION = "curation"       # el equipo cura y se discute
CLOSED = "closed"           # lista final cerrada; sus miembros ya compiten
UPCOMING = "upcoming"       # todavía no abre


def _utc(value: datetime | str) -> datetime:
    if isinstance(value, str):
        value = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def iso(value: datetime) -> str:
    return _utc(value).isoformat().replace("+00:00", "Z")


@dataclass(frozen=True)
class RoundPlan:
    """Las fechas de una ronda de postulación.

    - `opens_at`: abre la postulación.
    - `nominations_close_at`: termina la postulación y empieza la curación.
    - `closes_at`: se cierra la lista final. Los miembros aprobados entran al
      ranking en ese momento (`joined_at`), desde abajo.
    """

    number: int
    opens_at: datetime
    nominations_close_at: datetime
    closes_at: datetime

    def phase(self, now: datetime) -> str:
        now = _utc(now)
        if now < self.opens_at:
            return UPCOMING
        if now < self.nominations_close_at:
            return NOMINATION
        if now < self.closes_at:
            return CURATION
        return CLOSED

    def as_dict(self) -> dict:
        return {
            "number": self.number,
            "opens_at": iso(self.opens_at),
            "nominations_close_at": iso(self.nominations_close_at),
            "closes_at": iso(self.closes_at),
        }


def plan_round(number: int, opens_at: datetime | str,
               nomination_days: int = paradigma.NEW_MEMBER_ROUND_DAYS,
               curation_days: int = paradigma.CURATION_DAYS) -> RoundPlan:
    """Una ronda que abre en `opens_at` con las duraciones del paradigma."""
    if number < 1:
        raise ValueError("Las rondas se numeran desde 1")
    if nomination_days < 1 or curation_days < 0:
        raise ValueError("La postulación dura al menos un día y la curación no es negativa")
    start = _utc(opens_at)
    nominations_close = start + timedelta(days=nomination_days)
    return RoundPlan(number, start, nominations_close, nominations_close + timedelta(days=curation_days))


def round_from_row(row: dict) -> RoundPlan:
    """Una ronda guardada en `ranking_rounds`.

    Las rondas viejas (cargadas del catálogo antes del foro) pueden no tener
    la fecha de fin de postulación: se toma la regla del paradigma.
    """
    opens = _utc(row["opens_at"])
    closes = _utc(row["closes_at"])
    nominations_close = row.get("nominations_close_at")
    if nominations_close is None:
        nominations_close = min(closes, opens + timedelta(days=paradigma.NEW_MEMBER_ROUND_DAYS))
    return RoundPlan(row["number"], opens, _utc(nominations_close), closes)


def new_member_rounds(season_starts: list[datetime | str], first_number: int = 2) -> list[RoundPlan]:
    """Una ronda de miembros nuevos al inicio de cada temporada (paradigma
    provisional). La ronda 1 es la lista fundadora y va aparte."""
    return [plan_round(first_number + i, start) for i, start in enumerate(sorted(_utc(s) for s in season_starts))]


def first_season_after(list_closed_at: datetime | str,
                       anchor: datetime | str = paradigma.FIRST_SEASON_STARTS_AT,
                       every_months: int = paradigma.SEASON_MONTHS) -> dict:
    """La primera temporada de un ranking nuevo.

    Empieza cuando se cierra su lista fundadora y termina en la siguiente
    frontera del calendario de temporadas (trimestres que empiezan el 1 de
    diciembre, marzo, junio y septiembre). Así todos los rankings comparten
    calendario y desde la temporada 2 son trimestres completos. Si la lista
    cierra a menos de 2 semanas de la frontera, la primera temporada se
    alarga un trimestre para no quedar de unos días.
    """
    start = _utc(list_closed_at)
    boundary = _utc(anchor)
    step = 0
    while paradigma.add_months(boundary, step * every_months) <= start:
        step += 1
    end = paradigma.add_months(boundary, step * every_months)
    if end - start < timedelta(days=paradigma.NEW_MEMBER_ROUND_DAYS):
        end = paradigma.add_months(end, every_months)
    return {"number": 1, "starts_at": iso(start), "ends_at": iso(end)}


def stage(rounds: list[RoundPlan], seasons: list[dict], now: datetime | str) -> str:
    """La etapa del ranking (DISENO.md, 3 bis) a una hora dada.

    - Sin lista fundadora cerrada: la fase de su ronda 1 (postulación o
      curación); si aún no abre, postulación.
    - Con la lista cerrada y en su primera temporada: votación.
    - Después de la primera temporada: consolidado.
    """
    now = _utc(now)
    founding = next((r for r in rounds if r.number == 1), None)
    if founding is not None and now < founding.closes_at:
        phase = founding.phase(now)
        return CURATION if phase == CURATION else NOMINATION
    if not seasons:
        # La curación terminó pero el equipo aún no cierra la lista.
        return NOMINATION if founding is None else CURATION
    first = min(seasons, key=lambda s: s["number"])
    ends = first.get("ends_at")
    if ends is not None and now >= _utc(ends):
        return "consolidated"
    return "voting"


def list_text(community: str, ranking: str, round_number: int, closes_at: datetime | str,
              candidates: list[str]) -> str:
    """El texto canónico de una lista final. Cualquiera puede rehacerlo.

    Primera línea: `voteRanking/lista/v1|comunidad|ranking|ronda|cierre`.
    Después, un slug por línea, en orden alfabético y sin repetir.
    """
    head = "|".join([LIST_HASH_PREFIX, community, ranking, str(round_number), iso(_utc(closes_at))])
    return "\n".join([head, *sorted(set(candidates))])


def list_hash(community: str, ranking: str, round_number: int, closes_at: datetime | str,
              candidates: list[str]) -> str:
    """Huella SHA-256 de la lista final (en hexadecimal, minúsculas)."""
    text = list_text(community, ranking, round_number, closes_at, candidates)
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def list_memo(community: str, ranking: str, round_number: int, digest: str) -> dict:
    """El memo que publica la huella en XRPL (MemoData en JSON, sin hexadecimal)."""
    data = json.dumps({"c": community, "r": ranking, "n": round_number, "h": digest},
                      separators=(",", ":"))
    return {"type": LIST_MEMO_TYPE, "data": data}


def list_memo_hex(community: str, ranking: str, round_number: int, digest: str) -> dict:
    """El mismo memo, listo para una transacción de XRPL (hexadecimal)."""
    memo = list_memo(community, ranking, round_number, digest)
    return {"Memo": {"MemoType": memo["type"].encode().hex().upper(),
                     "MemoData": memo["data"].encode().hex().upper()}}


# La única bandera que no cambia nada de la cuenta.
_FULLY_CANONICAL = 0x80000000

# Campos de un AccountSet que sí cambian la cuenta.
_ACCOUNT_CHANGES = ("SetFlag", "ClearFlag", "Domain", "EmailHash", "MessageKey", "TransferRate",
                    "TickSize", "NFTokenMinter", "WalletLocator", "WalletSize")


def check_anchor(result: dict, project_account: str, community: str, ranking: str,
                 round_number: int, digest: str) -> str | None:
    """Revisa la transacción que publicó la huella de una lista.

    `result` es la respuesta de XRPL a `tx` (API v1 o v2). La huella vale si
    la transacción está validada y con éxito, la firmó la cuenta del
    proyecto, no cambia nada de la cuenta (un `AccountSet` sin campos) y su
    memo trae exactamente esta lista. Devuelve None si todo está bien, o el
    motivo por el que no vale.
    """
    tx = result.get("tx_json") or result.get("tx") or result
    meta = result.get("meta") or {}
    if not result.get("validated"):
        return "The transaction isn't validated on the chain yet"
    if meta.get("TransactionResult") != "tesSUCCESS":
        return "The transaction didn't succeed on the chain"
    if tx.get("Account") != project_account:
        return "The fingerprint must be published by the project account"
    if (tx.get("TransactionType") != "AccountSet" or any(field in tx for field in _ACCOUNT_CHANGES)
            or int(tx.get("Flags", 0) or 0) & ~_FULLY_CANONICAL):
        return "The fingerprint is published with an AccountSet that changes nothing"
    expected = list_memo(community, ranking, round_number, digest)
    for wrapper in tx.get("Memos") or []:
        memo = wrapper.get("Memo", wrapper)
        try:
            memo_type = bytes.fromhex(memo.get("MemoType", "")).decode()
            data = json.loads(bytes.fromhex(memo.get("MemoData", "")).decode())
        except (ValueError, UnicodeDecodeError):
            continue
        if memo_type == expected["type"] and data == json.loads(expected["data"]):
            return None
    return "The transaction memo doesn't carry this list's fingerprint"
