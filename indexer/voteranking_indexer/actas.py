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
- No paga más que `MAX_FEE_DROPS` de comisión por acta.
- Si se da `VR_ACTAS_CUENTA`, la semilla tiene que ser la de esa dirección.

La forma del acta se elige con `VR_ACTAS_FORMA` y está por decidirla el fundador:

- `sin-pago` (de origen): una transacción `AccountSet` que no cambia nada de la
  cuenta y no mueve nada. Solo lleva la nota. Cuesta la comisión de la red.
- `pago`: un pago de 1 drop a la cuenta del proyecto, con la misma nota.

En las dos, la nota es la misma y la arma draws.py. Aquí solo se firma y se manda.
`prepare` admite más notas (`extra`): así otra parte del sitio puede escribir lo
suyo en la misma transacción, si se decide que vayan juntas.
"""

from __future__ import annotations

import logging
from typing import Any, Sequence

from .arte import MEMOS_LIMIT, memos_size
from .memo import to_hex

log = logging.getLogger(__name__)

FORMS = ("sin-pago", "pago")
# La comisión de la red es de unos 10 drops. Con más de esto, el acta espera.
MAX_FEE_DROPS = 1000
# Lo que se paga en la forma `pago`: el mínimo, como el voto gratis.
PAYMENT_DROPS = 1


def memo(memo_type: str, text: str) -> dict:
    """Una nota como va en la transacción: su tipo y su texto, en hexadecimal."""
    return {"Memo": {"MemoType": to_hex(memo_type), "MemoData": text.encode("utf-8").hex().upper()}}


def record_transaction(account: str, memos: Sequence[tuple[str, str]], *, form: str = "sin-pago",
                       project_account: str = "") -> dict:
    """La transacción de un acta, todavía sin firmar, sin número de secuencia ni comisión.

    Está aparte de la firma para que se pueda leer y probar sin ninguna llave."""
    if form not in FORMS:
        raise ValueError(f"La forma del acta debe ser una de {FORMS}")
    notes = [memo(kind, text) for kind, text in memos]
    if not notes:
        raise ValueError("Un acta sin nota no dice nada")
    if memos_size(notes) > MEMOS_LIMIT:
        raise ValueError("Las notas del acta no caben en una transacción")
    if form == "pago":
        if not project_account or project_account == account:
            raise ValueError("El pago de un acta va a la cuenta del proyecto, que es otra que la de actas")
        return {"TransactionType": "Payment", "Account": account, "Destination": project_account,
                "Amount": str(PAYMENT_DROPS), "Memos": notes}
    return {"TransactionType": "AccountSet", "Account": account, "Memos": notes}


class RecordSigner:
    """Firma actas con la wallet de actas y las manda a la red."""

    def __init__(self, seed: str, url: str, *, expected: str = "", form: str = "sin-pago", project_account: str = "",
                 client: Any | None = None) -> None:
        from xrpl.constants import CryptoAlgorithm
        from xrpl.wallet import Wallet

        if form not in FORMS:
            raise ValueError(f"VR_ACTAS_FORMA debe ser una de {FORMS}")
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
        if form == "pago" and not project_account:
            raise ValueError("Para la forma de pago hace falta la cuenta del proyecto")
        self.form = form
        self.project_account = project_account

    def __repr__(self) -> str:  # nunca la semilla
        return f"RecordSigner({self.address}, {self.form})"

    def prepare(self, memo_type: str, memo_text: str, extra: Sequence[tuple[str, str]] = ()) -> dict:
        """Arma y firma un acta, sin mandarla. Devuelve su identificador, el último ledger
        en que puede entrar, la transacción como se lee y la firma lista para mandarse."""
        from xrpl.models.transactions.transaction import Transaction
        from xrpl.transaction import autofill, sign

        raw = record_transaction(self.address, [(memo_type, memo_text), *extra], form=self.form,
                                 project_account=self.project_account)
        filled = autofill(Transaction.from_xrpl(raw), self.client)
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
        return {"validated": result.get("validated") is True,
                "result": meta.get("TransactionResult") if isinstance(meta, dict) else None,
                "ledger": result.get("ledger_index")}
