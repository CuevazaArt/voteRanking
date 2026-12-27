"""La nota de un apoyo: un dibujo de gracias, el mismo para todos (docs/APOYO.md).

Decidido por Juan el 26 de diciembre de 2026: la nota iba vacía y ahora se llena
con calidad, como pide la regla 1 del ledger, sin decir nada de quien apoya, como
pide la regla 2 (docs/DATOS_EN_RED.md). El dibujo está hecho de antemano, en
`gracias.txt`: no lleva nombre, monto, fecha ni mensaje.

Un apoyo nunca falla por su dibujo: si falta, no cabe o no es ASCII, la nota va
vacía, como antes.
"""

from __future__ import annotations

import logging
from pathlib import Path

from .arte import MEMOS_LIMIT, memos_size
from .memo import MEMO_TYPE_SUPPORT, MEMO_TYPE_THANKS, to_hex

log = logging.getLogger(__name__)

FILE = Path(__file__).with_name("gracias.txt")


def thanks_text(path: Path = FILE) -> str | None:
    """El dibujo, o None si no se puede usar."""
    try:
        text = path.read_bytes().decode("ascii").rstrip("\n")
        if text.strip() and all(ch == "\n" or " " <= ch <= "~" for ch in text):
            return text
        log.warning("El dibujo de gracias está vacío o lleva signos que no van")
    except (OSError, ValueError):
        log.warning("No se pudo leer el dibujo de gracias", exc_info=True)
    return None


THANKS = thanks_text()


def support_memo(text: str | None = THANKS) -> dict:
    """La nota de un apoyo: con el dibujo, o vacía si no se puede poner."""
    if text:
        memo = {"Memo": {"MemoType": to_hex(MEMO_TYPE_THANKS), "MemoData": to_hex(text)}}
        if memos_size([memo]) <= MEMOS_LIMIT:
            return memo
        log.warning("El dibujo de gracias no cabe en la nota")
    return {"Memo": {"MemoType": to_hex(MEMO_TYPE_SUPPORT), "MemoData": to_hex("{}")}}
