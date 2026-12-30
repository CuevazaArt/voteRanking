"""La cuenta del fan contra PostgreSQL de verdad: firma única, apodo y edad."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import account
from voteranking_indexer.api import create_app
from voteranking_indexer.config import Settings
from voteranking_indexer.forum import MAX_LIVE_CHALLENGES, Forum, ForumError
from voteranking_indexer.receipts import ProofError, Proven

pytestmark = pytest.mark.new_accounts

ADMIN = "rFundadorAdminXXXXXXXXXXXXXXX"
ANA = "rFanAnaXXXXXXXXXXXXXXXXXXXXXXX"
LEO = "rFanLeoXXXXXXXXXXXXXXXXXXXXXXX"
NOW = datetime(2026, 12, 22, 12, 0, tzinfo=timezone.utc)


class FakeProof:
    """Un comprobador cualquiera: `Forum` no sabe que detrás está Xaman."""

    def __init__(self) -> None:
        self.asked: list[tuple] = []

    def check(self, proof, *, nonce, issued_after, now) -> Proven:
        self.asked.append((nonce, issued_after))
        if not proof.startswith("ok:"):
            raise ProofError("bad_receipt", "nope")
        _, address, unique = proof.split(":")
        return Proven(address, unique)


@pytest.fixture
def forum(pool):
    return Forum(pool, admin_wallets=(ADMIN,), sign_in_proof=FakeProof())


def fails(call, *args, **kwargs) -> str:
    with pytest.raises(ForumError) as exc:
        call(*args, **kwargs)
    return exc.value.code


def enter(forum, address=ANA, now=NOW, years=None) -> dict:
    started = forum.start_sign_in(now)
    token = forum.finish_sign_in(started["nonce"], f"ok:{address}:{started['nonce']}", now)["token"]
    member = forum.session(token, now)
    if years:
        forum.set_age(member, years, now)
        member = forum.session(token, now)
    return {**member, "token": token}


# ================= La firma única =================

def test_one_signature_opens_the_session(forum):
    started = forum.start_sign_in(NOW)
    session = forum.finish_sign_in(started["nonce"], f"ok:{ANA}:1", NOW + timedelta(minutes=1))
    assert session["member"]["address"] == ANA
    assert session["member"]["practice"] is False
    assert session["member"]["nickname"] and session["member"]["age"] is None
    assert forum.sign_in_proof.asked == [(started["nonce"], NOW)]  # sabe desde cuándo vale el reto
    assert forum.session(session["token"], NOW + timedelta(days=29))["address"] == ANA
    assert forum.session(session["token"], NOW + timedelta(days=31)) is None


def test_neither_the_challenge_nor_the_receipt_works_twice(forum):
    first = forum.start_sign_in(NOW)
    forum.finish_sign_in(first["nonce"], f"ok:{ANA}:1", NOW)
    assert fails(forum.finish_sign_in, first["nonce"], f"ok:{ANA}:2", NOW) == "bad_challenge"
    second = forum.start_sign_in(NOW)
    assert fails(forum.finish_sign_in, second["nonce"], f"ok:{ANA}:1", NOW) == "bad_challenge"


def test_expired_unknown_and_borrowed_challenges_are_refused(forum):
    started = forum.start_sign_in(NOW)
    assert fails(forum.finish_sign_in, started["nonce"], f"ok:{ANA}:1", NOW + timedelta(minutes=11)) == "bad_challenge"
    assert fails(forum.finish_sign_in, "0" * 32, f"ok:{ANA}:1", NOW) == "bad_challenge"
    # Un reto de la firma directa no sirve para el comprobante, ni al revés.
    direct = forum.challenge(ANA, NOW)
    assert fails(forum.finish_sign_in, direct["nonce"], f"ok:{ANA}:1", NOW) == "bad_challenge"
    assert forum.sign_in_proof.asked == []  # ni siquiera se le pregunta a Xaman


def test_a_bad_receipt_opens_nothing(forum, pool):
    started = forum.start_sign_in(NOW)
    assert fails(forum.finish_sign_in, started["nonce"], "falso", NOW) == "bad_receipt"
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM forum_sessions").fetchone()["n"] == 0


def test_the_account_must_exist_on_the_network(pool):
    forum = Forum(pool, sign_in_proof=FakeProof(), fetch_account=lambda a: {"error": "actNotFound"})
    started = forum.start_sign_in(NOW)
    assert fails(forum.finish_sign_in, started["nonce"], f"ok:{ANA}:1", NOW) == "no_account"


def test_a_server_without_the_setting_says_so(pool):
    forum = Forum(pool)
    assert fails(forum.start_sign_in, NOW) == "single_off"
    assert fails(forum.finish_sign_in, "x", "y", NOW) == "single_off"
    assert forum.account_rules()["single_signature"] is False


def test_challenges_have_a_ceiling(forum, pool):
    with pool.connection() as conn:
        conn.execute("INSERT INTO auth_challenges (nonce, chain, message, created_at, expires_at, method) "
                     "SELECT 'n' || g, 'xrpl-testnet', '', %s, %s, 'receipt' FROM generate_series(1, %s) g",
                     (NOW, NOW + timedelta(minutes=10), MAX_LIVE_CHALLENGES))
    assert fails(forum.start_sign_in, NOW) == "busy"


def _signed(wallet, challenge: dict) -> str:
    from xrpl.models.transactions import AccountSet, Memo
    from xrpl.transaction import sign

    memo = challenge["memo"]["Memo"]
    return sign(AccountSet(account=wallet.classic_address, fee="12", sequence=3,
                           memos=[Memo(memo_type=memo["MemoType"], memo_data=memo["MemoData"])]), wallet).blob()


def test_a_signature_made_for_another_site_is_refused(pool):
    from xrpl.wallet import Wallet

    theirs, ours = Forum(pool, sites=("evil.example",)), Forum(pool)
    wallet = Wallet.create()
    challenge = theirs.challenge(wallet.classic_address, NOW)
    assert "Site: evil.example" in challenge["message"]
    for host in (None, "voteranking.app", "voteranking.vercel.app", "evil.example"):
        challenge = theirs.challenge(wallet.classic_address, NOW)
        assert fails(ours.verify, challenge["nonce"], _signed(wallet, challenge), NOW, host) == "bad_challenge"


@pytest.mark.parametrize("here, there", [("voteranking.app", "voteranking.vercel.app"),
                                         ("voteranking.vercel.app", "voteranking.app")])
def test_while_the_site_moves_both_addresses_sign_in_and_none_opens_the_other(pool, here, there):
    """La mudanza a voteranking.app (docs/DOMINIO.md): cada firma sirve donde se hizo."""
    from xrpl.wallet import Wallet

    forum, wallet = Forum(pool), Wallet.create()
    challenge = forum.challenge(wallet.classic_address, NOW, here)
    assert f"Site: {here}" in challenge["message"].split("\n")
    assert forum.verify(challenge["nonce"], _signed(wallet, challenge), NOW, here)["token"]
    # La misma cuenta, firmada en una dirección, no abre sesión en la otra.
    crossed = forum.challenge(wallet.classic_address, NOW, here)
    assert fails(forum.verify, crossed["nonce"], _signed(wallet, crossed), NOW, there) == "bad_challenge"


def test_a_site_outside_the_list_is_never_named(pool):
    from xrpl.wallet import Wallet

    forum, address = Forum(pool), Wallet.create().classic_address
    message = forum.challenge(address, NOW, "evil.example")["message"]
    assert "evil.example" not in message
    assert "Site: voteranking.app" in message.split("\n")


# ================= La edad =================

def test_only_the_range_is_kept(forum, pool):
    member = enter(forum)
    assert forum.set_age(member, 15, NOW)["age"] == "teen"
    with pool.connection() as conn:
        row = conn.execute("SELECT * FROM forum_members WHERE address = %s", (ANA,)).fetchone()
    assert row["age_range"] == "teen"
    assert 15 not in row.values()


@pytest.mark.parametrize("years, kept", [(13, "teen"), (17, "teen"), (18, "adult"), (80, "adult")])
def test_the_limits_of_each_range(forum, years, kept):
    assert forum.set_age(enter(forum), years, NOW)["age"] == kept


@pytest.mark.parametrize("years", [0, -4, 121, 1990])
def test_ages_that_are_not_ages(forum, years):
    assert fails(forum.set_age, enter(forum), years, NOW) == "bad_age"


def test_under_thirteen_there_is_no_account_and_nothing_is_kept(forum, pool):
    member = enter(forum)
    assert forum.set_age(member, 12, NOW) is None
    assert forum.session(member["token"], NOW) is None
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM forum_members").fetchone()["n"] == 0


def test_under_thirteen_with_old_posts_keeps_the_posts_but_not_the_account(forum, pool):
    member = enter(forum, years=30)
    forum.create_thread(member, "discussion", "Hello there", "First post", now=NOW)
    later = enter(forum, now=NOW + timedelta(days=40))
    assert forum.set_age(later, 12, NOW + timedelta(days=40)) is None
    with pool.connection() as conn:
        row = conn.execute("SELECT nickname, age_range FROM forum_members WHERE address = %s", (ANA,)).fetchone()
        assert row == {"nickname": None, "age_range": None}
        assert conn.execute("SELECT count(*) AS n FROM forum_posts").fetchone()["n"] == 1


def test_the_answer_can_be_corrected_after_a_while(forum):
    member = enter(forum, years=17)
    assert fails(forum.set_age, member, 18, NOW + timedelta(days=1)) == "age_set"
    assert forum.set_age(member, 17, NOW + timedelta(days=1))["age"] == "teen"  # repetir lo mismo no molesta
    assert forum.set_age(member, 18, NOW + timedelta(days=31))["age"] == "adult"


NEXT_SEASON = datetime(2027, 3, 2, 12, 0, tzinfo=timezone.utc)


def test_the_age_is_asked_once_in_each_season_and_stays_with_the_wallet(forum):
    member = enter(forum, years=30)
    assert forum.me(member, NOW + timedelta(days=60))["age_due"] is False
    # Salir y volver a entrar en la misma temporada no la pide otra vez: va con la wallet.
    again = enter(forum, now=NOW + timedelta(days=9))
    assert (again["age_range"], forum.me(again, NOW + timedelta(days=9))["age_due"]) == ("adult", False)
    later = enter(forum, now=NEXT_SEASON)
    due = forum.me(later, NEXT_SEASON)
    assert (due["age"], due["age_due"]) == ("adult", True)  # mientras tanto vale lo que ya había dicho
    assert forum.payment_permit(later, ANA) == {"ok": True}
    told = forum.set_age(later, 31, NEXT_SEASON, season=True)
    assert (told["age"], told["age_due"]) == ("adult", False)
    assert forum.me(enter(forum, now=NEXT_SEASON + timedelta(days=50)), NEXT_SEASON + timedelta(days=50))["age_due"] is False


def test_signing_in_says_whether_the_season_question_is_due(forum):
    enter(forum, years=30)
    started = forum.start_sign_in(NEXT_SEASON)
    out = forum.finish_sign_in(started["nonce"], f"ok:{ANA}:{started['nonce']}", NEXT_SEASON)
    assert out["member"]["age_due"] is True


def test_nobody_gets_younger_from_one_season_to_the_next(forum):
    enter(forum, years=30)
    later = enter(forum, now=NEXT_SEASON)
    for years in (16, 8):
        assert fails(forum.set_age, later, years, NEXT_SEASON, season=True) == "age_lower"
    assert forum.session(later["token"], NEXT_SEASON)["age_range"] == "adult"  # un número mal escrito no borra la cuenta
    enter(forum, LEO, years=15)
    teen = enter(forum, LEO, now=NEXT_SEASON)
    assert fails(forum.set_age, teen, 12, NEXT_SEASON, season=True) == "age_lower"
    # Si la equivocada era la de antes, se corrige como siempre: a los 30 días de contestarla.
    assert forum.set_age(later, 16, NEXT_SEASON)["age"] == "teen"


def test_a_birthday_between_seasons_does_not_wait_thirty_days(forum):
    enter(forum, years=17, now=datetime(2027, 2, 20, tzinfo=timezone.utc))
    later = enter(forum, now=NEXT_SEASON)
    assert forum.set_age(later, 18, NEXT_SEASON, season=True)["age"] == "adult"


def test_the_season_question_never_reaches_who_has_no_answer_yet(forum):
    assert forum.me(enter(forum), NOW)["age_due"] is False


def test_without_an_age_the_account_can_read_but_not_write(forum):
    assert fails(forum.create_thread, enter(forum), "discussion", "Hello there", "First post", now=NOW) == "age_required"
    assert forum.create_thread(enter(forum, LEO, years=13), "discussion", "Hello there", "First post", now=NOW)


def test_only_adults_get_a_payment_permit(forum):
    member = enter(forum)
    assert fails(forum.payment_permit, None, ANA) == "login_required"
    assert fails(forum.payment_permit, member, ANA) == "age_required"
    assert fails(forum.payment_permit, enter(forum, LEO, years=17), LEO) == "pay_age"
    adult = enter(forum, years=18)
    assert forum.payment_permit(adult, ANA) == {"ok": True}
    # La sesión de una wallet no da permiso a otra.
    assert fails(forum.payment_permit, adult, LEO) == "wrong_wallet"


# ================= El apodo =================

def test_every_random_nickname_is_allowed():
    for adjective in account.ADJECTIVES:
        for animal in account.ANIMALS:
            name = f"{adjective} {animal}"
            if len(name) <= account.NICKNAME_MAX:
                assert account.clean_nickname(name) == name
    assert len({account.nickname_key(f"{a} {b}") for a in account.ADJECTIVES for b in account.ANIMALS}) == \
        len(account.ADJECTIVES) * len(account.ANIMALS)
    for _ in range(200):
        assert account.clean_nickname(account.random_nickname()) and account.clean_nickname(account.random_nickname(True))


def test_random_nicknames_never_repeat(forum, monkeypatch):
    names = iter(["Violet Axolotl", "violet-axolotl", "Violet Axolotl", "Sunny Otter"])
    monkeypatch.setattr(account, "random_nickname", lambda numbered=False: next(names))
    assert enter(forum, ANA)["nickname"] == "Violet Axolotl"
    assert enter(forum, LEO)["nickname"] == "Sunny Otter"


@pytest.mark.parametrize("name", ["Ana", "Ñandú Feliz", "さくら", "ギター", "한글이름", "O'Brien 7", "Jürgen-1", "  Ana   Luz "])
def test_nicknames_in_the_six_languages(name):
    assert account.clean_nickname(name) == " ".join(name.split())


@pytest.mark.parametrize("name, code", [
    ("ab", "nickname_length"), ("x" * 25, "nickname_length"), ("", "nickname_length"),
    ("a.com/x", "nickname_letters"), ("@ana", "nickname_letters"), ("Ana 🎉", "nickname_letters"),
    ("12345", "nickname_letters"), ("Аna", "nickname_letters"),  # А cirílica
    ("An\u200ba Luz", "nickname_letters"), ("Zalgo\u0335\u0336o", "nickname_letters"),
    ("rD42GKbhBFf8VK21DRNpxFQ", "nickname_taken"),
    ("voteRanking", "nickname_reserved"), ("The V0te Ranking", "nickname_reserved"), ("Admin Ana", "nickname_reserved"),
    ("Xaman Support", "nickname_reserved"), ("mod", "nickname_reserved"), ("Elon Musk", "nickname_reserved"),
    ("el0n-musk 2", "nickname_reserved"), ("Beyoncé", "nickname_reserved"), ("公式", "nickname_length"),
])
def test_nicknames_that_are_not_allowed(name, code):
    with pytest.raises(account.NicknameError) as exc:
        account.clean_nickname(name)
    assert exc.value.code == code


def test_words_that_only_contain_short_team_words_are_fine():
    for name in ("Modern Ana", "Steam Fan", "Rooted"):
        assert account.clean_nickname(name)


def test_nicknames_are_unique_even_if_written_differently(forum):
    assert forum.set_nickname(enter(forum, ANA), "Ana Luz", NOW)["nickname"] == "Ana Luz"
    leo = enter(forum, LEO)
    for copy in ("ana luz", "ANA-LUZ", "Aná Luz", "Ana Iuz", "4na Luz"):
        assert fails(forum.set_nickname, leo, copy, NOW) == "nickname_taken"
    assert forum.set_nickname(leo, "Ana Luisa", NOW)["nickname"] == "Ana Luisa"


def test_a_nickname_changes_once_a_day_but_is_deleted_anytime(forum, pool):
    member = enter(forum)
    forum.set_nickname(member, "Ana Luz", NOW)  # el primero, que salió al azar, se cambia sin esperar
    member = forum.session(member["token"], NOW)
    assert member["nickname_custom"] is True
    assert fails(forum.set_nickname, member, "Ana Sol", NOW + timedelta(hours=1)) == "nickname_soon"
    after = forum.delete_nickname(member, NOW + timedelta(hours=1))
    assert after["nickname"] != "Ana Luz" and after["nickname_custom"] is False
    with pool.connection() as conn:
        rows = conn.execute("SELECT * FROM forum_members").fetchall()
    assert "Ana Luz" not in str(rows)  # borrado de verdad
    assert forum.set_nickname(enter(forum, LEO), "Ana Luz", NOW)["nickname"] == "Ana Luz"  # y queda libre


def test_the_team_can_reset_a_nickname(forum):
    forum.set_nickname(enter(forum, ANA), "Rude Name", NOW)
    assert fails(forum.reset_nickname, enter(forum, LEO), ANA, "offensive", NOW) == "forbidden"
    out = forum.reset_nickname(enter(forum, ADMIN), ANA, "offensive", NOW)
    assert out["nickname"] != "Rude Name"
    entry = forum.log(1)[0]
    assert entry["action"] == "nickname_reset" and "Rude" not in str(entry)


def test_the_public_only_sees_the_nickname(forum):
    member = enter(forum, ANA, years=17)
    assert forum.identities([ANA, LEO, "x' OR 1=1", ANA]) == {ANA: {"nickname": member["nickname"], "language": None}}
    assert forum.identities([]) == {}
    assert all("age" not in m for m in forum.members(None))


def test_an_account_from_before_gets_a_nickname(forum, pool):
    member = enter(forum)
    with pool.connection() as conn:
        conn.execute("UPDATE forum_members SET nickname = NULL, nickname_key = NULL")
    again = forum.session(member["token"], NOW)["nickname"]
    assert again and forum.session(member["token"], NOW)["nickname"] == again


# ================= Por la API =================

def test_the_whole_trip_through_the_api(store):
    settings = Settings(project_account="", xrpl_url="", cost_unit_drops=1000, poll_seconds=5, bridge_key="llave")
    forum = Forum(store.pool, sign_in_proof=FakeProof())
    client = TestClient(create_app(store, settings, forum))
    bridge = {"X-VR-Puente": "llave", "X-VR-Visitante": "1.2.3.4"}

    assert client.get("/jury-room/me").json() == {"member": None, "account": {
        "single_signature": True, "pay_permit": True, "owner_votes": True, "ribbons": True, "fan_ranking": True, "written": True, "max_tastes": 3,
        "images": None, "server_requests": False, "vote_sign_in": False, "vote_art": False}, "quick_report": False, "assistant": False,
        "draws": False, "practice_votes": False, "clean_count": False, "social": False, "league": False}
    assert client.post("/jury-room/sign-in/receipt/challenge").json()["error"] == "bridge_only"
    nonce = client.post("/jury-room/sign-in/receipt/challenge", headers=bridge).json()["nonce"]
    session = client.post("/jury-room/sign-in/receipt", headers=bridge, json={"nonce": nonce, "receipt": f"ok:{ANA}:1"}).json()
    mine = {**bridge, "Authorization": f"Bearer {session['token']}"}

    permit = client.post("/jury-room/account/payment-permit", headers=mine, json={"address": ANA})
    assert (permit.status_code, permit.json()["error"]) == (403, "age_required")
    assert client.post("/jury-room/account/age", headers=mine, json={"years": 22}).json()["member"]["age"] == "adult"
    assert client.post("/jury-room/account/payment-permit", headers=mine, json={"address": ANA}).json() == {"ok": True}
    assert client.post("/jury-room/account/nickname", headers=mine, json={"nickname": "Ana Luz"}).json()["member"]["nickname"] == "Ana Luz"
    assert client.get("/identities", params={"v": "2", "wallets": f"{ANA},{LEO}"}).json() == {"identities": {ANA: {"nickname": "Ana Luz", "language": None}}}
    assert client.request("DELETE", "/jury-room/account/nickname", headers=mine).json()["member"]["nickname"] != "Ana Luz"

    # Menos de 13: sin cuenta y sin sesión.
    nonce = client.post("/jury-room/sign-in/receipt/challenge", headers=bridge).json()["nonce"]
    session = client.post("/jury-room/sign-in/receipt", headers=bridge, json={"nonce": nonce, "receipt": f"ok:{LEO}:2"}).json()
    young = {**bridge, "Authorization": f"Bearer {session['token']}"}
    assert client.post("/jury-room/account/age", headers=young, json={"years": 9}).json() == {"member": None}
    assert client.get("/jury-room/me", headers=young).json()["member"] is None
