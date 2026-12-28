"""Adaptador de XRPL: lee los pagos de voto que llegan a la cuenta del proyecto."""

from __future__ import annotations

from datetime import datetime

from ..memo import own_note, parse_draw_memo, parse_memos
from . import ChainCopy, ChainDrawEntry, ChainVote, NodeBehind

RIPPLE_EPOCH = 946684800  # 2000-01-01 en segundos Unix

# Cómo dice un nodo que le pidieron ledgers que todavía no tiene (API v1 y v2).
NOT_THERE_YET = ("lgrIdxsInvalid", "invalidLgrRange")


def _close_time(entry: dict, tx: dict) -> int:
    iso = entry.get("close_time_iso")
    if iso:
        return int(datetime.fromisoformat(iso.replace("Z", "+00:00")).timestamp())
    return int(tx.get("date", 0)) + RIPPLE_EPOCH


def parse_entry(entry: dict, project_account: str, chain_id: str) -> ChainVote | None:
    """Convierte una transacción de account_tx en voto, o None si no lo es."""
    # La API v2 usa "tx_json"; la v1, "tx".
    tx = entry.get("tx_json") or entry.get("tx") or {}
    meta = entry.get("meta") or {}
    if not entry.get("validated", True):
        return None
    if tx.get("TransactionType") != "Payment":
        return None
    if tx.get("Destination") != project_account:
        return None
    result = meta.get("TransactionResult")
    if result != "tesSUCCESS":
        return _failed_vote(entry, tx, meta, result, chain_id)
    delivered = meta.get("delivered_amount", tx.get("Amount"))
    if not isinstance(delivered, str):  # solo XRP (drops); se ignoran tokens
        return None
    if not delivered.isdigit():  # "unavailable" en pagos muy viejos: no se adivina el monto
        return None
    memo = parse_memos(tx.get("Memos"))
    if memo is None:
        return None
    return ChainVote(
        chain=chain_id,
        tx_hash=entry.get("hash") or tx.get("hash", ""),
        block=int(entry.get("ledger_index") or tx.get("ledger_index", 0)),
        close_time=_close_time(entry, tx),
        wallet=tx["Account"],
        memo=memo,
        amount=int(delivered),
        index=int(meta.get("TransactionIndex", 0)),
    )


def _failed_vote(entry: dict, tx: dict, meta: dict, result, chain_id: str) -> ChainVote | None:
    """Un pago de voto que la red registró pero no se cumplió (códigos tec*).

    No entregó nada, así que se lee con monto 0: el lector le da un veredicto
    (rechazado, "el pago falló en la red") para que la web no se quede
    esperando, y no cuenta como voto.
    """
    if not isinstance(result, str) or not result.startswith("tec"):
        return None
    memo = parse_memos(tx.get("Memos"))
    if memo is None:
        return None
    return ChainVote(
        chain=chain_id,
        tx_hash=entry.get("hash") or tx.get("hash", ""),
        block=int(entry.get("ledger_index") or tx.get("ledger_index", 0)),
        close_time=_close_time(entry, tx),
        wallet=tx["Account"],
        memo=memo,
        amount=0,
        index=int(meta.get("TransactionIndex", 0)),
        result=result,
    )


def parse_draw_entry(entry: dict, project_account: str, chain_id: str) -> ChainDrawEntry | None:
    """Convierte una transacción de account_tx en una entrada al sorteo, o None si no lo es.

    Una entrada es un pago en XRP a la cuenta del proyecto con la nota del sorteo
    (memo.py). El pago que falló en la red (tec*) también se lee, con monto 0: queda
    en la copia, y nunca cuenta."""
    tx = entry.get("tx_json") or entry.get("tx") or {}
    meta = entry.get("meta") or {}
    if not entry.get("validated", True):
        return None
    if tx.get("TransactionType") != "Payment" or tx.get("Destination") != project_account:
        return None
    noted = parse_draw_memo(tx.get("Memos"))
    if noted is None:
        return None
    draw, seal = noted
    result = meta.get("TransactionResult")
    if result == "tesSUCCESS":
        delivered = meta.get("delivered_amount", tx.get("Amount"))
        if not isinstance(delivered, str) or not delivered.isdigit():  # solo XRP (drops)
            return None
        amount = int(delivered)
    elif isinstance(result, str) and result.startswith("tec"):
        amount = 0
    else:
        return None
    return ChainDrawEntry(
        chain=chain_id,
        tx_hash=entry.get("hash") or tx.get("hash", ""),
        block=int(entry.get("ledger_index") or tx.get("ledger_index", 0)),
        close_time=_close_time(entry, tx),
        wallet=tx["Account"],
        draw=draw,
        amount=amount,
        index=int(meta.get("TransactionIndex", 0)),
        result=result,
        seal=seal,
    )


