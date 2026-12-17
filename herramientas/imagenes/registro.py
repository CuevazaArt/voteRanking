"""Registro compartido de figuras del banco (lo llenan los módulos figuras_*.py)."""

from __future__ import annotations

# slug: dict(ranking, color, titulo, alt, figura, nota_legal)
FIGURAS: dict[str, dict] = {}
# ranking: slugs en el orden del catálogo, incluidos los que ya están en el sitio
RANKINGS: dict[str, list[str]] = {}


def registrar(ranking: str, orden: list[str], figuras: dict[str, tuple]) -> None:
    RANKINGS[ranking] = orden
    for slug, datos in figuras.items():
        color, titulo, alt, figura, *resto = datos
        FIGURAS[slug] = dict(ranking=ranking, color=color, titulo=titulo, alt=alt, figura=figura,
                             nota_legal=resto[0] if resto else None)
