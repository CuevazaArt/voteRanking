"""Los votos que firma una wallet que no es Xaman.

Decidido por el fundador el 30 de diciembre de 2026: una base propia, y detrás de ella
cada wallet. Con Xaman, el servidor crea la solicitud y Xaman manda el pago
(xaman.py, que no cambia). Las demás wallets solo saben firmar lo que la página les
pasa. Por eso aquí el servidor hace las dos puntas:

1. `ask` entrega el pago del voto **entero**: cuenta, destino, monto, notas, número de
   secuencia, comisión y hasta qué ledger puede entrar. La wallet no completa nada.
2. `send` recibe ese pago firmado, comprueba que es **exactamente** el que entregó y lo
   manda a XRPL. La página nunca lo manda por su cuenta.

Nada se guarda en la base. El pago entregado va con un sello (HMAC de sus bytes), y al
volver firmado se le quita la firma y se compara: un solo cambio y el sello no coincide.
La única excepción es el plazo de las wallets que ponen el suyo (OWN_DEADLINE): a esas se
les entrega el pago sin plazo, y el sello dice hasta qué ledger se acepta el que pongan.

Por qué no se puede pagar dos veces: la secuencia va fija en lo que se entrega, y la red
acepta cada secuencia de una cuenta una sola vez. Dos firmas del mismo pago nunca entran
las dos, aunque el servidor se reinicie en medio. Además, mientras un voto de esa cuenta
en ese tema va en camino, no se entrega otro: se dice cuál es (`before`).

Solo en Testnet: el nodo es de prueba (config.py), y el último ledger que lleva cada pago ya
pasó en Mainnet, así que ahí nunca puede entrar (MAINNET_IS_PAST).

APAGADO sin VR_WALLETS_ABIERTAS ni VR_OTRAS_WALLETS. La primera dice qué wallets puede usar
cualquiera; la segunda, qué cuentas prueban las demás antes de abrirlas (Doors).
Ver docs/OTHER_WALLETS.md.
"""

from __future__ import annotations

import hashlib
import hmac
import logging
import secrets
import threading
import time
from dataclasses import dataclass
from typing import Any, Callable

from . import auth
from .forum import Forum, ForumError
from .memo import is_slug
from .profiles import Social
from .xaman import FREE_DROPS, LEDGERS_TO_ENTER, MAX_DROPS, WalletRequests

log = logging.getLogger(__name__)

# Las wallets que el sitio sabe usar además de Xaman, con el nombre que les da la página
# (frontend/lib/wallets/otras/index.ts).
WALLETS = ("joey", "xyra", "ghostsig", "crossmark", "otsu", "metamask")

# La comisión que se entrega: lo normal son 10 drops. Con la red cargada se ofrece lo que
# pide, hasta un tope; si pide más, el pago espera en la fila de la red.
MIN_FEE_DROPS = 12
MAX_FEE_DROPS = 1_000
# Cuánto se recuerda la comisión de la red, en segundos.
FEE_KEPT = 30
# Cuánto se recuerda un voto mandado, en segundos: más de lo que puede tardar en entrar.
SENT_KEPT = 15 * 60
# Un pago de Testnet no puede decir de qué red es: XRPL prohíbe NetworkID en las redes con
# número hasta 1024, y Testnet es la 1. Lo que lo ata a ella es su último ledger. Mainnet va
# mucho más adelante, así que ahí ese pago ya venció. Mainnet pasó de este ledger hace tiempo
# (es el del ejemplo de `server_info` en la documentación de XRPL). Si Testnet llegara a
# acercarse, no se entrega ningún pago más.
MAINNET_IS_PAST = 82_521_701
# Las que ponen su propio último ledger. Crossmark cambió el nuestro por el suyo y lo avisó como un riesgo, con
# una casilla que marcar (2 de enero de 2027). A estas se les entrega el pago sin ese dato.
OWN_DEADLINE = ("crossmark",)
# Hasta cuántos ledgers después de pedir el pago puede llegar el plazo que pongan: los mismos de siempre
# para firmar, y otros tantos para entrar. Unos 10 minutos: menos de lo que se recuerda un voto mandado.
LEDGERS_FOR_ITS_OWN = 2 * LEDGERS_TO_ENTER
# Lo que una wallet puede agregar sin cambiar nada del pago: ninguna bandera, o la de
# siempre, que hoy no hace nada (auth.py).
_HARMLESS_FLAGS = (0, auth.FULLY_CANONICAL)
_SIGNATURE = ("TxnSignature", "SigningPubKey")
# "TXN" y un cero: lo que XRPL pone delante de una transacción para sacar su identificador.
_TX_PREFIX = bytes.fromhex("54584E00")


