"""El ciclo de vida de un ranking: reglas de fechas, sin base de datos."""

from __future__ import annotations

import hashlib
from datetime import datetime, timezone

import pytest

from voteranking_indexer import ciclo


def at(text: str) -> datetime:
    return datetime.fromisoformat(text).replace(tzinfo=timezone.utc)


def test_a_round_has_nomination_then_curation_then_closes():
    r = ciclo.plan_round(2, "2027-03-01T00:00:00Z")
    assert r.as_dict() == {
        "number": 2,
        "opens_at": "2027-03-01T00:00:00Z",
        "nominations_close_at": "2027-03-15T00:00:00Z",
        "closes_at": "2027-03-22T00:00:00Z",
    }
    assert r.phase(at("2027-02-28 23:59")) == ciclo.UPCOMING
    assert r.phase(at("2027-03-01 00:00")) == ciclo.NOMINATION
    assert r.phase(at("2027-03-14 23:59")) == ciclo.NOMINATION
    assert r.phase(at("2027-03-15 00:00")) == ciclo.CURATION
    assert r.phase(at("2027-03-22 00:00")) == ciclo.CLOSED


def test_bad_round_numbers_and_durations_are_rejected():
    with pytest.raises(ValueError):
        ciclo.plan_round(0, "2027-03-01T00:00:00Z")
    with pytest.raises(ValueError):
        ciclo.plan_round(1, "2027-03-01T00:00:00Z", nomination_days=0)


def test_one_new_member_round_at_each_season_start():
    rounds = ciclo.new_member_rounds(["2027-06-01T00:00:00Z", "2027-03-01T00:00:00Z"])
    assert [(r.number, ciclo.iso(r.opens_at)) for r in rounds] == [
        (2, "2027-03-01T00:00:00Z"), (3, "2027-06-01T00:00:00Z"),
    ]


def test_old_rounds_without_nomination_end_follow_the_paradigm():
    r = ciclo.round_from_row({"number": 1, "opens_at": at("2026-12-01 00:00"),
                              "closes_at": at("2026-12-05 00:00")})
    # La postulación no puede pasar del cierre de la lista.
    assert ciclo.iso(r.nominations_close_at) == "2026-12-05T00:00:00Z"


def test_first_season_runs_until_the_next_quarter_boundary():
    assert ciclo.first_season_after("2027-01-10T12:00:00Z") == {
        "number": 1, "starts_at": "2027-01-10T12:00:00Z", "ends_at": "2027-03-01T00:00:00Z",
    }
    # A menos de 2 semanas de la frontera se alarga un trimestre.
    assert ciclo.first_season_after("2027-02-20T00:00:00Z")["ends_at"] == "2027-06-01T00:00:00Z"
    # Justo en la frontera, un trimestre completo.
    assert ciclo.first_season_after("2027-03-01T00:00:00Z")["ends_at"] == "2027-06-01T00:00:00Z"


def test_stage_follows_the_cycle():
    founding = ciclo.plan_round(1, "2027-01-01T00:00:00Z")
    first = ciclo.first_season_after(founding.closes_at)
    seasons = [first]
    assert ciclo.stage([founding], [], at("2026-12-31 00:00")) == "nomination"
    assert ciclo.stage([founding], [], at("2027-01-05 00:00")) == "nomination"
    assert ciclo.stage([founding], [], at("2027-01-16 00:00")) == "curation"
    # La curación terminó pero la lista sigue sin cerrar: sigue en curación.
    assert ciclo.stage([founding], [], at("2027-01-30 00:00")) == "curation"
    assert ciclo.stage([founding], seasons, at("2027-01-23 00:00")) == "voting"
    assert ciclo.stage([founding], seasons, at("2027-03-01 00:00")) == "consolidated"
    # Un ranking cargado del catálogo, sin rondas pero con temporadas.
    assert ciclo.stage([], [{"number": 1, "starts_at": "2026-12-01T00:00:00Z", "ends_at": None}],
                       at("2027-01-01 00:00")) == "voting"


def test_list_hash_is_reproducible_by_anyone():
    text = ciclo.list_text("wizards", "most-powerful", 2, "2027-03-22T00:00:00Z",
                           ["zatanna", "merlin", "merlin"])
    assert text == "voteRanking/lista/v1|wizards|most-powerful|2|2027-03-22T00:00:00Z\nmerlin\nzatanna"
    digest = ciclo.list_hash("wizards", "most-powerful", 2, "2027-03-22T00:00:00Z", ["merlin", "zatanna"])
    assert digest == hashlib.sha256(text.encode()).hexdigest()
    memo = ciclo.list_memo("wizards", "most-powerful", 2, digest)
    assert memo["type"] == "voteRanking/lista/v1"
    assert memo["data"] == f'{{"c":"wizards","r":"most-powerful","n":2,"h":"{digest}"}}'


def test_check_anchor_accepts_only_the_project_publishing_this_list():
    digest = ciclo.list_hash("dragones", "most-dreaded", 1, "2027-01-26T10:00:00Z", ["smaug", "drogon"])
    memo = ciclo.list_memo_hex("dragones", "most-dreaded", 1, digest)
    good = {"validated": True, "meta": {"TransactionResult": "tesSUCCESS"},
            "tx_json": {"Account": "rProyecto", "TransactionType": "AccountSet", "Memos": [memo]}}
    assert ciclo.check_anchor(good, "rProyecto", "dragones", "most-dreaded", 1, digest) is None
    # API v1: la transacción viene arriba, sin tx_json.
    v1 = {"validated": True, "meta": {"TransactionResult": "tesSUCCESS"}, **good["tx_json"]}
    assert ciclo.check_anchor(v1, "rProyecto", "dragones", "most-dreaded", 1, digest) is None

    def broken(**changes):
        tx = {**good["tx_json"], **changes.pop("tx", {})}
        return ciclo.check_anchor({**good, "tx_json": tx, **changes}, "rProyecto", "dragones",
                                  "most-dreaded", 1, digest)

    assert "validated" in broken(validated=False)
    assert "succeed" in broken(meta={"TransactionResult": "tecNO_DST"})
    assert "project account" in broken(tx={"Account": "rOtro"})
    assert "changes nothing" in broken(tx={"SetFlag": 8})
    assert "changes nothing" in broken(tx={"Flags": 0x00010000})  # pedir etiqueta de destino
    assert broken(tx={"Flags": 0x80000000}) is None
    assert "changes nothing" in broken(tx={"TransactionType": "Payment"})
    other = ciclo.list_memo_hex("dragones", "most-dreaded", 2, digest)
    assert "memo" in broken(tx={"Memos": [other]})
