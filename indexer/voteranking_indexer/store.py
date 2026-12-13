"""El almacén: guarda en PostgreSQL lo que se lee de la cadena y responde
las consultas de la API.

Tiene tres capas (ver docs/DATOS_EN_RED.md):

1. La bitácora (`chain_votes`): cada pago de voto tal como se leyó. No se
   edita ni se borra.
2. El catálogo (catalog.py): la red, los rankings, sus miembros y temporadas.
3. Lo calculado (engine.py): qué votos cuentan, posiciones, historia y fotos.
   Se puede borrar y volver a calcular en cualquier momento (`rebuild`).

Cuidado con las horas de cómputo de Neon: su plan gratis duerme la base tras
unos minutos sin uso y cuenta las horas que pasa despierta. Por eso el
avance de lectura (cursor) vive en memoria y solo se guarda cuando llegan
votos o, si no llegan, cada `cursor_save_seconds`.
"""

from __future__ import annotations

import threading
import time
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Iterable

from psycopg import Connection
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

from . import engine
from .chains import ChainVote
from .cost import vote_cost_drops
from .engine import Rules

# Margen para dar por leída la cadena hasta cierta hora antes de cerrar una
# temporada: los últimos bloques pueden tardar un poco en llegar.
_CLOSE_MARGIN = timedelta(seconds=120)


def _num(value: Decimal | int | None) -> int | float:
    """Los votos se guardan como decimales (hoy todos valen 1)."""
    if value is None:
        return 0
    return int(value) if value == int(value) else float(value)


def _unix(value: datetime | None) -> int | None:
    return None if value is None else int(value.timestamp())


def _iso(value: datetime | None) -> str | None:
    return None if value is None else value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


