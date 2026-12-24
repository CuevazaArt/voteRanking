"""La página "Mis votos": los rankings donde una wallet tiene votos vigentes."""

from datetime import datetime, timezone

from fastapi.testclient import TestClient

from voteranking_indexer import catalog
from voteranking_indexer.api import create_app
from voteranking_indexer.forum import Forum

from conftest import vote


def _segundo_ranking(pool) -> None:
    """wizards/mas-sabio: otro ranking de la misma comunidad, con una temporada abierta."""
    with pool.connection() as conn:
        catalog.load(conn, {
            "nodes": [
                {"kind": "comunidad", "slug": "wizards"},
                {"kind": "candidato", "slug": "merlin"},
                {"kind": "candidato", "slug": "gandalf"},
            ],
            "rankings": [{
                "community": "wizards", "slug": "mas-sabio", "title": "¿Qué mago es el más sabio?",
                "status": "consolidated", "joined_at": "2026-05-01T00:00:00Z",
                "seasons": [{"number": 1, "starts_at": "2026-07-01T00:00:00Z"}],
                "candidates": ["merlin", "gandalf"],
            }],
        })


def test_wallet_rankings_gathers_every_ranking_of_the_wallet(store, pool, magos):
    _segundo_ranking(pool)
    store.ingest("xrpl-testnet", [
        vote("A", "w1", "gandalf", "2026-08-01 10:00"),
        vote("B", "w1", "gandalf", "2026-08-01 10:05", amount=1000),          # su primer voto pagado
        vote("C", "w2", "merlin", "2026-08-01 10:10"),
        vote("D", "w1", "merlin", "2026-08-02 09:00", ranking="mas-sabio"),
        vote("E", "w3", "merlin", "2026-08-02 09:30", ranking="mas-sabio"),
    ], None)

    mine = store.wallet_rankings("w1")
    assert (mine["wallet"], mine["chain"]) == ("w1", "xrpl-testnet")
    # El ranking del voto más reciente va primero.
    assert [(r["community"], r["ranking"]) for r in mine["rankings"]] == [
        ("wizards", "mas-sabio"), ("wizards", "most-powerful"),
    ]
    sabio, poderoso = mine["rankings"]
    assert (sabio["title"], sabio["season"], sabio["season_ends_at"]) == ("¿Qué mago es el más sabio?", 1, None)
    assert sabio["status"]["free_vote"]["candidate"] == "merlin"
    assert [(r["candidate"], r["votes"]) for r in sabio["rows"]] == [("merlin", 2), ("gandalf", 0)]
    # Cada ranking trae el estado de la wallet y la tabla completa, como en su propia página.
    assert poderoso["season"] == 2
    assert poderoso["status"] == store.wallet_status("w1", "wizards", "most-powerful")
    assert (poderoso["status"]["votes"], poderoso["status"]["paid_votes"]) == (2, 1)
    assert poderoso["rows"] == store.ranking("wizards", "most-powerful")
    assert [(r["candidate"], r["votes"]) for r in poderoso["rows"]][:2] == [("gandalf", 2), ("merlin", 1)]
    assert poderoso["last_vote"] < sabio["last_vote"]

    # Otra wallet solo ve lo suyo; una que no ha votado, nada.
    assert [r["ranking"] for r in store.wallet_rankings("w2")["rankings"]] == ["most-powerful"]
    assert store.wallet_rankings("nadie")["rankings"] == store.wallet_rankings("nadie")["voted"] == []
    # En otra cadena la misma dirección es otra wallet.
    assert store.wallet_rankings("w1", chain="otra-cadena")["rankings"] == []