def read_payment(entry: dict) -> dict | None:
    """Quién pagó, cuántos drops llegaron y con qué notas, de una transacción ya copiada.
    None si no es un pago en XRP. Uno que la red no cumplió (tec*) se lee con monto 0.

    No mira a quién le llegó: solo se copia lo que toca la cuenta del proyecto, así que lo
    que manda cualquier otra wallet le llegó a ella (`copy_entry`)."""
    tx = entry.get("tx_json") or entry.get("tx") or {}
    meta = entry.get("meta") or {}
    if tx.get("TransactionType") != "Payment":
        return None
    done = meta.get("TransactionResult") == "tesSUCCESS"
    delivered = meta.get("delivered_amount", tx.get("Amount"))
    if done and not (isinstance(delivered, str) and delivered.isdigit()):
        return None
    return {"wallet": tx.get("Account"), "amount": int(delivered) if done else 0, "memos": tx.get("Memos")}


def copy_entry(entry: dict, project_account: str, chain_id: str) -> ChainCopy | None:
    """La copia entera de una transacción de account_tx, o None si no es nuestra.

    No mira si el voto cuenta ni si la nota se entiende: eso lo dice `parse_entry`."""
    tx = entry.get("tx_json") or entry.get("tx") or {}
    tx_hash = entry.get("hash") or tx.get("hash")
    if not entry.get("validated", True) or not tx_hash:
        return None
    if project_account not in (tx.get("Destination"), tx.get("Account")):
        return None
    note = own_note(tx.get("Memos"))
    if note is None:
        return None
    return ChainCopy(
        chain=chain_id,
        tx_hash=tx_hash,
        block=int(entry.get("ledger_index") or tx.get("ledger_index", 0)),
        close_time=_close_time(entry, tx),
        note=note,
        entry=entry,
        index=int((entry.get("meta") or {}).get("TransactionIndex", 0)),
    )


class XrplAdapter:
    unit = "drops"

    def __init__(self, chain_id: str, url: str, project_account: str) -> None:
        from xrpl.clients import JsonRpcClient

        self.chain_id = chain_id
        self.project_account = project_account
        self.client = JsonRpcClient(url)
        # Las entradas al sorteo (docs/SORTEO.md). Apagado: no se leen, y nada cambia.
        self.read_draws = False
        self._draw_entries: list[ChainDrawEntry] = []

    def take_draw_entries(self) -> list[ChainDrawEntry]:
        """Las entradas al sorteo que trajo la última lectura. Se entregan una sola vez."""
        found, self._draw_entries = self._draw_entries, []
        return found

    def fetch_since(self, cursor: int | None) -> tuple[list[ChainVote], list[ChainCopy], int | None]:
        from xrpl.models.requests import AccountTx

        # Se empieza en el último ledger ya leído y lo suyo se salta. Pedir desde el
        # siguiente es un error mientras no cierre, y al leer cada segundo eso pasa
        # más veces que no (un ledger cierra cada 3 o 4 segundos).
        start = cursor or 0
        marker = None
        newest = cursor
        votes: list[ChainVote] = []
        entries: list[ChainDrawEntry] = []
        copies: list[ChainCopy] = []
        while True:
            response = self.client.request(
                AccountTx(
                    account=self.project_account,
                    ledger_index_min=start if start > 0 else -1,
                    ledger_index_max=-1,
                    forward=True,
                    limit=200,
                    marker=marker,
                )
            )
            if not response.is_successful():
                falla = NodeBehind if response.result.get("error") in NOT_THERE_YET else RuntimeError
                raise falla(f"account_tx falló: {response.result}")
            result = response.result
            for entry in result.get("transactions", []):
                vote = parse_entry(entry, self.project_account, self.chain_id)
                if vote is not None and (cursor is None or vote.block > cursor):
                    votes.append(vote)
                if self.read_draws and vote is None:
                    entered = parse_draw_entry(entry, self.project_account, self.chain_id)
                    if entered is not None and (cursor is None or entered.block > cursor):
                        entries.append(entered)
                copy = copy_entry(entry, self.project_account, self.chain_id)
                if copy is not None and (cursor is None or copy.block > cursor):
                    copies.append(copy)
            newest = result.get("ledger_index_max", newest)
            marker = result.get("marker")
            if not marker:
                break
        # Solo si la lectura llegó completa: una que falla a medias se repite entera.
        self._draw_entries = entries
        return votes, copies, int(newest) if newest else None

    def latest_block(self) -> int | None:
        """El último ledger validado que conoce el nodo. None si no responde bien."""
        from xrpl.models.requests import Ledger

        response = self.client.request(Ledger(ledger_index="validated"))
        if not response.is_successful():
            return None
        result = response.result
        index = result.get("ledger_index") or (result.get("ledger") or {}).get("ledger_index")
        return int(index) if index else None