class Store:
    def __init__(self, pool: ConnectionPool, rules: Rules, cursor_save_seconds: float = 3600) -> None:
        self.pool = pool
        self.rules = rules
        self.cursor_save_seconds = cursor_save_seconds
        self._lock = threading.Lock()
        self._started = time.monotonic()
        self._saved_at: dict[str, float] = {}
        with pool.connection() as conn:
            rows = conn.execute("SELECT chain, block, updated_at FROM cursors").fetchall()
        self._cursors: dict[str, int] = {r["chain"]: r["block"] for r in rows}
        # Cuándo se leyó cada cadena por última vez (al arrancar, lo guardado).
        self._read_at: dict[str, datetime] = {r["chain"]: r["updated_at"] for r in rows}

    # ---- Lectura de la cadena ----

    def last_block(self, chain: str = "xrpl-testnet") -> int | None:
        return self._cursors.get(chain)

    def cursors(self) -> dict[str, int]:
        """Hasta dónde se leyó cada cadena. Sale de memoria: no toca la base."""
        return dict(self._cursors)

    def record_vote(self, vote: ChainVote) -> bool:
        """Guarda un pago de voto. True si cuenta en su ranking."""
        with self._lock, self.pool.connection() as conn:
            engine.lock(conn)
            return self._record(conn, vote)

    def ingest(self, chain: str, votes: Iterable[ChainVote], cursor: int | None,
               read_at: datetime | None = None) -> int:
        """Guarda los votos nuevos de una cadena y su avance de lectura.

        Devuelve cuántos votos eran nuevos. Si no llegó ninguno, casi nunca
        toca la base (ver la nota sobre Neon arriba).
        """
        votes = sorted(votes, key=lambda v: (v.close_time, v.block, v.index, v.tx_hash))
        now = time.monotonic()
        with self._lock:
            self._read_at[chain] = read_at or datetime.now(timezone.utc)
            moved = cursor is not None and cursor != self._cursors.get(chain)
            due = now - self._saved_at.get(chain, self._started) >= self.cursor_save_seconds
            new = 0
            if votes or (moved and due):
                with self.pool.connection() as conn:
                    engine.lock(conn)
                    for vote in votes:
                        new += self._record(conn, vote) is not None
                    if cursor is not None:
                        conn.execute(
                            "INSERT INTO cursors (chain, block) VALUES (%s, %s) "
                            "ON CONFLICT (chain) DO UPDATE SET block = EXCLUDED.block, updated_at = now()",
                            (chain, cursor),
                        )
                    engine.close_due_seasons(conn, self._read_until())
                self._saved_at[chain] = now
            if cursor is not None:
                self._cursors[chain] = cursor
            return new

    def _read_until(self) -> datetime | None:
        """Hora hasta la que todas las cadenas activas ya se leyeron."""
        if not self._read_at:
            return None
        return min(self._read_at.values()) - _CLOSE_MARGIN

    def _record(self, conn: Connection, vote: ChainVote) -> bool | None:
        """None si el pago ya estaba guardado; si no, si contó o no."""
        at = datetime.fromtimestamp(vote.close_time, timezone.utc)
        wallet = conn.execute(
            "SELECT id FROM wallets WHERE chain = %s AND address = %s", (vote.chain, vote.wallet)
        ).fetchone()
        if wallet is None:
            wallet = conn.execute(
                "INSERT INTO wallets (chain, address, first_seen_at) VALUES (%s, %s, %s) RETURNING id",
                (vote.chain, vote.wallet, at),
            ).fetchone()
        row = conn.execute(
            "INSERT INTO chain_votes (chain, tx_hash, block, tx_index, close_time, wallet_id, amount, "
            "memo_version, community, ranking, candidate, memo) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) "
            "ON CONFLICT (chain, tx_hash) DO NOTHING "
            "RETURNING chain, tx_hash, close_time, wallet_id, amount, community, ranking, candidate, memo",
            (vote.chain, vote.tx_hash, vote.block, vote.index, at, wallet["id"], vote.amount,
             vote.memo.version, vote.memo.community, vote.memo.ranking, vote.memo.candidate,
             Jsonb(vote.memo.as_json())),
        ).fetchone()
        if row is None:
            return None  # pago repetido: no cuenta dos veces
        return engine.apply_vote(conn, self.rules, row)

    # ---- Mantenimiento ----

    def rebuild(self) -> dict:
        """Recalcula todo lo calculado repasando la bitácora."""
        with self._lock, self.pool.connection() as conn:
            return engine.rebuild(conn, self.rules, self._read_until())

    def close_due_seasons(self, as_of: datetime) -> int:
        """Toma la foto de las temporadas terminadas antes de `as_of`."""
        with self._lock, self.pool.connection() as conn:
            engine.lock(conn)
            return engine.close_due_seasons(conn, as_of)

    def forget_chain(self) -> None:
        """Olvida todo lo leído de la cadena para volver a leerla desde el
        inicio. El catálogo no se toca."""
        with self._lock, self.pool.connection() as conn:
            engine.lock(conn)
            conn.execute(
                "TRUNCATE votes, standings, position_history, season_snapshot_rows, "
                "season_snapshots, chain_votes, cursors RESTART IDENTITY"
            )
            self._cursors.clear()
            self._read_at.clear()

    # ---- Consultas de la API ----

    def rankings(self) -> list[dict]:
        """Todos los rankings del catálogo, con sus votos de hoy y de siempre."""
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT c.slug AS community, r.slug AS ranking, r.title, r.status, "
                "       d.slug AS dimension, g.slug AS general, s.number AS season, "
                "       (SELECT COALESCE(sum(v.weight), 0) FROM votes v WHERE v.season_id = s.id "
                "          AND v.accepted AND v.replaced_at IS NULL) AS votes, "
                "       (SELECT COALESCE(sum(v.weight), 0) FROM votes v WHERE v.ranking_id = r.id "
                "          AND v.accepted AND v.replaced_at IS NULL) AS alltime_votes "
                "FROM rankings r JOIN nodes c ON c.id = r.community_id "
                "LEFT JOIN nodes d ON d.id = r.dimension_id "
                "LEFT JOIN rankings g ON g.id = r.general_ranking_id "
                "LEFT JOIN seasons s ON s.ranking_id = r.id AND s.starts_at <= now() "
                "     AND (s.ends_at IS NULL OR s.ends_at > now()) "
                "WHERE r.status <> 'archived' "
                "ORDER BY votes DESC, alltime_votes DESC, c.slug, r.slug"
            ).fetchall()
        for r in rows:
            r["votes"], r["alltime_votes"] = _num(r["votes"]), _num(r["alltime_votes"])
        return rows

    def _ranking(self, conn: Connection, community: str, ranking: str) -> dict | None:
        return conn.execute(
            "SELECT r.id, r.title, r.description, r.status, r.cost_unit, r.move_cooldown_seconds, "
            "       r.general_ranking_id, a.slug AS anchor, d.slug AS dimension "
            "FROM rankings r JOIN nodes c ON c.id = r.community_id "
            "JOIN nodes a ON a.id = r.anchor_node_id LEFT JOIN nodes d ON d.id = r.dimension_id "
            "WHERE c.slug = %s AND r.slug = %s",
            (community, ranking),
        ).fetchone()

    @staticmethod
    def _season(conn: Connection, ranking_id: int, number: int | None = None) -> dict | None:
        """La temporada pedida; sin número, la que corre hoy o la última que hubo."""
        if number is not None:
            return conn.execute(
                "SELECT id, number, starts_at, ends_at FROM seasons WHERE ranking_id = %s AND number = %s",
                (ranking_id, number),
            ).fetchone()
        return conn.execute(
            "SELECT id, number, starts_at, ends_at FROM seasons WHERE ranking_id = %s "
            "AND starts_at <= now() ORDER BY starts_at DESC LIMIT 1",
            (ranking_id,),
        ).fetchone()

    def ranking(self, community: str, ranking: str, view: str = "today",
                season: int | None = None) -> list[dict] | None:
        """Las posiciones de un ranking. None si el ranking no existe.

        `view="today"`: los votos vigentes de la temporada que corre (o de la
        temporada `season`). `view="alltime"`: la suma de todas las temporadas.
        """
        with self.pool.connection() as conn:
            info = self._ranking(conn, community, ranking)
            if info is None:
                return None
            if view == "alltime":
                rows = conn.execute(
                    "SELECT a.position, n.slug AS candidate, n.name, a.votes, a.fans, a.seasons, "
                    "       a.first_vote_at FROM alltime_standings a JOIN nodes n ON n.id = a.node_id "
                    "WHERE a.ranking_id = %s ORDER BY a.position",
                    (info["id"],),
                ).fetchall()
            else:
                current = self._season(conn, info["id"], season)
                if current is None:
                    return []
                rows = conn.execute(
                    "SELECT st.position, n.slug AS candidate, n.name, st.votes, st.free_votes, "
                    "       st.paid_votes, st.fans, st.first_vote_at "
                    "FROM season_standings_at(%s, LEAST(now(), COALESCE(%s, 'infinity'::timestamptz))) st "
                    "JOIN nodes n ON n.id = st.node_id ORDER BY st.position",
                    (current["id"], current["ends_at"]),
                ).fetchall()
        for r in rows:
            r["first_vote"] = _unix(r.pop("first_vote_at"))
            for key in ("votes", "free_votes", "paid_votes"):
                if key in r:
                    r[key] = _num(r[key])
        return rows

    def ranking_info(self, community: str, ranking: str) -> dict | None:
        """La ficha de un ranking: etapa, dimensiones hermanas y temporadas."""
        with self.pool.connection() as conn:
            info = self._ranking(conn, community, ranking)
            if info is None:
                return None
            general_id = info["general_ranking_id"] or info["id"]
            family = conn.execute(
                "SELECT r.slug AS ranking, r.title, d.slug AS dimension, r.general_ranking_id IS NULL AS general "
                "FROM rankings r LEFT JOIN nodes d ON d.id = r.dimension_id "
                "WHERE (r.id = %s OR r.general_ranking_id = %s) AND r.id <> %s ORDER BY r.slug",
                (general_id, general_id, info["id"]),
            ).fetchall()
            seasons = conn.execute(
                "SELECT s.number, s.starts_at, s.ends_at, p.hash, p.total_votes FROM seasons s "
                "LEFT JOIN season_snapshots p ON p.season_id = s.id WHERE s.ranking_id = %s ORDER BY s.number",
                (info["id"],),
            ).fetchall()
        cooldown = info["move_cooldown_seconds"]
        unit = info["cost_unit"]
        return {
            "community": community, "ranking": ranking, "title": info["title"],
            "description": info["description"], "status": info["status"], "anchor": info["anchor"],
            "dimension": info["dimension"],
            "general": next((f["ranking"] for f in family if f["general"]), None),
            "dimensions": [
                {"ranking": f["ranking"], "title": f["title"], "dimension": f["dimension"]}
                for f in family if not f["general"]
            ],
            "move_cooldown_seconds": self.rules.move_cooldown_seconds if cooldown is None else cooldown,
            "cost_unit": self.rules.cost_unit if unit is None else int(unit),
            "seasons": [
                {"number": s["number"], "starts_at": _iso(s["starts_at"]), "ends_at": _iso(s["ends_at"]),
                 "snapshot_hash": s["hash"],
                 "total_votes": None if s["hash"] is None else _num(s["total_votes"])}
                for s in seasons
            ],
        }

    def wallet_status(self, wallet: str, community: str, ranking: str,
                      chain: str = "xrpl-testnet") -> dict:
        """Cómo va una wallet en la temporada que corre: cuántos votos lleva,
        cuánto cuesta el siguiente y dónde está su voto gratis."""
        empty = {"votes": 0, "next_cost_drops": 0, "season": None, "free_vote": None}
        with self.pool.connection() as conn:
            info = self._ranking(conn, community, ranking)
            if info is None:
                return empty
            season = conn.execute(
                "SELECT id, number FROM seasons WHERE ranking_id = %s AND starts_at <= now() "
                "AND (ends_at IS NULL OR ends_at > now())",
                (info["id"],),
            ).fetchone()
            if season is None:
                return empty
            votes = conn.execute(
                "SELECT v.kind, v.cast_at, n.slug AS candidate FROM votes v "
                "JOIN wallets w ON w.id = v.wallet_id "
                "JOIN ranking_candidates rc ON rc.id = v.candidate_id JOIN nodes n ON n.id = rc.node_id "
                "WHERE w.chain = %s AND w.address = %s AND v.season_id = %s "
                "AND v.accepted AND v.replaced_at IS NULL",
                (chain, wallet, season["id"]),
            ).fetchall()
        free = next((v for v in votes if v["kind"] == "free"), None)
        cooldown = info["move_cooldown_seconds"]
        if cooldown is None:
            cooldown = self.rules.move_cooldown_seconds
        unit = self.rules.cost_unit if info["cost_unit"] is None else int(info["cost_unit"])
        return {
            "votes": len(votes),
            # Sin voto gratis todavía, el siguiente es el gratis.
            "next_cost_drops": vote_cost_drops(len(votes) + 1, unit) if free else 0,
            "season": season["number"],
            "free_vote": free and {
                "candidate": free["candidate"],
                "cast_at": _unix(free["cast_at"]),
                "can_move_at": _unix(free["cast_at"] + timedelta(seconds=cooldown)),
            },
        }

    def wallet_votes(self, wallet: str, community: str, ranking: str,
                     chain: str = "xrpl-testnet") -> int:
        return self.wallet_status(wallet, community, ranking, chain)["votes"]

    def timeline(self, limit: int = 200) -> list[dict]:
        """Los votos que contaron, del más reciente al más antiguo.

        `in_force` es falso en un voto gratis que después se movió a otro
        candidato; `moved` es verdadero en el voto que llegó por un cambio.
        """
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT v.cast_at, v.chain, c.slug AS community, r.slug AS ranking, n.slug AS candidate, "
                "       w.address AS wallet, v.kind, v.moved_from_tx IS NOT NULL AS moved, "
                "       v.replaced_at IS NULL AS in_force "
                "FROM votes v JOIN wallets w ON w.id = v.wallet_id "
                "JOIN rankings r ON r.id = v.ranking_id JOIN nodes c ON c.id = r.community_id "
                "JOIN ranking_candidates rc ON rc.id = v.candidate_id JOIN nodes n ON n.id = rc.node_id "
                "WHERE v.accepted ORDER BY v.cast_at DESC, v.tx_hash LIMIT %s",
                (limit,),
            ).fetchall()
        for r in rows:
            r["close_time"] = _unix(r.pop("cast_at"))
        return rows

    def history(self, community: str, ranking: str, season: int | None = None) -> dict | None:
        """La historia de posiciones de una temporada: una fila cada vez que
        un miembro cambió de posición o de votos."""
        with self.pool.connection() as conn:
            info = self._ranking(conn, community, ranking)
            if info is None:
                return None
            current = self._season(conn, info["id"], season)
            if current is None:
                return {"season": None, "changes": []}
            rows = conn.execute(
                "SELECT h.at, n.slug AS candidate, h.position, h.votes, h.chain, h.tx_hash "
                "FROM position_history h JOIN ranking_candidates rc ON rc.id = h.candidate_id "
                "JOIN nodes n ON n.id = rc.node_id WHERE h.season_id = %s ORDER BY h.at, h.id",
                (current["id"],),
            ).fetchall()
        for r in rows:
            r["at"], r["votes"] = _unix(r["at"]), _num(r["votes"])
        return {
            "season": current["number"], "starts_at": _iso(current["starts_at"]),
            "ends_at": _iso(current["ends_at"]), "changes": rows,
        }

    def network(self) -> dict:
        """La red completa: nodos, rankings y las relaciones vigentes."""
        with self.pool.connection() as conn:
            nodes = conn.execute(
                "SELECT 'node:' || id AS id, kind::text AS kind, slug::text AS slug, name FROM nodes "
                "WHERE retired_at IS NULL ORDER BY id"
            ).fetchall()
            rankings = conn.execute(
                "SELECT 'ranking:' || r.id AS id, c.slug::text AS community, r.slug::text AS slug, "
                "r.title, r.status FROM rankings r JOIN nodes c ON c.id = r.community_id "
                "WHERE r.status <> 'archived' ORDER BY r.id"
            ).fetchall()
            edges = conn.execute(
                "SELECT type, source, target FROM network_edges ORDER BY type, source, target"
            ).fetchall()
        return {"nodes": nodes, "rankings": rankings, "edges": edges}
