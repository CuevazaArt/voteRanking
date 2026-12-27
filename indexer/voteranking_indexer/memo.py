"""Lectura de la nota (memo) de un voto (ver docs/DISENO.md y docs/DATOS_EN_RED.md).

El lector entiende una sola versión:

- v2: `{"t": tema, "c": candidato}`. Un voto normal. Con la acción opcional
  `"a": "m"`, "mueve mi voto gratis a este candidato".

Las notas v0 y v1 nombraban también la galaxia y dejaron de contar al empezar
limpio (decisión de Juan, 24 de diciembre de 2026). Siguen en la cadena, donde
nadie puede borrarlas; aquí se ignoran como cualquier otro pago.

Un apoyo voluntario al proyecto (docs/APOYO.md) llega a la misma cuenta, pero
con otra nota: `voteRanking/apoyo/v1`, con un dibujo de gracias (gracias.py), o
`voteRanking/apoyo/v0`, vacía. Aquí no se leen: un apoyo no es un voto.

Una entrada al sorteo (docs/SORTEO.md) también llega a la misma cuenta, con la
nota `voteRanking/draw/v1`: `{"d": sorteo, "s": sello}`. Tampoco es un voto:
`parse_memos` la ignora y `parse_draw_memo` la lee aparte.

El voto de un agente en su liga (docs/LIGA_DE_AGENTES.md) llega igual, con la nota
`voteRanking/league/v1`: `{"t": tema, "c": candidato, "by": "o" | "a"}`. Tampoco es
un voto de fan: `parse_memos` la ignora y `parse_league_memo` la lee aparte.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass

MEMO_TYPE = "voteRanking/v2"
VERSION = 2
ACTION_MOVE = "m"
# Las notas de un apoyo voluntario: la vacía y la del dibujo de gracias. Están
# aquí para que nadie las use por error como nota de voto.
MEMO_TYPE_SUPPORT = "voteRanking/apoyo/v0"
MEMO_TYPE_THANKS = "voteRanking/apoyo/v1"
# La nota de una entrada al sorteo: dice a cuál. El boleto dibujado va en otra
# nota del mismo pago (`voteRanking/ticket/v1`), que el lector no lee.
MEMO_TYPE_DRAW = "voteRanking/draw/v1"
MEMO_TYPE_TICKET = "voteRanking/ticket/v1"
# La nota del voto de un agente en la liga. `by` es opcional y la declara su dueño:
# "o", lo eligió el dueño; "a", lo eligió el agente.
MEMO_TYPE_LEAGUE = "voteRanking/league/v1"
PICKED_BY = {"o": "owner", "a": "agent"}
# Con esto empiezan todas las notas del proyecto, las de hoy y las que vengan.
OWN_NOTES = "voteRanking/"
_SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")
# El nombre de un sorteo lleva su fecha y, si es la pieza de un tema, el tema.
_DRAW = re.compile(r"^[a-z0-9][a-z0-9-]{0,95}$")
_SEAL = re.compile(r"^[0-9a-f]{16}$")


@dataclass(frozen=True)
class VoteMemo:
    topic: str  # el tema: "t" en la nota
    candidate: str
    move: bool = False  # True: el fan pide mover su voto gratis

    def as_json(self) -> dict:
        data = {"t": self.topic, "c": self.candidate}
        if self.move:
            data["a"] = ACTION_MOVE
        return data


def is_slug(value: str) -> bool:
    """¿Es un nombre corto que una nota puede llevar?"""
    return _SLUG.fullmatch(value) is not None


def _from_hex(value: str) -> str:
    return bytes.fromhex(value).decode("utf-8")


def to_hex(value: str) -> str:
    return value.encode("utf-8").hex().upper()


def parse_memos(memos: list[dict] | None) -> VoteMemo | None:
    """Devuelve la primera nota de voto válida, o None si no hay ninguna."""
    for wrapper in memos or []:
        memo = wrapper.get("Memo", wrapper)
        try:
            if _from_hex(memo.get("MemoType", "")) != MEMO_TYPE:
                continue
            data = json.loads(_from_hex(memo.get("MemoData", "")))
        except (ValueError, UnicodeDecodeError):
            continue
        if not isinstance(data, dict):
            continue
        fields = (data.get("t"), data.get("c"))
        if not all(isinstance(f, str) and _SLUG.fullmatch(f) for f in fields):
            continue
        if "a" in data and data["a"] != ACTION_MOVE:
            continue  # acción desconocida: no se adivina qué quiso decir
        return VoteMemo(*fields, move="a" in data)  # type: ignore[arg-type]
    return None


def is_draw_id(value: str) -> bool:
    """¿Es un nombre de sorteo que una nota puede llevar?"""
    return isinstance(value, str) and _DRAW.fullmatch(value) is not None


def parse_draw_memo(memos: list[dict] | None) -> tuple[str, str] | None:
    """A qué sorteo entra un pago y con qué sello, o None si no lleva la nota del sorteo.

    El sello (`"s"`) lo pone el sitio cuando arma la entrada (draws.py): dice que nació
    de una solicitud suya. Un pago mandado directo a la red no lo trae, o trae uno que
    no cuadra. Aquí solo se lee; si cuenta o no lo decide la regla del sorteo."""
    for wrapper in memos or []:
        memo = wrapper.get("Memo", wrapper)
        try:
            if _from_hex(memo.get("MemoType", "")) != MEMO_TYPE_DRAW:
                continue
            data = json.loads(_from_hex(memo.get("MemoData", "")))
        except (ValueError, UnicodeDecodeError):
            continue
        if isinstance(data, dict) and is_draw_id(data.get("d")):
            seal = data.get("s")
            return data["d"], seal if isinstance(seal, str) and _SEAL.fullmatch(seal) else ""
    return None


def build_draw_memo(draw: str, seal: str = "") -> dict:
    """La nota que dice a qué sorteo entra un pago, con el sello del sitio si lo lleva."""
    data = json.dumps({"d": draw, **({"s": seal} if seal else {})}, separators=(",", ":"))
    return {"Memo": {"MemoType": to_hex(MEMO_TYPE_DRAW), "MemoData": to_hex(data)}}


def parse_league_memo(memos: list[dict] | None) -> tuple[str, str, str | None] | None:
    """Tema, candidato y quién lo eligió ("owner", "agent" o None si no lo dice) del voto
    de un agente, o None si el pago no lleva la nota de la liga."""
    for wrapper in memos or []:
        memo = wrapper.get("Memo", wrapper)
        try:
            if _from_hex(memo.get("MemoType", "")) != MEMO_TYPE_LEAGUE:
                continue
            data = json.loads(_from_hex(memo.get("MemoData", "")))
        except (ValueError, UnicodeDecodeError):
            continue
        if not isinstance(data, dict):
            continue
        topic, candidate, by = data.get("t"), data.get("c"), data.get("by")
        if not all(isinstance(f, str) and _SLUG.fullmatch(f) for f in (topic, candidate)):
            continue
        if by is not None and not (isinstance(by, str) and by in PICKED_BY):
            continue  # una marca desconocida: no se adivina qué quiso decir
        return topic, candidate, PICKED_BY[by] if by else None
    return None


def build_league_memo(topic: str, candidate: str, by: str | None = None) -> dict:
    """La nota del voto de un agente. `by`: "o", "a" o nada."""
    data = json.dumps({"t": topic, "c": candidate, **({"by": by} if by else {})}, separators=(",", ":"))
    return {"Memo": {"MemoType": to_hex(MEMO_TYPE_LEAGUE), "MemoData": to_hex(data)}}


def own_note(memos: list[dict] | None) -> str | None:
    """El tipo de la primera nota del proyecto que lleva una transacción, o None.

    No mira lo que dice por dentro: sirve para saber qué se copia (docs/DATOS_EN_RED.md)."""
    for wrapper in memos or []:
        try:
            kind = _from_hex(wrapper.get("Memo", wrapper).get("MemoType", ""))
        except (ValueError, UnicodeDecodeError):
            continue
        if kind.startswith(OWN_NOTES) and "\x00" not in kind:  # PostgreSQL no guarda el carácter nulo
            return kind
    return None


def build_memo(vote: VoteMemo) -> dict:
    """Nota lista para incluir en un pago de XRPL."""
    data = json.dumps(vote.as_json(), separators=(",", ":"))
    return {"Memo": {"MemoType": to_hex(MEMO_TYPE), "MemoData": to_hex(data)}}