class Doors:
    """Qué wallets están abiertas, y para quién. Cada una se abre y se cierra sola.

    `everyone` (VR_WALLETS_ABIERTAS): los nombres de las que ya puede usar cualquiera. Con `:paused`
    detrás de un nombre, el sitio la enseña en mantenimiento y nadie la puede elegir.
    `trial` (VR_OTRAS_WALLETS): las cuentas que prueban todas las demás antes de abrirlas; "1", cualquiera
    que entre al sitio por la puerta de la prueba. A nadie más se le nombran."""

    def __init__(self, everyone: str = "", trial: str = "") -> None:
        asked: dict[str, str] = {}
        for entry in filter(None, (part.strip().lower() for part in everyone.split(","))):
            name, _, state = (piece.strip() for piece in entry.partition(":"))
            asked[name] = state
            if name not in WALLETS or state not in ("", "paused"):
                # Lo que no se entiende no abre nada.
                log.warning("VR_WALLETS_ABIERTAS dice algo que el sitio no conoce: %s", entry)
        self.open = [name for name in WALLETS if asked.get(name) == ""]
        self.paused = [name for name in WALLETS if asked.get(name) == "paused"]
        self.trial = Social(trial)
        self.enabled = bool(self.open) or self.trial.enabled

    def wants(self, address: str | None, wallet: str) -> bool:
        return wallet in self.open or (wallet in WALLETS and self.trial.wants(address))


class XrplNode:
    """Lo que se le pregunta a un nodo de XRPL para armar un pago, y cómo se le manda."""

    def __init__(self, url: str, client: Any | None = None) -> None:
        if client is None:
            from xrpl.clients import JsonRpcClient

            from .config import ensure_test_network

            client = JsonRpcClient(ensure_test_network(url))
        self._client = client
        self._fee: tuple[float, int] | None = None

    def account(self, address: str) -> dict | None:
        """La siguiente secuencia de la cuenta, su saldo en drops y el ledger que se está
        armando. None si la cuenta todavía no existe en esa red."""
        from xrpl.models.requests import AccountInfo

        result = self._client.request(AccountInfo(account=address, ledger_index="current")).result
        if result.get("error") == "actNotFound":
            return None
        data = result["account_data"]
        return {"sequence": int(data["Sequence"]), "balance": int(data["Balance"]), "ledger": int(result["ledger_current_index"])}

    def fee(self) -> int:
        from xrpl.models.requests import Fee

        kept = self._fee
        if kept is not None and kept[0] > time.monotonic():
            return kept[1]
        asked = int((self._client.request(Fee()).result.get("drops") or {}).get("open_ledger_fee") or 0)
        fee = min(max(MIN_FEE_DROPS, asked), MAX_FEE_DROPS)
        self._fee = (time.monotonic() + FEE_KEPT, fee)
        return fee

    def submit(self, blob: str) -> dict:
        from xrpl.models.requests import SubmitOnly

        return self._client.request(SubmitOnly(tx_blob=blob)).result

    def knows(self, tx_hash: str) -> bool:
        """¿La red ya tiene ese pago, validado o en camino?"""
        from xrpl.models.requests import Tx

        return self._client.request(Tx(transaction=tx_hash)).is_successful()


@dataclass
class Sent:
    """Un voto que ya se mandó a la red."""

    txid: str
    blob: str
    topic: str
    candidate: str
    move: bool
    amount: int
    last_ledger: int
    until: float
    # Lo que contestó la red; None si no contestó.
    result: str | None = None

    def out(self) -> dict:
        return {"txid": self.txid, "hex": self.blob, "dispatched_result": self.result}


