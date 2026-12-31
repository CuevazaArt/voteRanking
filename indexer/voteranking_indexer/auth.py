"""Entrar con la firma directa de la wallet, sin contraseñas ni pagos.

Desde el 21 de diciembre de 2026, con Xaman se entra con una sola firma y su
comprobante (receipts.py). Este camino, que comprueba la firma de la wallet
aquí mismo, sigue en pie para las wallets que firman directo y mientras el
comprobante no esté configurado.

Decidido por el fundador el 14 de diciembre de 2026: el servidor da un reto
de un solo uso, la wallet lo firma y este servidor revisa la firma. No se
guarda ningún secreto de Xaman y sirve para otras wallets de XRPL después.

Qué firma la wallet. Una transacción `AccountSet` **sin ningún cambio**, con
el reto en su memo, que la wallet firma pero **no envía** a la cadena (en
Xaman: `submit: false`). Así:

- Firmar no cuesta nada y no toca la cadena.
- Aunque alguien copiara esa firma y la enviara, no cambia nada de la
  cuenta: este servidor solo acepta un `AccountSet` sin campos que cambien
  algo. A lo sumo cobraría la comisión mínima de red en Testnet.
- El reto vence en 10 minutos y sirve una sola vez.

Lo que se comprueba:
1. La firma es válida para el texto firmado.
2. La llave que firmó es la llave maestra de esa wallet (la dirección sale
   de la llave). Las wallets con llave regular o multifirma no se aceptan
   todavía: haría falta leer la cuenta en la cadena.
3. El memo trae exactamente el reto emitido para esa wallet, sin vencer.

Falta verificar con Xaman de verdad que firme sin enviar y devuelva la
transacción firmada (`hex`): docs/FORO_Y_CICLO.md, sección 7. Con Xaman, el
camino de todos los días es el de una firma y su comprobante (receipts.py).
"""

from __future__ import annotations

import hashlib
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

CHALLENGE_MEMO_TYPE = "voteRanking/sign-in/v2"
# Los sitios que pueden nombrarse en lo que firma la wallet (VR_SITE_DOMAIN).
# El reto nombra el sitio donde está la persona, y su firma solo abre sesión en
# ese: ni en otro de la lista ni en uno de fuera. El primero es el principal:
# el que se nombra si la web no dice dónde está o dice uno que no está aquí.
# Mientras el sitio se muda a voteranking.app (docs/DOMINIO.md) hay dos.
SITE_DOMAINS = ("voteranking.app", "voteranking.vercel.app")
# El número de cada red de prueba, por si la wallet lo pone en la transacción.
NETWORK_IDS = {"xrpl-testnet": 1, "xrpl-devnet": 2}
CHALLENGE_TTL = timedelta(minutes=10)
SESSION_TTL = timedelta(days=30)
# La sesión de quien modera o administra dura menos: una cookie robada da
# poderes de equipo por 12 horas, no por un mes (revisión de ataques, hallazgo
# A4, 19 de diciembre de 2026). PROVISIONAL.
TEAM_SESSION_TTL = timedelta(hours=12)

# Campos que puede llevar el AccountSet del reto. Cualquier otro (SetFlag,
# ClearFlag, Domain, EmailHash, TransferRate, NFTokenMinter...) cambiaría la
# cuenta si alguien lo enviara, y se rechaza.
_ALLOWED_FIELDS = {
    "TransactionType", "Account", "Fee", "Sequence", "LastLedgerSequence", "SigningPubKey",
    "TxnSignature", "Memos", "Flags", "NetworkID", "SourceTag", "TicketSequence",
}
FULLY_CANONICAL = 0x80000000  # bandera vieja e inofensiva que algunas wallets ponen
# Comisión máxima que se acepta en el reto, en drops. El reto no se envía,
# pero si el blob firmado se filtrara y alguien lo enviara, cobraría esta
# comisión a la wallet. La normal es de 10 a 12 drops; el tope deja margen
# para cuando la red sube la comisión y aun así cuesta menos de 0.01 XRP.
MAX_CHALLENGE_FEE_DROPS = 10_000


class AuthError(Exception):
    """El intento de entrar no vale. El mensaje es para la persona."""


@dataclass(frozen=True)
class Challenge:
    nonce: str
    message: str
    expires_at: datetime


