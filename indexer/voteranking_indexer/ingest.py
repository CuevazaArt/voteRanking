"""Lee los pagos que llegan a la cuenta del proyecto y los guarda como votos."""

from __future__ import annotations

import logging
import time
from datetime import datetime

from xrpl.clients import JsonRpcClient
from xrpl.models.requests import AccountTx

from .config import Settings
from .memo import parse_memos
from .store import Store

log = logging.getLogger(__name__)
RIPPLE_EPOCH = 946684800  # 2000-01-01 en segundos Unix


def _close_time(entry: dict, tx: dict) -> int:
    iso = entry.get("close_time_iso")
    if iso:
        return int(datetime.fromisoformat(iso.replace("Z", "+00:00")).timestamp())
    return int(tx.get("date", 0)) + RIPPLE_EPOCH


def handle_entry(entry: dict, store: Store, project_account: str) -> bool | None:
    """Procesa una transacción de account_tx. Devuelve None si no es un voto."""
    # La API v2 usa "tx_json"; la v1, "tx".
    tx = entry.get("tx_json") or entry.get("tx") or {}
    meta = entry.get("meta") or {}
    if not entry.get("validated", True):
        return None
    if tx.get("TransactionType") != "Payment":
        return None
    if tx.get("Destination") != project_account:
        return None
    if meta.get("TransactionResult") != "tesSUCCESS":
        return None
    delivered = meta.get("delivered_amount", tx.get("Amount"))
    if not isinstance(delivered, str):  # solo XRP (drops); se ignoran tokens
        return None
    memo = parse_memos(tx.get("Memos"))
    if memo is None:
        return None
    return store.record_vote(
        tx_hash=entry.get("hash") or tx.get("hash", ""),
        ledger_index=int(entry.get("ledger_index") or tx.get("ledger_index", 0)),
        close_time=_close_time(entry, tx),
        wallet=tx["Account"],
        memo=memo,
        drops=int(delivered),
    )


def sync_once(client: JsonRpcClient, store: Store, settings: Settings) -> int:
    """Lee las transacciones nuevas desde el último ledger procesado."""
    start = (store.last_ledger() or 0) + 1
    marker = None
    newest = None
    count = 0
    while True:
        response = client.request(
            AccountTx(
                account=settings.project_account,
                ledger_index_min=start if start > 1 else -1,
                ledger_index_max=-1,
                forward=True,
                limit=200,
                marker=marker,
            )
        )
        if not response.is_successful():
            raise RuntimeError(f"account_tx falló: {response.result}")
        result = response.result
        for entry in result.get("transactions", []):
            if handle_entry(entry, store, settings.project_account) is not None:
                count += 1
        newest = result.get("ledger_index_max", newest)
        marker = result.get("marker")
        if not marker:
            break
    if newest:
        store.set_last_ledger(int(newest))
    return count


def run_forever(settings: Settings) -> None:
    if not settings.project_account:
        raise SystemExit("Falta VR_PROJECT_ACCOUNT (ver .env.example)")
    client = JsonRpcClient(settings.xrpl_url)
    store = Store(settings.db_path, settings.cost_unit_drops)
    log.info("Leyendo votos de %s en %s", settings.project_account, settings.xrpl_url)
    while True:
        try:
            n = sync_once(client, store, settings)
            if n:
                log.info("%d votos nuevos", n)
        except Exception:  # se reintenta en la siguiente vuelta
            log.exception("Error leyendo la cadena")
        time.sleep(settings.poll_seconds)
