"""El comprobante de Xaman: los intentos de abuso, sin red ni base de datos.

Las llaves de estas pruebas se crean aquí. Falta verlo con un comprobante real
de Xaman (docs/CUENTA.md, "Lo que falta verificar").
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from xrpl.wallet import Wallet

from voteranking_indexer.receipts import (
    KEYS_RETRY_SECONDS, KEYS_TTL_SECONDS, XAMAN_ISSUER, ProofError, XamanReceipts,
)

NOW = datetime(2026, 12, 22, 12, 0, tzinfo=timezone.utc)
ASKED = NOW - timedelta(minutes=2)
APP = "6b0b1c1e-0000-4000-8000-0000000000aa"
NONCE = "a" * 32
WALLET = Wallet.create().classic_address
XAMAN = rsa.generate_private_key(public_exponent=65537, key_size=2048)
OTHER = rsa.generate_private_key(public_exponent=65537, key_size=2048)


def jwk(key, kid="xaman-1") -> dict:
    return {**jwt.algorithms.RSAAlgorithm.to_jwk(key.public_key(), as_dict=True), "kid": kid, "use": "sig", "alg": "RS256"}


def receipt(key=XAMAN, kid="xaman-1", drop=(), **changes) -> str:
    claims = {
        "iss": XAMAN_ISSUER, "client_id": APP, "aud": APP, "sub": WALLET, "state": NONCE, "scope": "XummPkce",
        "network_type": "TESTNET", "iat": int((NOW - timedelta(minutes=1)).timestamp()),
        "exp": int((NOW + timedelta(hours=24)).timestamp()), **changes,
    }
    for name in drop:
        del claims[name]
    return jwt.encode(claims, key, algorithm="RS256", headers={"kid": kid} if kid else {})


class Keys:
    def __init__(self, *keys) -> None:
        self.keys, self.calls, self.down = list(keys), 0, False

    def __call__(self) -> dict:
        self.calls += 1
        if self.down:
            raise OSError("sin red")
        return {"keys": self.keys}


@pytest.fixture
def receipts():
    return XamanReceipts(APP.upper(), "xrpl-testnet", Keys(jwk(XAMAN)))


def check(receipts, token, now=NOW, nonce=NONCE, asked=ASKED):
    return receipts.check(token, nonce=nonce, issued_after=asked, now=now)


def refused(receipts, token, **kwargs) -> str:
    with pytest.raises(ProofError) as exc:
        check(receipts, token, **kwargs)
    return exc.value.code


def test_a_good_receipt_says_who_signed(receipts):
    proven = check(receipts, receipt())
    assert proven.address == WALLET
    assert len(proven.proof_hash) == 64
    assert check(receipts, receipt()).proof_hash == proven.proof_hash  # el mismo comprobante, la misma huella


def test_only_xaman_can_issue_receipts(receipts):
    assert refused(receipts, receipt(key=OTHER)) == "bad_receipt"
    assert refused(receipts, receipt(iss="https://evil.example")) == "bad_receipt"
    # Cambiar la cuenta rompe la firma.
    head, body, sign = receipt().split(".")
    changed = receipt(sub=Wallet.create().classic_address).split(".")[1]
    assert refused(receipts, f"{head}.{changed}.{sign}") == "bad_receipt"
    assert refused(receipts, "no-es-un-comprobante") == "bad_receipt"


def test_weaker_signatures_are_refused(receipts):
    claims = jwt.decode(receipt(), options={"verify_signature": False})
    assert refused(receipts, jwt.encode(claims, None, algorithm="none")) == "bad_receipt"
    # La trampa clásica: firmar con HMAC como si fuera la llave pública.
    assert refused(receipts, jwt.encode(claims, "x" * 64, algorithm="HS256", headers={"kid": "xaman-1"})) == "bad_receipt"


def test_a_receipt_for_another_site_is_refused(receipts):
    assert refused(receipts, receipt(client_id="7c1b1c1e-0000-4000-8000-0000000000bb")) == "bad_receipt"


def test_old_and_future_receipts_are_refused(receipts):
    assert refused(receipts, receipt(exp=int((NOW - timedelta(seconds=1)).timestamp()))) == "old_receipt"
    assert refused(receipts, receipt(iat=int((NOW + timedelta(minutes=5)).timestamp()))) == "old_receipt"
    # Vigente (dura 24 h), pero de antes de pedir este reto: robado o de otra visita.
    stolen = receipt(iat=int((NOW - timedelta(hours=3)).timestamp()))
    assert refused(receipts, stolen) == "old_receipt"
    without_state = receipt(iat=int((NOW - timedelta(hours=3)).timestamp()), drop=("state",))
    assert refused(receipts, without_state) == "old_receipt"


def test_a_receipt_from_another_sign_in_is_refused(receipts):
    assert refused(receipts, receipt(state="b" * 32)) == "bad_receipt"
    # Si Xaman no lo incluye, quedan la hora de emisión y el uso único.
    assert check(receipts, receipt(drop=("state",))).address == WALLET


def test_the_network_and_the_account_are_checked(receipts):
    assert refused(receipts, receipt(network_type="MAINNET")) == "wrong_network"
    assert refused(receipts, receipt(drop=("network_type",))) == "wrong_network"
    assert refused(receipts, receipt(sub="rNoEsUnaCuenta")) == "bad_receipt"
    assert refused(receipts, receipt(accountaccess="READONLY")) == "bad_receipt"
    assert check(receipts, receipt(accountaccess="FULL")).address == WALLET


@pytest.mark.parametrize("claim", ["iss", "sub", "iat", "exp", "client_id"])
def test_a_receipt_missing_something_is_refused(receipts, claim):
    assert refused(receipts, receipt(drop=(claim,))) == "bad_receipt"


def test_xaman_can_change_its_keys_without_us():
    clock, keys = {"now": 0.0}, Keys(jwk(XAMAN))
    receipts = XamanReceipts(APP, "xrpl-testnet", keys, clock=lambda: clock["now"])
    assert check(receipts, receipt()).address == WALLET
    keys.keys.append(jwk(OTHER, "xaman-2"))
    clock["now"] = KEYS_RETRY_SECONDS + 1
    assert check(receipts, receipt(key=OTHER, kid="xaman-2")).address == WALLET
    assert keys.calls == 2


def test_fake_keys_do_not_make_us_ask_xaman_nonstop(receipts):
    for n in range(20):
        assert refused(receipts, receipt(key=OTHER, kid=f"falsa-{n}")) == "bad_receipt"
    assert receipts._fetch.calls == 1


def test_if_xaman_is_down_known_keys_keep_working():
    clock, keys = {"now": 0.0}, Keys(jwk(XAMAN))
    receipts = XamanReceipts(APP, "xrpl-testnet", keys, clock=lambda: clock["now"])
    check(receipts, receipt())
    keys.down, clock["now"] = True, KEYS_TTL_SECONDS + 1
    assert check(receipts, receipt()).address == WALLET
    # Sin haberlas leído nunca, no se adivina: se pide intentar de nuevo.
    keys = Keys()
    keys.down = True
    assert refused(XamanReceipts(APP, "xrpl-testnet", keys), receipt()) == "receipt_unavailable"


def test_receipts_are_only_for_test_networks():
    with pytest.raises(ValueError):
        XamanReceipts(APP, "xrpl-mainnet")
