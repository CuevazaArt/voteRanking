"""El arte de cada voto: una segunda nota en el mismo pago (docs/ARTE_DEL_VOTO.md).

Las notas de un pago de XRPL pueden pesar hasta 1,024 bytes entre todas. La del
voto usa menos de 100. Lo que sobra lo llena una segunda nota, de puro texto:

    voteRanking/art/v1
              I voted for Octopus
       What is the most amazing animal?
    \\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/
                 ,OCTOPUSOCT,
               ...el retrato...
     Three hearts, blue blood and ...
     voteRanking.app  season 1  2026-12-25

Reglas que no se rompen:

- **El conteo no cambia.** El lector solo lee la nota `voteRanking/v2` (memo.py),
  que va primero y no se toca. Esta otra la ignora.
- **El voto nunca falla por el arte.** Si la pieza no existe, no cabe o algo sale
  mal al armarla, el voto se pide sin ella.
- **Solo piezas nuestras.** Salen de un archivo hecho de antemano con los dibujos
  y los textos propios del catálogo (herramientas/arte). Nada escrito por fans.
- **Solo texto ASCII, de 38 letras de ancho.** Xaman enseña cada nota al firmar:
  el texto sale tal cual, con letra de ancho fijo, y le caben unas 40 por renglón;
  lo que no es texto sale como un muro de letras y números.

Apagado mientras `VR_ARTE_DEL_VOTO` no diga otra cosa: `1` lo enciende para todos
y una lista de wallets, solo para ellas (para probarlo antes).
"""

from __future__ import annotations

import json
import logging
from datetime import date
from pathlib import Path

from .memo import to_hex

log = logging.getLogger(__name__)

MEMO_TYPE_ART = "voteRanking/art/v1"
# El tope de la red para todas las notas de un pago, ya serializadas. Pasarse es
# perder el voto: el pago se rechaza con "The memo exceeds the maximum allowed size".
MEMOS_LIMIT = 1024
WIDTH = 38
FILE = Path(__file__).with_name("arte_del_voto.json")
_ON = {"1", "true", "si", "sí", "todos", "all"}


def _vl(length: int) -> int:
    """Los bytes que ocupa el largo de un campo de largo variable en XRPL."""
    return 1 if length <= 192 else 2 if length <= 12480 else 3


def memos_size(memos: list[dict]) -> int:
    """Lo que pesan las notas como las mide la red: cada una con su envoltura (2 bytes)
    y, por cada campo, su marca, su largo y sus datos."""
    total = 0
    for wrapper in memos:
        total += 2
        for field in ("MemoType", "MemoData", "MemoFormat"):
            value = wrapper["Memo"].get(field)
            if value is not None:
                size = len(value) // 2
                total += 1 + _vl(size) + size
    return total


def room_for_art(vote_memo: dict) -> int:
    """Cuántos bytes de texto caben en la nota del arte junto a esta nota de voto."""
    empty = {"Memo": {"MemoType": to_hex(MEMO_TYPE_ART), "MemoData": ""}}
    left = MEMOS_LIMIT - memos_size([vote_memo, empty])
    # El largo del texto también ocupa: 1 byte hasta 192 de texto y 2 de ahí en adelante.
    return left if left <= 192 else left - 1


def garland(room: int) -> str | None:
    """Una guirnalda de banderines centrada que ocupa `room` bytes o un poco menos."""
    if room >= WIDTH:
        return ("\\/" * WIDTH)[:WIDTH]
    flags = 2 * room - WIDTH  # con sus espacios de adelante suma `room`
    flags -= flags % 2
    if flags < 8:
        return None
    return " " * ((WIDTH - flags) // 2) + "\\/" * (flags // 2)


def stamp(season: int | None, day: date) -> str:
    """El sello: de dónde es, de qué temporada y de qué día (UTC)."""
    parts = ["voteRanking.app", *([f"season {season}"] if season else []), day.isoformat()]
    line = "  ".join(parts)
    return (" " * ((WIDTH - len(line)) // 2) + line) if len(line) <= WIDTH else " ".join(parts)[:WIDTH]


def load_pieces(path: Path = FILE) -> dict[str, str]:
    """Las piezas hechas de antemano: `tema/candidato` -> texto. Vacío si el archivo falta o está mal."""
    try:
        pieces = json.loads(path.read_text(encoding="utf-8"))["pieces"]
        return {k: v for k, v in pieces.items() if isinstance(k, str) and isinstance(v, str)}
    except Exception:
        log.warning("No se pudo leer el arte de los votos", exc_info=True)
        return {}


class VoteArt:
    """Arma la nota del arte de un voto. Nunca lanza: sin pieza, devuelve None."""

    def __init__(self, mode: str = "", pieces: dict[str, str] | None = None) -> None:
        mode = (mode or "").strip()
        self.everyone = mode.lower() in _ON
        self.wallets = frozenset() if self.everyone else frozenset(w.strip() for w in mode.split(",") if w.strip().startswith("r"))
        self.enabled = self.everyone or bool(self.wallets)
        self.pieces = (load_pieces() if pieces is None else pieces) if self.enabled else {}

    def wants(self, address: str) -> bool:
        return self.everyone or address in self.wallets

    def text(self, topic: str, candidate: str, room: int, *, season: int | None, day: date) -> str | None:
        """El texto completo de la pieza para este voto, llenando `room` bytes lo más posible."""
        piece = self.pieces.get(f"{topic}/{candidate}")
        if not piece or len(piece) > room:
            return None
        seal = stamp(season, day)
        if len(piece) + 1 + len(seal) > room:
            return piece
        left = room - len(piece) - 1 - len(seal) - 1  # lo que queda para la guirnalda y su salto de renglón
        flags = garland(left) if left > 0 else None
        return "\n".join([piece, *([flags] if flags else []), seal])

    def memo(self, address: str, topic: str, candidate: str, vote_memo: dict, *, season: int | None, day: date) -> dict | None:
        """La nota lista para ir después de la del voto, o None si este voto va sin arte."""
        try:
            if not self.wants(address):
                return None
            text = self.text(topic, candidate, room_for_art(vote_memo), season=season, day=day)
            if text is None:
                return None
            data = text.encode("ascii")  # si no es ASCII puro, no va
            memo = {"Memo": {"MemoType": to_hex(MEMO_TYPE_ART), "MemoData": data.hex().upper()}}
            if memos_size([vote_memo, memo]) > MEMOS_LIMIT:
                return None
            return memo
        except Exception:
            log.warning("No se pudo armar el arte de un voto", exc_info=True)
            return None


def read_art(memos: list[dict] | None) -> str | None:
    """El texto del arte que lleva un pago, o None. Solo acepta ASCII imprimible y saltos de renglón."""
    for wrapper in memos or []:
        memo = wrapper.get("Memo", wrapper)
        try:
            if bytes.fromhex(memo.get("MemoType", "")).decode("ascii") != MEMO_TYPE_ART:
                continue
            text = bytes.fromhex(memo.get("MemoData", "")).decode("ascii")
        except (ValueError, UnicodeDecodeError):
            continue
        if text and len(text) <= MEMOS_LIMIT and all(ch == "\n" or " " <= ch <= "~" for ch in text):
            return text
    return None
