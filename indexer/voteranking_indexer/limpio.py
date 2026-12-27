"""El texto invisible que se quita de lo que escribe la gente (docs/AGENTES.md).

Un mensaje puede llevar letras que nadie ve y que un asistente de IA sí lee: con
ellas se le dan órdenes a escondidas del fan que lo mandó a leer. Aquí se quitan
al llegar, antes de medir el largo y de guardar, así que lo guardado es lo que se ve.

Se decide por el lugar que ocupa cada carácter, no solo por cuál es, porque los
mismos que esconden órdenes también arman cosas legítimas:

- el que une a una familia en un solo emoji (U+200D) se queda entre dos emojis;
- las etiquetas invisibles (U+E0020 a U+E007F) se quedan solo en las tres banderas
  que las usan: Inglaterra, Escocia y Gales;
- los selectores de forma se quedan de a uno: tras un símbolo (❤️), en una tecla
  (1️⃣) o tras un kanji, donde eligen su variante (葛󠄀);
- los que juntan o separan letras se quedan en las escrituras que los necesitan,
  como el persa y el hindi.

Lo visible no se toca nunca: ni espacios de ancho propio, ni acentos sueltos, ni la
letra de ningún idioma. Las órdenes escritas a la vista no se pueden quitar así: para
esas está el motivo de reporte `agent_orders`.
"""

from __future__ import annotations

import re
import unicodedata

ZWNJ, ZWJ = "\u200c", "\u200d"
VS15, VS16 = "\ufe0e", "\ufe0f"
KEYCAP = "\u20e3"
BLACK_FLAG = "\U0001f3f4"
# La bandera negra, su región con letras invisibles y el cierre. No hay más banderas así.
_REGION_FLAGS = tuple(
    BLACK_FLAG + "".join(chr(0xE0000 + ord(c)) for c in region) + "\U000e007f" for region in ("gbeng", "gbsct", "gbwls"))

# Invisibles que Unicode no clasifica como "de formato" (Cf).
_BLANK = frozenset(
    "\u034f"          # une grafemas
    "\u115f\u1160"    # huecos del hangul antiguo
    "\u17b4\u17b5"    # vocales mudas del jemer
    "\u3164\uffa0"    # el "relleno" coreano: un nombre en blanco
)
# De formato, pero se ven: los signos de número del árabe, el siriaco y el kaithi.
_SHOWN = frozenset("\u0600\u0601\u0602\u0603\u0604\u0605\u06dd\u070f\u0890\u0891\u08e2\U000110bd\U000110cd")
# Escrituras donde unir o separar dos letras cambia la palabra: del árabe al cingalés, birmano, jemer y mongol.
_JOINING = re.compile("[\u0600-\u08ff\u0900-\u0dff\u1000-\u109f\u1780-\u18af\ufb50-\ufdff\ufe70-\ufefc]")
_KANJI = re.compile("[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\U00020000-\U000323af]")
# Símbolos que no lo son para Unicode, pero tienen forma de emoji.
_EMOJI_LIKE = frozenset("\u203c\u2049\u2139\u3030")
_NEW_LINE = re.compile("\r\n|[\r\x0b\x0c\x85\u2028\u2029]")


def _is_symbol(c: str) -> bool:
    return bool(c) and (c in _EMOJI_LIKE or unicodedata.category(c) in ("So", "Sk", "Sm"))


def _selector(c: str) -> bool:
    return "\ufe00" <= c <= "\ufe0f" or "\U000e0100" <= c <= "\U000e01ef"


def _hidden(c: str) -> bool:
    """¿Es invisible esté donde esté?"""
    category = unicodedata.category(c)
    return (c in _BLANK or category == "Cc" and c not in "\n\t" or category == "Cf" and c not in _SHOWN
            or category == "Cs"  # medio carácter: ni se ve ni se puede guardar
            or "\ufff0" <= c <= "\ufff8" or "\U000e0000" <= c <= "\U000e0fff" or c == "\u2065")


def _selector_fits(c: str, before: str, after: str) -> bool:
    if c in (VS15, VS16):
        return _is_symbol(before) or (c == VS16 and before in "0123456789#*" and bool(before) and after == KEYCAP)
    return bool(_KANJI.fullmatch(before))


def _joiner_fits(c: str, before: str, after: str, symbol: bool) -> bool:
    if c == ZWJ and symbol and _is_symbol(after):
        return True
    return bool(_JOINING.fullmatch(before))


def clean_text(value: str | None) -> str:
    """El mismo texto sin lo que no se ve. Aplicarlo dos veces da lo mismo."""
    text = _NEW_LINE.sub("\n", value or "")
    if text.isascii() and text.replace("\n", "").replace("\t", "").isprintable():
        return text  # casi todo lo que se escribe en inglés
    out: list[str] = []
    i = 0
    # `symbol`: lo último visible fue un emoji, aunque lleve su selector de forma o su tono.
    symbol = False
    while i < len(text):
        c = text[i]
        flag = next((f for f in _REGION_FLAGS if text.startswith(f, i)), None) if c == BLACK_FLAG else None
        if flag:
            out.append(flag)
            i += len(flag)
            symbol = True
            continue
        i += 1
        before = out[-1][-1] if out else ""
        after = text[i] if i < len(text) else ""
        if c in (ZWNJ, ZWJ):
            if _joiner_fits(c, before, after, symbol):
                out.append(c)
            continue
        if _selector(c):
            if _selector_fits(c, before, after):
                out.append(c)
            continue
        if _hidden(c):
            continue
        out.append(c)
        symbol = _is_symbol(c)
    return "".join(out)
