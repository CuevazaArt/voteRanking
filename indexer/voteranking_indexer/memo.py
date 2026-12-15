"""Lectura del memo de un voto (ver docs/DISENO.md y docs/DATOS_EN_RED.md).

Hay dos versiones y el lector entiende las dos:

- v0: `{"c": comunidad, "r": ranking, "k": candidato}`. Un voto normal.
- v1: lo mismo, más una acción opcional. Hoy solo existe `"a": "m"`, que
  significa "mueve mi voto gratis a este candidato".

Un apoyo voluntario al proyecto (docs/APOYO.md) llega a la misma cuenta, pero
con otra nota, `voteRanking/apoyo/v0`. Aquí no se lee: un apoyo no es un voto.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass

MEMO_TYPE = "voteRanking/v0"
MEMO_TYPE_V1 = "voteRanking/v1"
ACTION_MOVE = "m"
# La nota de un apoyo voluntario. Está aquí para que nadie la use por error
# como versión del voto: no debe entrar nunca en _VERSIONS.
MEMO_TYPE_SUPPORT = "voteRanking/apoyo/v0"
_VERSIONS = {MEMO_TYPE: 0, MEMO_TYPE_V1: 1}
_SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")


@dataclass(frozen=True)
class VoteMemo:
    community: str
    ranking: str
    candidate: str
    move: bool = False  # True: el fan pide mover su voto gratis
    version: int = 0

    def as_json(self) -> dict:
        data = {"c": self.community, "r": self.ranking, "k": self.candidate}
        if self.move:
            data["a"] = ACTION_MOVE
        return data


def _from_hex(value: str) -> str:
    return bytes.fromhex(value).decode("utf-8")


def to_hex(value: str) -> str:
    return value.encode("utf-8").hex().upper()


def parse_memos(memos: list[dict] | None) -> VoteMemo | None:
    """Devuelve el primer memo de voto válido, o None si no hay ninguno."""
    for wrapper in memos or []:
        memo = wrapper.get("Memo", wrapper)
        try:
            version = _VERSIONS.get(_from_hex(memo.get("MemoType", "")))
            if version is None:
                continue
            data = json.loads(_from_hex(memo.get("MemoData", "")))
        except (ValueError, UnicodeDecodeError):
            continue
        if not isinstance(data, dict):
            continue
        fields = (data.get("c"), data.get("r"), data.get("k"))
        if not all(isinstance(f, str) and _SLUG.fullmatch(f) for f in fields):
            continue
        move = False
        if version >= 1 and "a" in data:
            if data["a"] != ACTION_MOVE:
                continue  # acción desconocida: no se adivina qué quiso decir
            move = True
        return VoteMemo(*fields, move=move, version=version)  # type: ignore[arg-type]
    return None


def build_memo(vote: VoteMemo) -> dict:
    """Memo listo para incluir en un pago de XRPL."""
    data = json.dumps(vote.as_json(), separators=(",", ":"))
    memo_type = MEMO_TYPE_V1 if vote.move or vote.version >= 1 else MEMO_TYPE
    return {"Memo": {"MemoType": to_hex(memo_type), "MemoData": to_hex(data)}}
