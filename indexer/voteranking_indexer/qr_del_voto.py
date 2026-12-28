"""El QR dentro de cada voto (docs/QR_DEL_VOTO.md).

Juan pidió el 26 de diciembre de 2026 un QR hacia la web del proyecto dentro de cada voto, y
probar un tiempo sus dos formas para elegir con datos. El 28 de diciembre votó con la prueba
encendida: en su Xaman el QR en letras salió deforme, y eligió quedarse con una sola forma
("Sí, solo esa"): **los bits**.

- **bits**, la que se escribe: el QR va en una tercera nota, `voteRanking/qr/v1`: sus 441
  cuadritos, un bit cada uno (56 bytes). El arte queda casi entero (`voteRanking/art/v1`). Se ve
  como QR donde alguien lo pinta, como Trove. Lleva a `/B`.
- **letters**, la que ya no se escribe: el QR iba dibujado con medios bloques dentro del texto del
  arte (`voteRanking/art/v2`), junto a un retrato chico, y llevaba a `/A`. Lo que ya quedó escrito
  así en la red no se puede cambiar, así que **se sigue leyendo**: Trove lo enseña como siempre.

Las reglas del arte siguen igual: el conteo no cambia, el voto nunca falla por esto y solo viajan
piezas nuestras, hechas de antemano (herramientas/arte/arma_qr.py). Además, **el QR solo puede
llevar a voteranking.app**: al cargar el archivo se lee cada QR y, si dice otra cosa, no se usa
ni se enseña.

Apagado mientras `VR_QR_DEL_VOTO` no diga otra cosa: una lista de wallets lo enciende solo para
ellas y `1`, para todos.
"""

from __future__ import annotations

import json
import logging
from datetime import date
from functools import lru_cache
from pathlib import Path

from .arte import MEMO_TYPE_ART, MEMOS_LIMIT, WIDTH, VoteArt, memos_size, read_art
from .memo import to_hex

log = logging.getLogger(__name__)

