"""La wallet de actas: firma el acta de cada cierre de temporada (docs/SORTEO.md).

Es lo único que este servidor firma por sí mismo. Todo lo demás lo firma cada
fan en su Xaman. Por eso va aparte y con candados:

- Es una wallet distinta de la cuenta del proyecto, la que recibe los votos. Solo
  firma actas y guarda apenas lo que cuestan.
- Su semilla llega por la variable `VR_ACTAS_SEMILLA`. Antes va a Bitwarden. Nunca
  se escribe en el repositorio, en una bitácora ni en un mensaje de error.
- Sin semilla no existe: las actas se guardan en la base sin firmar y nada se
  escribe en la red.
- Solo funciona en las redes de prueba (`ensure_test_network`).
- Nunca mueve dinero: lo único que sabe armar es una transacción `AccountSet` que
  no cambia nada de la cuenta y solo lleva una nota. Cuesta la comisión de la red,
  y no paga más que `MAX_FEE_DROPS` por acta.
- Si se da `VR_ACTAS_CUENTA`, la semilla tiene que ser la de esa dirección.

Elegido por el fundador el 27 de diciembre de 2026: al cierre de temporada van dos
transacciones sin pago, las dos firmadas con esta wallet. Una es el acta del sorteo,
con lo necesario y su imagen (la nota la arma draws.py). La otra es la huella del
resultado final, para la misión del testigo, que se construye aparte: usa esta misma
pieza con su propia nota (`prepare(tipo, texto)`).
"""

from __future__ import annotations

from datetime import datetime
import logging
from typing import Any, Sequence

from .arte import MEMOS_LIMIT, memos_size
from .memo import to_hex

log = logging.getLogger(__name__)

# La comisión de la red es de unos 10 drops. Con más de esto, el acta espera.
MAX_FEE_DROPS = 1000
RIPPLE_EPOCH = 946684800  # 2000-01-01 en segundos Unix


def memo(memo_type: str, text: str) -> dict:
    """Una nota como va en la transacción: su tipo y su texto, en hexadecimal."""
    return {"Memo": {"MemoType": to_hex(memo_type), "MemoData": text.encode("utf-8").hex().upper()}}


def record_transaction(account: str, memos: Sequence[tuple[str, str]]) -> dict:
    """La transacción de un acta, todavía sin firmar, sin número de secuencia ni comisión:
    no mueve nada y no cambia nada de la cuenta. Solo lleva sus notas.

    Está aparte de la firma para que se pueda leer y probar sin ninguna llave."""
    notes = [memo(kind, text) for kind, text in memos]
    if not notes:
        raise ValueError("Un acta sin nota no dice nada")
    if memos_size(notes) > MEMOS_LIMIT:
        raise ValueError("Las notas del acta no caben en una transacción")
    return {"TransactionType": "AccountSet", "Account": account, "Memos": notes}


def _closed_at(result: dict) -> int | None:
    """La hora de la cadena de una transacción validada, en segundos Unix. None si no la trae."""
    said = result.get("close_time_iso")
    if isinstance(said, str):
        try:
            return int(datetime.fromisoformat(said.replace("Z", "+00:00")).timestamp())
        except ValueError:
            pass
    date = (result.get("tx_json") or result).get("date")
    return date + RIPPLE_EPOCH if isinstance(date, int) else None


class RecordSigner:
    """Firma actas con la wallet de actas y las manda a la red."""

    def __init__(self, seed: str, url: str, *, expected: str = "", project_account: str = "", client: Any | None = None) -> None:
        from xrpl.constants import CryptoAlgorithm
        from xrpl.wallet import Wallet

        if client is None:
            from xrpl.clients import JsonRpcClient

            from .config import ensure_test_network

            client = JsonRpcClient(ensure_test_network(url))
        self.client = client
        # Las semillas que empiezan con sEd son de llaves ed25519; las demás, secp256k1.
        algorithm = CryptoAlgorithm.ED25519 if seed.startswith("sEd") else CryptoAlgorithm.SECP256K1
        try:
            self._wallet = Wallet.from_seed(seed, algorithm=algorithm)
        except Exception:
            # Sin el error original: podría traer la semilla escrita.
            raise ValueError("VR_ACTAS_SEMILLA no es una semilla de XRPL") from None
        self.address: str = self._wallet.classic_address
        if expected and expected != self.address:
            raise ValueError("VR_ACTAS_SEMILLA no es la semilla de la cuenta de VR_ACTAS_CUENTA")
        if project_account and project_account == self.address:
            raise ValueError("La wallet de actas tiene que ser otra que la cuenta del proyecto")

    def __repr__(self) -> str:  # nunca la semilla
        return f"RecordSigner({self.address})"

    def prepare(self, memo_type: str, memo_text: str) -> dict:
        """Arma y firma un acta, sin mandarla. Devuelve su identificador, el último ledger
        en que puede entrar, la transacción como se lee y la firma lista para mandarse."""
        from xrpl.models.transactions.transaction import Transaction
        from xrpl.transaction import autofill, sign

        filled = autofill(Transaction.from_xrpl(record_transaction(self.address, [(memo_type, memo_text)])), self.client)
        if int(filled.fee or 0) > MAX_FEE_DROPS:
            raise RuntimeError(f"La red pide {filled.fee} drops de comisión: el acta espera a que baje")
        signed = sign(filled, self._wallet)
        return {"tx_hash": signed.get_hash(), "last_ledger": signed.last_ledger_sequence,
                "tx_json": signed.to_xrpl(), "blob": signed.blob()}

    def submit(self, blob: str) -> dict:
        """Manda una firma ya hecha. Mandar dos veces la misma no escribe dos actas."""
        from xrpl.models.requests import SubmitOnly

        if not blob:
            raise ValueError("No hay nada firmado que mandar")
        result = self.client.request(SubmitOnly(tx_blob=blob)).result
        return {"result": result.get("engine_result"), "accepted": bool(result.get("accepted", True))}

    def status(self, tx_hash: str) -> dict:
        """Cómo va un acta en la red: si ya quedó validada, con qué resultado y en qué ledger."""
        from xrpl.models.requests import Tx

        response = self.client.request(Tx(transaction=tx_hash))
        if not response.is_successful():
            return {"validated": False, "result": None, "ledger": None}
        result = response.result
        meta = result.get("meta") or {}
        status = {"validated": result.get("validated") is True,
                  "result": meta.get("TransactionResult") if isinstance(meta, dict) else None,
                  "ledger": result.get("ledger_index")}
        if status["validated"]:
            # La respuesta de la red, sin quitarle nada: es la copia completa del acta
            # (tercera regla de uso del ledger). El acta no pasa por la cuenta del
            # proyecto, así que el lector no la copia solo: se guarda al confirmarla.
            status["entry"] = result
            status["index"] = meta.get("TransactionIndex", 0) if isinstance(meta, dict) else 0
            status["closed_at"] = _closed_at(result)
        return status
