"""El foro y el ciclo de un ranking, contra PostgreSQL de verdad."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import auth, ciclo
from voteranking_indexer.api import create_app
from voteranking_indexer.forum import Forum, ForumError, ForumRules

from conftest import cat, vote

ADMIN = "rFundadorJuanAdminXXXXXXXXXXX"
MOD = "rModeradoraAnaXXXXXXXXXXXXXXX"
FANS = [f"rFan{n}XXXXXXXXXXXXXXXXXXXXXXXX"[:30] for n in "ABCDE"]
PROJECT = "rProyectoVoteRankingXXXXXXXXX"
# Direcciones de la entrada de práctica: empiezan como las de lib/forum.ts.
PRACTICE = "rPracticaFanXXXXXXXXXXXXXXXXX"
PRACTICE_MOD = "rPracticaModeradoraXXXXXXXXXX"


def at(text: str) -> datetime:
    return datetime.fromisoformat(text).replace(tzinfo=timezone.utc)


class FakeChain:
    """Lo que devolvería la Testnet al pedir una transacción por su hash."""

    def __init__(self) -> None:
        self.txs: dict[str, dict] = {}

    def __call__(self, tx_hash: str) -> dict:
        return self.txs.get(tx_hash, {"error": "txnNotFound"})


@pytest.fixture
def chain():
    return FakeChain()


@pytest.fixture
def forum(pool, chain):
    return Forum(pool, admin_wallets=(ADMIN,), practice_login=True, project_account=PROJECT,
                 rules=ForumRules(posts_per_day=6), fetch_tx=chain)


def enter(forum: Forum, address: str, now: datetime | None = None) -> dict:
    """Una sesión como si la wallet hubiera firmado el reto (la firma se prueba aparte)."""
    with forum.pool.connection() as conn:
        session = forum._open_session(conn, address, "wallet", now or datetime.now(timezone.utc))
    return forum.session(session["token"], now)


def code(exc_info) -> str:
    return exc_info.value.code


def seasoned(store, address: str) -> str:
    """Le da a la wallet un voto contado por el lector (requiere el catálogo `magos`).
    Para que su reporte sume hacen falta antigüedad y voto (hallazgo A1)."""
    store.record_vote(vote(f"s-{address}", address, "merlin", "2026-08-01 10:00"))
    return address


# ================= Sesión =================

def test_signing_a_challenge_opens_a_session(pool):
    from xrpl.models.transactions import AccountSet, Memo
    from xrpl.transaction import sign
    from xrpl.wallet import Wallet

    forum = Forum(pool, admin_wallets=())
    wallet = Wallet.create()
    now = at("2027-01-04 12:00")
    challenge = forum.challenge(wallet.classic_address, now)
    memo = challenge["memo"]["Memo"]
    blob = sign(AccountSet(account=wallet.classic_address, fee="12", sequence=3,
                           memos=[Memo(memo_type=memo["MemoType"], memo_data=memo["MemoData"])]), wallet).blob()

    session = forum.verify(challenge["nonce"], blob, now + timedelta(minutes=2))
    own = session["member"]
    assert (own["address"], own["role"], own["muted_until"], own["practice"]) == (
        wallet.classic_address, "fan", None, False)
    member = forum.session(session["token"], now + timedelta(days=29))
    assert member["address"] == wallet.classic_address
    assert forum.session(session["token"], now + timedelta(days=31)) is None

    # El reto sirve una sola vez.
    with pytest.raises(ForumError) as reused:
        forum.verify(challenge["nonce"], blob, now + timedelta(minutes=3))
    assert code(reused) == "bad_challenge"

    # Un reto vencido no sirve.
    late = forum.challenge(wallet.classic_address, now)
    memo = late["memo"]["Memo"]
    blob = sign(AccountSet(account=wallet.classic_address, fee="12", sequence=4,
                           memos=[Memo(memo_type=memo["MemoType"], memo_data=memo["MemoData"])]), wallet).blob()
    with pytest.raises(ForumError) as expired:
        forum.verify(late["nonce"], blob, now + timedelta(minutes=11))
    assert code(expired) == "bad_challenge"

    # Un reto de otra wallet no sirve con mi firma.
    other = forum.challenge(Wallet.create().classic_address, now)
    with pytest.raises(ForumError) as stolen:
        forum.verify(other["nonce"], blob, now + timedelta(minutes=1))
    assert code(stolen) == "bad_challenge"

    forum.logout(session["token"])
    assert forum.session(session["token"], now + timedelta(days=1)) is None


def test_practice_login_is_off_unless_turned_on(pool):
    with pytest.raises(ForumError) as off:
        Forum(pool).practice_login(PRACTICE)
    assert code(off) == "practice_disabled"


def test_practice_never_gives_team_powers(pool, forum):
    now = at("2027-01-04 12:00")
    # El admin no puede entrar sin firmar.
    with pytest.raises(ForumError) as admin:
        forum.practice_login(ADMIN, now)
    assert code(admin) == "signature_required"
    # Una moderadora que entra sin firmar solo es fan en esa sesión.
    forum.set_role(enter(forum, ADMIN, now), PRACTICE_MOD, "moderator", now=now)
    token = forum.practice_login(PRACTICE_MOD, now)["token"]
    assert forum.session(token, now)["role"] == "fan"
    assert enter(forum, PRACTICE_MOD, now)["role"] == "moderator"
    # Al apagar la práctica, sus sesiones dejan de valer.
    assert Forum(pool, admin_wallets=(ADMIN,)).session(token, now) is None


def test_a_disabled_master_key_cannot_sign_in(pool):
    from xrpl.models.transactions import AccountSet, Memo
    from xrpl.transaction import sign
    from xrpl.wallet import Wallet

    wallet = Wallet.create()
    now = at("2027-01-04 12:00")
    accounts = {wallet.classic_address: {"account_data": {"Flags": 0x00100000}}}
    forum = Forum(pool, fetch_account=lambda a: accounts.get(a, {"error": "actNotFound"}))

    def attempt():
        ch = forum.challenge(wallet.classic_address, now)
        memo = ch["memo"]["Memo"]
        blob = sign(AccountSet(account=wallet.classic_address, fee="12", sequence=3,
                               memos=[Memo(memo_type=memo["MemoType"], memo_data=memo["MemoData"])]), wallet).blob()
        return forum.verify(ch["nonce"], blob, now)

    with pytest.raises(ForumError) as disabled:
        attempt()
    assert code(disabled) == "master_disabled"
    accounts[wallet.classic_address] = {"account_data": {"Flags": 0}}
    assert attempt()["member"]["address"] == wallet.classic_address
    del accounts[wallet.classic_address]
    with pytest.raises(ForumError) as missing:
        attempt()
    assert code(missing) == "no_account"


def test_asking_again_keeps_the_challenge_being_signed(pool):
    """Pedir otro reto (uno mismo u otra persona) no invalida el que se está firmando."""
    from voteranking_indexer.forum import MAX_LIVE_CHALLENGES_PER_WALLET

    forum = Forum(pool)
    now = at("2027-01-04 12:00")
    first = forum.challenge(FANS[0], now)
    second = forum.challenge(FANS[0], now + timedelta(seconds=1))

    def live() -> list[str]:
        with pool.connection() as conn:
            return [r["nonce"] for r in conn.execute(
                "SELECT nonce FROM auth_challenges WHERE address = %s AND used_at IS NULL "
                "ORDER BY created_at", (FANS[0],))]

    assert live() == [first["nonce"], second["nonce"]]
    # Con muchos pedidos solo se descartan los más viejos de más.
    for n in range(MAX_LIVE_CHALLENGES_PER_WALLET + 3):
        last = forum.challenge(FANS[0], now + timedelta(seconds=2 + n))
    nonces = live()
    assert len(nonces) == MAX_LIVE_CHALLENGES_PER_WALLET
    assert nonces[-1] == last["nonce"] and first["nonce"] not in nonces


def test_practice_needs_a_practice_wallet(pool, forum):
    """Sin firma nadie entra con la dirección real de otra persona."""
    with pytest.raises(ForumError) as real:
        forum.practice_login(FANS[0], at("2027-01-04 12:00"))
    assert code(real) == "signature_required"
    assert forum.practice_login(PRACTICE)["member"]["practice"] is True


def test_the_admin_list_decides_who_is_admin(pool, forum):
    assert enter(forum, ADMIN)["role"] == "admin"
    # Si sale de la lista, deja de ser admin al volver a entrar.
    assert enter(Forum(pool, practice_login=True), ADMIN)["role"] == "fan"


def test_leaving_the_admin_list_ends_admin_powers_at_once(pool, forum):
    now = at("2027-01-04 12:00")
    with pool.connection() as conn:
        token = forum._open_session(conn, ADMIN, "wallet", now)["token"]
    assert forum.session(token, now)["role"] == "admin"
    # La misma sesión, con el servidor ya sin esa wallet en la lista.
    without = Forum(pool, admin_wallets=())
    assert without.session(token, now)["role"] == "fan"
    with pytest.raises(ForumError) as denied:
        without.queue(without.session(token, now))
    assert denied.value.status == 403


# ================= Hilos, mensajes y moderación =================

def test_posting_reporting_and_moderating(forum, store, magos):
    now = at("2027-01-04 12:00")
    admin, ana = enter(forum, ADMIN, now), enter(forum, MOD, now)
    # Fans con más de una semana en el foro y un voto contado: sus reportes cuentan para ocultar.
    fans = [enter(forum, seasoned(store, f), now - timedelta(days=8)) for f in FANS]

    # Leer no pide wallet; escribir sí.
    with pytest.raises(ForumError) as anon:
        forum.create_thread(None, "discussion", "Hola", "Primer mensaje", now=now)
    assert code(anon) == "login_required"

    # El admin nombra moderadora a Ana; un fan no puede.
    with pytest.raises(ForumError) as fan_role:
        forum.set_role(fans[0], MOD, "moderator", now=now)
    assert code(fan_role) == "forbidden"
    forum.set_role(admin, MOD, "moderator", "Ayuda con la cola", now=now)
    ana = enter(forum, MOD, now)
    assert ana["role"] == "moderator"

    thread = forum.create_thread(fans[0], "discussion", "¿Qué ranking sigue?", "Propongo dragones", now=now)
    reply = forum.reply(fans[1], thread["id"], "Mejor kaiju", now=now)
    assert [p["body"] for p in forum.thread(thread["id"])["posts"]] == ["Propongo dragones", "Mejor kaiju"]
    assert forum.threads()[0]["post_count"] == 2

    # Nadie se reporta a sí mismo; reportar dos veces no suma.
    with pytest.raises(ForumError) as own:
        forum.report(fans[1], "post", reply["id"], "spam", now=now)
    assert code(own) == "own_content"
    assert forum.report(fans[0], "post", reply["id"], "spam", now=now)["hidden"] is False
    assert forum.report(fans[0], "post", reply["id"], "spam", now=now)["already"] is True
    forum.report(fans[2], "post", reply["id"], "off_topic", "No viene al caso", now=now)
    # El tercer reporte de una wallet distinta lo oculta hasta que alguien revise.
    assert forum.report(fans[3], "post", reply["id"], "abuse", now=now)["hidden"] is True

    as_fan = forum.thread(thread["id"], fans[4])["posts"][1]
    assert as_fan["hidden"] is True and as_fan["body"] == ""
    as_mod = forum.thread(thread["id"], ana)["posts"][1]
    assert as_mod["body"] == "Mejor kaiju" and as_mod["open_reports"] == 3

    queue = forum.queue(ana)
    assert [(q["target_id"], q["reports"], q["counting_reports"], q["hidden"]) for q in queue] == [
        (reply["id"], 3, 3, True)]
    assert queue[0]["notes"] == ["No viene al caso"]
    with pytest.raises(ForumError):
        forum.queue(fans[0])

    # Ana revisa: no era para tanto, se queda visible y la cola se vacía.
    forum.keep(ana, "post", reply["id"], "Opinión válida, no es abuso", now=now)
    assert forum.queue(ana) == []
    assert forum.thread(thread["id"], fans[4])["posts"][1]["body"] == "Mejor kaiju"

    # Cerrar y ocultar un hilo.
    forum.moderate(ana, "thread", thread["id"], "lock", "Ya se decidió", now=now)
    with pytest.raises(ForumError) as locked:
        forum.reply(fans[2], thread["id"], "¿Y yo?", now=now)
    assert code(locked) == "locked"
    forum.moderate(ana, "thread", thread["id"], "hide", "Fuera de tema", now=now)
    assert forum.threads(fans[0]) == []
    assert forum.threads(ana)[0]["hidden"] is True
    with pytest.raises(ForumError):
        forum.thread(thread["id"], fans[0])

    # El registro es público y nunca dice quién reportó.
    log = forum.log()
    assert [e["action"] for e in log] == ["hide", "lock", "restore", "auto_hide", "set_role"]
    assert log[3]["actor"] is None
    for entry in log:
        assert not any(f in str(entry) for f in FANS[:4])


def test_limits_mutes_and_withdrawing_a_post(forum):
    now = at("2027-01-04 12:00")
    ana_admin, fan = enter(forum, ADMIN, now), enter(forum, FANS[0], now)
    thread = forum.create_thread(fan, "discussion", "Mi hilo", "Uno", now=now)
    for n in range(5):
        forum.reply(fan, thread["id"], f"Mensaje {n}", now=now)
    with pytest.raises(ForumError) as limited:
        forum.reply(fan, thread["id"], "Uno más", now=now)
    assert code(limited) == "rate_limited" and "6 posts" in limited.value.message
    forum.reply(fan, thread["id"], "Al día siguiente sí", now=now + timedelta(days=1, minutes=1))

    # Retirar un mensaje propio borra su texto de verdad.
    first = forum.thread(thread["id"])["posts"][0]
    forum.delete_own_post(fan, first["id"], now)
    gone = forum.thread(thread["id"])["posts"][0]
    assert gone["deleted"] is True and gone["body"] == ""

    # Una pausa impide escribir hasta su fecha.
    forum.mute(ana_admin, FANS[0], now + timedelta(days=3), "Spam repetido", now)
    paused = enter(forum, FANS[0], now)
    with pytest.raises(ForumError) as muted:
        forum.reply(paused, thread["id"], "Hola", now=now + timedelta(days=2))
    assert code(muted) == "muted"
    later = enter(forum, FANS[0], now + timedelta(days=4))
    forum.reply(later, thread["id"], "Ya puedo", now=now + timedelta(days=4))


def test_only_reports_from_seasoned_wallets_hide(store, magos, forum):
    now = at("2027-01-04 12:00")
    author = enter(forum, FANS[0], now - timedelta(days=30))
    thread = forum.create_thread(author, "discussion", "Mi hilo", "Algo discutible", now=now)
    tid = thread["id"]

    # Cuentas del foro recién llegadas: su reporte se guarda, pero no suma.
    newcomers = [enter(forum, f"rNueva{n}XXXXXXXXXXXXXXXXXXXXXXX"[:30], now) for n in "ABC"]
    for fan in newcomers:
        assert forum.report(fan, "thread", tid, "spam", now=now)["hidden"] is False
    admin = enter(forum, ADMIN, now)
    [item] = forum.queue(admin)
    assert (item["reports"], item["counting_reports"], item["hidden"]) == (3, 0, False)

    # Una cuenta nueva con un voto contado tampoco suma: hacen falta antigüedad Y voto (hallazgo A1).
    voter = "rVotanteNuevoXXXXXXXXXXXXXXXX"
    assert store.record_vote(vote("v1", voter, "merlin", "2026-08-01 10:00"))
    assert forum.report(enter(forum, voter, now), "thread", tid, "spam", now=now)["hidden"] is False
    # Siete días en el foro sin ningún voto contado: no suma.
    assert forum.report(enter(forum, FANS[1], now - timedelta(days=7)), "thread", tid, "abuse",
                        now=now)["hidden"] is False
    # Un pago que el lector no contó (ranking que no existe) no da antigüedad.
    rejected = "rVotoRechazadoXXXXXXXXXXXXXXX"
    assert not store.record_vote(vote("v2", rejected, "merlin", "2026-08-01 10:00", ranking="no-existe"))
    assert forum.report(enter(forum, rejected, now - timedelta(days=30)), "thread", tid, "spam",
                        now=now)["hidden"] is False
    # Voto contado y seis días: aún no; siete sí.
    assert forum.report(enter(forum, seasoned(store, FANS[2]), now - timedelta(days=6)), "thread", tid, "abuse",
                        now=now)["hidden"] is False
    assert forum.report(enter(forum, seasoned(store, FANS[3]), now - timedelta(days=7)), "thread", tid, "abuse",
                        now=now)["hidden"] is False
    [item] = forum.queue(admin)
    assert (item["reports"], item["counting_reports"]) == (8, 1)
    assert forum.report(enter(forum, seasoned(store, FANS[4]), now - timedelta(days=20)), "thread", tid, "abuse",
                        now=now)["hidden"] is False
    # El tercero con antigüedad y voto lo oculta, y el registro dice cuántos contaron.
    third = "rTerceraVeteranaXXXXXXXXXXXXX"
    assert forum.report(enter(forum, seasoned(store, third), now - timedelta(days=20)), "thread", tid, "abuse",
                        now=now)["hidden"] is True
    entry = forum.log()[0]
    assert entry["action"] == "auto_hide" and entry["details"] == {"reports": 10, "counting": 3}


def test_wallets_with_the_same_funder_report_as_one(store, magos, forum, pool):
    now = at("2027-01-04 12:00")
    author = enter(forum, FANS[0], now - timedelta(days=30))
    tid = forum.create_thread(author, "discussion", "Mi hilo", "Algo discutible", now=now)["id"]
    trio = [f"rHermana{n}XXXXXXXXXXXXXXXXXXXXXXX"[:30] for n in "ABC"]
    with pool.connection() as conn:
        for w in trio:
            conn.execute("INSERT INTO wallet_funders (chain, address, funder) VALUES ('xrpl-testnet', %s, %s)",
                         (w, "rMismaCuentaQueFondeaXXXXXXXX"))
    for w in trio:
        assert forum.report(enter(forum, seasoned(store, w), now - timedelta(days=20)), "thread", tid, "spam",
                            now=now)["hidden"] is False
    [item] = forum.queue(enter(forum, ADMIN, now))
    assert (item["reports"], item["counting_reports"]) == (3, 1)


def test_reports_hide_at_most_a_few_posts_a_day(store, magos, pool):
    now = at("2027-01-04 12:00")
    forum = Forum(pool, admin_wallets=(ADMIN,), rules=ForumRules(auto_hide_reports=1, auto_hide_per_day=2))
    author = enter(forum, FANS[0], now - timedelta(days=30))
    reporter = enter(forum, seasoned(store, FANS[1]), now - timedelta(days=30))
    hidden = []
    for n in range(3):
        tid = forum.create_thread(author, "discussion", f"Hilo {n}", "Texto", now=now)["id"]
        hidden.append(forum.report(reporter, "thread", tid, "spam", now=now)["hidden"])
    # Pasado el tope diario, lo reportado espera en la cola sin ocultarse.
    assert hidden == [True, True, False]
    assert len(forum.queue(enter(forum, ADMIN, now))) == 3


def test_only_the_admin_pauses_moderators(forum):
    now = at("2027-01-04 12:00")
    admin = enter(forum, ADMIN, now)
    bea = "rModeradoraBeaXXXXXXXXXXXXXXX"
    for who in (MOD, bea):
        forum.set_role(admin, who, "moderator", now=now)
    ana, fan = enter(forum, MOD, now), enter(forum, FANS[0], now)

    # Un moderador pausa fans...
    assert forum.mute(ana, FANS[0], now + timedelta(days=1), "Spam repetido", now)["muted_until"]
    forum.mute(ana, FANS[0], None, "Ya se calmó", now)
    # ...pero no a otro moderador (ni para pausarlo ni para quitarle la pausa), ni al admin.
    for until in (now + timedelta(days=1), None):
        with pytest.raises(ForumError) as other_mod:
            forum.mute(ana, bea, until, "No me cae bien", now)
        assert code(other_mod) == "admin_only" and other_mod.value.status == 403
    with pytest.raises(ForumError) as the_admin:
        forum.mute(ana, ADMIN, now + timedelta(days=1), "Golpe de estado", now)
    assert code(the_admin) == "is_admin"
    with pytest.raises(ForumError) as fan_mutes:
        forum.mute(fan, FANS[1], now + timedelta(days=1), "Porque sí", now)
    assert code(fan_mutes) == "forbidden"

    # El admin sí pausa a un moderador, y queda registrado.
    forum.mute(admin, MOD, now + timedelta(days=3), "Ocultó sin motivo", now)
    assert forum.log()[0]["action"] == "mute" and forum.log()[0]["details"]["address"] == MOD

    # Mientras dura la pausa, Ana no tiene poderes de moderación.
    paused = enter(forum, MOD, now + timedelta(days=1))
    assert paused["role"] == "fan"
    thread = forum.create_thread(fan, "discussion", "Un hilo", "Hola", now=now)
    later = now + timedelta(days=1)
    for attempt in (
        lambda: forum.queue(paused, later),
        lambda: forum.moderate(paused, "thread", thread["id"], "hide", "Fuera de tema", later),
        lambda: forum.mute(paused, FANS[1], later + timedelta(days=1), "Spam repetido", later),
        lambda: forum.mute(paused, MOD, None, "Me quito la pausa", later),
    ):
        with pytest.raises(ForumError) as denied:
            attempt()
        assert code(denied) == "muted" and denied.value.status == 403
    # Tampoco ve lo oculto.
    forum.moderate(admin, "thread", thread["id"], "hide", "Fuera de tema", later)
    with pytest.raises(ForumError):
        forum.thread(thread["id"], paused)
    # Aunque llegue con datos viejos de moderador, la pausa manda.
    stale = {**ana, "muted_until": now + timedelta(days=3)}
    with pytest.raises(ForumError) as stale_denied:
        forum.queue(stale, later)
    assert code(stale_denied) == "muted"
    # En el equipo sigue apareciendo como moderadora en pausa.
    team = {m["address"]: m for m in forum.members(None)}
    assert team[MOD]["role"] == "moderator" and team[MOD]["muted_until"] is not None

    # Pasada la pausa, recupera sus poderes; el admin también puede quitarla antes.
    after = now + timedelta(days=4)
    assert enter(forum, MOD, after)["role"] == "moderator"
    forum.queue(enter(forum, MOD, after), after)
    forum.mute(admin, MOD, None, "Era un malentendido", now)
    assert enter(forum, MOD, now)["role"] == "moderator"
    assert [e["action"] for e in forum.log()[:3]] == ["unmute", "hide", "mute"]


def test_hiding_a_nomination_thread_hides_its_name(forum):
    t0 = at("2027-01-04 12:00")
    admin = enter(forum, ADMIN, t0)
    forum.set_role(admin, MOD, "moderator", now=t0)
    ana, fan = enter(forum, MOD, t0), enter(forum, FANS[0], t0)
    forum.create_ranking(admin, cat("dragones"), "most-dreaded", "¿Cuál es el dragón más temido?", galaxy="dragones", now=t0)
    bad = forum.nominate(fan, "dragones", "most-dreaded", "Nombre Ofensivo", "Una postulación de mal gusto", now=t0)
    forum.nominate(fan, "dragones", "most-dreaded", "Smaug", "El dragón de El Hobbit", now=t0)

    forum.moderate(ana, "thread", bad["thread_id"], "hide", "Nombre ofensivo", t0)
    t1 = at("2027-01-19 09:00")
    forum.decide(ana, bad["id"], "reject", "Nombre Ofensivo no es un dragón", now=t1)

    # El público (con o sin sesión) ve que hubo una postulación, sin su nombre.
    for viewer in (None, fan):
        noms = forum.cycle("dragones", "most-dreaded", viewer, t1)["nominations"]
        veiled = next(n for n in noms if n["id"] == bad["id"])
        assert veiled["hidden"] is True and veiled["name"] == ""
        assert veiled["slug"] is None and veiled["reason"] is None
        assert "Nombre Ofensivo" not in str(noms)
        assert any(n["name"] == "Smaug" and n["hidden"] is False for n in noms)
    # El registro público conserva la decisión, sin el nombre ni el motivo.
    entry = next(e for e in forum.log() if e["target_kind"] == "nomination")
    assert entry["action"] == "nomination_rejected" and "Nombre Ofensivo" not in str(entry)
    assert entry["details"]["hidden"] is True and entry["reason"] == ""
    assert "Nombre Ofensivo" not in str(forum.log(viewer=fan))

    # El equipo lo sigue viendo todo.
    noms = forum.cycle("dragones", "most-dreaded", ana, t1)["nominations"]
    assert next(n for n in noms if n["id"] == bad["id"])["name"] == "Nombre Ofensivo"
    for team in (ana, admin):
        entry = next(e for e in forum.log(viewer=team) if e["target_kind"] == "nomination")
        assert entry["details"]["name"] == "Nombre Ofensivo" and entry["reason"]

    # Si se restaura el hilo, el nombre vuelve a verse.
    forum.moderate(ana, "thread", bad["thread_id"], "restore", "Lo revisamos otra vez", t1)
    noms = forum.cycle("dragones", "most-dreaded", None, t1)["nominations"]
    assert next(n for n in noms if n["id"] == bad["id"])["name"] == "Nombre Ofensivo"


# ================= Ciclo de un ranking =================

def test_a_ranking_goes_through_the_whole_cycle(pool, store, forum, chain):
    t0 = at("2027-01-04 12:00")
    admin = enter(forum, ADMIN, t0)
    ana = enter(forum, MOD, t0)
    forum.set_role(admin, MOD, "moderator", now=t0)
    ana = enter(forum, MOD, t0)
    fans = [enter(forum, f, t0) for f in FANS]

    # 1. El admin crea el ranking: abre la ronda fundadora.
    with pytest.raises(ForumError):
        forum.create_ranking(fans[0], cat("dragones"), "most-dreaded", "¿Cuál es el dragón más temido?", galaxy="dragones", now=t0)
    cycle = forum.create_ranking(admin, cat("dragones"), "most-dreaded", "¿Cuál es el dragón más temido?", galaxy="dragones",
                                 category_name="Dragones", now=t0)
    assert cycle["ranking"]["stage"] == "nomination"
    assert cycle["current_round"]["phase"] == "nomination"
    assert cycle["current_round"]["nominations_close_at"] == "2027-01-18T12:00:00Z"
    assert cycle["current_round"]["closes_at"] == "2027-01-25T12:00:00Z"

    # 2. Los fans postulan; postular es apoyar. No se repite un nombre.
    smaug = forum.nominate(fans[0], "dragones", "most-dreaded", "Smaug", "El dragón de El Hobbit", now=t0)
    drogon = forum.nominate(fans[1], "dragones", "most-dreaded", "Drogon", "El más grande de los tres", now=t0)
    alduin = forum.nominate(fans[2], "dragones", "most-dreaded", "Alduin", "Devorador de mundos", now=t0)
    dup = forum.nominate(fans[3], "dragones", "most-dreaded", "Smaug el Dorado", "Es el mismo que Smaug", now=t0)
    with pytest.raises(ForumError) as same:
        forum.nominate(fans[4], "dragones", "most-dreaded", "SMAUG", "Repetido en mayúsculas", now=t0)
    assert code(same) == "duplicate"
    forum.support(fans[3], smaug["id"], True, t0)
    forum.support(fans[4], smaug["id"], True, t0)
    forum.support(fans[4], drogon["id"], True, t0)
    forum.support(fans[4], drogon["id"], False, t0)

    noms = {n["name"]: n for n in forum.cycle("dragones", "most-dreaded", fans[4], t0)["nominations"]}
    assert noms["Smaug"]["supports"] == 3 and noms["Smaug"]["supported"] is True
    assert noms["Drogon"]["supports"] == 1 and noms["Drogon"]["supported"] is False
    # Cada postulación tiene su hilo para discutirla.
    assert forum.thread(smaug["thread_id"])["nomination"] == {"id": smaug["id"], "status": "pending"}

    # 3. Cierra la postulación: ya no se postula, empieza la curación.
    t1 = at("2027-01-19 09:00")
    with pytest.raises(ForumError) as closed:
        forum.nominate(fans[4], "dragones", "most-dreaded", "Tiamat", "Llegué tarde", now=t1)
    assert code(closed) == "not_nominating"
    assert forum.cycle("dragones", "most-dreaded", None, t1)["ranking"]["stage"] == "curation"

    # 4. El equipo cura, siempre con motivo. Un fan no puede.
    with pytest.raises(ForumError):
        forum.decide(fans[0], smaug["id"], "approve", "Me gusta", slug="smaug", now=t1)
    forum.decide(ana, smaug["id"], "approve", "Muy apoyado", slug="smaug", now=t1)
    forum.decide(ana, dup["id"], "merge", "Es el mismo dragón", merge_into=smaug["id"], now=t1)
    forum.decide(admin, drogon["id"], "approve", "Cumple las reglas", slug="drogon", now=t1)
    with pytest.raises(ForumError) as taken:
        forum.decide(ana, alduin["id"], "approve", "Bien", slug="drogon", now=t1)
    assert code(taken) == "duplicate"

    # 5. La lista no se cierra antes de tiempo ni con postulaciones sin decidir.
    t2 = at("2027-01-26 10:00")
    with pytest.raises(ForumError) as early:
        forum.close_round(admin, "dragones", "most-dreaded", t1)
    assert code(early) == "curating"
    with pytest.raises(ForumError) as pending:
        forum.close_round(admin, "dragones", "most-dreaded", t2)
    assert code(pending) == "pending"
    # Hasta que el admin cierra, la gente sigue viendo la curación.
    assert forum.cycle("dragones", "most-dreaded", None, t2)["current_round"]["phase"] == "curation"
    forum.decide(ana, alduin["id"], "reject", "Es de otro universo que este ranking no cubre", now=t2)
    with pytest.raises(ForumError):
        forum.close_round(ana, "dragones", "most-dreaded", t2)  # cerrar es del admin

    closed = forum.close_round(admin, "dragones", "most-dreaded", t2)
    assert closed["candidates"] == ["smaug", "drogon"]
    assert closed["hash"] == ciclo.list_hash("dragones", "most-dreaded", 1, t2, ["drogon", "smaug"])
    assert closed["memo"] == ciclo.list_memo_hex("dragones", "most-dreaded", 1, closed["hash"])

    # La primera temporada va del cierre a la siguiente frontera trimestral.
    with pool.connection() as conn:
        seasons = conn.execute(
            "SELECT s.number, s.starts_at, s.ends_at FROM seasons s JOIN rankings r ON r.id = s.ranking_id "
            "WHERE r.slug = 'most-dreaded' ORDER BY s.number").fetchall()
        status = conn.execute("SELECT status FROM rankings WHERE slug = 'most-dreaded'").fetchone()["status"]
    assert status == "voting"
    assert (seasons[0]["starts_at"], seasons[0]["ends_at"]) == (t2, at("2027-03-01 00:00"))
    assert seasons[1]["starts_at"] == at("2027-03-01 00:00") and len(seasons) == 5
    assert forum.cycle("dragones", "most-dreaded", None, t2)["ranking"]["stage"] == "voting"

    # 6. Ya se puede votar por la lista final.
    assert store.record_vote(vote("v1", "rVotante1", "smaug", "2027-02-01 00:00",
                                  community="dragones", ranking="most-dreaded"))
    assert not store.record_vote(vote("v2", "rVotante2", "alduin", "2027-02-01 00:00",
                                      community="dragones", ranking="most-dreaded"))
    # (Las posiciones se leen "hasta ahora" y estas fechas son futuras: se
    # comprueba el veredicto de cada voto.)

    # 7. La huella de la lista se publica en XRPL y se comprueba.
    tx = "AB" * 32
    with pytest.raises(ForumError) as missing:
        forum.anchor(admin, "dragones", "most-dreaded", 1, tx, t2)
    assert code(missing) == "bad_anchor"
    chain.txs[tx] = {"validated": True, "meta": {"TransactionResult": "tesSUCCESS"},
                     "tx_json": {"Account": PROJECT, "TransactionType": "AccountSet",
                                 "Memos": [closed["memo"]]}}
    assert forum.anchor(admin, "dragones", "most-dreaded", 1, tx.lower(), t2)["verified"] is True
    rnd = forum.cycle("dragones", "most-dreaded", None, t2)["rounds"][0]
    assert rnd["list_verified"] is True and rnd["list_tx_hash"] == tx
    assert rnd["list_memo"] == closed["memo"]

    # 8. Al empezar la temporada 2 se abre sola la ronda de miembros nuevos.
    t3 = at("2027-03-02 12:00")
    cycle = forum.cycle("dragones", "most-dreaded", None, t3)
    assert cycle["current_round"]["number"] == 2
    assert cycle["current_round"]["kind"] == "new_members"
    assert cycle["current_round"]["opens_at"] == "2027-03-01T00:00:00Z"
    viserion = forum.nominate(fans[0], "dragones", "most-dreaded", "Viserion", "Faltaba en la primera lista", now=t3)
    with pytest.raises(ForumError) as member:
        forum.nominate(fans[1], "dragones", "most-dreaded", "smaug", "Otra vez, por si acaso", now=t3)
    assert code(member) == "already_member"
    t4 = at("2027-03-23 00:00")
    # Antes de cerrar la lista, votarlo no cuenta.
    assert not store.record_vote(vote("v3", "rVotante3", "viserion", "2027-03-10 00:00",
                                      community="dragones", ranking="most-dreaded"))
    forum.decide(ana, viserion["id"], "approve", "Bien argumentado", slug="viserion", now=t4)
    forum.close_round(admin, "dragones", "most-dreaded", t4)
    # El nuevo entra desde abajo, sin votos: su historia en la temporada 2
    # empieza al cerrar la lista.
    with pool.connection() as conn:
        joined = conn.execute(
            "SELECT rc.joined_at, rc.round_id IS NOT NULL AS from_round, "
            "(SELECT count(*) FROM standings st WHERE st.candidate_id = rc.id) AS history "
            "FROM ranking_candidates rc JOIN nodes n ON n.id = rc.node_id WHERE n.slug = 'viserion'").fetchone()
    assert joined["joined_at"] == t4 and joined["from_round"] and joined["history"] >= 1
    assert store.record_vote(vote("v4", "rVotante3", "viserion", "2027-03-24 00:00",
                                  community="dragones", ranking="most-dreaded"))

    actions = [e["action"] for e in forum.log(limit=100)]
    for expected in ("ranking_created", "nomination_approved", "nomination_merged", "nomination_rejected",
                     "round_closed", "list_anchored"):
        assert expected in actions


def test_the_founding_list_needs_enough_candidates(forum):
    t0 = at("2027-01-04 12:00")
    admin, fan = enter(forum, ADMIN, t0), enter(forum, FANS[0], t0)
    forum.create_ranking(admin, cat("kaiju"), "mas-fuerte", "¿Qué kaiju es el más fuerte?", galaxy="kaiju", now=t0)
    n = forum.nominate(fan, "kaiju", "mas-fuerte", "Godzilla", "El rey de los monstruos", now=t0)
    forum.decide(admin, n["id"], "approve", "Obvio", slug="godzilla", now=at("2027-01-20 00:00"))
    with pytest.raises(ForumError) as few:
        forum.close_round(admin, "kaiju", "mas-fuerte", at("2027-01-26 00:00"))
    assert code(few) == "too_few"
    # Mientras no cierre, otra ronda no se puede abrir.
    with pytest.raises(ForumError) as busy:
        forum.open_round(admin, "kaiju", "mas-fuerte", now=at("2027-01-26 00:00"))
    assert code(busy) == "round_open"


def test_curation_and_closing_recheck_names(pool, forum):
    from voteranking_indexer import catalog

    t0 = at("2027-01-04 12:00")
    admin, fan, otra = enter(forum, ADMIN, t0), enter(forum, FANS[0], t0), enter(forum, FANS[1], t0)
    forum.create_ranking(admin, cat("kaiju"), "mas-fuerte", "¿Qué kaiju es el más fuerte?", galaxy="kaiju", now=t0)
    rodan = forum.nominate(fan, "kaiju", "mas-fuerte", "Rodan", "Vuela rapidísimo", now=t0)
    forum.decide(admin, rodan["id"], "reject", "Faltan argumentos", now=t0)
    forum.nominate(otra, "kaiju", "mas-fuerte", "rodan", "Ahora sí con argumentos", now=t0)
    # Volver a aprobar la rechazada chocaría con la vigente del mismo nombre.
    with pytest.raises(ForumError) as again:
        forum.decide(admin, rodan["id"], "approve", "Cambié de idea", slug="rodan", now=t0)
    assert code(again) == "duplicate"

    for name in ("Godzilla", "Mothra"):
        n = forum.nominate(fan, "kaiju", "mas-fuerte", name, "Una leyenda de los kaiju", now=t0)
        forum.decide(admin, n["id"], "approve", "Cumple", slug=name.lower(), now=t0)
    pending = [n for n in forum.cycle("kaiju", "mas-fuerte", None, t0)["nominations"] if n["status"] == "pending"]
    for n in pending:
        forum.decide(admin, n["id"], "reject", "Repetido", now=t0)
    # Después de aprobar, alguien usó "godzilla" para otra cosa en la red.
    with pool.connection() as conn:
        catalog.add_node(conn, "comunidad", "godzilla", "Fans de Godzilla")
    with pytest.raises(ForumError) as clash:
        forum.close_round(admin, "kaiju", "mas-fuerte", at("2027-01-26 00:00"))
    assert code(clash) == "bad_slug"
    with pool.connection() as conn:
        assert conn.execute("SELECT kind FROM nodes WHERE slug = 'godzilla'").fetchone()["kind"] == "comunidad"


# ================= La API =================

def test_the_forum_api(store, forum):
    client = TestClient(create_app(store, forum=forum))
    assert client.get("/foro/yo").json()["member"] is None
    denied = client.post("/foro/hilos", json={"title": "Hola", "body": "Sin wallet"})
    assert denied.status_code == 401 and denied.json()["error"] == "login_required"

    token = client.post("/foro/entrar/practica", json={"address": PRACTICE}).json()["token"]
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get("/foro/yo", headers=headers).json()["member"]["address"] == PRACTICE
    thread = client.post("/foro/hilos", headers=headers, json={"title": "Hola foro", "body": "Primer mensaje"})
    assert thread.status_code == 200
    tid = thread.json()["id"]
    assert client.post(f"/foro/hilos/{tid}/mensajes", headers=headers, json={"body": "Segundo"}).status_code == 200
    assert len(client.get(f"/foro/hilos/{tid}").json()["posts"]) == 2
    assert client.get("/foro/hilos").json()[0]["title"] == "Hola foro"
    assert client.get("/foro/config").json()["practice_login"] is True
    # Un id que no cabe en la base es un dato malo (422), no una falla del servidor.
    huge = client.get(f"/foro/moderacion/registro?before={2**70}")
    assert huge.status_code == 422 and huge.json()["error"] == "bad_number"
    challenge = client.post("/foro/entrar/reto", json={"address": FANS[1]}).json()
    assert challenge["memo"]["Memo"]["MemoType"] == auth.CHALLENGE_MEMO_TYPE.encode().hex().upper()
    assert client.post("/foro/salir", headers=headers).json() == {"ok": True}
    assert client.get("/foro/yo", headers=headers).json()["member"] is None
    # Las escrituras no se abren a otros orígenes.
    preflight = client.options("/foro/hilos", headers={"Origin": "https://otro.example",
                                                         "Access-Control-Request-Method": "POST"})
    assert "POST" not in preflight.headers.get("access-control-allow-methods", "")


def test_team_sessions_last_twelve_hours(forum):
    """Una cookie de equipo robada da poderes por 12 horas, no por un mes (hallazgo A4)."""
    now = at("2027-01-04 12:00")
    with forum.pool.connection() as conn:
        admin = forum._open_session(conn, ADMIN, "wallet", now)
        fan = forum._open_session(conn, FANS[0], "wallet", now)
    assert forum.session(admin["token"], now + timedelta(hours=11))["role"] == "admin"
    assert forum.session(admin["token"], now + timedelta(hours=13)) is None
    assert forum.session(fan["token"], now + timedelta(days=29)) is not None