def test_a_fan_who_voted_everywhere_gets_every_ranking(store, pool, magos):
    """Hay más de 40 rankings abiertos: la lista ya no se corta en 30."""
    slugs = [f"r{n:02}" for n in range(45)]
    with pool.connection() as conn:
        catalog.load(conn, {
            "nodes": [{"kind": "comunidad", "slug": "wizards"}, {"kind": "candidato", "slug": "merlin"},
                      {"kind": "candidato", "slug": "gandalf"}],
            "rankings": [{
                "community": "wizards", "slug": slug, "title": slug, "status": "consolidated",
                "joined_at": "2026-05-01T00:00:00Z", "seasons": [{"number": 1, "starts_at": "2026-07-01T00:00:00Z"}],
                "candidates": ["merlin", "gandalf"],
            } for slug in slugs],
        })
    store.ingest("xrpl-testnet", [
        vote(f"V{n}", "w1", "merlin", f"2026-08-01 10:{n:02}", ranking=slug) for n, slug in enumerate(slugs)
    ], None)
    mine = store.wallet_rankings("w1")
    assert [r["ranking"] for r in mine["rankings"]] == slugs[::-1]
    assert [v["ranking"] for v in mine["voted"]] == slugs[::-1]
    # El límite corta el detalle, nunca la cuenta de dónde ya votó.
    short = store.wallet_rankings("w1", limit=2)
    assert [r["ranking"] for r in short["rankings"]] == ["r44", "r43"]
    assert len(short["voted"]) == 45


def test_wallet_rankings_leaves_out_closed_seasons_and_moved_votes(store, magos):
    store.ingest("xrpl-testnet", [
        vote("VIEJO", "w1", "merlin", "2026-06-10 10:00"),                     # temporada 1, ya cerrada
        vote("A", "w2", "merlin", "2026-08-01 10:00"),
        vote("B", "w2", "dumbledore", "2026-08-01 12:00", move=True),          # movió su voto gratis
        vote("NO", "w3", "saruman", "2026-08-01 12:30"),                       # no compite: no contó
    ], None)
    # Solo cuenta la temporada que corre: el voto de junio ya no aparece.
    assert store.wallet_rankings("w1")["rankings"] == []
    # Un voto movido aparece una sola vez, donde está ahora.
    moved = store.wallet_rankings("w2")["rankings"]
    assert len(moved) == 1
    assert moved[0]["status"]["by_candidate"] == [
        {"candidate": "dumbledore", "votes": 1, "free": True, "last_tx": "B"}]
    # Un pago que no contó no crea nada.
    assert store.wallet_rankings("w3")["rankings"] == []


def test_only_the_owner_gets_the_list(store, pool, magos):
    _segundo_ranking(pool)
    ana = "rFanAnaXXXXXXXXXXXXXXXXXXXXXXX"
    forum = Forum(pool)
    client = TestClient(create_app(store, forum=forum))
    store.ingest("xrpl-testnet", [
        vote("A", ana, "gandalf", "2026-08-01 10:00"),
        vote("D", ana, "merlin", "2026-08-02 09:00", ranking="mas-sabio"),
        vote("E", "w2", "merlin", "2026-08-02 09:00"),
    ], None)
    # Nadie más la recibe, tenga o no el voto oculto; y sin sesión, tampoco.
    refused = client.get(f"/wallets/{ana}/votes")
    assert (refused.status_code, refused.json()["error"]) == (403, "owner_only")
    assert "rankings" not in refused.json()
    assert client.get("/foro/cuenta/votos").status_code == 401
    assert client.get("/foro/cuenta/votos/wizards/most-powerful").status_code == 401

    with pool.connection() as conn:
        token = forum._open_session(conn, ana, "wallet", datetime.now(timezone.utc))["token"]
    auth = {"Authorization": f"Bearer {token}"}
    found = client.get("/foro/cuenta/votos", headers=auth).json()
    assert (found["wallet"], found["sanction"]) == (ana, None)
    assert [r["ranking"] for r in found["rankings"]] == ["mas-sabio", "most-powerful"]
    assert found["rankings"][0]["rows"][0]["candidate"] == "merlin"
    # El límite se respeta y nunca baja de uno.
    assert [r["ranking"] for r in client.get("/foro/cuenta/votos?limit=1", headers=auth).json()["rankings"]] == ["mas-sabio"]
    assert len(client.get("/foro/cuenta/votos?limit=0", headers=auth).json()["rankings"]) == 1
    # Preguntar por otra wallet no la cambia: manda la sesión.
    assert client.get("/foro/cuenta/votos?wallet=w2", headers=auth).json()["wallet"] == ana
    assert client.get("/foro/yo").json()["account"]["owner_votes"] is True