MEMO_TYPE_ART_QR = "voteRanking/art/v2"
MEMO_TYPE_QR = "voteRanking/qr/v1"
# La forma en que se escribe el QR desde el 28 de diciembre de 2026. La otra, `letters`, solo se lee.
FORM = "bits"
FORMS = ("letters", FORM)
# A dónde puede llevar el QR. En mayúsculas: así cabe en el QR más chico.
SITE = "HTTPS://VOTERANKING.APP/"
SIDE = 21
ROWS = (SIDE + 1) // 2
UPPER, LOWER, FULL = "\u2580", "\u2584", "\u2588"
BLOCKS = UPPER + LOWER + FULL
FILE = Path(__file__).with_name("arte_del_voto_qr.json")
_ON = {"1", "true", "si", "sí", "todos", "all"}
_ALPHANUMERIC = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:"
_MASKS = (
    lambda r, c: (r + c) % 2 == 0, lambda r, c: r % 2 == 0, lambda r, c: c % 3 == 0, lambda r, c: (r + c) % 3 == 0,
    lambda r, c: (r // 2 + c // 3) % 2 == 0, lambda r, c: (r * c) % 2 + (r * c) % 3 == 0,
    lambda r, c: ((r * c) % 2 + (r * c) % 3) % 2 == 0, lambda r, c: ((r * c) % 3 + (r + c) % 2) % 2 == 0,
)

Matrix = list[list[bool]]


# ---- El QR: de sus dos formas a sus cuadritos, y de sus cuadritos a lo que dice ----

def matrix_from_bits(data: bytes) -> Matrix | None:
    """Los cuadritos de un QR guardado como bits: renglón por renglón, el primero en el bit más alto."""
    if len(data) != (SIDE * SIDE + 7) // 8:
        return None
    bits = [(byte >> (7 - i)) & 1 == 1 for byte in data for i in range(8)]
    return [bits[r * SIDE:(r + 1) * SIDE] for r in range(SIDE)]


def matrix_from_rows(rows: list[str]) -> Matrix | None:
    """Los cuadritos de un QR dibujado con medios bloques: cada letra son dos, el de arriba y el de abajo."""
    if len(rows) != ROWS or any(len(row) > SIDE or set(row) - set(BLOCKS + " ") for row in rows):
        return None
    matrix = [[False] * SIDE for _ in range(SIDE)]
    for j, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in (UPPER, FULL):
                matrix[2 * j][x] = True
            if ch in (LOWER, FULL) and 2 * j + 1 < SIDE:
                matrix[2 * j + 1][x] = True
    return matrix


def _function_module(r: int, c: int) -> bool:
    """Los cuadritos que no llevan datos en un QR de 21 x 21: las tres esquinas con su orilla y su
    franja de formato, y las dos líneas de guía."""
    return r == 6 or c == 6 or (r < 9 and (c < 9 or c >= SIDE - 8)) or (r >= SIDE - 8 and c < 9)


def read_url(matrix: Matrix | None) -> str | None:
    """Lo que dice un QR de 21 x 21 limpio, escrito con el alfabeto corto de los QR. None si no es
    eso. No corrige errores: sirve para revisar los QR que nosotros mismos guardamos, no fotos."""
    try:
        if matrix is None or len(matrix) != SIDE or any(len(row) != SIDE for row in matrix):
            return None
        fmt = 0
        for i in range(15):
            r = i if i < 6 else i + 1 if i < 8 else SIDE - 15 + i
            fmt |= int(matrix[r][8]) << i
        mask = _MASKS[((fmt ^ 0x5412) >> 10) & 7]
        bits: list[int] = []
        row, step = SIDE - 1, -1
        for right in range(SIDE - 1, 0, -2):
            if right <= 6:
                right -= 1
            while 0 <= row < SIDE:
                for c in (right, right - 1):
                    if not _function_module(row, c):
                        bits.append(int(matrix[row][c] != mask(row, c)))
                row += step
            row -= step
            step = -step

        def take(n: int, at: int) -> int:
            return int("".join(map(str, bits[at:at + n])), 2)

        if take(4, 0) != 0b0010:  # el modo del alfabeto corto
            return None
        count, at, out = take(9, 4), 13, ""
        while len(out) + 1 < count:
            pair = take(11, at)
            out += _ALPHANUMERIC[pair // 45] + _ALPHANUMERIC[pair % 45]
            at += 11
        if len(out) < count:
            out += _ALPHANUMERIC[take(6, at)]
        return out
    except (IndexError, ValueError):
        return None


def _ours(url: str | None) -> bool:
    return bool(url) and url.startswith(SITE) and len(url) > len(SITE)


@lru_cache(maxsize=1)
def load(path: Path = FILE) -> dict:
    """Las piezas y el QR en bits, y el QR en letras que ya quedó escrito en la red, ya revisados:
    un QR que no lleva a nuestro sitio se queda fuera. Vacío si el archivo falta o está mal."""
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        log.warning("No se pudo leer el QR de los votos", exc_info=True)
        return {}
    out: dict = {}
    try:
        rows = [str(row) for row in raw["letters"]["rows"]]
        if _ours(read_url(matrix_from_rows(rows))):
            out["letters"] = {"rows": rows}  # solo para reconocerlo al leer: ya no se escribe
        else:
            log.warning("El QR en letras no lleva a nuestro sitio: no se usa")
    except Exception:
        log.warning("El QR en letras está mal guardado", exc_info=True)
    try:
        data = bytes.fromhex(raw["bits"]["data"])
        if _ours(read_url(matrix_from_bits(data))):
            out["bits"] = {"data": data, "pieces": _texts(raw["bits"]["pieces"])}
        else:
            log.warning("El QR en bits no lleva a nuestro sitio: no se usa")
    except Exception:
        log.warning("El QR en bits está mal guardado", exc_info=True)
    return out


def _texts(pieces: dict) -> dict[str, str]:
    return {k: v for k, v in pieces.items() if isinstance(k, str) and isinstance(v, str)}


# ---- Armar las notas ----

def _room(before: list[dict], art_type: str) -> int:
    """Cuántos bytes de texto caben en una nota de arte de ese tipo junto a las demás notas."""
    empty = {"Memo": {"MemoType": to_hex(art_type), "MemoData": ""}}
    left = MEMOS_LIMIT - memos_size([*before, empty])
    return left if left <= 192 else left - 1  # el largo del texto también ocupa


class VoteQr:
    """Arma el arte con QR de un voto: el arte de siempre y, en una tercera nota, el QR en bits.
    Nunca lanza: si algo falta, None."""

    def __init__(self, mode: str = "", data: dict | None = None) -> None:
        mode = (mode or "").strip()
        self.everyone = mode.lower() in _ON
        self.wallets = frozenset() if self.everyone else frozenset(w.strip() for w in mode.split(",") if w.strip().startswith("r"))
        self.enabled = self.everyone or bool(self.wallets)
        self.data = (load() if data is None else data) if self.enabled else {}
        bits = self.data.get("bits")
        self._art = VoteArt("1", bits["pieces"]) if bits else None

    def wants(self, address: str) -> bool:
        return self.everyone or address in self.wallets

    def memos(self, topic: str, candidate: str, vote_memo: dict, *, season: int | None, day: date) -> list[dict] | None:
        """Las notas que van después de la del voto, o None si este voto no puede llevar el QR."""
        try:
            if self._art is None:
                return None
            code = {"Memo": {"MemoType": to_hex(MEMO_TYPE_QR), "MemoData": self.data["bits"]["data"].hex().upper()}}
            text = self._art.text(topic, candidate, _room([vote_memo, code], MEMO_TYPE_ART), season=season, day=day)
            if text is None:
                return None
            art = {"Memo": {"MemoType": to_hex(MEMO_TYPE_ART), "MemoData": text.encode("ascii").hex().upper()}}
            made = [art, code]  # el QR al final: en la wallet se ve como letras y números
            return made if memos_size([vote_memo, *made]) <= MEMOS_LIMIT else None
        except Exception:
            log.warning("No se pudo armar el QR de un voto", exc_info=True)
            return None


# ---- Leer lo que lleva un pago ----

def _memo(wrapper: dict) -> tuple[str, bytes] | None:
    memo = wrapper.get("Memo", wrapper)
    try:
        return bytes.fromhex(memo.get("MemoType", "")).decode("ascii"), bytes.fromhex(memo.get("MemoData", ""))
    except (ValueError, UnicodeDecodeError, AttributeError):
        return None


def _letters_text(data: bytes, rows: list[str]) -> tuple[str, dict] | None:
    """El texto de un arte con el QR en letras, y dónde está el QR. Solo si el QR es el nuestro.
    Ya no se escribe así, pero lo que quedó en la red se sigue leyendo."""
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        return None
    if not text or len(data) > MEMOS_LIMIT or not all(ch == "\n" or " " <= ch <= "~" or ch in BLOCKS for ch in text):
        return None
    lines = text.split("\n")
    if any(len(line) > WIDTH for line in lines):
        return None
    marked = [i for i, line in enumerate(lines) if any(ch in BLOCKS for ch in line)]
    if not marked or marked != list(range(marked[0], marked[0] + ROWS)):
        return None
    col = min(next(x for x, ch in enumerate(lines[i]) if ch in BLOCKS) for i in marked)
    if [lines[i][col:col + SIDE].rstrip() for i in marked] != [row.rstrip() for row in rows]:
        return None
    return text, {"form": "letters", "line": marked[0], "col": col, "side": SIDE}


def read_art_and_qr(memos: list[dict] | None, known: dict | None = None) -> dict | None:
    """Lo que lleva escrito un pago: `{"text": ...}` con el arte y, si trae nuestro QR, `"qr"` con su
    forma. Un QR que no es el nuestro no se devuelve: Trove no pinta un QR que lleve a otro lado."""
    known = load() if known is None else known
    text = read_art(memos)
    if text is not None:
        found: dict = {"text": text}
        bits = known.get("bits")
        for wrapper in memos or []:
            memo = _memo(wrapper)
            if bits and memo is not None and memo[0] == MEMO_TYPE_QR and memo[1] == bits["data"]:
                found["qr"] = {"form": "bits", "side": SIDE, "data": memo[1].hex().upper()}
                break
        return found
    letters = known.get("letters")
    for wrapper in memos or []:
        memo = _memo(wrapper)
        if letters and memo is not None and memo[0] == MEMO_TYPE_ART_QR:
            read = _letters_text(memo[1], letters["rows"])
            if read is not None:
                return {"text": read[0], "qr": read[1]}
    return None
