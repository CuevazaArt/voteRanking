"""La migración 0036 cambia nombres, no datos: una base con votos queda contando lo mismo."""

import uuid

import pytest

from voteranking_indexer import db

from conftest import _test_url

LAST_OLD = "0035_la_nota_nombra_el_tema.sql"


@pytest.fixture
def old_base():
    """Una base como la de antes de la 0036: una galaxia, una familia por dimensión y otra por región, y un voto."""
    schema = f"vr_test_{uuid.uuid4().hex[:12]}"
    admin = db.open_pool(_test_url(), max_size=1)
    with admin.connection() as conn:
        conn.execute(f"CREATE SCHEMA {schema}")
    pool = db.open_pool(_test_url(), schema=schema)
    try:
        with pool.connection() as conn:
            conn.execute("CREATE TABLE schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())")
            for name, sql in db.migration_files():
                if name > LAST_OLD:
                    break
                conn.execute(sql)
                conn.execute("INSERT INTO schema_migrations (version) VALUES (%s)", (name,))
            conn.execute(
                "INSERT INTO nodes (kind, slug, name) VALUES ('comunidad', 'voteranking', 'v'), ('comunidad', 'science', 's'), "
                "('categoria', 'astronomy', 'a'), ('candidato', 'saturn', 'Saturn'), ('dimension', 'beauty', 'b'), ('region', 'region-ja', 'ja')")
            node = {r["slug"]: r["id"] for r in conn.execute("SELECT slug::text, id FROM nodes")}
            # Sin el lazo de la categoría a su galaxia: antes la galaxia se guardaba en el tema.
            add = ("INSERT INTO rankings (community_id, slug, title, anchor_node_id, dimension_id, general_ranking_id, "
                   "region_id, group_ranking_id, status) VALUES (%s, %s, 'x', %s, %s, %s, %s, %s, 'voting') RETURNING id")
            science, astronomy = node["science"], node["astronomy"]
            conn.execute(add, (node["voteranking"], "grand-ranking", node["voteranking"], None, None, None, None))
            planet = conn.execute(add, (science, "planet", astronomy, None, None, None, None)).fetchone()["id"]
            conn.execute(add, (science, "prettiest", astronomy, node["beauty"], planet, None, None))
            star = conn.execute(add, (science, "star", astronomy, None, None, None, None)).fetchone()["id"]
            conn.execute(add, (science, "star-ja", astronomy, None, None, node["region-ja"], star))
            season = conn.execute("INSERT INTO seasons (ranking_id, number, starts_at) VALUES (%s, 1, '2026-06-01') RETURNING id",
                                  (planet,)).fetchone()["id"]
            member = conn.execute("INSERT INTO ranking_candidates (ranking_id, node_id, joined_at) VALUES (%s, %s, '2026-06-01') "
                                  "RETURNING id", (planet, node["saturn"])).fetchone()["id"]
            wallet = conn.execute("INSERT INTO wallets (chain, address, first_seen_at) VALUES ('xrpl-testnet', 'rAna', '2026-06-02') "
                                  "RETURNING id").fetchone()["id"]
            conn.execute("INSERT INTO chain_votes (chain, tx_hash, block, close_time, wallet_id, amount, memo_version, ranking, "
                         "candidate, memo) VALUES ('xrpl-testnet', 'A', 1, '2026-06-02', %s, 1, 2, 'planet', 'saturn', '{}')", (wallet,))
            conn.execute("INSERT INTO votes (chain, tx_hash, wallet_id, cast_at, accepted, ranking_id, season_id, candidate_id, kind, "
                         "vote_number, cost, weight) VALUES ('xrpl-testnet', 'A', %s, '2026-06-02', true, %s, %s, %s, 'free', 1, 0, 1)",
                         (wallet, planet, season, member))
        yield pool
    finally:
        pool.close()
        with admin.connection() as conn:
            conn.execute(f"DROP SCHEMA {schema} CASCADE")
        admin.close()


def test_the_new_names_keep_every_vote_and_family(old_base):
    assert db.migrate(old_base) == [n for n, _ in db.migration_files() if n > LAST_OLD]
    with old_base.connection() as conn:
        topics = {r["slug"]: (r["galaxy"], r["category"], r["main"]) for r in conn.execute(
            "SELECT t.slug::text, g.slug::text AS galaxy, c.slug::text AS category, m.slug::text AS main FROM topics t "
            "JOIN topic_galaxies g ON g.topic_id = t.id LEFT JOIN nodes c ON c.id = t.category_id "
            "LEFT JOIN topics m ON m.id = t.main_topic_id")}
        assert topics == {
            "grand-ranking": ("voteranking", None, None),
            "planet": ("science", "astronomy", None), "prettiest": ("science", "astronomy", "planet"),
            "star": ("science", "astronomy", None), "star-ja": ("science", "astronomy", "star"),
        }
        assert conn.execute("SELECT votes FROM season_standings").fetchone()["votes"] == 1
        assert conn.execute("SELECT topic, candidate FROM chain_votes").fetchone() == {"topic": "planet", "candidate": "saturn"}
        kinds = {(r["type"], r["source"] == r["target"]) for r in conn.execute("SELECT type, source, target FROM network_edges")}
        assert {"dimension-of", "region-of", "belongs-to", "competes-in"} <= {k for k, _ in kinds}


def test_no_old_name_is_left_in_the_base(pool):
    """Ni en tablas, ni en columnas, ni en índices, reglas y triggers. Quedan el Fan Ranking, que es un nombre
    propio, el Gran Ranking y lo que dijo la cadena antes de la nota v2 (`chain_votes.community`, y su copia en el archivo)."""
    with pool.connection() as conn:
        names = [r["n"] for r in conn.execute(
            "SELECT table_name || '.' || column_name AS n FROM information_schema.columns WHERE table_schema = current_schema() "
            "UNION SELECT indexname FROM pg_indexes WHERE schemaname = current_schema() "
            "UNION SELECT conname FROM pg_constraint WHERE connamespace = current_schema()::regnamespace "
            "UNION SELECT t.tgname FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid "
            "  WHERE c.relnamespace = current_schema()::regnamespace AND NOT t.tgisinternal")]
    allowed = {"forum_members.fan_ranking_at", "chain_votes.community", "archived_votes.community", "topic_candidates_grand_ranking",
               "forum_members_hidden_not_ranked"}
    old = [n for n in names if any(w in n for w in ("ranking", "nominat", "community", "anchor", "candidate_label")) and n not in allowed]
    assert old == []
