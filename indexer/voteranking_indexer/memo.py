"""Lectura de la nota (memo) de un voto (ver docs/DISENO.md y docs/DATOS_EN_RED.md).

El lector entiende una sola versión:

- v2: `{"t": tema, "c": candidato}`. Un voto normal. Con la acción opcional
  `"a": "m"`, "mueve mi voto gratis a este candidato".

Las notas v0 y v1 nombraban también la galaxia y dejaron de contar al empezar
limpio (decisión de Juan, 24 de diciembre de 2026). Siguen en la cadena, donde
nadie puede borrarlas; aquí se ignoran como cualquier otro pago.

Un apoyo voluntario al proyecto (docs/APOYO.md) llega a la misma cuenta, pero
con otra nota, `voteRanking/apoyo/v0`. Aquí no se lee: un apoyo no es un voto.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass

MEMO_TYPE = "voteRanking/v2"
VERSION = 2
ACTION_MOVE = "m"
# La nota de un apoyo voluntario. Está aquí para que nadie la use por error
# como nota de voto.
MEMO_TYPE_SUPPORT = "voteRanking/apoyo/v0"
# Con esto empiezan todas las notas del proyecto, las de hoy y las que vengan.
OWN_NOTES = "voteRanking/"
_SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")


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
