"""Adaptadores de cadena.

El núcleo de voteRanking no depende de una blockchain concreta. Cada cadena
tiene un adaptador que lee sus transacciones y las convierte en `ChainVote`,
un formato común que el resto del lector entiende. Para sumar una cadena basta
con escribir un adaptador nuevo y registrarlo en `REGISTRY`.

Por ahora solo existe XRPL (Testnet y Devnet). Ver docs/MULTICADENA.md.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable, Iterable, Protocol

from ..memo import VoteMemo


@dataclass(frozen=True)
class ChainVote:
    """Un pago de voto ya leído de la cadena, en formato común."""

    chain: str          # id de la cadena, por ejemplo "xrpl-testnet"
    tx_hash: str
    block: int          # ledger, bloque o slot, según la cadena
    close_time: int     # segundos Unix
    wallet: str
    memo: VoteMemo
    amount: int         # en la unidad mínima de la cadena (drops en XRPL)
    index: int = 0      # orden de la transacción dentro de su bloque
    # Resultado que la red le dio al pago. Un pago que falló en la red (en
    # XRPL, un código tec*) queda en el ledger pero no entrega nada: se lee
    # igual para darle un veredicto al fan, y nunca cuenta como voto.
    result: str = "tesSUCCESS"


@dataclass(frozen=True)
class ChainCopy:
    """Una transacción nuestra, entera, tal como la contestó la red.

    Nuestra es la que llega a la cuenta del proyecto, o sale de ella, con una nota
    `voteRanking/…`: un voto, un apoyo, la huella de una lista, una entrada al sorteo."""

    chain: str
    tx_hash: str
    block: int
    close_time: int     # segundos Unix
    note: str           # la primera nota nuestra que lleva
    entry: dict         # la respuesta de la red, sin quitarle nada
    index: int = 0


@dataclass(frozen=True)
class ChainDrawEntry:
    """Una entrada al sorteo ya leída de la cadena (draws.py, docs/SORTEO.md).

    Es un pago a la cuenta del proyecto con la nota del sorteo. Aquí va solo lo que
    el sorteo necesita: la transacción entera queda en la copia (`ChainCopy`), como
    la de cualquier otra transacción nuestra."""

    chain: str
    tx_hash: str
    block: int
    close_time: int     # segundos Unix
    wallet: str
    draw: str           # a qué sorteo entra: lo que dice la nota
    amount: int         # lo que llegó, en la unidad mínima de la cadena
    index: int = 0
    result: str = "tesSUCCESS"
    seal: str = ""      # el sello del sitio que trae la nota, sin comprobar; vacío si no trae


class NodeBehind(RuntimeError):
    """El nodo que contestó todavía no tiene lo que se le pidió. No es una falla:
    otro nodo de la misma dirección, o el mismo un momento después, sí lo tendrá."""


class ChainAdapter(Protocol):
    chain_id: str
    unit: str           # nombre de la unidad mínima, por ejemplo "drops"

    def fetch_since(self, cursor: int | None) -> tuple[Iterable[ChainVote], Iterable[ChainCopy], int | None]:
        """Devuelve los votos nuevos, la copia entera de cada transacción nuestra
        (también la de esos votos) y el cursor hasta donde se leyó. Lanza
        `NodeBehind` si el nodo va detrás del cursor."""
        ...

    def latest_block(self) -> int | None:
        """El último bloque validado de la red, o None si no se sabe.

        Sirve para notar que una red de prueba se reinició: sus bloques
        vuelven a empezar desde abajo (ver ingest.RestartWatch).
        """
        ...


def _xrpl(chain_id: str, url: str, account: str) -> ChainAdapter:
    from .xrpl import XrplAdapter

    return XrplAdapter(chain_id, url, account)


# Cadenas que el prototipo sabe leer. Solo redes de prueba.
REGISTRY: dict[str, Callable[[str, str, str], ChainAdapter]] = {
    "xrpl-testnet": _xrpl,
    "xrpl-devnet": _xrpl,
}
