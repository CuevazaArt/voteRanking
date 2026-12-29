"""Una base vacía se llena sola con el catálogo fundador (catalog.found, docs/CATALOGOS.md)."""

from importlib.resources import files

from fastapi.testclient import TestClient

from voteranking_indexer import catalog, paradigma
from voteranking_indexer.__main__ import check_catalogs
from voteranking_indexer.api import create_app
from voteranking_indexer.traduccion import Limits, Translations, load_entries

from conftest import magos  # noqa: F401 (es un fixture)

GC, GR = paradigma.SITE_GALAXY, paradigma.GRAND_RANKING


def counts(conn) -> dict:
    return conn.execute(
        "SELECT (SELECT count(*) FROM topics) AS topics, "
        "       (SELECT count(*) FROM nodes WHERE kind = 'candidate') AS candidates, "
        "       (SELECT count(*) FROM nodes WHERE kind = 'category') AS categories, "
        "       (SELECT count(*) FROM votes) AS votes, (SELECT count(*) FROM translations) AS translations").fetchone()


def test_an_empty_database_fills_itself_once(pool, store):
    with pool.connection() as conn:
        loaded = catalog.found(conn)
    assert loaded["topics"] == 43
    with pool.connection() as conn:
        first = counts(conn)
        assert catalog.found(conn) is None  # la segunda vez ya no está vacía
        assert counts(conn) == first
    assert (first["topics"], first["candidates"], first["categories"], first["votes"]) == (43, 276, 25, 0)
    assert first["translations"] == loaded["translations"] > 3000

    api = TestClient(create_app(store))
    home = api.get("/home?v=2").json()
    assert home["title"] == "Which category matters most to you?"
    assert len(home["rows"]) == 25 and home["total_votes"] == 0
    # Cada categoría trae un tema con su galaxia; ninguna queda vacía.
    assert all(r["category"] and r["votes"] == 0 for r in home["rows"])
    network = api.get("/network?v=2").json()
    galaxies = {n["slug"]: n["name"] for n in network["nodes"] if n["kind"] == "galaxy"}
    assert len(galaxies) == 10 and galaxies["languages"] == "Languages" and GC not in galaxies
    assert "veteran-languages" not in {n["slug"] for n in network["nodes"]}
    names = {n["id"]: n["slug"] for n in network["nodes"] + network["topics"]}
    inside = {(names[e["source"]], names[e["target"]]) for e in network["edges"] if e["type"] == "belongs-to"}
    # C está en un tipo, dentro de una clase, dentro de una categoría, dentro de una galaxia.
    assert {("c", "c-family"), ("c-family", "systems-languages"), ("systems-languages", "programming-languages"),
            ("programming-languages", "languages"), ("cobol", "programming-languages")} <= inside
    # Todo lo que se ve en el mapa cuelga de algo.
    assert {n["slug"] for n in network["nodes"] if n["kind"] not in ("galaxy", "dimension")} == {a for a, _ in inside}


def test_a_founded_site_speaks_the_six_languages(pool, store):
    with pool.connection() as conn:
        catalog.found(conn)
    tr = Translations(pool, None, Limits())
    title = {lang: tr.localize(store.home(), lang)["title"] for lang in ("es", "ja", "ko", "pt", "de")}
    assert title["es"] == "¿Qué categoría te importa más?" and len(set(title.values())) == 5


FRASES = ("“Few understand”", "“Not your keys, not your coins”", "“To the moon”", "“wen”")


def test_the_crypto_phrases_stay_in_english_everywhere(pool, store):
    """En los seis idiomas, con las comillas de cada uno. La migración 0160 deja igual una base de antes."""
    letras = str.maketrans("", "", "“”„«»「」")
    with pool.connection() as conn:
        catalog.found(conn)

        def dichas():
            return {(r["lang"], r["source_text"]): r["text"] for r in conn.execute(
                "SELECT lang, source_text, text FROM translations WHERE source_text = ANY(%s)", (list(FRASES),))}
        nuevas = dichas()
        assert nuevas[("es", "“To the moon”")] == "«To the moon»"
        assert all(text.translate(letras) == source.translate(letras) for (_, source), text in nuevas.items())

        antes = {"es": "«A la luna»", "ja": "「To the moon（月まで）」", "ko": "“투 더 문”"}
        load_entries(conn, [{"source": "“To the moon”", "lang": lang, "text": text} for lang, text in antes.items()], "m")
        load_entries(conn, [{"source": "“Few understand”", "lang": "pt", "text": "“Poucos entendem”"}], "m")
        total = conn.execute("SELECT count(*) AS n FROM translations").fetchone()["n"]
        conn.execute((files("voteranking_indexer") / "migrations" / "0160_frases_cripto_en_ingles.sql").read_text("utf-8"))
        assert dichas() == nuevas
        assert conn.execute("SELECT count(*) AS n FROM translations").fetchone()["n"] == total - 2


def test_a_database_with_something_is_never_touched(pool, magos):  # noqa: F811
    with pool.connection() as conn:
        before = counts(conn)
        assert catalog.found(conn) is None
        assert counts(conn) == before


def test_the_founding_files_pass_the_checker_together():
    from pathlib import Path

    folder = Path(catalog.__file__).parent / "fundacion"
    paths = sorted(str(p) for p in folder.glob("*.json"))
    assert len(check_catalogs(paths)) == len(catalog.founding()) == 3
