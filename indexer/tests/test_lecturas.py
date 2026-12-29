"""Freno de lecturas y caché corto (limits.py, cache.py; hallazgo A3 de la revisión de ataques)."""

from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.cache import ReadCache, cacheable
from voteranking_indexer.config import Settings
from voteranking_indexer.forum import Forum

from conftest import vote


def _settings(**changes) -> Settings:
    base = dict(project_account="rProyecto", xrpl_url="", cost_unit_drops=1000, poll_seconds=5)
    return Settings(**{**base, **changes})


def test_what_can_be_cached():
    assert cacheable("/topics") and cacheable("/topics/most-powerful") and cacheable("/home")
    assert cacheable("/search")
    # La wallet de alguien, el veredicto de un voto y el foro se ven al instante.
    assert not cacheable("/topics/most-powerful/wallet/w1")
    assert not cacheable("/votes/xrpl-testnet/ABC")
    assert not cacheable("/jury-room/threads")
    assert not cacheable("/wallets/w1/votes")


def test_cache_expires_and_forgets_old_versions():
    clock = [0.0]
    cache = ReadCache(ttl=10, max_entries=2, clock=lambda: clock[0])
    cache.put("a", 1, b"uno", "application/json")
    assert cache.get("a", 1) == (b"uno", "application/json")
    assert cache.get("a", 2) is None          # cambió algo: se descarta
    cache.put("a", 2, b"dos", "application/json")
    clock[0] = 11
    assert cache.get("a", 2) is None          # venció
    for k in "xyz":
        cache.put(k, 1, b"", "application/json")
    assert cache.get("x", 1) is None          # tope: se olvida la más vieja
    assert ReadCache(ttl=0).get("a", 1) is None


def test_public_reads_come_from_memory_until_a_vote_lands(store, magos):
    client = TestClient(create_app(store, _settings()))
    first = client.get("/topics/most-powerful")
    assert first.headers["x-vr-cache"] == "miss"
    again = client.get("/topics/most-powerful")
    assert again.headers["x-vr-cache"] == "hit" and again.json() == first.json()
    # Otra pregunta (otros parámetros) es otra entrada.
    assert client.get("/topics/most-powerful?view=alltime").headers["x-vr-cache"] == "miss"
    # Un voto nuevo descarta lo guardado: nadie ve la tabla vieja después de votar.
    store.ingest("xrpl-testnet", [vote("A", "w1", "merlin", "2026-08-01 10:00")], None)
    fresh = client.get("/topics/most-powerful")
    assert fresh.headers["x-vr-cache"] == "miss"
    assert {r["candidate"]: r["votes"] for r in fresh.json()}["merlin"] == 1
    # La wallet de alguien nunca se guarda.
    assert "x-vr-cache" not in client.get("/topics/most-powerful/wallet/w1").headers


def test_reads_have_a_limit_per_visitor_but_not_the_site_server(store, magos):
    client = TestClient(create_app(store, _settings(reads_per_minute=3, searches_per_minute=1, bridge_key="llave")))
    who = {"X-Forwarded-For": "198.51.100.7, 10.0.0.1"}
    assert [client.get("/topics", headers=who).status_code for _ in range(4)] == [200, 200, 200, 429]
    # Otro visitante tiene su propio cupo.
    assert client.get("/topics", headers={"X-Forwarded-For": "198.51.100.8"}).status_code == 200
    # La búsqueda tiene su cupo aparte, más corto.
    other = {"X-Forwarded-For": "198.51.100.9"}
    assert [client.get("/search?q=mer&v=2", headers=other).status_code for _ in range(2)] == [200, 429]
    # El servidor de la web, con la llave del puente, lee por todos sin límite.
    bridge = {**who, "X-VR-Puente": "llave"}
    assert all(client.get("/topics", headers=bridge).status_code == 200 for _ in range(5))
    # Cuando lee para una persona (el puente del foro), el cupo es el de ella y no uno de todas.
    ana = {**bridge, "X-VR-Visitante": "203.0.113.7"}
    assert [client.get("/topics", headers=ana).status_code for _ in range(4)] == [200, 200, 200, 429]
    assert client.get("/topics", headers=ana).json()["error"] == "slow_down"
    assert client.get("/topics", headers={**bridge, "X-VR-Visitante": "203.0.113.8"}).status_code == 200
    # Sin la llave, decir que se lee para otra persona no sirve de nada.
    assert client.get("/topics", headers={**who, "X-VR-Visitante": "203.0.113.9"}).status_code == 429
    # La salud siempre contesta.
    assert client.get("/health", headers=who).status_code == 200


def test_a_null_character_is_bad_data_and_not_a_failure(store, magos):
    client = TestClient(create_app(store, _settings()), raise_server_exceptions=False)
    assert client.get("/topics/most-powerful/wallet/w1%00").status_code == 422


def test_a_write_forgets_the_cache(store, magos, pool):
    forum = Forum(pool, practice_login=True)
    client = TestClient(create_app(store, _settings(), forum=forum))
    # Quien no ha entrado puede pedir un reto o salir las veces que quiera: el caché sigue.
    client.get("/topics")
    client.post("/jury-room/sign-in/challenge", json={"address": "rPracticaFanXXXXXXXXXXXXXXXXX"})
    client.post("/jury-room/sign-out")
    assert client.get("/topics").headers["x-vr-cache"] == "hit"
    token = forum.practice_login("rPracticaFanXXXXXXXXXXXXXXXXX")["token"]
    said = client.post("/jury-room/threads", headers={"Authorization": f"Bearer {token}"},
                       json={"kind": "discussion", "title": "A thread", "body": "Hello"})
    assert said.status_code < 300, said.text
    assert client.get("/topics").headers["x-vr-cache"] == "miss"
