"""Freno de lecturas y caché corto (limits.py, cache.py; hallazgo A3 de la revisión de ataques)."""

import asyncio
import time

import httpx
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.cache import ReadCache, cacheable, key_of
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


# ---- Lo que mantenía despierta la base (30 de diciembre de 2026, docs/DATOS_EN_RED.md, sección 6) ----

def test_the_marks_of_the_site_do_not_make_another_question(store, magos):
    """La web pide otra vez lo vencido con `vuelta` en la dirección (frontend/lib/alDia.ts): antes esa
    segunda lectura no encontraba la guardada y volvía a la base."""
    client = TestClient(create_app(store, _settings()))
    assert client.get("/topics/most-powerful?v=2").headers["x-vr-cache"] == "miss"
    for marked in ("?v=2&vuelta=118", "?vuelta=119&v=2", ""):
        assert client.get(f"/topics/most-powerful{marked}").headers["x-vr-cache"] == "hit", marked
    # El idioma y la vista sí cambian la respuesta.
    assert client.get("/topics/most-powerful?v=2&vuelta=118&lang=es").headers["x-vr-cache"] == "miss"
    # Y un voto se ve igual de pronto, también en la lectura marcada.
    store.ingest("xrpl-testnet", [vote("A", "w1", "merlin", "2026-08-01 10:00")], None)
    fresh = client.get("/topics/most-powerful?v=2&vuelta=120")
    assert fresh.headers["x-vr-cache"] == "miss"
    assert {r["candidate"]: r["votes"] for r in fresh.json()}["merlin"] == 1


def test_two_visits_at_once_cost_one_read(store, magos, monkeypatch):
    app = create_app(store, _settings())
    reads, everyone = [], store.everyone

    def slow():
        reads.append(1)
        time.sleep(0.2)
        return everyone()

    monkeypatch.setattr(store, "everyone", slow)

    async def both():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://lector") as site:
            return await asyncio.gather(site.get("/everyone?v=2"), site.get("/everyone?v=2&vuelta=7"), site.get("/everyone"))

    answers = asyncio.run(both())
    assert len(reads) == 1 and sorted(a.headers["x-vr-cache"] for a in answers) == ["hit", "hit", "miss"]
    assert answers[0].json() == answers[1].json() == answers[2].json()


def test_a_question_that_fails_does_not_block_the_next_one(store, magos):
    client = TestClient(create_app(store, _settings()))
    assert [client.get("/topics/nada/info").status_code for _ in range(2)] == [404, 404]


def test_the_map_waits_for_a_change_not_for_a_minute():
    clock = [0.0]
    cache = ReadCache(ttl=60, clock=lambda: clock[0])
    cache.put(key_of("/network", [("v", "2"), ("lang", "es")]), 1, b"mapa", "application/json")
    cache.put(key_of("/trends", [("days", "7")]), 1, b"tendencias", "application/json")
    clock[0] = 61
    assert cache.get("/network?lang=es", 1) and cache.get("/trends?days=7", 1) is None
    assert cache.get("/network?lang=es", 2) is None  # alguien escribió: se descarta
