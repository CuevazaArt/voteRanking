"""La huella diaria (huella.py): no guarda la dirección, rota y no se deshace."""

from __future__ import annotations

import hashlib
import hmac
from datetime import datetime, timedelta, timezone

import pytest

from voteranking_indexer.huella import DailyPrint, forget_old_salts, network_of

T0 = datetime(2026, 12, 21, 23, 30, tzinfo=timezone.utc)
HOME = "203.0.113.7"


@pytest.fixture
def prints():
    return DailyPrint("llave", "reporte")


def test_same_person_same_day_and_another_print_the_next_day(pool, prints):
    with pool.connection() as conn:
        today = prints.today(conn, HOME, T0)
        assert prints.today(conn, HOME, T0 - timedelta(hours=20)) == today
        assert prints.today(conn, "203.0.113.8", T0) != today
        tomorrow = prints.today(conn, HOME, T0 + timedelta(hours=1))
        assert tomorrow != today
        # Para contar 24 horas se puede calcular también la de ayer.
        assert prints.last_day(conn, HOME, T0 + timedelta(hours=1)) == [tomorrow, today]
    assert HOME not in today and len(today) == 32


def test_the_key_alone_does_not_undo_a_print(pool, prints):
    """Quien tenga la llave y la fecha no puede probar direcciones: falta la sal."""
    with pool.connection() as conn:
        today = prints.today(conn, HOME, T0)
    guess = hmac.new(b"llave", f"reporte:{T0.date().isoformat()}:{HOME}".encode(), hashlib.sha256).hexdigest()[:32]
    assert guess != today


def test_the_salt_is_random_and_gone_in_two_days(pool, prints):
    with pool.connection() as conn:
        today = prints.today(conn, HOME, T0)
        prints.today(conn, HOME, T0 + timedelta(days=1))
        days = [r["day"] for r in conn.execute("SELECT day FROM daily_salts ORDER BY day")]
        assert days == [T0.date(), (T0 + timedelta(days=1)).date()]
        prints.today(conn, HOME, T0 + timedelta(days=2))
        assert conn.execute("SELECT count(*) AS n FROM daily_salts WHERE day = %s", (T0.date(),)).fetchone()["n"] == 0
        # Perdida la sal, ni el propio servidor vuelve a sacar la huella de ese día.
        assert prints.today(conn, HOME, T0) != today
        assert forget_old_salts(conn, T0 + timedelta(days=9)) >= 1


def test_each_use_has_its_own_print(pool, prints):
    with pool.connection() as conn:
        assert DailyPrint("llave", "visitante").today(conn, HOME, T0) != prints.today(conn, HOME, T0)


@pytest.mark.parametrize("a, b, same", [
    ("2001:db8:1:2:aaaa::1", "2001:db8:1:2:bbbb::9", True),   # el mismo aparato, otra dirección
    ("2001:db8:1:2::1", "2001:db8:1:3::1", False),
    ("::ffff:203.0.113.7", HOME, True),
    (HOME, "203.0.113.8", False),
    ("directo", "directo", True),
])
def test_ipv6_counts_by_home_network(a, b, same):
    assert (network_of(a) == network_of(b)) is same
