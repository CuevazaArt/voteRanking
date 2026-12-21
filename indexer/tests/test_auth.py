"""Entrar al foro firmando un reto con la wallet (sin base de datos)."""

from __future__ import annotations

from datetime import datetime, timezone

import pytest
from xrpl.constants import CryptoAlgorithm
from xrpl.core.binarycodec import decode, encode
from xrpl.models.transactions import AccountSet, AccountSetAsfFlag, Memo, Payment
from xrpl.transaction import sign
from xrpl.wallet import Wallet

from voteranking_indexer import auth

NOW = datetime(2027, 1, 4, 12, 0, tzinfo=timezone.utc)


def signed_challenge(wallet: Wallet, message: str, *, account: str | None = None, **extra) -> str:
    memo = auth.challenge_memo(message)["Memo"]
    tx = AccountSet(
        account=account or wallet.classic_address, fee="12", sequence=7,
        memos=[Memo(memo_type=memo["MemoType"], memo_data=memo["MemoData"])], **extra,
    )
    return sign(tx, wallet).blob()


@pytest.mark.parametrize("algorithm", [CryptoAlgorithm.ED25519, CryptoAlgorithm.SECP256K1])
def test_a_signed_challenge_says_who_signed(algorithm):
    wallet = Wallet.create(algorithm)
    challenge = auth.new_challenge(wallet.classic_address, NOW)
    assert challenge.nonce in challenge.message
    assert wallet.classic_address in challenge.message
    assert challenge.expires_at == NOW + auth.CHALLENGE_TTL

    address, text = auth.read_signed_challenge(signed_challenge(wallet, challenge.message))
    assert address == wallet.classic_address
    assert text == challenge.message


def test_a_challenge_that_changes_the_account_is_refused():
    wallet = Wallet.create()
    message = auth.new_challenge(wallet.classic_address, NOW).message
    with pytest.raises(auth.AuthError, match="account changes"):
        auth.read_signed_challenge(signed_challenge(wallet, message, set_flag=AccountSetAsfFlag.ASF_REQUIRE_DEST))
    with pytest.raises(auth.AuthError, match="account changes"):
        auth.read_signed_challenge(signed_challenge(wallet, message, domain="6578616d706c652e636f6d"))


def test_a_challenge_with_a_huge_fee_is_refused():
    """Si el blob firmado se filtrara y alguien lo enviara, no debe costar más que una comisión normal."""
    wallet = Wallet.create()
    message = auth.new_challenge(wallet.classic_address, NOW).message
    memo = auth.challenge_memo(message)["Memo"]

    def with_fee(fee: str) -> str:
        return sign(AccountSet(account=wallet.classic_address, fee=fee, sequence=7,
                               memos=[Memo(memo_type=memo["MemoType"], memo_data=memo["MemoData"])]), wallet).blob()

    assert auth.read_signed_challenge(with_fee(str(auth.MAX_CHALLENGE_FEE_DROPS)))[0] == wallet.classic_address
    with pytest.raises(auth.AuthError, match="unusual fee"):
        auth.read_signed_challenge(with_fee("5000000"))


def test_other_transactions_are_refused():
    wallet = Wallet.create()
    payment = sign(Payment(account=wallet.classic_address, destination=Wallet.create().classic_address,
                           amount="1", fee="12", sequence=1), wallet).blob()
    with pytest.raises(auth.AuthError, match="something else"):
        auth.read_signed_challenge(payment)


def test_a_changed_memo_breaks_the_signature():
    wallet = Wallet.create()
    message = auth.new_challenge(wallet.classic_address, NOW).message
    tx = decode(signed_challenge(wallet, message))
    tx["Memos"][0]["Memo"]["MemoData"] = "Reto falso".encode().hex().upper()
    with pytest.raises(auth.AuthError, match="isn.t valid"):
        auth.read_signed_challenge(encode(tx))


def test_only_the_master_key_signs_in_for_now():
    owner, other = Wallet.create(), Wallet.create()
    message = auth.new_challenge(owner.classic_address, NOW).message
    # Otra llave firmando por la cuenta (como una llave regular).
    blob = signed_challenge(other, message, account=owner.classic_address)
    with pytest.raises(auth.AuthError, match="master key"):
        auth.read_signed_challenge(blob)


def test_garbage_and_missing_memo_are_refused():
    with pytest.raises(auth.AuthError):
        auth.read_signed_challenge("no-es-una-firma")
    wallet = Wallet.create()
    blob = sign(AccountSet(account=wallet.classic_address, fee="12", sequence=1), wallet).blob()
    with pytest.raises(auth.AuthError, match="doesn.t carry the sign-in challenge"):
        auth.read_signed_challenge(blob)


def test_only_the_token_hash_is_kept():
    token, digest = auth.new_token()
    assert len(token) >= 40 and token not in digest
    assert auth.token_hash(token) == digest


def test_the_signed_text_names_the_site_and_the_network():
    message = auth.new_challenge("rX", NOW, site="voteranking.example", chain="xrpl-testnet").message
    assert auth.challenge_is_for(message, "voteranking.example", "xrpl-testnet")
    assert not auth.challenge_is_for(message, "evil.example", "xrpl-testnet")
    assert not auth.challenge_is_for(message, "voteranking.example", "xrpl-mainnet")
    # Un sitio que contiene el nombre del nuestro no pasa por el nuestro.
    assert not auth.challenge_is_for(message, "voteranking", "xrpl-testnet")


def test_a_signature_for_another_network_is_refused():
    wallet = Wallet.create()
    message = auth.new_challenge(wallet.classic_address, NOW).message
    assert auth.read_signed_challenge(signed_challenge(wallet, message, network_id=1))[0] == wallet.classic_address
    with pytest.raises(auth.AuthError, match="another network"):
        auth.read_signed_challenge(signed_challenge(wallet, message, network_id=21337))
