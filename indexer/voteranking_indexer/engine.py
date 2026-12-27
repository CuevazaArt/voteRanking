"""Las reglas del voto.

Este módulo decide, para cada pago de voto de la bitácora, si cuenta y
cómo. Es determinista: con la misma bitácora y el mismo catálogo siempre da
el mismo resultado, y por eso todo se puede reconstruir (`rebuild`).

Reglas (docs/DATOS_EN_RED.md las explica con ejemplos):

1. Un voto solo cuenta si su ranking existe, hay una temporada que cubre la
   hora del voto en la cadena y el candidato ya es miembro del ranking.
2. El primer voto de una wallet en la temporada es su voto gratis.
3. Los siguientes son pagados y quedan fijos en su candidato toda la
   temporada. Cuestan lo más caro de dos frenos (cost.py): por wallet, el
   voto número n cuesta unidad × (n-1)²; por candidato, unidad × (1 + P/k)²,
   con P los votos pagados que el candidato ya tiene en la temporada. Hay un
   tope de votos pagados por wallet en cada temporada de un ranking.
4. El voto gratis se puede mover a otro candidato con un memo que lo pide
   de forma explícita, respetando un tiempo de espera entre cambios. El voto
   anterior no se borra: deja de estar vigente y queda en la historia.
5. Un pago que la red registró como fallido (en XRPL, un código tec*) no
   entregó nada: recibe veredicto de rechazo y no cuenta.
6. Un ranking archivado deja de recibir votos desde el momento en que se
   archivó (`archived_at`).
7. El ranking que agrupa a sus hermanos por región no recibe votos propios:
   suma los de sus hermanos (migración 0011). Se vota en el de cada región.
8. Una wallet expulsada por fingir ser muchos, o fondeada por una cuenta en
   la lista negra, no cuenta ningún voto (migración 0017, sanciones.py). Es
   retroactivo: al expulsar se recalcula todo (`rebuild`).
9. Solo cuenta el voto de una wallet con la cuenta abierta, que se abre con
   una firma a mano (migración 0060). El de una wallet sin cuenta se guarda y
   espera. Si la abre antes de que termine la temporada, cuenta desde ese
   momento: su orden, su precio y su tope se juzgan como si acabara de llegar,
   así que no cambia nada de lo ya contado. `vote_admissions` guarda desde
   cuándo cuenta cada pago; borrar la cuenta después no lo quita.
10. No cuenta el voto pagado de una cuenta que dijo tener de 13 a 17 años
   (migración 0061); su voto gratis sí. El de una cuenta que no ha contestado
   su edad espera a que la conteste. Se decide una vez por pago. En público
   los dos casos se dicen igual, con un motivo que no habla de la edad
   (`public_reason`).
11. De un grupo que recibió la invitación a dejarlo y se detuvo queda un voto
    por tema para todos juntos: el primero (migración 0070, clean_cases.py).
    Vale para la temporada en que se les invitó. Si fue un error, se deshace.
12. El orden oficial sale solo de los votos gratis, uno por fan (migración 0120).
    Un voto pagado se acepta, se cobra y se cuenta aparte, pero no cambia
    lugares, empates ni resultados.

Cuando un miembro se retira, las posiciones y la historia de su temporada se
recalculan en ese instante (`settle_retirements`), no con el siguiente voto.

Las reglas con números (unidad del precio, espera, tope de pagados y la
escala y el margen del freno por candidato) quedan
fijas en cada temporada cuando empieza (migración 0010): un voto se juzga
siempre con las de su temporada, aunque después cambien las variables de
entorno. `Rules` solo dice cuáles toman las temporadas que se abran.
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass
from datetime import datetime, timedelta
from decimal import Decimal

from psycopg import Connection

from .cost import paid_vote_cost_drops
from .paradigma import MAX_PAID_VOTES

# Por qué un pago no contó como voto.
UNKNOWN_TOPIC = "unknown_topic"          # el ranking no está en el catálogo
NO_SEASON = "no_season"                    # no hay temporada abierta a esa hora
UNKNOWN_CANDIDATE = "unknown_candidate"    # el candidato no es miembro del ranking
NOT_YET_MEMBER = "not_yet_member"          # el candidato entró después de ese voto
RETIRED_CANDIDATE = "retired_candidate"    # el candidato ya había sido retirado
UNDERPAID = "underpaid"                    # lo pagado no cubre el costo del voto
SAME_CANDIDATE = "same_candidate"          # pidió mover el voto a donde ya estaba
COOLDOWN = "cooldown"                      # pidió moverlo antes del tiempo de espera
PAID_CAP = "paid_cap"                      # ya usó todos sus votos pagados de la temporada
ARCHIVED_TOPIC = "archived_topic"        # el ranking ya estaba archivado
PAYMENT_FAILED = "payment_failed"          # la red registró el pago pero falló (tec*): no entregó nada
GROUP_TOPIC = "grouping_topic"           # el ranking agrupa a sus hermanos por región: se vota en ellos
SANCTIONED = "sanctioned_wallet"           # la wallet fue expulsada por fingir ser muchos (sanciones.py)
NO_ACCOUNT = "no_account"                  # la wallet no había abierto su cuenta: el voto espera
GROUP_ONE_VOTE = "group_one_vote"          # su grupo cuenta como una persona, y ya tiene su voto (clean_cases.py)
BOOST_AGE = "boost_age"                    # voto pagado de una cuenta de 13 a 17. Solo lo ve su dueño
BOOST_NO_AGE = "boost_no_age"              # voto pagado de una cuenta sin edad contestada: espera. Solo su dueño
BOOST_UNAVAILABLE = "boost_unavailable"    # como se dicen en público los dos de arriba
NOT_COUNTED = "not_counted"                # como se dice en público todo lo de ACCOUNT_REASONS, con Clean Count
# Lo que depende de la cuenta y no del pago. Con Clean Count, un solo motivo para todos: si cada
# uno tuviera el suyo, diría a quién se expulsó y a quién solo se avisó (docs/CLEAN_COUNT.md).
ACCOUNT_REASONS = frozenset({SANCTIONED, NO_ACCOUNT, GROUP_ONE_VOTE, BOOST_AGE, BOOST_NO_AGE})


def public_reason(reason: str | None, neutral: bool = False) -> str | None:
    """El motivo que puede ver cualquiera: nunca dice nada de la edad de la cuenta.
    Con `neutral` (Clean Count encendido) tampoco dice nada más de ella."""
    if neutral and reason in ACCOUNT_REASONS:
        return NOT_COUNTED
    return BOOST_UNAVAILABLE if reason in (BOOST_AGE, BOOST_NO_AGE) else reason

# Lo que puede tardar en abrirse la cuenta de quien vota y entra con la misma firma
# (xaman.py): el pago llega a la cadena unos segundos antes. Hasta aquí, su voto cuenta
# desde la hora del pago. Es lo que vive el número de un solo uso (auth.CHALLENGE_TTL).
SAME_SIGNATURE = timedelta(minutes=10)

_ENGINE_LOCK = 0x766F7466  # un solo proceso aplica votos a la vez


@dataclass(frozen=True)
class Rules:
    """Reglas generales para las temporadas que se abran; un ranking puede
    traer las suyas. Una temporada ya abierta usa las que guardó."""

    cost_unit: int               # unidad del costo cuadrático, en la unidad mínima de la cadena
    move_cooldown_seconds: int   # espera entre un cambio del voto gratis y el siguiente
    max_paid_votes: int = MAX_PAID_VOTES  # tope de votos pagados por wallet y temporada
    # Escala k del freno por candidato (cost.py). None = sin freno. El lector
    # toma la de VR_PRICE_SCALE (50 por omisión, paradigma.py).
    price_scale: int | None = None
    # Votos de margen del freno cuando dos fans pagan a la vez el mismo precio.
    price_grace: int = 0


def lock(conn: Connection) -> None:
    """Toma el candado del motor hasta que termine la transacción."""
    conn.execute("SELECT pg_advisory_xact_lock(%s)", (_ENGINE_LOCK,))


def fix_season_rules(conn: Connection, rules: Rules, as_of: datetime,
                     season_id: int | None = None) -> int:
    """Guarda las reglas de las temporadas que ya empezaron en `as_of` y
    todavía no las tienen: las propias del ranking y, si no trae, `rules`.

    Con `season_id`, solo esa temporada. Devuelve cuántas quedaron fijas. Una
    temporada que ya tiene reglas no cambia (la base tampoco lo permite).
    """
    return conn.execute(
        "UPDATE seasons s SET cost_unit = COALESCE(r.cost_unit, %(unit)s), "
        "  move_cooldown_seconds = COALESCE(r.move_cooldown_seconds, %(cooldown)s), "
        "  max_paid_votes = %(cap)s, price_scale = %(scale)s, price_grace = %(grace)s, "
        "  rules_fixed_at = now() "
        "FROM topics r WHERE r.id = s.topic_id AND s.rules_fixed_at IS NULL "
        "AND s.starts_at <= %(at)s AND (%(season)s::bigint IS NULL OR s.id = %(season)s)",
        {"unit": rules.cost_unit, "cooldown": rules.move_cooldown_seconds, "cap": rules.max_paid_votes,
         "scale": rules.price_scale, "grace": rules.price_grace, "at": as_of, "season": season_id},
    ).rowcount


def season_rules(conn: Connection, rules: Rules, season_id: int, at: datetime) -> Rules:
    """Las reglas de una temporada; si aún no las guardó (empieza ahora), las fija."""
    sql = ("SELECT cost_unit, move_cooldown_seconds, max_paid_votes, price_scale, price_grace "
           "FROM seasons WHERE id = %s")
    row = conn.execute(sql, (season_id,)).fetchone()
    if row["cost_unit"] is None:
        fix_season_rules(conn, rules, at, season_id)
        row = conn.execute(sql, (season_id,)).fetchone()
    return Rules(int(row["cost_unit"]), row["move_cooldown_seconds"], row["max_paid_votes"],
                 row["price_scale"], row["price_grace"] or 0)


def apply_vote(conn: Connection, rules: Rules, v: dict) -> bool:
    """Juzga un pago de la bitácora y guarda el veredicto. True si contó.

    `v` es una fila de chain_votes más `counts_from`: desde cuándo cuenta, según
    `admit`, o None si su wallet no tiene cuenta. Los votos deben llegar en el
    orden de `counts_from`, que casi siempre es el de la cadena.
    `rules` solo sirve para fijar las reglas de una temporada que todavía no
    las tiene; el voto se juzga con las de su temporada.
    """
    signed_at: datetime = v["close_time"]
    # Un voto que esperó su cuenta se juzga con la hora en que empezó a contar.
    at: datetime = v["counts_from"] or signed_at
    verdict: dict = {
        "chain": v["chain"], "tx_hash": v["tx_hash"], "wallet_id": v["wallet_id"],
        "cast_at": at, "accepted": False, "reason": None,
        "topic_id": None, "season_id": None, "candidate_id": None, "kind": None,
        "vote_number": None, "cost": None, "weight": Decimal(1), "moved_from_tx": None,
    }

    def reject(reason: str) -> bool:
        verdict["reason"] = reason
        _save(conn, verdict)
        return False

    if v.get("tx_result", "tesSUCCESS") != "tesSUCCESS":
        # No llegó dinero: no cuenta, no gasta el voto gratis ni ocupa lugar.
        return reject(PAYMENT_FAILED)

    topic = conn.execute(
        "SELECT r.id, r.archived_at, "
        "       EXISTS (SELECT 1 FROM topics h WHERE h.main_topic_id = r.id AND h.region_id IS NOT NULL) AS groups "
        "FROM topics r WHERE r.slug = %s",
        (v["topic"],),
    ).fetchone()
    if topic is None:
        return reject(UNKNOWN_TOPIC)
    verdict["topic_id"] = topic["id"]
    if topic["archived_at"] is not None and topic["archived_at"] <= at:
        return reject(ARCHIVED_TOPIC)
    if topic["groups"]:
        return reject(GROUP_TOPIC)

    season = conn.execute(
        "SELECT id, topic_id, starts_at, ends_at FROM seasons WHERE topic_id = %s "
        "AND starts_at <= %s AND (ends_at IS NULL OR ends_at > %s)",
        (topic["id"], signed_at, signed_at),
    ).fetchone()
    if season is None:
        return reject(NO_SEASON)
    verdict["season_id"] = season["id"]
    if season["ends_at"] is not None and season["ends_at"] <= at:
        return reject(NO_ACCOUNT)  # la cuenta se abrió con la temporada ya terminada
    fixed = season_rules(conn, rules, season["id"], at)

    candidate = conn.execute(
        "SELECT rc.id, rc.joined_at, rc.retired_at FROM topic_candidates rc "
        "JOIN nodes n ON n.id = rc.node_id WHERE rc.topic_id = %s AND n.slug = %s",
        (topic["id"], v["candidate"]),
    ).fetchone()
    if candidate is None:
        return reject(UNKNOWN_CANDIDATE)
    verdict["candidate_id"] = candidate["id"]
    if candidate["joined_at"] > signed_at:
        return reject(NOT_YET_MEMBER)
    if candidate["retired_at"] is not None and candidate["retired_at"] <= at:
        return reject(RETIRED_CANDIDATE)

    if is_sanctioned(conn, v["wallet_id"]):
        return reject(SANCTIONED)
    if v["counts_from"] is None:
        return reject(NO_ACCOUNT)
    group = one_vote_group(conn, v["wallet_id"], season, at)
    if group is not None and _group_voted(conn, group, v["wallet_id"], season["id"]):
        return reject(GROUP_ONE_VOTE)

    free = conn.execute(
        "SELECT v.tx_hash, v.candidate_id, v.weight, cv.close_time AS signed_at FROM votes v "
        "JOIN chain_votes cv ON cv.chain = v.chain AND cv.tx_hash = v.tx_hash "
        "WHERE v.wallet_id = %s AND v.season_id = %s AND v.accepted AND v.kind = 'free' "
        "AND v.replaced_at IS NULL",
        (v["wallet_id"], season["id"]),
    ).fetchone()
    wants_move = (v["memo"] or {}).get("a") == "m"
    replaced_tx = None

    if free is None:
        # Primer voto de la wallet en la temporada: es el gratis, pida o no moverlo.
        verdict.update(kind="free", vote_number=1, cost=0)
    elif wants_move:
        if free["candidate_id"] == candidate["id"]:
            return reject(SAME_CANDIDATE)
        # La espera va de firma a firma, también si los dos votos esperaron la cuenta.
        if signed_at - free["signed_at"] < timedelta(seconds=fixed.move_cooldown_seconds):
            return reject(COOLDOWN)
        # El voto movido vale exactamente lo que valía: uno baja lo que el otro sube.
        verdict.update(kind="free", vote_number=1, cost=0,
                       weight=free["weight"], moved_from_tx=free["tx_hash"])
        replaced_tx = free["tx_hash"]
    elif group is not None:
        return reject(GROUP_ONE_VOTE)  # un voto para todo el grupo: sin votos de más
    else:
        paid = conn.execute(
            "SELECT count(*) AS n FROM votes WHERE wallet_id = %s AND season_id = %s "
            "AND accepted AND kind = 'paid'",
            (v["wallet_id"], season["id"]),
        ).fetchone()["n"]
        number = paid + 2
        # El freno por candidato: los votos pagados que ya tiene en la
        # temporada, de cualquier wallet (los votos llegan en orden de cadena,
        # así que todos los guardados son anteriores a este).
        candidate_paid = candidate_paid_votes(conn, season["id"], candidate["id"])
        cost = paid_vote_cost_drops(number, candidate_paid, fixed.cost_unit, fixed.price_scale)
        verdict.update(kind="paid", vote_number=number, cost=cost)
        if paid >= fixed.max_paid_votes:
            return reject(PAID_CAP)
        if v["amount"] < cost:
            # Margen para pagos que se cruzaron: quien vio el precio unos votos
            # antes (a lo sumo price_grace) y pagó ese precio, cuenta igual.
            floor = paid_vote_cost_drops(number, max(0, candidate_paid - fixed.price_grace),
                                         fixed.cost_unit, fixed.price_scale)
            if v["amount"] < floor:
                return reject(UNDERPAID)
            verdict["cost"] = int(v["amount"])
        # Al final, para que el motivo solo salga cuando no había otro.
        held = hold_boost(conn, v)
        if held is not None:
            return reject(held)

    _catch_up(conn, season, at)
    if replaced_tx is not None:
        conn.execute(
            "UPDATE votes SET replaced_at = %s, replaced_by_tx = %s WHERE chain = %s AND tx_hash = %s",
            (at, v["tx_hash"], v["chain"], replaced_tx),
        )
    verdict["accepted"] = True
    _save(conn, verdict)
    _refresh(conn, season["id"], at, v["chain"], v["tx_hash"])
    if conn.execute("SELECT 1 FROM season_snapshots WHERE season_id = %s", (season["id"],)).fetchone():
        snapshot_season(conn, season["id"])  # voto leído tarde: la foto se rehace
    return True


# ---- La cuenta: qué votos cuentan y desde cuándo ----

def account_opened_at(conn: Connection, wallet_id: int) -> datetime | None:
    """Cuándo abrió su cuenta la wallet, o None si no la tiene abierta."""
    row = conn.execute(
        "SELECT m.account_opened_at FROM wallets w "
        "JOIN forum_members m ON m.chain = w.chain AND m.address = w.address WHERE w.id = %s",
        (wallet_id,),
    ).fetchone()
    return row and row["account_opened_at"]


def declared_age(conn: Connection, wallet_id: int) -> str | None:
    """El rango de edad que contestó la cuenta de la wallet ('teen' o 'adult'), o None."""
    row = conn.execute(
        "SELECT m.age_range FROM wallets w "
        "JOIN forum_members m ON m.chain = w.chain AND m.address = w.address WHERE w.id = %s",
        (wallet_id,),
    ).fetchone()
    return row and row["age_range"]


def hold_boost(conn: Connection, v: dict) -> str | None:
    """Por qué este voto pagado no puede contar según su cuenta, o None si puede.

    La respuesta se guarda con el pago y ya no cambia: corregir la edad vale para los
    pagos que vengan, y `rebuild` da lo mismo aunque la cuenta se haya borrado."""
    decided = conn.execute("SELECT boost FROM vote_admissions WHERE chain = %s AND tx_hash = %s",
                           (v["chain"], v["tx_hash"])).fetchone()["boost"]
    if decided is None:
        age = declared_age(conn, v["wallet_id"])
        if age is None:
            return BOOST_NO_AGE
        decided = age == "adult"
        conn.execute("UPDATE vote_admissions SET boost = %s WHERE chain = %s AND tx_hash = %s",
                     (decided, v["chain"], v["tx_hash"]))
    return None if decided else BOOST_AGE


def horizon(conn: Connection, chain: str, read_until: datetime | None) -> datetime | None:
    """Hasta qué hora de la cadena ya está todo juzgado: desde ahí cuenta un voto que
    esperaba. Así entra después de lo ya contado y antes de lo que falta por leer, y
    `rebuild` lo pone en el mismo lugar."""
    return conn.execute(
        "SELECT GREATEST(%(read)s::timestamptz, (SELECT max(close_time) FROM chain_votes WHERE chain = %(c)s), "
        "  (SELECT max(counts_from) FROM vote_admissions WHERE chain = %(c)s)) AS at",
        {"read": read_until, "c": chain},
    ).fetchone()["at"]


def admit(conn: Connection, v: dict, read_until: datetime | None) -> tuple[datetime | None, bool]:
    """Decide desde cuándo cuenta un pago recién leído, y lo guarda.

    Devuelve la hora (None: su wallet no tiene cuenta y el voto espera) y si es
    posterior al pago. Un pago ya admitido conserva su hora, aunque la cuenta se
    haya borrado o la cadena se relea desde el inicio."""
    known = conn.execute("SELECT counts_from, late FROM vote_admissions WHERE chain = %s AND tx_hash = %s",
                         (v["chain"], v["tx_hash"])).fetchone()
    if known is not None:
        return known["counts_from"], known["late"] is not None
    opened = account_opened_at(conn, v["wallet_id"])
    if opened is None:
        return None, False
    late = opened > v["close_time"] + SAME_SIGNATURE
    at = horizon(conn, v["chain"], read_until) if late else v["close_time"]
    _admit(conn, v, at, late)
    return at, late


def _admit(conn: Connection, v: dict, at: datetime, late: bool) -> None:
    conn.execute(
        "INSERT INTO vote_admissions (chain, tx_hash, counts_from, late) "
        "VALUES (%s, %s, %s, CASE WHEN %s THEN nextval('vote_admissions_late') END) "
        # Ya estaba y no contó: su temporada había terminado y después se alargó en el catálogo.
        "ON CONFLICT (chain, tx_hash) DO UPDATE SET counts_from = EXCLUDED.counts_from, late = EXCLUDED.late",
        (v["chain"], v["tx_hash"], at, late),
    )


# Los votos que esperaban y ya se pueden juzgar: su wallet abrió la cuenta (y, si es un voto
# pagado que esperaba la edad, ya la contestó) y su temporada sigue.
_READY = (
    "FROM votes v JOIN wallets w ON w.id = v.wallet_id "
    "JOIN forum_members m ON m.chain = w.chain AND m.address = w.address AND m.account_opened_at IS NOT NULL "
    "JOIN seasons s ON s.id = v.season_id "
    "JOIN chain_votes cv ON cv.chain = v.chain AND cv.tx_hash = v.tx_hash "
    "WHERE (v.reason = 'no_account' OR (v.reason = 'boost_no_age' AND m.age_range IS NOT NULL)) AND (%(address)s::text IS NULL OR w.address = %(address)s) "
    "AND (%(chain)s::text IS NULL OR v.chain = %(chain)s) "
    "AND (s.ends_at IS NULL OR s.ends_at > COALESCE(%(at)s::timestamptz, now()))"
)


def waiting_chains(conn: Connection, address: str | None = None, chain: str | None = None) -> list[str]:
    """En qué cadenas hay votos en espera de una wallet que ya abrió su cuenta.
    Con `address`, solo los de esa wallet; con `chain`, solo en esa cadena."""
    return [r["chain"] for r in conn.execute(f"SELECT DISTINCT v.chain {_READY} ORDER BY 1",
                                             {"address": address, "at": None, "chain": chain})]


def count_waiting(conn: Connection, rules: Rules, chain: str, at: datetime, address: str | None = None) -> int:
    """Cuenta los votos que esperaban la cuenta de su wallet, desde `at` (ver `horizon`)
    y en el orden en que se firmaron. Devuelve cuántos contaron."""
    rows = conn.execute(
        "SELECT cv.chain, cv.tx_hash, cv.close_time, cv.wallet_id, cv.amount, cv.topic, cv.candidate, cv.memo, "
        f"cv.tx_result {_READY} ORDER BY cv.close_time, cv.block, cv.tx_index, cv.tx_hash",
        {"address": address, "at": at, "chain": chain},
    ).fetchall()
    counted = 0
    for row in rows:
        _admit(conn, row, at, late=True)
        conn.execute("DELETE FROM votes WHERE chain = %s AND tx_hash = %s", (row["chain"], row["tx_hash"]))
        counted += apply_vote(conn, rules, {**row, "counts_from": at})
    return counted


def is_sanctioned(conn: Connection, wallet_id: int) -> bool:
    """¿La wallet está expulsada, o la fondeó una cuenta de la lista negra?"""
    return conn.execute(
        "SELECT EXISTS (SELECT 1 FROM wallets w "
        "  LEFT JOIN wallet_sanctions s ON s.chain = w.chain AND s.address = w.address "
        "       AND s.banned_at IS NOT NULL "
        "  LEFT JOIN wallet_funders f ON f.chain = w.chain AND f.address = w.address "
        "  LEFT JOIN funder_blacklist b ON b.chain = f.chain AND b.funder = f.funder "
        "  WHERE w.id = %s AND (s.address IS NOT NULL OR b.funder IS NOT NULL)) AS banned",
        (wallet_id,),
    ).fetchone()["banned"]


def one_vote_group(conn: Connection, wallet_id: int, season: dict, at: datetime) -> int | None:
    """El grupo de la wallet que cuenta como una sola persona en esta temporada,
    o None (casi siempre). Lo decide el admin a mano (clean_cases.py)."""
    row = conn.execute(
        "SELECT c.id FROM wallets w JOIN clean_case_wallets cw ON cw.address = w.address AND cw.lifted_at IS NULL "
        "JOIN clean_cases c ON c.id = cw.case_id AND c.chain = w.chain AND c.one_vote_at IS NOT NULL "
        # La temporada en que se les invitó: ni las de antes ni las de después.
        "WHERE w.id = %(w)s AND c.expires_at > %(at)s AND c.expires_at > %(start)s "
        "AND (%(end)s::timestamptz IS NULL OR c.opened_at < %(end)s) ORDER BY c.id DESC LIMIT 1",
        {"w": wallet_id, "at": at, "start": season["starts_at"], "end": season["ends_at"]},
    ).fetchone()
    return row and row["id"]


def _group_voted(conn: Connection, case_id: int, wallet_id: int, season_id: int) -> bool:
    """¿Otra wallet del grupo ya tiene un voto que cuenta en esta temporada?"""
    return conn.execute(
        "SELECT EXISTS (SELECT 1 FROM clean_case_wallets cw JOIN clean_cases c ON c.id = cw.case_id "
        "  JOIN wallets w ON w.chain = c.chain AND w.address = cw.address "
        "  JOIN votes v ON v.wallet_id = w.id AND v.season_id = %s AND v.accepted AND v.replaced_at IS NULL "
        "  WHERE cw.case_id = %s AND cw.lifted_at IS NULL AND w.id <> %s) AS voted",
        (season_id, case_id, wallet_id),
    ).fetchone()["voted"]


def candidate_paid_votes(conn: Connection, season_id: int, candidate_id: int) -> int:
    """Los votos pagados que cuentan para un candidato en una temporada (P del freno)."""
    return conn.execute(
        "SELECT count(*) AS n FROM votes WHERE season_id = %s AND candidate_id = %s "
        "AND accepted AND kind = 'paid'",
        (season_id, candidate_id),
    ).fetchone()["n"]


def _save(conn: Connection, verdict: dict) -> None:
    conn.execute(
        "INSERT INTO votes (chain, tx_hash, wallet_id, cast_at, accepted, reason, topic_id, "
        "season_id, candidate_id, kind, vote_number, cost, weight, moved_from_tx) "
        "VALUES (%(chain)s, %(tx_hash)s, %(wallet_id)s, %(cast_at)s, %(accepted)s, %(reason)s, "
        "%(topic_id)s, %(season_id)s, %(candidate_id)s, %(kind)s, %(vote_number)s, %(cost)s, "
        "%(weight)s, %(moved_from_tx)s)",
        verdict,
    )


def _catch_up(conn: Connection, season: dict, at: datetime) -> None:
    """Anota en la historia, en su momento, lo que pasó en la temporada hasta
    `at` y todavía no estaba anotado: su inicio, la entrada de miembros nuevos
    y la salida de miembros retirados (los de abajo suben en ese instante)."""
    params = {"start": season["starts_at"], "topic": season["topic_id"],
              "season": season["id"], "at": at}
    joins = {
        r["t"] for r in conn.execute(
            "SELECT DISTINCT GREATEST(rc.joined_at, %(start)s) AS t FROM topic_candidates rc "
            "WHERE rc.topic_id = %(topic)s AND rc.joined_at <= %(at)s "
            "AND (rc.retired_at IS NULL OR rc.retired_at > %(start)s) "
            "AND NOT EXISTS (SELECT 1 FROM position_history ph "
            "                WHERE ph.season_id = %(season)s AND ph.candidate_id = rc.id)",
            params,
        )
    }
    exits = {
        r["t"] for r in conn.execute(
            "SELECT DISTINCT rc.retired_at AS t FROM topic_candidates rc "
            "WHERE rc.topic_id = %(topic)s AND rc.retired_at > %(start)s "
            "AND rc.retired_at <= %(at)s AND rc.joined_at <= %(at)s AND " + _EXIT_PENDING,
            params,
        )
    }
    for t in sorted(joins | exits):
        _refresh(conn, season["id"], t, None, None)


# Un retiro que falta anotar: el miembro sigue en las posiciones guardadas de
# la temporada, o todavía no tiene historia en ella.
_EXIT_PENDING = (
    "(EXISTS (SELECT 1 FROM standings st WHERE st.season_id = %(season)s AND st.candidate_id = rc.id) "
    " OR NOT EXISTS (SELECT 1 FROM position_history ph "
    "                WHERE ph.season_id = %(season)s AND ph.candidate_id = rc.id))"
)


catch_up = _catch_up  # el foro la usa al cerrar una ronda de miembros nuevos


def _refresh(conn: Connection, season_id: int, at: datetime,
             chain: str | None, tx_hash: str | None) -> None:
    """Recalcula las posiciones de la temporada y anota en la historia a
    cada miembro que cambió de posición o de votos."""
    conn.execute(
        "WITH changed AS ("
        "  INSERT INTO standings (season_id, candidate_id, position, votes, updated_at) "
        "  SELECT %(season)s, st.candidate_id, st.position, st.votes, %(at)s "
        "  FROM season_standings_at(%(season)s, %(at)s) st "
        "  ON CONFLICT (season_id, candidate_id) DO UPDATE "
        "    SET position = EXCLUDED.position, votes = EXCLUDED.votes, updated_at = EXCLUDED.updated_at "
        "    WHERE standings.position <> EXCLUDED.position OR standings.votes <> EXCLUDED.votes "
        "  RETURNING candidate_id, position, votes"
        ") "
        "INSERT INTO position_history (season_id, candidate_id, at, position, votes, chain, tx_hash) "
        "SELECT %(season)s, candidate_id, %(at)s, position, votes, %(chain)s, %(tx)s "
        "FROM changed ORDER BY position",
        {"season": season_id, "at": at, "chain": chain, "tx": tx_hash},
    )
    # Quien ya se retiró deja las posiciones guardadas (su historia queda).
    conn.execute(
        "DELETE FROM standings st USING topic_candidates rc "
        "WHERE st.season_id = %s AND rc.id = st.candidate_id AND rc.retired_at <= %s",
        (season_id, at),
    )


_PENDING_EXITS = (
    "SELECT s.id, s.topic_id, s.starts_at, s.ends_at, rc.retired_at "
    "FROM seasons s JOIN topic_candidates rc ON rc.topic_id = s.topic_id "
    "WHERE rc.retired_at > s.starts_at AND (s.ends_at IS NULL OR rc.retired_at <= s.ends_at) "
    "AND EXISTS (SELECT 1 FROM standings st WHERE st.season_id = s.id AND st.candidate_id = rc.id)"
)


def settle_retirements(conn: Connection, as_of: datetime | None) -> int:
    """Anota las salidas de miembros ocurridas hasta `as_of`: recalcula las
    posiciones de su temporada en el instante de cada salida y lo deja en la
    historia. Devuelve cuántas temporadas se tocaron."""
    if as_of is None:
        return 0
    seasons = conn.execute(
        f"SELECT id, topic_id, starts_at, ends_at FROM ({_PENDING_EXITS}) p WHERE retired_at <= %s "
        "GROUP BY id, topic_id, starts_at, ends_at ORDER BY min(retired_at), id",
        (as_of,),
    ).fetchall()
    for season in seasons:
        until = as_of if season["ends_at"] is None else min(as_of, season["ends_at"])
        _catch_up(conn, season, until)
    return len(seasons)


class Exits:
    """Sabe cuándo hay salidas de miembros por anotar sin preguntarle a la base
    en cada voto: guarda las horas de retiro del catálogo y hasta dónde ya se
    anotaron. El lector y `rebuild` la usan igual, para que las salidas queden
    en la historia en el mismo orden que los votos."""

    def __init__(self, conn: Connection) -> None:
        self.settled_until: datetime | None = None
        self.reload(conn)

    def reload(self, conn: Connection) -> None:
        """Vuelve a leer las horas de retiro (el catálogo pudo cambiar)."""
        self.times = [r["t"] for r in conn.execute(
            "SELECT DISTINCT retired_at AS t FROM topic_candidates WHERE retired_at IS NOT NULL ORDER BY 1"
        )]

    def due(self, at: datetime | None) -> bool:
        """¿Hay alguna salida hasta `at` que todavía no se revisó?"""
        if at is None:
            return False
        return any(t <= at and (self.settled_until is None or t > self.settled_until) for t in self.times)

    def settle(self, conn: Connection, at: datetime | None) -> None:
        """Anota las salidas pendientes hasta `at`, si las hay."""
        if self.due(at):
            settle_retirements(conn, at)
        if at is not None and (self.settled_until is None or at > self.settled_until):
            self.settled_until = at


def _plain(number: Decimal | int) -> str:
    text = format(Decimal(number), "f")
    return text.rstrip("0").rstrip(".") if "." in text else text


def snapshot_season(conn: Connection, season_id: int) -> str:
    """Toma (o rehace) la foto final de una temporada cerrada. Devuelve su huella.

    La huella es el SHA-256 de un texto con una línea de encabezado y una
    línea por miembro, en orden de posición. El orden sale solo de `votos`, los
    gratis; los pagados van al final, aparte:

        voteRanking/foto/v3|tema|temporada|inicio|fin
        posición|candidato|votos|pagados
    """
    season = conn.execute(
        "SELECT s.id, s.topic_id, s.number, s.starts_at, s.ends_at, "
        "       r.slug AS topic FROM seasons s JOIN topics r ON r.id = s.topic_id WHERE s.id = %s",
        (season_id,),
    ).fetchone()
    if season is None or season["ends_at"] is None:
        raise ValueError("Solo se toma la foto de una temporada con fecha de fin")
    _catch_up(conn, season, season["ends_at"])
    rows = conn.execute(
        "SELECT st.candidate_id, n.slug, st.position, st.votes, st.free_votes, st.paid_votes, st.fans "
        "FROM season_standings_at(%s, %s) st JOIN nodes n ON n.id = st.node_id ORDER BY st.position",
        (season_id, season["ends_at"]),
    ).fetchall()
    lines = ["|".join([
        "voteRanking/foto/v3", season["topic"], str(season["number"]),
        season["starts_at"].isoformat(), season["ends_at"].isoformat(),
    ])]
    lines += [
        "|".join([str(r["position"]), r["slug"], _plain(r["votes"]), _plain(r["paid_votes"])])
        for r in rows
    ]
    digest = hashlib.sha256("\n".join(lines).encode("utf-8")).hexdigest()
    conn.execute("DELETE FROM season_snapshots WHERE season_id = %s", (season_id,))
    conn.execute(
        "INSERT INTO season_snapshots (season_id, taken_at, total_votes, hash) VALUES (%s, %s, %s, %s)",
        (season_id, season["ends_at"], sum((r["votes"] for r in rows), Decimal(0)), digest),
    )
    for r in rows:
        conn.execute(
            "INSERT INTO season_snapshot_rows (season_id, candidate_id, position, votes, "
            "free_votes, paid_votes, fans) VALUES (%s, %s, %s, %s, %s, %s, %s)",
            (season_id, r["candidate_id"], r["position"], r["votes"], r["free_votes"],
             r["paid_votes"], r["fans"]),
        )
    return digest


def stale_order(conn: Connection) -> bool:
    """¿Las posiciones guardadas salen de otra regla que la de hoy (migración 0120)?
    Pasa una vez, si la base ya tenía votos pagados: hay que recalcular."""
    return conn.execute(
        "SELECT EXISTS (SELECT 1 FROM standings st WHERE st.votes <> (SELECT COALESCE(sum(v.weight), 0) FROM votes v "
        "  WHERE v.season_id = st.season_id AND v.candidate_id = st.candidate_id AND v.accepted "
        "  AND v.kind = 'free' AND v.replaced_at IS NULL)) AS stale"
    ).fetchone()["stale"]


def close_due_seasons(conn: Connection, as_of: datetime | None) -> int:
    """Toma la foto de las temporadas que terminaron antes de `as_of` y aún
    no la tienen. `as_of` es hasta dónde se sabe que la cadena ya se leyó."""
    if as_of is None:
        return 0
    due = conn.execute(
        "SELECT s.id FROM seasons s WHERE s.ends_at <= %s "
        "AND NOT EXISTS (SELECT 1 FROM season_snapshots p WHERE p.season_id = s.id) ORDER BY s.ends_at, s.id",
        (as_of,),
    ).fetchall()
    for row in due:
        snapshot_season(conn, row["id"])
    return len(due)


def keep_results(conn: Connection) -> int:
    """Copia aparte los resultados finales, justo antes de olvidar la cadena.

    Solo lo que tiene votos: tras un reinicio, las temporadas viejas se cierran
    otra vez en cero, y un segundo reinicio no debe pisar con eso lo guardado.
    Devuelve cuántas temporadas quedaron a salvo.
    """
    kept = conn.execute(
        "INSERT INTO saved_results (season_id, taken_at, total_votes, fans, hash) "
        "SELECT p.season_id, p.taken_at, p.total_votes, "
        "       (SELECT count(DISTINCT v.wallet_id) FROM votes v WHERE v.season_id = p.season_id "
        "          AND v.accepted AND v.kind = 'free' AND v.replaced_at IS NULL), p.hash "
        "FROM season_snapshots p WHERE p.total_votes > 0 "
        "ON CONFLICT (season_id) DO UPDATE SET taken_at = excluded.taken_at, total_votes = excluded.total_votes, "
        "  fans = excluded.fans, hash = excluded.hash, saved_at = now()"
    ).rowcount
    conn.execute("DELETE FROM saved_result_rows g USING season_snapshots p "
                 "WHERE p.season_id = g.season_id AND p.total_votes > 0")
    conn.execute(
        "INSERT INTO saved_result_rows (season_id, candidate_id, position, votes, free_votes, paid_votes, fans) "
        "SELECT x.season_id, x.candidate_id, x.position, x.votes, x.free_votes, x.paid_votes, x.fans "
        "FROM season_snapshot_rows x JOIN season_snapshots p ON p.season_id = x.season_id WHERE p.total_votes > 0"
    )
    conn.execute(
        "INSERT INTO saved_farewells (topic_id, candidate_id, votes, total_votes) "
        "SELECT DISTINCT ON (a.topic_id) a.topic_id, a.candidate_id, a.votes, "
        "       sum(a.votes) OVER (PARTITION BY a.topic_id) "
        "FROM alltime_standings a JOIN topics r ON r.id = a.topic_id "
        "WHERE r.status = 'archived' AND a.votes > 0 ORDER BY a.topic_id, a.position "
        "ON CONFLICT (topic_id) DO UPDATE SET candidate_id = excluded.candidate_id, votes = excluded.votes, "
        "  total_votes = excluded.total_votes, saved_at = now()"
    )
    return kept


def archive_votes(conn: Connection, chain: str | None = None, read_to: int | None = None,
                  network_block: int | None = None) -> int:
    """Copia aparte la bitácora entera, con el veredicto de cada pago, justo antes
    de olvidar la cadena (tercera regla de uso del ledger, docs/DATOS_EN_RED.md).

    `chain`, `read_to` y `network_block` dicen qué red se reinició, hasta dónde se
    había leído y por dónde va ahora; vacíos si fue el comando `resync`. Devuelve
    cuántos pagos quedaron a salvo.
    """
    reset = conn.execute(
        "INSERT INTO chain_resets (chain, read_to, network_block, votes) "
        "SELECT %s, %s, %s, count(*) FROM chain_votes RETURNING id",
        (chain, read_to, network_block),
    ).fetchone()["id"]
    # Las transacciones enteras ya están aparte: solo se anota que su red se perdió.
    conn.execute("UPDATE chain_transactions SET reset_id = %s WHERE reset_id IS NULL", (reset,))
    facts = ("chain, tx_hash, block, tx_index, close_time, wallet_id, amount, memo_version, community, topic, "
             "candidate, memo, ingested_at, tx_result")
    verdict = ("accepted, reason, topic_id, season_id, candidate_id, kind, vote_number, cost, weight, "
               "moved_from_tx, replaced_at, replaced_by_tx")
    return conn.execute(
        f"INSERT INTO archived_votes (reset_id, {facts}, {verdict}) "
        f"SELECT %s, {_of('cv', facts)}, {_of('v', verdict)} "
        "FROM chain_votes cv LEFT JOIN votes v ON v.chain = cv.chain AND v.tx_hash = cv.tx_hash "
        # Un pago que `resync` a mano ya había archivado: manda el veredicto más nuevo.
        f"ON CONFLICT (chain, tx_hash) DO UPDATE SET (reset_id, {verdict}) = "
        f"(excluded.reset_id, {_of('excluded', verdict)})",
        (reset,),
    ).rowcount


def _of(table: str, columns: str) -> str:
    """'a, b' de la tabla t: 't.a, t.b'."""
    return ", ".join(f"{table}.{c}" for c in columns.split(", "))


def rebuild(conn: Connection, rules: Rules, as_of: datetime | None) -> dict:
    """Borra todo lo calculado y lo vuelve a calcular repasando la bitácora.

    Las reglas de cada temporada no se borran: una temporada ya abierta se
    vuelve a juzgar con las mismas, aunque `rules` haya cambiado.
    """
    lock(conn)
    # Un voto que ya contaba no puede perder su lugar por no estar anotado: pasa si lo juzgó
    # un lector anterior a la migración 0060 mientras el nuevo arrancaba.
    conn.execute(
        "INSERT INTO vote_admissions (chain, tx_hash, counts_from) "
        "SELECT chain, tx_hash, cast_at FROM votes WHERE accepted ON CONFLICT DO NOTHING"
    )
    # Lo mismo con un voto pagado que ya contaba (migración 0061).
    conn.execute(
        "UPDATE vote_admissions a SET boost = true FROM votes v WHERE v.chain = a.chain AND v.tx_hash = a.tx_hash "
        "AND v.accepted AND v.kind = 'paid' AND a.boost IS NULL"
    )
    conn.execute(
        "TRUNCATE votes, standings, position_history, season_snapshot_rows, season_snapshots "
        "RESTART IDENTITY"
    )
    total = accepted = 0
    with conn.cursor(name="replay") as cur:
        cur.execute(
            "SELECT cv.chain, cv.tx_hash, cv.close_time, cv.wallet_id, cv.amount, cv.topic, cv.candidate, cv.memo, "
            "cv.tx_result, a.counts_from FROM chain_votes cv "
            "LEFT JOIN vote_admissions a ON a.chain = cv.chain AND a.tx_hash = cv.tx_hash "
            # Lo que esperó la cuenta va después de lo que ya se había leído a esa hora.
            "ORDER BY COALESCE(a.counts_from, cv.close_time), a.late NULLS FIRST, "
            "         cv.chain, cv.block, cv.tx_index, cv.tx_hash"
        )
        exits = Exits(conn)
        for row in cur:
            total += 1
            # Las salidas se anotan en su momento, antes de los votos posteriores.
            exits.settle(conn, row["counts_from"] or row["close_time"])
            accepted += apply_vote(conn, rules, row)
    # Un catálogo corregido puede dejar en espera un voto de quien ya tiene cuenta.
    for chain in waiting_chains(conn):
        at = horizon(conn, chain, as_of)
        exits.settle(conn, at)
        accepted += count_waiting(conn, rules, chain, at)
    exits.settle(conn, as_of)
    closed = close_due_seasons(conn, as_of)
    return {"votes": total, "accepted": accepted, "seasons_closed": closed}
