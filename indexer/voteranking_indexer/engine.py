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
9. De un grupo que recibió la invitación a dejarlo y se detuvo queda un voto
   por tema para todos juntos: el primero (migración 0070, clean_cases.py).
   Vale para la temporada en que se les invitó. Si fue un error, se deshace.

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
GROUP_ONE_VOTE = "group_one_vote"          # su grupo cuenta como una persona, y ya tiene su voto (clean_cases.py)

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

    `v` es una fila de chain_votes. Los votos deben llegar en orden de cadena.
    `rules` solo sirve para fijar las reglas de una temporada que todavía no
    las tiene; el voto se juzga con las de su temporada.
    """
    verdict: dict = {
        "chain": v["chain"], "tx_hash": v["tx_hash"], "wallet_id": v["wallet_id"],
        "cast_at": v["close_time"], "accepted": False, "reason": None,
        "topic_id": None, "season_id": None, "candidate_id": None, "kind": None,
        "vote_number": None, "cost": None, "weight": Decimal(1), "moved_from_tx": None,
    }
    at: datetime = v["close_time"]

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
        (topic["id"], at, at),
    ).fetchone()
    if season is None:
        return reject(NO_SEASON)
    verdict["season_id"] = season["id"]
    fixed = season_rules(conn, rules, season["id"], at)

    candidate = conn.execute(
        "SELECT rc.id, rc.joined_at, rc.retired_at FROM topic_candidates rc "
        "JOIN nodes n ON n.id = rc.node_id WHERE rc.topic_id = %s AND n.slug = %s",
        (topic["id"], v["candidate"]),
    ).fetchone()
    if candidate is None:
        return reject(UNKNOWN_CANDIDATE)
    verdict["candidate_id"] = candidate["id"]
    if candidate["joined_at"] > at:
        return reject(NOT_YET_MEMBER)
    if candidate["retired_at"] is not None and candidate["retired_at"] <= at:
        return reject(RETIRED_CANDIDATE)

    if is_sanctioned(conn, v["wallet_id"]):
        return reject(SANCTIONED)
    group = one_vote_group(conn, v["wallet_id"], season, at)
    if group is not None and _group_voted(conn, group, v["wallet_id"], season["id"]):
        return reject(GROUP_ONE_VOTE)

    free = conn.execute(
        "SELECT tx_hash, candidate_id, cast_at, weight FROM votes "
        "WHERE wallet_id = %s AND season_id = %s AND accepted AND kind = 'free' "
        "AND replaced_at IS NULL",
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
        if at - free["cast_at"] < timedelta(seconds=fixed.move_cooldown_seconds):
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
    línea por miembro, en orden de posición:

        voteRanking/foto/v2|tema|temporada|inicio|fin
        posición|candidato|votos|gratis|pagados|fans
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
        "voteRanking/foto/v2", season["topic"], str(season["number"]),
        season["starts_at"].isoformat(), season["ends_at"].isoformat(),
    ])]
    lines += [
        "|".join([str(r["position"]), r["slug"], _plain(r["votes"]), _plain(r["free_votes"]),
                  _plain(r["paid_votes"]), str(r["fans"])])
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
        "          AND v.accepted AND v.replaced_at IS NULL), p.hash "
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
    conn.execute(
        "TRUNCATE votes, standings, position_history, season_snapshot_rows, season_snapshots "
        "RESTART IDENTITY"
    )
    total = accepted = 0
    with conn.cursor(name="replay") as cur:
        cur.execute(
            "SELECT chain, tx_hash, close_time, wallet_id, amount, topic, candidate, memo, "
            "tx_result FROM chain_votes ORDER BY close_time, chain, block, tx_index, tx_hash"
        )
        exits = Exits(conn)
        for row in cur:
            total += 1
            # Las salidas se anotan en su momento, antes de los votos posteriores.
            exits.settle(conn, row["close_time"])
            accepted += apply_vote(conn, rules, row)
    exits.settle(conn, as_of)
    closed = close_due_seasons(conn, as_of)
    return {"votes": total, "accepted": accepted, "seasons_closed": closed}
