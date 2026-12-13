"""Lectura del memo de un voto (formato v0, ver docs/DISENO.md)."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass

MEMO_TYPE = "voteRanking/v0"
_SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")


@dataclass(frozen=True)
class VoteMemo:
    community: str
    ranking: str
    candidate: str


def _from_hex(value: str) -> str:
    return bytes.fromhex(value).decode("utf-8")


def to_hex(value: str) -> str:
    return value.encode("utf-8").hex().upper()


def parse_memos(memos: list[dict] | None) -> VoteMemo | None:
    """Devuelve el primer memo de voto válido, o None si no hay ninguno."""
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
        fields = (data.get("c"), data.get("r"), data.get("k"))
        if all(isinstance(f, str) and _SLUG.match(f) for f in fields):
            return VoteMemo(*fields)  # type: ignore[arg-type]
    return None


def build_memo(vote: VoteMemo) -> dict:
    """Memo listo para incluir en un pago de XRPL."""
    data = json.dumps(
        {"c": vote.community, "r": vote.ranking, "k": vote.candidate},
        separators=(",", ":"),
    )
    return {"Memo": {"MemoType": to_hex(MEMO_TYPE), "MemoData": to_hex(data)}}