def tx_id(blob: str) -> str:
    """El identificador de una transacción firmada."""
    return hashlib.sha512(_TX_PREFIX + bytes.fromhex(blob)).digest()[:32].hex().upper()


class SignedVotes:
    """Entrega el pago de un voto a una wallet que firma en la página, y lo manda firmado."""

    def __init__(self, forum: Forum, requests: WalletRequests, node: XrplNode | Any | None, *, doors: Doors, secret: str = "",
                 verdict: Callable[[str, str], dict | None] | None = None,
                 read_up_to: Callable[[str], int | None] | None = None) -> None:
        self.forum = forum
        # El pago se arma donde siempre: con las mismas notas, el mismo arte y el mismo QR.
        self.requests = requests
        self.node = node
        self.doors = doors
        self._verdict = verdict
        self._read_up_to = read_up_to
        # Sin secreto, un sello que dura lo que el servidor encendido: después de un reinicio
        # el pago a medio firmar se pide otra vez, y no se pagó nada.
        self._key = hashlib.sha256(b"voteranking-signed-votes:" + (secret.encode() or secrets.token_bytes(32))).digest()
        # La página le pide a la wallet que firme en Testnet: en otra red de prueba no se ofrece.
        self.enabled = bool(doors.enabled and node is not None and forum.project_account and requests.network == "TESTNET")
        self._sent: dict[tuple[str, str], Sent] = {}
        self._sending = [threading.Lock() for _ in range(32)]

    @property
    def offered(self) -> dict | None:
        """Lo que la web necesita saber antes de que nadie entre: cuáles están abiertas, cuáles en
        mantenimiento, y si hay una prueba (la web no la anuncia). None, apagado."""
        if not self.enabled:
            return None
        return {"open": self.doors.open, "paused": self.doors.paused, "trial": self.doors.trial.enabled}

    def check(self, address: str | None, wallet: str) -> None:
        """¿Está abierta esa wallet para esta cuenta? Se pregunta antes de pedirle nada."""
        if not self.enabled:
            raise ForumError(404, "wallets_off", "Only Xaman can connect here for now")
        if not self.doors.wants(address, wallet):
            raise ForumError(403, "wallets_off", "That wallet isn't open here yet")

    def welcome(self, address: str, wallet: str) -> None:
        """Antes de pedirle la primera firma: que esté abierto para ella y que su cuenta ya
        exista en la red de prueba. Sin XRP de prueba la wallet no puede ni armar la firma,
        y solo diría que algo falló."""
        self.check(address, wallet)
        try:
            found = self.node.account(address)
        except Exception:
            return  # al entrar se vuelve a mirar (forum.py)
        if found is None:
            raise ForumError(409, "no_test_xrp", "This wallet has no test XRP yet. Nothing was signed.")

    # ---- Entregar el pago ----

    def ask(self, member: dict | None, *, wallet: str, topic: str, candidate: str, move: bool = False, amount: int = FREE_DROPS, now=None) -> dict:
        address = self._voter(member, wallet)
        if not FREE_DROPS <= amount <= MAX_DROPS:
            raise ForumError(422, "bad_amount", "That amount isn't valid")
        if not (is_slug(topic) and is_slug(candidate)) or self.requests._names(topic, candidate, None) is None:
            raise ForumError(404, "not_found", "That topic or candidate doesn't exist")
        if amount > FREE_DROPS:
            self.forum.payment_permit(member, address)  # 18 años para pagar
        before = self._on_its_way(address, topic)
        if before is not None:
            return {"before": {**before.out(), "topic": before.topic, "candidate": before.candidate, "move": before.move,
                               "amount": before.amount}}
        tx, form = self.requests._vote_payment_and_qr(topic, candidate, amount, move, address=address, now=now)
        try:
            account = self.node.account(address)
            fee = self.node.fee()
        except Exception:
            log.warning("El nodo de XRPL no dijo cómo va una cuenta", exc_info=True)
            raise ForumError(503, "chain_unavailable", "XRPL isn't answering right now. Nothing was sent. Try again in a moment.") from None
        if account is None:
            raise ForumError(409, "no_test_xrp", "This wallet has no test XRP yet. Nothing was sent.")
        # El plazo relativo de Xaman ("100") no lo entiende nadie más: va el ledger de verdad.
        its_own = wallet in OWN_DEADLINE
        last = account["ledger"] + (LEDGERS_FOR_ITS_OWN if its_own else LEDGERS_TO_ENTER)
        if last >= MAINNET_IS_PAST:
            log.error("El ledger %s de la red de prueba ya podría valer en Mainnet: no se entrega ningún pago", last)
            raise ForumError(503, "chain_unavailable", "XRPL isn't answering right now. Nothing was sent. Try again in a moment.")
        tx = {**tx, "Account": address, "Fee": str(fee), "Sequence": account["sequence"], "LastLedgerSequence": last}
        if its_own:
            del tx["LastLedgerSequence"]
        return {"tx": tx, "seal": self._seal(tx, last if its_own else None), "network": self.requests.network, **({"vote_qr": form} if form else {})}

    def _voter(self, member: dict | None, wallet: str) -> str:
        member = self.forum._require(member)
        if member.get("method") == "practice":
            raise ForumError(403, "signature_required", "Practice accounts can't sign anything")
        self.check(member["address"], wallet)
        return member["address"]

    def _seal(self, tx: dict, up_to: int | None = None) -> str:
        """El sello de lo entregado. Con `up_to`, el pago va sin plazo y el sello dice, a la vista y
        firmado, hasta qué ledger se acepta el que ponga la wallet. Uno no sirve donde va el otro."""
        from xrpl.core.binarycodec import encode

        given = bytes.fromhex(encode(tx))
        if up_to is None:
            return hmac.new(self._key, given, hashlib.sha256).hexdigest()
        return f"{up_to}.{hmac.new(self._key, b'up-to:%d:' % up_to + given, hashlib.sha256).hexdigest()}"

    def _on_its_way(self, address: str, topic: str) -> Sent | None:
        """El voto de esta cuenta en ese tema que ya se mandó y todavía no se sabe en qué
        terminó. Deja de esperarse cuando el lector lo leyó, cuando ya leyó más allá de su
        último ledger, o cuando pasó más de lo que puede tardar."""
        sent = self._sent.get((address, topic))
        if sent is None:
            return None
        done = sent.until < time.monotonic()
        if not done and self._verdict is not None:
            done = self._verdict(sent.txid, self.forum.chain) is not None
        if not done and self._read_up_to is not None:
            done = (self._read_up_to(self.forum.chain) or 0) >= sent.last_ledger
        if done:
            self._sent.pop((address, topic), None)
            return None
        return sent

    # ---- Recibirlo firmado ----

    def send(self, member: dict | None, *, wallet: str, seal: str, signed_blob: str) -> dict:
        address = self._voter(member, wallet)
        tx, blob = self._read(address, seal, signed_blob, its_own=wallet in OWN_DEADLINE)
        txid = tx_id(blob)
        vote = self._vote_of(tx)
        with self._sending[hash(address) % len(self._sending)]:
            for known in list(self._sent.values()):
                if known.txid == txid:
                    return known.out()  # la página lo mandó dos veces: ya se mandó
            sent = Sent(txid, blob, *vote, amount=int(tx["Amount"]), last_ledger=int(tx["LastLedgerSequence"]),
                        until=time.monotonic() + SENT_KEPT)
            # Se apunta antes de mandarlo: si la red no contesta, quizá sí lo recibió.
            for key in [k for k, old in list(self._sent.items()) if old.until < time.monotonic()]:
                self._sent.pop(key, None)
            before = self._sent.get((address, sent.topic))
            self._sent[(address, sent.topic)] = sent
            try:
                sent.result = self._submit(blob, txid)
            except ForumError:
                # La red no lo tomó: el anterior, si lo hay, sigue siendo el que va en camino.
                if before is not None:
                    self._sent[(address, sent.topic)] = before
                else:
                    self._sent.pop((address, sent.topic), None)
                raise
        return sent.out()

    def _read(self, address: str, seal: str, signed_blob: str, *, its_own: bool = False) -> tuple[dict, str]:
        """El pago firmado, solo si es exactamente el que se entregó y lo firmó esta wallet. Con `its_own`,
        además tiene que traer el plazo de la wallet, y no más lejos de lo que dice el sello: sin plazo,
        esa firma no vencería nunca y nada la ataría a la Testnet (MAINNET_IS_PAST)."""
        from xrpl.core.binarycodec import decode, encode

        changed = ForumError(422, "vote_changed", "What your wallet signed isn't the vote we asked for, so we didn't send it. Nothing was paid.")
        blob = signed_blob.strip().upper()
        try:
            tx = decode(blob)
            same = encode(tx) == blob
        except Exception:  # el códec lanza varios tipos distintos
            raise changed from None
        plain = {field: value for field, value in tx.items() if field not in _SIGNATURE}
        if plain.get("Flags") in _HARMLESS_FLAGS:
            plain.pop("Flags")
        fields, last, up_to, in_time = ", ".join(sorted(plain)), plain.get("LastLedgerSequence"), None, True
        if its_own:
            said = seal.partition(".")[0]
            up_to = int(said) if said.isascii() and said.isdigit() else 0
            plain.pop("LastLedgerSequence", None)
            in_time = isinstance(last, int) and 0 < last <= up_to
        if not same or not in_time or not hmac.compare_digest(self._seal(plain, up_to).encode(), seal.encode()):
            # Qué cambió no se puede saber: lo entregado no se guarda. Los nombres de los campos ayudan a verlo.
            log.warning("Un voto volvió distinto de su wallet. Campos: %s. Último ledger: %s%s", fields, last,
                        f", y se acepta hasta el {up_to}" if its_own else "")
            raise changed
        if plain["Account"] != address:
            raise ForumError(409, "wrong_wallet", "You're signed in with another wallet. Sign out and connect this one.")
        try:
            auth.check_signature(tx)
        except auth.AuthError:
            raise ForumError(422, "bad_vote_signature", "That signature doesn't belong to your wallet, so we didn't send the vote. Nothing was paid.") from None
        return tx, blob

    @staticmethod
    def _vote_of(tx: dict) -> tuple[str, str, bool]:
        """De qué voto es: lo dice la nota que este mismo servidor escribió."""
        from .memo import parse_memos

        note = parse_memos(tx.get("Memos"))
        assert note is not None  # el sello ya dijo que el pago es nuestro
        return note.topic, note.candidate, note.move

    def _submit(self, blob: str, txid: str) -> str | None:
        """Lo manda a la red y dice qué contestó. Lanza ForumError solo cuando es seguro que
        no entró ni puede entrar; con cualquier duda se da por mandado, y el lector dirá."""
        try:
            said = self.node.submit(blob)
        except Exception:
            log.warning("El nodo de XRPL no contestó al mandarle un voto", exc_info=True)
            return None
        code = said.get("engine_result")
        if not isinstance(code, str):
            log.warning("El nodo de XRPL no tomó un voto: %s", said.get("error"))
            return None
        if code.startswith(("tes", "tec")) or code == "terQUEUED" or any(said.get(k) is True for k in ("applied", "broadcast", "queued", "kept")):
            return code
        if code in ("tefALREADY", "tefPAST_SEQ"):
            # O es este mismo pago, que ya llegó, o la cuenta hizo otro mientras tanto.
            try:
                if self.node.knows(txid):
                    return code
            except Exception:
                return code
            raise ForumError(409, "vote_stale", "Your wallet made another payment in the meantime, so this vote can't go in. Nothing was paid. Try again.")
        log.warning("La red no aceptó un voto: %s", code)
        if code == "tefMAX_LEDGER":
            raise ForumError(409, "vote_expired", "The time to sign ran out. Nothing was paid. Try again.")
        if code in ("terNO_ACCOUNT", "terINSUF_FEE_B"):
            raise ForumError(409, "no_test_xrp", "This wallet doesn't have enough test XRP. Nothing was paid.")
        raise ForumError(503, "chain_unavailable", "XRPL didn't take the vote. Nothing was paid. Try again in a moment.")