def new_challenge(address: str, now: datetime | None = None, *, site: str = SITE_DOMAINS[0],
                  chain: str = "xrpl-testnet") -> Challenge:
    """Un reto nuevo para esa wallet. El texto es legible en la wallet, en inglés
    (el idioma base), y nombra el sitio y la red para los que vale."""
    now = (now or datetime.now(timezone.utc)).replace(microsecond=0)
    nonce = secrets.token_hex(16)
    expires = now + CHALLENGE_TTL
    message = "\n".join([
        "Sign in to voteRanking.",
        "Signing is free and nothing is sent to the ledger.",
        f"Site: {site}",
        f"Network: {chain}",
        f"Wallet: {address}",
        f"Challenge: {nonce}",
        f"Expires: {expires.isoformat().replace('+00:00', 'Z')}",
    ])
    return Challenge(nonce, message, expires)


def site_for(host: str | None, sites: tuple[str, ...]) -> str:
    """El sitio de la lista donde está la persona; si no está en ella, el principal."""
    host = (host or "").strip().lower()
    return host if host in sites else sites[0]


def challenge_is_for(message: str, site: str, chain: str) -> bool:
    """¿Lo firmado nombra este sitio y esta red?"""
    lines = message.split("\n")
    return f"Site: {site}" in lines and f"Network: {chain}" in lines


def challenge_memo(message: str, memo_type: str = CHALLENGE_MEMO_TYPE) -> dict:
    """El memo que la wallet debe firmar, en el formato de XRPL (hexadecimal)."""
    return {"Memo": {
        "MemoType": memo_type.encode().hex().upper(),
        "MemoData": message.encode().hex().upper(),
    }}


def _memo_text(tx: dict, memo_type: str) -> str | None:
    for wrapper in tx.get("Memos") or []:
        memo = wrapper.get("Memo", wrapper)
        try:
            if bytes.fromhex(memo.get("MemoType", "")).decode() != memo_type:
                continue
            return bytes.fromhex(memo.get("MemoData", "")).decode()
        except (ValueError, UnicodeDecodeError):
            continue
    return None


def check_signature(tx: dict) -> None:
    """La firma vale para esa transacción y la hizo la llave maestra de su cuenta.
    Lanza AuthError si no. La usan el reto de entrar y el voto que firma otra wallet
    (signed_votes.py)."""
    from xrpl.core.binarycodec import encode_for_signing
    from xrpl.core.keypairs import derive_classic_address, is_valid_message

    unsigned = {field: value for field, value in tx.items() if field != "TxnSignature"}
    signature, public_key = tx.get("TxnSignature"), tx.get("SigningPubKey") or ""
    if not signature or not public_key:
        raise AuthError("The signature is missing (was it signed with multisign?)")
    try:
        valid = is_valid_message(bytes.fromhex(encode_for_signing(unsigned)), bytes.fromhex(signature), public_key)
    except Exception:
        valid = False
    if not valid:
        raise AuthError("The signature isn't valid")
    if derive_classic_address(public_key) != tx.get("Account"):
        raise AuthError("For now you can only sign in with the wallet's master key")


def read_signed_challenge(signed_blob: str, chain: str = "xrpl-testnet",
                          memo_type: str = CHALLENGE_MEMO_TYPE) -> tuple[str, str]:
    """Revisa la transacción firmada. Devuelve (wallet, texto del memo).

    Lanza AuthError si la firma no vale o la transacción podría cambiar algo.
    """
    from xrpl.core.binarycodec import decode

    try:
        tx = decode(signed_blob.strip())
    except Exception as exc:  # el códec lanza varios tipos distintos
        raise AuthError("The wallet's signature couldn't be read") from exc
    if tx.get("TransactionType") != "AccountSet":
        raise AuthError("The wallet signed something else, not the sign-in challenge")
    extra = set(tx) - _ALLOWED_FIELDS
    if extra:
        raise AuthError("The signature carries account changes; for safety it isn't accepted")
    if "NetworkID" in tx and tx["NetworkID"] != NETWORK_IDS.get(chain):
        raise AuthError("The signature is for another network")
    if int(tx.get("Flags", 0)) & ~FULLY_CANONICAL:
        raise AuthError("The signature carries account changes; for safety it isn't accepted")
    try:
        fee = int(tx.get("Fee", "0"))
    except (TypeError, ValueError):
        fee = -1
    if fee < 0 or fee > MAX_CHALLENGE_FEE_DROPS:
        raise AuthError("The signature carries an unusual fee; for safety it isn't accepted")
    check_signature(tx)
    text = _memo_text(tx, memo_type)
    if text is None:
        raise AuthError("The signature doesn't carry the sign-in challenge")
    return tx["Account"], text


def new_nonce() -> str:
    """El número de un solo uso con el que se pide un comprobante (receipts.py)."""
    return secrets.token_hex(16)


def new_token() -> tuple[str, str]:
    """Token de sesión y su huella. Solo la huella se guarda en la base."""
    token = secrets.token_urlsafe(32)
    return token, token_hash(token)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()
