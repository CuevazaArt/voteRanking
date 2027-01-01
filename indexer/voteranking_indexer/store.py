"""El almacén: guarda en PostgreSQL lo que se lee de la cadena y responde
las consultas de la API.

Tiene tres capas (ver docs/DATOS_EN_RED.md):

1. La bitácora (`chain_votes`): cada pago de voto tal como se leyó. No se
   edita ni se borra; si la red de pruebas se reinicia, pasa al archivo
   (`archived_votes`) y empieza otra. Junto a ella, `chain_transactions` guarda
   entera cada transacción nuestra, también las que no son votos.
2. El catálogo (catalog.py): la red, los rankings, sus miembros y temporadas.
3. Lo calculado (engine.py): qué votos cuentan, posiciones, historia y fotos.
   Se puede borrar y volver a calcular en cualquier momento (`rebuild`).

Cuidado con las horas de cómputo de Neon: su plan gratis duerme la base tras
unos minutos sin uso y cuenta las horas que pasa despierta. Por eso el
avance de lectura (cursor) vive en memoria y solo se guarda cuando llegan
votos o, si no llegan, cada `cursor_save_seconds`.
"""

from __future__ import annotations

import logging
import threading
import time
import unicodedata
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Callable, Iterable

from psycopg import Connection
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

from . import draws, engine, housekeeping, league_count, paradigma
from .chains import ChainCopy, ChainDrawEntry, ChainVote
from .cost import paid_vote_cost_drops
from .engine import Rules
from .memo import VERSION as MEMO_VERSION

log = logging.getLogger(__name__)

# Margen para dar por leída la cadena hasta cierta hora antes de cerrar una
# temporada: los últimos bloques pueden tardar un poco en llegar.
_CLOSE_MARGIN = timedelta(seconds=120)

# Cuántos rankings detalla "Mis votos" de una vez. Va por encima de los que hay
# abiertos (43 en diciembre de 2026): con 30, quien votaba en todos veía la
# lista cortada y nadie le decía cuántos le faltaban.
MY_VOTES_MAX = 100


def _num(value: Decimal | int | None) -> int | float:
    """Los votos se guardan como decimales (hoy todos valen 1)."""
    if value is None:
        return 0
    return int(value) if value == int(value) else float(value)


def _unix(value: datetime | None) -> int | None:
    return None if value is None else int(value.timestamp())


def _day(at: int) -> int:
    """El inicio del día (UTC) de esa hora."""
    return at - at % 86400


def fold(text: str) -> str:
    """Igual que vr_fold en la base: sin mayúsculas, acentos ni guiones."""
    plain = unicodedata.normalize("NFD", text.lower())
    # Solo los acentos del alfabeto latino: en japonés, quitarle la marca a "が"
    # la vuelve otra letra, y en coreano hay que volver a juntar cada sílaba.
    plain = unicodedata.normalize("NFC", "".join(ch for ch in plain if not "\u0300" <= ch <= "\u036f"))
    return " ".join(plain.replace("-", " ").replace("_", " ").split())


def _like(text: str) -> str:
    """Patrón LIKE que busca el texto en cualquier parte, sin comodines del usuario."""
    escaped = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


def _mark_ties(rows: list[dict]) -> None:
    """Anota en cada fila su lugar compartido (`rank`) y si está empatada.

    `position` sigue siendo el orden único (los empates se rompen por quién
    llegó primero); `rank` es el número que se muestra: con los mismos votos,
    el mismo lugar, y el siguiente salta (1, 1, 3). Con todos en 0 votos,
    todos van en 1.
    """
    above = 0
    count: dict = {}
    for r in rows:
        count[r["votes"]] = count.get(r["votes"], 0) + 1
    for votes in sorted(count, reverse=True):
        for r in rows:
            if r["votes"] == votes:
                r["rank"] = above + 1
                r["tied"] = count[votes] > 1
        above += count[votes]


def _iso(value: datetime | None) -> str | None:
    return None if value is None else value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


# La wallet `w`, ¿oculta sus votos? Toda lectura pública que diga de quién es un
# voto pasa por aquí (docs/VOTO_OCULTO.md).
HIDDEN = ("EXISTS (SELECT 1 FROM forum_members hm WHERE hm.chain = w.chain "
          "AND hm.address = w.address AND hm.votes_hidden)")
VISIBLE_WALLET = f"CASE WHEN {HIDDEN} THEN NULL ELSE w.address END"


class Store:
    def __init__(self, pool: ConnectionPool, rules: Rules, cursor_save_seconds: float = 3600) -> None:
        self.pool = pool
        self.rules = rules
        self.cursor_save_seconds = cursor_save_seconds
        self._lock = threading.Lock()
        # Sube cada vez que cambia lo calculado (un voto nuevo, un recálculo):
        # lo guardado en memoria (cache.py, public_memory.py) se descarta. Siempre sube con el
        # cambio ya guardado: si subiera antes, quien lee en ese instante guardaría lo viejo como nuevo.
        self.version = 0
        # Sube cada vez que se guarda el avance de la hora: la base está despierta (public_memory.py).
        self.beats = 0
        # Con Clean Count, si un voto contó lo lee solo su dueño (create_app lo pone). Lo público
        # deja de decirlo: ni el veredicto, ni la wallet, ni la hora de cada voto que contó.
        self.only_owner = False
        self._started = time.monotonic()
        self._saved_at: dict[str, float] = {}
        with pool.connection() as conn:
            rows = conn.execute("SELECT chain, block, updated_at, whole_copy FROM cursors").fetchall()
            # Las temporadas que ya empezaron guardan sus reglas, si aún no las
            # tienen (p. ej., las que existían al llegar la migración 0010).
            engine.lock(conn)
            engine.fix_season_rules(conn, rules, datetime.now(timezone.utc))
        self._cursors: dict[str, int] = {r["chain"]: r["block"] for r in rows}
        self._whole_copy: set[str] = {r["chain"] for r in rows if r["whole_copy"]}
        # Cuándo se leyó cada cadena por última vez (al arrancar, lo guardado).
        self._read_at: dict[str, datetime] = {r["chain"]: r["updated_at"] for r in rows}
        # Las salidas de miembros (despedidas) se anotan en su momento.
        with pool.connection() as conn:
            self._exits = engine.Exits(conn)
        # Pagos recién leídos de wallets sin cuenta, por si se firmaron para votar y
        # entrar a la vez y el navegador no volvió (xaman.py, settle_votes).
        self.just_waiting: set[str] = set()
        # La liga de agentes quedó a medias por una falla: se rehace en la siguiente lectura.
        self._league_behind = False
        # Posiciones guardadas con la regla de antes de la migración 0120: se rehacen una vez.
        with pool.connection() as conn:
            engine.lock(conn)
            if engine.stale_order(conn):
                self._rebuild(conn)

    # ---- Lectura de la cadena ----

    def last_block(self, chain: str = "xrpl-testnet") -> int | None:
        return self._cursors.get(chain)

    def cursors(self) -> dict[str, int]:
        """Hasta dónde se leyó cada cadena. Sale de memoria: no toca la base."""
        return dict(self._cursors)

    def whole_copy(self, chain: str) -> bool:
        """¿Ya se copió esta cadena entera, desde el inicio de la red?"""
        return chain in self._whole_copy

    def own_transaction(self, chain: str, tx_hash: str) -> dict | None:
        """Una transacción nuestra, entera, de nuestra copia. None si no está."""
        with self.pool.connection() as conn:
            row = conn.execute("SELECT entry FROM chain_transactions WHERE chain = %s AND tx_hash = %s",
                               (chain, tx_hash)).fetchone()
        return row["entry"] if row else None

    def record_vote(self, vote: ChainVote) -> bool | None:
        """Guarda un pago de voto. True si cuenta en su ranking."""
        with self._lock, self.pool.connection() as conn:
            engine.lock(conn)
            self._exits.reload(conn)
            counted, late = self._record(conn, vote)
            if late:
                self._rebuild(conn)
        self.version += 1
        return counted

    def ingest(self, chain: str, votes: Iterable[ChainVote], cursor: int | None,
               read_at: datetime | None = None, copies: Iterable[ChainCopy] = (), from_start: bool = False,
               draw_entries: Iterable[ChainDrawEntry] = ()) -> int:
        """Guarda los votos nuevos de una cadena, la copia entera de cada
        transacción nuestra (`copies`) y su avance de lectura.

        `from_start`: la lectura empezó en el inicio de la red, así que la copia
        ya no tiene huecos. Se anota junto con el avance; si el lector se apaga
        antes, relee otra vez y no pasa nada.

        Devuelve cuántos votos eran nuevos. Si no llegó ninguno, casi nunca
        toca la base (ver la nota sobre Neon arriba).

        `draw_entries` son las entradas al sorteo que llegaron en la misma lectura
        (draws.py). Se guardan en la misma transacción que el avance: así no se
        pierde ninguna si el lector se cae a medias. No son votos y no cuentan aquí.
        """
        votes = sorted(votes, key=lambda v: (v.close_time, v.block, v.index, v.tx_hash))
        copies = list(copies)
        draw_entries = list(draw_entries)
        now = time.monotonic()
        with self._lock:
            self._read_at[chain] = read_at or datetime.now(timezone.utc)
            moved = cursor is not None and cursor != self._cursors.get(chain)
            due = now - self._saved_at.get(chain, self._started) >= self.cursor_save_seconds
            # Una despedida que ya terminó se anota enseguida, aunque no lleguen votos.
            leaving = self._exits.due(self._read_until())
            new = 0
            if votes or copies or draw_entries or (moved and due) or leaving:
                with self.pool.connection() as conn:
                    engine.lock(conn)
                    self._exits.reload(conn)
                    out_of_turn = False
                    for vote in votes:
                        counted, late = self._record(conn, vote)
                        new += counted is not None
                        out_of_turn |= late
                    if out_of_turn:
                        # Se releyó la cadena y algún voto había esperado su cuenta: va en otro
                        # orden que el de la cadena, y se recalcula para ponerlo en su lugar.
                        self._rebuild(conn)
                    waited = self._count_waiting(conn)
                    for copy in copies:
                        self._keep_copy(conn, copy)
                    for entry in draw_entries:
                        draws.record_entry(conn, entry)
                    # La liga de agentes cuenta aparte (league_count.py): nada de aquí es un voto de fan.
                    self._read_league(conn, copies, leaving)
                    if cursor is not None:
                        conn.execute(
                            "INSERT INTO cursors (chain, block, whole_copy) VALUES (%s, %s, %s) "
                            "ON CONFLICT (chain) DO UPDATE SET block = EXCLUDED.block, updated_at = now(), "
                            "  whole_copy = cursors.whole_copy OR EXCLUDED.whole_copy",
                            (chain, cursor, from_start or chain in self._whole_copy),
                        )
                    self._exits.settle(conn, self._read_until())
                    closed = engine.close_due_seasons(conn, self._read_until())
                self._saved_at[chain] = now
                if votes or copies or draw_entries or leaving or waited is not None or closed:
                    self.version += 1  # votos, despedidas o temporadas cerradas: lo guardado se descarta
                # Guardar solo el avance de la hora no cambia nada de lo que se lee.
                # La base ya está despierta: una vez por hora como mucho, se borra lo vencido.
                if due:
                    housekeeping.sweep(self.pool)
                    self.beats += 1  # después de borrar: lo que se lea ahora ya no lo trae
            if cursor is not None:
                self._cursors[chain] = cursor
                if from_start:
                    self._whole_copy.add(chain)
            return new

    def _read_until(self) -> datetime | None:
        """Hora hasta la que todas las cadenas activas ya se leyeron."""
        if not self._read_at:
            return None
        return min(self._read_at.values()) - _CLOSE_MARGIN

    @staticmethod
    def _keep_copy(conn: Connection, copy: ChainCopy) -> None:
        """Guarda una transacción entera. Si ya estaba, solo anota que su red sigue viva
        (pasa al releer la misma red después de un `resync` a mano)."""
        conn.execute(
            "INSERT INTO chain_transactions (chain, tx_hash, block, tx_index, close_time, note, entry) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s) "
            "ON CONFLICT (chain, tx_hash) DO UPDATE SET reset_id = NULL WHERE chain_transactions.reset_id IS NOT NULL",
            (copy.chain, copy.tx_hash, copy.block, copy.index,
             datetime.fromtimestamp(copy.close_time, timezone.utc), copy.note, Jsonb(copy.entry)),
        )

    def _record(self, conn: Connection, vote: ChainVote) -> tuple[bool | None, bool]:
        """Si contó o no (None: el pago ya estaba guardado), y si le toca contar desde
        después de su hora en la cadena, porque la cuenta de su wallet se abrió más tarde."""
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
            "memo_version, topic, candidate, memo, tx_result) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) "
            "ON CONFLICT (chain, tx_hash) DO NOTHING "
            "RETURNING chain, tx_hash, close_time, wallet_id, amount, topic, candidate, memo, "
            "tx_result",
            (vote.chain, vote.tx_hash, vote.block, vote.index, at, wallet["id"], vote.amount,
             MEMO_VERSION, vote.memo.topic, vote.memo.candidate,
             Jsonb(vote.memo.as_json()), vote.result),
        ).fetchone()
        if row is None:
            return None, False  # pago repetido: no cuenta dos veces
        row["counts_from"], late = engine.admit(conn, row, self._read_until())
        self._exits.settle(conn, row["counts_from"] or at)  # las salidas anteriores a este voto, primero
        counted = engine.apply_vote(conn, self.rules, row)
        if row["counts_from"] is None and datetime.now(timezone.utc) - at < engine.SAME_SIGNATURE:
            self.just_waiting.add(vote.tx_hash)
        return counted, late

    # ---- Los votos que esperan una cuenta ----

    def open_account(self, address: str, chain: str = "xrpl-testnet") -> int:
        """La wallet abrió su cuenta: los votos que tenía en espera cuentan desde ahora.
        Devuelve cuántos contaron."""
        with self._lock, self.pool.connection() as conn:
            # Con el candado del motor: si el lector está juzgando un voto suyo en este
            # momento, se espera a que termine y se ve.
            engine.lock(conn)
            counted = self._count_waiting(conn, address, chain)
        if counted is not None:
            self.version += 1  # ya guardado: el caché de lecturas se descarta
        return counted or 0

    def _count_waiting(self, conn: Connection, address: str | None = None, chain: str | None = None) -> int | None:
        """Cuenta los votos en espera de quien ya tiene cuenta. None: no había ninguno."""
        counted = None
        for chain in engine.waiting_chains(conn, address, chain):
            at = engine.horizon(conn, chain, self._read_until())
            self._exits.reload(conn)
            self._exits.settle(conn, at)
            counted = (counted or 0) + engine.count_waiting(conn, self.rules, chain, at, address)
        return counted

    # ---- Mantenimiento ----

    def rebuild(self) -> dict:
        """Recalcula todo lo calculado repasando la bitácora."""
        with self._lock, self.pool.connection() as conn:
            summary = self._rebuild(conn)
        self.version += 1
        return summary

    def _read_league(self, conn: Connection, copies: list[ChainCopy], leaving: bool) -> None:
        """La liga nunca detiene la lectura de los votos de los fans: si su conteo falla, se
        deshace solo lo suyo y en la siguiente lectura se rehace entero desde la copia."""
        try:
            with conn.transaction():
                if self._league_behind:
                    league_count.rebuild(conn, self._read_until())
                else:
                    league_count.ingest(conn, copies, self._read_until(), left=leaving)
            self._league_behind = False
        except Exception:  # noqa: BLE001
            self._league_behind = True
            log.exception("La liga de agentes no se pudo contar; se rehace en la siguiente lectura")

    def recount_league(self) -> None:
        """Vuelve a contar la liga de agentes, sin tocar el conteo de los fans."""
        with self._lock, self.pool.connection() as conn:
            engine.lock(conn)
            league_count.rebuild(conn, self._read_until())
        self.version += 1

    def _rebuild(self, conn: Connection) -> dict:
        summary = engine.rebuild(conn, self.rules, self._read_until())
        self._league_behind = True
        self._read_league(conn, [], False)
        self._exits = engine.Exits(conn)
        self._exits.settled_until = self._read_until()
        return summary

    def close_due_seasons(self, as_of: datetime) -> int:
        """Toma la foto de las temporadas terminadas antes de `as_of`."""
        with self._lock, self.pool.connection() as conn:
            engine.lock(conn)
            self._exits.reload(conn)
            self._exits.settle(conn, as_of)
            closed = engine.close_due_seasons(conn, as_of)
        self.version += 1
        return closed

    def forget_chain(self, chain: str | None = None, read_to: int | None = None,
                     network_block: int | None = None) -> int:
        """Olvida todo lo leído de la cadena para volver a leerla desde el
        inicio. El catálogo no se toca. Antes, en la misma transacción, se
        guardan aparte los resultados de las temporadas cerradas
        (engine.keep_results) y cada voto leído (engine.archive_votes): si eso
        falla, no se olvida nada. Devuelve cuántos votos quedaron archivados."""
        with self._lock, self.pool.connection() as conn:
            engine.lock(conn)
            engine.keep_results(conn)
            archived = engine.archive_votes(conn, chain, read_to, network_block)
            # Las entradas al sorteo también quedan archivadas, sin borrarse (draws.py).
            draws.archive_entries(conn)
            league_count.forget(conn)
            conn.execute(
                "TRUNCATE votes, standings, position_history, season_snapshot_rows, "
                "season_snapshots, chain_votes, cursors RESTART IDENTITY"
            )
            self._cursors.clear()
            self._whole_copy.clear()
            self._read_at.clear()
            self._exits = engine.Exits(conn)
        self.version += 1
        return archived

    # ---- Consultas de la API ----

    def topics(self) -> list[dict]:
        """Todos los rankings del catálogo, con sus votos de hoy y de siempre: los
        gratis, que son los del orden oficial."""
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT c.slug AS galaxy, c.name AS galaxy_name, r.slug AS topic, r.title, "
                "       r.status, d.slug AS dimension, d.name AS dimension_name, "
                "       rg.slug::text AS region, m.slug::text AS main, "
                "       EXISTS (SELECT 1 FROM topics h WHERE h.main_topic_id = r.id AND h.region_id IS NOT NULL) AS is_group, "
                "       s.number AS season, "
                # El que agrupa no tiene votos propios: muestra la suma de la
                # temporada que corre en cada hermano, y de siempre, la de todos.
                "       (SELECT COALESCE(sum(v.weight), 0) FROM votes v "
                "        WHERE v.accepted AND v.kind = 'free' AND v.replaced_at IS NULL AND (v.season_id = s.id "
                "          OR v.season_id IN (SELECT hs.id FROM topics h JOIN seasons hs "
                "               ON hs.topic_id = h.id AND hs.starts_at <= now() "
                "               AND (hs.ends_at IS NULL OR hs.ends_at > now()) "
                "             WHERE h.main_topic_id = r.id AND h.region_id IS NOT NULL AND h.status <> 'archived'))) AS votes, "
                "       (SELECT COALESCE(sum(v.weight), 0) FROM votes v "
                "        WHERE v.accepted AND v.kind = 'free' AND v.replaced_at IS NULL AND (v.topic_id = r.id "
                "          OR v.topic_id IN (SELECT h.id FROM topics h "
                "             WHERE h.main_topic_id = r.id AND h.region_id IS NOT NULL))) AS alltime_votes "
                "FROM topics r JOIN topic_galaxies c ON c.topic_id = r.id "
                "LEFT JOIN nodes d ON d.id = r.dimension_id "
                "LEFT JOIN nodes rg ON rg.id = r.region_id "
                "LEFT JOIN topics m ON m.id = r.main_topic_id "
                "LEFT JOIN seasons s ON s.topic_id = r.id AND s.starts_at <= now() "
                "     AND (s.ends_at IS NULL OR s.ends_at > now()) "
                "WHERE r.status <> 'archived' "
                "ORDER BY votes DESC, alltime_votes DESC, c.slug, r.slug"
            ).fetchall()
        for r in rows:
            r["votes"], r["alltime_votes"] = _num(r["votes"]), _num(r["alltime_votes"])
        return rows

    def _topic(self, conn: Connection, topic: str) -> dict | None:
        return conn.execute(
            "SELECT r.id, r.title, r.description, r.status, r.cost_unit, r.move_cooldown_seconds, "
            "       r.main_topic_id, r.dimension_id, r.region_id, a.slug AS category, d.slug AS dimension, "
            "       c.slug::text AS galaxy, c.name AS galaxy_name, d.name AS dimension_name, "
            "       rg.slug::text AS region, rg.name AS region_name, "
            "       EXISTS (SELECT 1 FROM topics h WHERE h.main_topic_id = r.id AND h.region_id IS NOT NULL) AS is_group "
            "FROM topics r JOIN topic_galaxies c ON c.topic_id = r.id "
            "LEFT JOIN nodes a ON a.id = r.category_id LEFT JOIN nodes d ON d.id = r.dimension_id "
            "LEFT JOIN nodes rg ON rg.id = r.region_id "
            "WHERE r.slug = %s",
            (topic,),
        ).fetchone()

    @staticmethod
    def _season(conn: Connection, topic_id: int, number: int | None = None) -> dict | None:
        """La temporada pedida; sin número, la que corre hoy o la última que hubo."""
        cols = ("id, number, starts_at, ends_at, cost_unit, move_cooldown_seconds, max_paid_votes, "
                "price_scale, price_grace")
        if number is not None:
            return conn.execute(
                f"SELECT {cols} FROM seasons WHERE topic_id = %s AND number = %s",
                (topic_id, number),
            ).fetchone()
        return conn.execute(
            f"SELECT {cols} FROM seasons WHERE topic_id = %s "
            "AND starts_at <= now() ORDER BY starts_at DESC LIMIT 1",
            (topic_id,),
        ).fetchone()

    def _rules_of(self, info: dict, season: dict | None) -> dict:
        """Las reglas que valen en una temporada: las que guardó al abrirse o,
        si aún no abre, las que tomará (las del tema o las de todo el sitio)."""
        if season is not None and season.get("cost_unit") is not None:
            return {"cost_unit": int(season["cost_unit"]),
                    "move_cooldown_seconds": season["move_cooldown_seconds"],
                    "max_paid_votes": season["max_paid_votes"],
                    "price_scale": season.get("price_scale")}
        cooldown, unit = info["move_cooldown_seconds"], info["cost_unit"]
        return {"cost_unit": self.rules.cost_unit if unit is None else int(unit),
                "move_cooldown_seconds": self.rules.move_cooldown_seconds if cooldown is None else cooldown,
                "max_paid_votes": self.rules.max_paid_votes,
                "price_scale": self.rules.price_scale}

    def ranking(self, topic: str, view: str = "today",
                season: int | None = None) -> list[dict] | None:
        """Las posiciones de un ranking. None si el ranking no existe.

        `view="today"`: los votos vigentes de la temporada que corre (o de la
        temporada `season`). `view="alltime"`: la suma de todas las temporadas.

        `votes` son los votos gratis, uno por fan, y de ellos sale el orden.
        `paid_votes` va aparte: no mueve a nadie (migración 0120).

        El ranking que agrupa a sus hermanos por región no tiene votos ni
        temporadas propias: sus filas son la suma, voto por voto, de las de
        sus hermanos (`_group_rows`), y `season` no aplica.
        """
        with self.pool.connection() as conn:
            info = self._topic(conn, topic)
            if info is None:
                return None
            if info["is_group"]:
                rows = self._group_rows(conn, info["id"], view)
            elif view == "alltime":
                rows = conn.execute(
                    "SELECT a.position, n.slug AS candidate, n.name, a.votes, a.paid_votes, a.fans, a.seasons, "
                    "       a.first_vote_at FROM alltime_standings a JOIN nodes n ON n.id = a.node_id "
                    "WHERE a.topic_id = %s ORDER BY a.position",
                    (info["id"],),
                ).fetchall()
            else:
                current = self._season(conn, info["id"], season)
                if current is None:
                    return []
                rows = conn.execute(
                    "SELECT st.position, n.slug AS candidate, n.name, st.votes, st.free_votes, "
                    "       st.paid_votes, st.fans, st.first_vote_at, "
                    # Si su despedida ya empezó: cuándo sale (cuenta atrás).
                    "       CASE WHEN rc.retired_at > now() THEN rc.retired_at END AS leaves_at "
                    "FROM season_standings_at(%s, LEAST(now(), COALESCE(%s, 'infinity'::timestamptz))) st "
                    "JOIN nodes n ON n.id = st.node_id "
                    "JOIN topic_candidates rc ON rc.id = st.candidate_id ORDER BY st.position",
                    (current["id"], current["ends_at"]),
                ).fetchall()
        for r in rows:
            r["first_vote"] = _unix(r.pop("first_vote_at"))
            if "leaves_at" in r:
                r["leaves_at"] = _unix(r["leaves_at"])
            for key in ("votes", "free_votes", "paid_votes"):
                if key in r:
                    r[key] = _num(r[key])
        _mark_ties(rows)
        return rows

    @staticmethod
    def _group_rows(conn: Connection, group_id: int, view: str) -> list[dict]:
        """Las filas del ranking que agrupa: la suma de sus hermanos por región.

        Suma voto por voto: un voto vale lo mismo en cualquier región. Hoy
        (`view="today"`): de cada hermano sin archivar, su temporada que corre
        (o la última que hubo). De siempre: todas las temporadas de todos sus
        hermanos, también los archivados, porque es historia.

        Un candidato sale una vez aunque compita en varias regiones, y `regions`
        dice cuántos votos trae de cada una. `fans` son wallets distintas: quien
        votó por el mismo candidato en dos regiones cuenta una vez. Con los
        mismos votos va primero quien entró antes a alguna región, después
        quien recibió antes su primer voto y al final quien se anotó primero
        (lo mismo que en cada hermano).
        """
        if view == "alltime":
            rows = conn.execute(
                "SELECT n.slug::text AS candidate, n.name, sum(a.votes) AS votes, sum(a.paid_votes) AS paid_votes, "
                "       (SELECT count(DISTINCT v.wallet_id) FROM votes v "
                "        JOIN topic_candidates rc ON rc.id = v.candidate_id "
                "        JOIN topics h ON h.id = rc.topic_id "
                "        WHERE h.main_topic_id = %(g)s AND h.region_id IS NOT NULL AND rc.node_id = n.id "
                "          AND v.accepted AND v.kind = 'free' AND v.replaced_at IS NULL) AS fans, "
                # En cuántas temporadas tuvo votos, en la región donde más.
                "       max(a.seasons) AS seasons, min(a.first_vote_at) AS first_vote_at, "
                "       json_agg(json_build_object('region', rg.slug, 'topic', r.slug, "
                "                'votes', a.votes) ORDER BY rg.slug) AS regions "
                "FROM topics r JOIN nodes rg ON rg.id = r.region_id "
                "JOIN alltime_standings a ON a.topic_id = r.id JOIN nodes n ON n.id = a.node_id "
                "WHERE r.main_topic_id = %(g)s AND r.region_id IS NOT NULL "
                "GROUP BY n.id, n.slug, n.name "
                "ORDER BY sum(a.votes) DESC, min(a.joined_at), min(a.first_vote_at) NULLS LAST, "
                "         min(a.candidate_id)",
                {"g": group_id},
            ).fetchall()
        else:
            rows = conn.execute(
                "WITH sib AS ("
                "  SELECT r.slug::text AS topic, rg.slug::text AS region, cur.id AS season_id, cur.ends_at "
                "  FROM topics r JOIN nodes rg ON rg.id = r.region_id "
                "  LEFT JOIN LATERAL (SELECT s.id, s.ends_at FROM seasons s WHERE s.topic_id = r.id "
                "       AND s.starts_at <= now() ORDER BY s.starts_at DESC LIMIT 1) cur ON true "
                "  WHERE r.main_topic_id = %(g)s AND r.region_id IS NOT NULL AND r.status <> 'archived'), "
                "part AS ("
                "  SELECT sib.region, sib.topic, st.node_id, st.votes, st.free_votes, st.paid_votes, "
                "         st.first_vote_at, rc.joined_at, rc.id AS candidate_id "
                "  FROM sib CROSS JOIN LATERAL season_standings_at("
                "       sib.season_id, LEAST(now(), COALESCE(sib.ends_at, 'infinity'::timestamptz))) st "
                "  JOIN topic_candidates rc ON rc.id = st.candidate_id), "
                "fans AS ("
                "  SELECT rc.node_id, count(DISTINCT v.wallet_id) AS fans "
                "  FROM sib JOIN votes v ON v.season_id = sib.season_id AND v.accepted "
                "       AND v.kind = 'free' AND v.replaced_at IS NULL "
                "  JOIN topic_candidates rc ON rc.id = v.candidate_id GROUP BY rc.node_id) "
                "SELECT n.slug::text AS candidate, n.name, sum(p.votes) AS votes, "
                "       sum(p.free_votes) AS free_votes, sum(p.paid_votes) AS paid_votes, "
                "       COALESCE(f.fans, 0) AS fans, min(p.first_vote_at) AS first_vote_at, "
                "       json_agg(json_build_object('region', p.region, 'topic', p.topic, "
                "                'votes', p.votes) ORDER BY p.region) AS regions "
                "FROM part p JOIN nodes n ON n.id = p.node_id LEFT JOIN fans f ON f.node_id = p.node_id "
                "GROUP BY n.id, n.slug, n.name, f.fans "
                "ORDER BY sum(p.votes) DESC, min(p.joined_at), min(p.first_vote_at) NULLS LAST, "
                "         min(p.candidate_id)",
                {"g": group_id},
            ).fetchall()
        for position, r in enumerate(rows, start=1):
            r["position"] = position
            for part in r["regions"]:
                part["votes"] = _num(Decimal(str(part["votes"])))
        return rows

    def topic_info(self, topic: str) -> dict | None:
        """La ficha de un ranking: etapa, dimensiones y regiones hermanas y temporadas."""
        with self.pool.connection() as conn:
            info = self._topic(conn, topic)
            if info is None:
                return None
            general_id = (info["main_topic_id"] if info["dimension_id"] else None) or info["id"]
            family = conn.execute(
                "SELECT r.slug AS topic, r.title, d.slug AS dimension, d.name AS dimension_name, "
                "       r.id = %s AS is_main "
                "FROM topics r LEFT JOIN nodes d ON d.id = r.dimension_id "
                "WHERE (r.id = %s OR (r.main_topic_id = %s AND r.dimension_id IS NOT NULL)) AND r.id <> %s ORDER BY r.slug",
                (general_id, general_id, general_id, info["id"]),
            ).fetchall()
            # Los hermanos por región (migración 0011): si este ranking agrupa,
            # sus hermanos; si es un hermano, el que agrupa y los demás.
            group_id = (info["main_topic_id"] if info["region_id"] else None) or info["id"]
            regional = conn.execute(
                "SELECT r.slug::text AS topic, r.title, rg.slug::text AS region, rg.name AS region_name, "
                "       r.id = %s AS is_group "
                "FROM topics r LEFT JOIN nodes rg ON rg.id = r.region_id "
                "WHERE (r.id = %s OR (r.main_topic_id = %s AND r.region_id IS NOT NULL)) AND r.id <> %s AND r.status <> 'archived' "
                "ORDER BY rg.slug NULLS FIRST, r.slug",
                (group_id, group_id, group_id, info["id"]),
            ).fetchall()
            current = self._season(conn, info["id"])
            seasons = conn.execute(
                "SELECT s.number, s.starts_at, s.ends_at, p.hash, p.total_votes, "
                "       s.cost_unit, s.move_cooldown_seconds, s.max_paid_votes, s.price_scale FROM seasons s "
                "LEFT JOIN past_results p ON p.season_id = s.id WHERE s.topic_id = %s ORDER BY s.number",
                (info["id"],),
            ).fetchall()
        rules = self._rules_of(info, current)
        return {
            "galaxy": info["galaxy"], "galaxy_name": info["galaxy_name"],
            "topic": topic, "title": info["title"],
            "description": info["description"], "status": info["status"], "category": info["category"],
            "dimension": info["dimension"], "dimension_name": info["dimension_name"],
            # El tema que encabeza la familia, si no es este.
            "main": next((f["topic"] for f in [*family, *regional] if f.get("is_main") or f.get("is_group")), None),
            "dimensions": [
                {"topic": f["topic"], "title": f["title"], "dimension": f["dimension"],
                 "dimension_name": f["dimension_name"]}
                for f in family if not f["is_main"]
            ],
            "region": info["region"], "region_name": info["region_name"],
            # Si agrupa a sus hermanos por región: no recibe votos, los suma.
            "is_group": info["is_group"],
            "regions": [
                {"topic": f["topic"], "title": f["title"], "region": f["region"],
                 "region_name": f["region_name"]}
                for f in regional if not f["is_group"]
            ],
            # Las reglas de la temporada que corre (o de la última que hubo).
            **rules,
            "seasons": [
                {"number": s["number"], "starts_at": _iso(s["starts_at"]), "ends_at": _iso(s["ends_at"]),
                 "snapshot_hash": s["hash"],
                 "total_votes": None if s["hash"] is None else _num(s["total_votes"]),
                 # Las reglas que la temporada guardó al abrirse; vacío si aún no abre.
                 "rules": None if s["cost_unit"] is None else {
                     "cost_unit": int(s["cost_unit"]), "move_cooldown_seconds": s["move_cooldown_seconds"],
                     "max_paid_votes": s["max_paid_votes"], "price_scale": s["price_scale"]}}
                for s in seasons
            ],
        }

    def votes_hidden(self, wallet: str, chain: str = "xrpl-testnet") -> bool:
        """¿El dueño de esta wallet pidió que el sitio no diga cómo vota?"""
        with self.pool.connection() as conn:
            return conn.execute(
                "SELECT EXISTS (SELECT 1 FROM forum_members WHERE chain = %s AND address = %s "
                "AND votes_hidden) AS hidden", (chain, wallet)).fetchone()["hidden"]

    def public_wallet_status(self, wallet: str, topic: str,
                             chain: str = "xrpl-testnet") -> dict:
        """Lo que cualquiera puede preguntar de una wallet en un ranking. Con el
        voto oculto no sale nada: ni cuántos votos lleva ni qué precio le toca,
        que también lo delataría (docs/VOTO_OCULTO.md). Con Clean Count, de ninguna."""
        if self.only_owner or self.votes_hidden(wallet, chain):
            return {**self._no_status(), "hidden": True}
        return {**self.wallet_status(wallet, topic, chain), "hidden": False}

    def _no_status(self) -> dict:
        return {"votes": 0, "paid_votes": 0, "max_paid_votes": self.rules.max_paid_votes,
                "next_cost_drops": 0, "next_cost_by_candidate": {}, "season": None, "free_vote": None,
                "by_candidate": []}

    def wallet_status(self, wallet: str, topic: str,
                      chain: str = "xrpl-testnet") -> dict:
        """Cómo va una wallet en la temporada que corre: cuántos votos lleva,
        cuánto cuesta el siguiente y dónde está su voto gratis.

        No mira si el voto es oculto: es para su dueño. Hacia afuera se usa
        `public_wallet_status`."""
        empty = self._no_status()
        with self.pool.connection() as conn:
            info = self._topic(conn, topic)
            if info is None:
                return empty
            season = conn.execute(
                "SELECT id, number, cost_unit, move_cooldown_seconds, max_paid_votes, price_scale "
                "FROM seasons WHERE topic_id = %s AND starts_at <= now() "
                "AND (ends_at IS NULL OR ends_at > now())",
                (info["id"],),
            ).fetchone()
            if season is None:
                return empty
            votes = conn.execute(
                "SELECT v.kind, cv.close_time AS signed_at, v.tx_hash, n.slug AS candidate FROM votes v "
                "JOIN wallets w ON w.id = v.wallet_id "
                "JOIN chain_votes cv ON cv.chain = v.chain AND cv.tx_hash = v.tx_hash "
                "JOIN topic_candidates rc ON rc.id = v.candidate_id JOIN nodes n ON n.id = rc.node_id "
                "WHERE w.chain = %s AND w.address = %s AND v.season_id = %s "
                "AND v.accepted AND v.replaced_at IS NULL ORDER BY v.cast_at, cv.close_time, v.tx_hash",
                (chain, wallet, season["id"]),
            ).fetchall()
            # Los votos pagados que ya tiene cada candidato (el freno por candidato).
            candidate_paid = conn.execute(
                "SELECT n.slug, count(v.tx_hash) FILTER (WHERE v.kind = 'paid' AND v.accepted) AS paid "
                "FROM topic_candidates rc JOIN nodes n ON n.id = rc.node_id "
                "LEFT JOIN votes v ON v.candidate_id = rc.id AND v.season_id = %s "
                "WHERE rc.topic_id = %s AND rc.joined_at <= now() "
                "AND (rc.retired_at IS NULL OR rc.retired_at > now()) GROUP BY n.slug",
                (season["id"], info["id"]),
            ).fetchall()
        free = next((v for v in votes if v["kind"] == "free"), None)
        rules = self._rules_of(info, season)
        cooldown, unit = rules["move_cooldown_seconds"], rules["cost_unit"]
        paid = sum(v["kind"] == "paid" for v in votes)
        # Dónde están los votos vigentes de esta wallet, para que la web le
        # muestre al fan "tus votos" junto a cada candidato.
        mine: dict[str, dict] = {}
        for v in votes:
            entry = mine.setdefault(v["candidate"], {"candidate": v["candidate"], "votes": 0, "free": False})
            entry["votes"] += 1
            entry["free"] = entry["free"] or v["kind"] == "free"
            # El pago de su voto más reciente ahí, para verlo en el explorador.
            entry["last_tx"] = v["tx_hash"]
        return {
            "votes": len(votes),
            "paid_votes": paid,
            "max_paid_votes": rules["max_paid_votes"],
            # Sin voto gratis todavía, el siguiente es el gratis. Los pagados se
            # numeran desde el 2, como en engine.apply_vote. `next_cost_drops`
            # es el precio por wallet sin freno; el de verdad depende del
            # candidato (freno por candidato) y va en `next_cost_by_candidate`.
            "next_cost_drops": paid_vote_cost_drops(paid + 2, 0, unit, None) if free else 0,
            "next_cost_by_candidate": {
                c["slug"]: paid_vote_cost_drops(paid + 2, c["paid"], unit, rules["price_scale"]) if free else 0
                for c in candidate_paid
            },
            "season": season["number"],
            "free_vote": free and {
                "candidate": free["candidate"],
                # La espera va de firma a firma (engine.apply_vote).
                "cast_at": _unix(free["signed_at"]),
                "can_move_at": _unix(free["signed_at"] + timedelta(seconds=cooldown)),
            },
            "by_candidate": sorted(mine.values(), key=lambda e: (-e["votes"], e["candidate"])),
            "cost_unit": unit,
            "move_cooldown_seconds": cooldown,
            "price_scale": rules["price_scale"],
        }

    def wallet_topics(self, wallet: str, chain: str = "xrpl-testnet", limit: int = MY_VOTES_MAX) -> dict:
        """Los rankings donde una wallet tiene votos vigentes en la temporada
        que corre, el de su voto más reciente primero. Cada uno trae cómo va la
        wallet ahí (igual que `wallet_status`) y la tabla del ranking, para que
        la web arme la página "Mis votos" con una sola llamada.

        `limit` corta solo ese detalle. `voted` dice siempre todos los
        rankings donde ya votó, para que la web sepa cuáles le faltan.

        Es para su dueño, con sesión (GET /jury-room/account/votes): el sitio no arma
        la lista de votos de nadie más (docs/VOTO_OCULTO.md).
        """
        with self.pool.connection() as conn:
            found = conn.execute(
                "SELECT c.slug AS galaxy, c.name AS galaxy_name, r.slug AS topic, r.title, "
                "       s.number AS season, s.ends_at AS season_ends_at, max(v.cast_at) AS last_vote "
                "FROM votes v JOIN wallets w ON w.id = v.wallet_id "
                "JOIN seasons s ON s.id = v.season_id JOIN topics r ON r.id = s.topic_id "
                "JOIN topic_galaxies c ON c.topic_id = r.id "
                "WHERE w.chain = %s AND w.address = %s AND v.accepted AND v.replaced_at IS NULL "
                "AND s.starts_at <= now() AND (s.ends_at IS NULL OR s.ends_at > now()) "
                "GROUP BY c.slug, c.name, r.slug, r.title, s.number, s.ends_at "
                "ORDER BY max(v.cast_at) DESC, c.slug, r.slug",
                (chain, wallet),
            ).fetchall()
        topics = [
            {
                "galaxy": f["galaxy"],
                "galaxy_name": f["galaxy_name"],
                "topic": f["topic"],
                "title": f["title"],
                "season": f["season"],
                "season_ends_at": _iso(f["season_ends_at"]),
                "last_vote": _unix(f["last_vote"]),
                "status": self.wallet_status(wallet, f["topic"], chain),
                "rows": self.ranking(f["topic"]) or [],
            }
            for f in found[:max(1, min(limit, MY_VOTES_MAX))]
        ]
        return {"wallet": wallet, "chain": chain, "topics": topics,
                "voted": [{"galaxy": f["galaxy"], "topic": f["topic"]} for f in found],
                "left_out_boosts": self.left_out_boosts(wallet, chain)}

    def left_out_boosts(self, wallet: str, chain: str = "xrpl-testnet") -> list[dict]:
        """Los votos pagados de una wallet que no cuentan esta temporada por la edad de su
        cuenta, con el motivo exacto. Solo para su dueño, con sesión: habla de su edad."""
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT cv.tx_hash, cv.close_time, cv.amount, v.reason, c.slug AS galaxy, r.slug AS topic, r.title, "
                "       n.slug AS candidate, n.name AS candidate_name "
                "FROM votes v JOIN wallets w ON w.id = v.wallet_id "
                "JOIN chain_votes cv ON cv.chain = v.chain AND cv.tx_hash = v.tx_hash "
                "JOIN seasons s ON s.id = v.season_id JOIN topics r ON r.id = v.topic_id "
                "JOIN topic_galaxies c ON c.topic_id = r.id "
                "JOIN topic_candidates rc ON rc.id = v.candidate_id JOIN nodes n ON n.id = rc.node_id "
                "WHERE w.chain = %s AND w.address = %s AND v.reason IN ('boost_age', 'boost_no_age') "
                "AND (s.ends_at IS NULL OR s.ends_at > now()) "
                "ORDER BY cv.close_time DESC, cv.tx_hash LIMIT %s",
                (chain, wallet, MY_VOTES_MAX),
            ).fetchall()
        return [{"tx_hash": x["tx_hash"], "cast_at": _unix(x["close_time"]), "paid_drops": _num(x["amount"]),
                 "reason": x["reason"], "galaxy": x["galaxy"], "topic": x["topic"], "title": x["title"],
                 "candidate": x["candidate"], "name": x["candidate_name"]} for x in rows]

    def vote_verdict(self, tx_hash: str, chain: str = "xrpl-testnet") -> dict | None:
        """Qué decidió el lector sobre un pago: si contó, de qué tipo fue o por
        qué no contó, y cómo quedó su candidato. None: el lector aún no lo ve.

        La web lo consulta después de firmar, para celebrar la confirmación o
        explicarle al fan por qué su voto no contó.
        """
        with self.pool.connection() as conn:
            row = conn.execute(
                "SELECT v.accepted, v.reason, v.kind, v.vote_number, v.cost, cv.close_time AS cast_at, "
                "       CASE WHEN v.accepted THEN v.cast_at END AS counts_from, "
                "       v.reason = 'no_account' AND (s.ends_at IS NULL OR s.ends_at > now()) AS waiting, "
                "       v.moved_from_tx IS NOT NULL AS moved, cv.amount, tc.slug AS galaxy, cv.topic AS topic, "
                f"       cv.candidate, {VISIBLE_WALLET} AS wallet, s.number AS season, "
                "       st.position, st.votes AS candidate_votes, pn.slug AS moved_from, "
                # El lugar que se muestra: con los mismos votos, el mismo (1, 1, 3).
                "       (SELECT count(*) + 1 FROM standings o WHERE o.season_id = st.season_id "
                "          AND o.votes > st.votes) AS rank, "
                # Los votos pagados de su candidato, que no mueven su lugar.
                "       (SELECT count(*) FROM votes b WHERE b.season_id = v.season_id AND b.candidate_id = v.candidate_id "
                "          AND b.accepted AND b.kind = 'paid') AS candidate_boosts "
                "FROM chain_votes cv "
                "JOIN votes v ON v.chain = cv.chain AND v.tx_hash = cv.tx_hash "
                "JOIN wallets w ON w.id = cv.wallet_id "
                # La nota no dice la galaxia: es la del tema, si existe.
                "LEFT JOIN topics tr ON tr.id = v.topic_id LEFT JOIN topic_galaxies tc ON tc.topic_id = tr.id "
                "LEFT JOIN seasons s ON s.id = v.season_id "
                "LEFT JOIN standings st ON st.season_id = v.season_id AND st.candidate_id = v.candidate_id "
                "LEFT JOIN votes pv ON pv.chain = v.chain AND pv.tx_hash = v.moved_from_tx "
                "LEFT JOIN topic_candidates prc ON prc.id = pv.candidate_id "
                "LEFT JOIN nodes pn ON pn.id = prc.node_id "
                "WHERE cv.chain = %s AND upper(cv.tx_hash) = upper(%s)",
                (chain, tx_hash),
            ).fetchone()
        if row is None:
            return None
        return {
            "chain": chain,
            "tx_hash": tx_hash,
            "accepted": row["accepted"],
            # El motivo exacto de un voto pagado que no cuenta por la edad es solo de su dueño
            # (`left_out_boosts`), y que espere tampoco se dice: serviría para distinguirlos.
            "reason": engine.public_reason(row["reason"]),
            "kind": row["kind"],
            "moved": row["moved"],
            "moved_from": row["moved_from"],
            "vote_number": row["vote_number"],
            "cost_drops": None if row["cost"] is None else _num(row["cost"]),
            "paid_drops": _num(row["amount"]),
            "cast_at": _unix(row["cast_at"]),
            # Desde cuándo cuenta: la hora del pago o, si su wallet abrió la cuenta después,
            # esa. Rehacer el conteo desde fuera pide los pagos de la cadena y estas respuestas del
            # sitio, y solo se puede con Clean Count apagado (docs/DATOS_EN_RED.md, 4.1).
            "counts_from": _unix(row["counts_from"]),
            # No cuenta porque su wallet no tiene cuenta, y todavía puede contar si la abre.
            "waiting": bool(row["waiting"]),
            "galaxy": row["galaxy"],
            "topic": row["topic"],
            "candidate": row["candidate"],
            "wallet": row["wallet"],
            "season": row["season"],
            # Cómo va su candidato ahora mismo en esa temporada (solo si contó).
            "position": row["position"] if row["accepted"] else None,
            "rank": row["rank"] if row["accepted"] and row["position"] is not None else None,
            "candidate_votes": _num(row["candidate_votes"]) if row["accepted"] and row["candidate_votes"] is not None else None,
            "candidate_boosts": row["candidate_boosts"] if row["accepted"] else None,
        }

    def own_verdict(self, wallet: str, tx_hash: str, chain: str = "xrpl-testnet") -> dict | None:
        """El veredicto de un pago, para su dueño. None: el lector aún no lo ve. Vacío: es de otra wallet."""
        with self.pool.connection() as conn:
            row = conn.execute(
                "SELECT w.address FROM chain_votes cv JOIN wallets w ON w.id = cv.wallet_id "
                "WHERE cv.chain = %s AND upper(cv.tx_hash) = upper(%s)", (chain, tx_hash)).fetchone()
        if row is None:
            return None
        return self.vote_verdict(tx_hash, chain) if row["address"] == wallet else {}

    def wallet_votes(self, wallet: str, topic: str,
                     chain: str = "xrpl-testnet") -> int:
        return self.wallet_status(wallet, topic, chain)["votes"]

    def timeline(self, limit: int = 200) -> list[dict]:
        """Los votos que contaron, del más reciente al más antiguo.

        `in_force` es falso en un voto gratis que después se movió a otro
        candidato; `moved` es verdadero en el voto que llegó por un cambio.
        `wallet` va vacía si su dueño oculta sus votos. Con Clean Count va
        siempre vacía y solo se dice el día: con la hora exacta, el ledger diría
        qué pago contó y cuál no.
        """
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT v.cast_at, v.chain, c.slug AS galaxy, r.slug AS topic, n.slug AS candidate, "
                f"       {VISIBLE_WALLET} AS wallet, v.kind, v.moved_from_tx IS NOT NULL AS moved, "
                "       v.replaced_at IS NULL AS in_force "
                "FROM votes v JOIN wallets w ON w.id = v.wallet_id "
                "JOIN topics r ON r.id = v.topic_id JOIN topic_galaxies c ON c.topic_id = r.id "
                "JOIN topic_candidates rc ON rc.id = v.candidate_id JOIN nodes n ON n.id = rc.node_id "
                "WHERE v.accepted ORDER BY v.cast_at DESC, v.tx_hash LIMIT %s",
                (limit,),
            ).fetchall()
        for r in rows:
            r["close_time"] = _unix(r.pop("cast_at"))
            if self.only_owner:
                r["close_time"], r["wallet"] = _day(r["close_time"]), None
        if self.only_owner:  # el orden dentro del día también lo diría
            rows.sort(key=lambda r: (-r["close_time"], r["topic"], r["candidate"], r["kind"], r["moved"], r["in_force"]))
        return rows

    def history(self, topic: str, season: int | None = None) -> dict | None:
        """La historia de posiciones de una temporada: una fila cada vez que
        un miembro cambió de posición o de votos. `tx_hash` es el pago que lo
        movió; va vacío si su dueño oculta sus votos, porque lleva a su wallet.
        Con Clean Count va siempre vacío y queda una fila por día: cómo terminó
        cada uno. La hora de cada cambio diría qué pago contó."""
        with self.pool.connection() as conn:
            info = self._topic(conn, topic)
            if info is None:
                return None
            current = self._season(conn, info["id"], season)
            if current is None:
                return {"season": None, "changes": []}
            rows = conn.execute(
                "SELECT h.at, n.slug AS candidate, h.position, h.votes, h.chain, "
                "       CASE WHEN EXISTS (SELECT 1 FROM chain_votes cv JOIN wallets w ON w.id = cv.wallet_id "
                f"                        WHERE cv.chain = h.chain AND cv.tx_hash = h.tx_hash AND {HIDDEN}) "
                "            THEN NULL ELSE h.tx_hash END AS tx_hash "
                "FROM position_history h JOIN topic_candidates rc ON rc.id = h.candidate_id "
                "JOIN nodes n ON n.id = rc.node_id WHERE h.season_id = %s ORDER BY h.at, h.id",
                (current["id"],),
            ).fetchall()
        for r in rows:
            r["at"], r["votes"] = _unix(r["at"]), _num(r["votes"])
        if self.only_owner:
            opened, days = _unix(current["starts_at"]), {}
            for r in rows:
                at = max(_day(r["at"]), opened)
                days[r["candidate"], at] = {**r, "at": at, "tx_hash": None}
            rows = sorted(days.values(), key=lambda r: (r["at"], r["position"], r["candidate"]))
        return {
            "season": current["number"], "starts_at": _iso(current["starts_at"]),
            "ends_at": _iso(current["ends_at"]), "changes": rows,
        }

    def network(self) -> dict:
        """La red completa: nodos, rankings y las relaciones vigentes.

        Sin la comunidad propia del sitio, que solo guarda el Gran Ranking y no
        es una galaxia, y sin los grupos de uso interno (`node_kinds.internal`).
        """
        hidden = ("SELECT n.id FROM nodes n JOIN node_kinds k ON k.slug = n.kind "
                  "WHERE k.internal OR n.slug = %(gc)s OR n.retired_at IS NOT NULL")
        params = {"gc": paradigma.SITE_GALAXY}
        with self.pool.connection() as conn:
            nodes = conn.execute(
                "SELECT 'node:' || id AS id, kind::text AS kind, slug::text AS slug, name FROM nodes "
                f"WHERE id NOT IN ({hidden}) ORDER BY id", params
            ).fetchall()
            topics = conn.execute(
                "SELECT 'topic:' || r.id AS id, c.slug::text AS galaxy, r.slug::text AS slug, "
                "r.title, r.status FROM topics r JOIN topic_galaxies c ON c.topic_id = r.id "
                "WHERE r.status <> 'archived' ORDER BY r.id"
            ).fetchall()
            edges = conn.execute(
                f"WITH hidden AS (SELECT 'node:' || h.id AS id FROM ({hidden}) h) "
                "SELECT type, source, target FROM network_edges "
                "WHERE source NOT IN (SELECT id FROM hidden) AND target NOT IN (SELECT id FROM hidden) "
                "ORDER BY type, source, target", params
            ).fetchall()
        return {"nodes": nodes, "topics": topics, "edges": edges}

    def everyone(self) -> dict:
        """Todos los candidatos con los votos que tienen hoy en su ranking.

        Es para la cinta de todos (docs/CINTA_DE_TODOS.md), que solo se mira:
        la web los ordena por la parte de los votos de su ranking. Aquí no se
        cuenta nada distinto, son los mismos votos de `ranking()`.

        Una vez por ranking: sin las dimensiones (repetirían a los mismos), sin
        los hermanos por región (van sumados en el que los agrupa) y sin el
        Gran Ranking, que ordena categorías.
        """
        gc = paradigma.SITE_GALAXY
        with self.pool.connection() as conn:
            topics = conn.execute(
                "SELECT r.id, c.slug::text AS galaxy, c.name AS galaxy_name, r.slug::text AS topic, "
                "       r.title, cur.id AS season_id, "
                "       EXISTS (SELECT 1 FROM topics h WHERE h.main_topic_id = r.id AND h.region_id IS NOT NULL) AS is_group "
                "FROM topics r JOIN topic_galaxies c ON c.topic_id = r.id "
                "LEFT JOIN LATERAL (SELECT s.id FROM seasons s WHERE s.topic_id = r.id "
                "     AND s.starts_at <= now() ORDER BY s.starts_at DESC LIMIT 1) cur ON true "
                "WHERE r.status <> 'archived' AND r.main_topic_id IS NULL "
                "  AND c.slug <> %s ORDER BY c.slug, r.slug",
                (gc,),
            ).fetchall()
            rows = conn.execute(
                "SELECT s.id AS season_id, n.slug::text AS candidate, n.name, st.votes "
                "FROM seasons s CROSS JOIN LATERAL "
                "     season_standings_at(s.id, LEAST(now(), COALESCE(s.ends_at, 'infinity'::timestamptz))) st "
                "JOIN nodes n ON n.id = st.node_id WHERE s.id = ANY(%s) ORDER BY s.id, st.position",
                ([r["season_id"] for r in topics if r["season_id"] is not None and not r["is_group"]],),
            ).fetchall()
            by_season: dict[int, list[dict]] = {}
            for r in rows:
                by_season.setdefault(r["season_id"], []).append(r)
            out = []
            for r in topics:
                own = self._group_rows(conn, r["id"], "today") if r["is_group"] else by_season.get(r["season_id"], [])
                out.append({
                    "galaxy": r["galaxy"], "galaxy_name": r["galaxy_name"], "topic": r["topic"],
                    "title": r["title"],
                    "candidates": [{"candidate": c["candidate"], "name": c["name"], "votes": _num(c["votes"])} for c in own],
                })
        return {"topics": [r for r in out if r["candidates"]]}

    # ---- Explorador: buscador, tendencias y radar ----

    def search(self, query: str, limit: int = 20, ids: Iterable[str] = ()) -> dict:
        """Busca rankings, candidatos y el resto de la red por nombre o slug.

        No distingue mayúsculas, acentos ni guiones. Lo que empieza con el
        texto buscado sale primero.

        `ids` ("node:12", "ranking:3") son cosas que la web ya encontró por su
        cuenta, en otro idioma o con un error de dedo (docs/BUSQUEDA.md): se
        suma su ficha, con su lugar y sus votos. Van antes que lo demás.
        """
        wanted: dict[str, list[int]] = {"node": [], "topic": []}
        for item in ids:
            kind, _, number = item.partition(":")
            if kind in wanted and number.isascii() and number.isdigit() and len(number) <= 18:
                wanted[kind].append(int(number))
        text = fold(query)
        empty = {"query": query, "topics": [], "candidates": [], "nodes": []}
        if not text:
            return empty
        pattern, prefix = _like(text), _like(text)[1:]
        with self.pool.connection() as conn:
            topics = conn.execute(
                "SELECT c.slug::text AS galaxy, c.name AS galaxy_name, r.slug::text AS topic, "
                "       r.title, r.status, d.slug::text AS dimension, d.name AS dimension_name, "
                "       rg.slug::text AS region, rg.name AS region_name, m.slug::text AS main, "
                "       EXISTS (SELECT 1 FROM topics h WHERE h.main_topic_id = r.id AND h.region_id IS NOT NULL) AS is_group "
                "FROM topics r JOIN topic_galaxies c ON c.topic_id = r.id "
                "LEFT JOIN nodes d ON d.id = r.dimension_id "
                "LEFT JOIN nodes rg ON rg.id = r.region_id "
                "LEFT JOIN topics m ON m.id = r.main_topic_id "
                "WHERE r.status <> 'archived' AND (r.id = ANY(%(ids)s::bigint[]) OR "
                "   vr_fold(r.title) LIKE %(p)s OR vr_fold(r.slug) LIKE %(p)s "
                "   OR vr_fold(c.name) LIKE %(p)s OR vr_fold(c.slug) LIKE %(p)s "
                "   OR vr_fold(d.name) LIKE %(p)s OR vr_fold(r.description) LIKE %(p)s "
                "   OR vr_fold(rg.name) LIKE %(p)s) "
                "ORDER BY r.id = ANY(%(ids)s::bigint[]) DESC, (vr_fold(r.title) LIKE %(x)s OR vr_fold(r.slug) LIKE %(x)s) DESC, "
                "         (r.main_topic_id IS NOT NULL AND r.dimension_id IS NOT NULL), c.slug, r.slug LIMIT %(n)s",
                {"p": pattern, "x": prefix, "n": max(limit, len(wanted["topic"])), "ids": wanted["topic"]},
            ).fetchall()
            nodes = conn.execute(
                "SELECT n.id, n.kind::text AS kind, k.name AS kind_name, n.slug::text AS slug, n.name "
                "FROM nodes n JOIN node_kinds k ON k.slug = n.kind "
                "WHERE n.retired_at IS NULL AND NOT k.internal AND n.slug <> %(gc)s AND (n.id = ANY(%(ids)s::bigint[]) OR vr_fold(n.name) LIKE %(p)s OR vr_fold(n.slug) LIKE %(p)s) "
                "ORDER BY n.id = ANY(%(ids)s::bigint[]) DESC, (vr_fold(n.name) LIKE %(x)s OR vr_fold(n.slug) LIKE %(x)s) DESC, "
                "         n.kind = 'candidate' DESC, n.name LIMIT %(n)s",
                {"p": pattern, "x": prefix, "n": max(limit, len(wanted["node"])), "ids": wanted["node"],
                 "gc": paradigma.SITE_GALAXY},
            ).fetchall()
            ids = [n["id"] for n in nodes]
            # Dónde compite cada nodo encontrado y en qué lugar va hoy.
            places = conn.execute(
                "SELECT rc.node_id, c.slug::text AS galaxy, r.slug::text AS topic, r.title, "
                "       st.position, st.rank, st.votes "
                "FROM topic_candidates rc JOIN topics r ON r.id = rc.topic_id "
                "JOIN topic_galaxies c ON c.topic_id = r.id "
                "LEFT JOIN seasons s ON s.topic_id = r.id AND s.starts_at <= now() "
                "     AND (s.ends_at IS NULL OR s.ends_at > now()) "
                # rank(): el lugar que se muestra, con los mismos votos el mismo (1, 1, 3).
                "LEFT JOIN LATERAL (SELECT x.*, rank() OVER (ORDER BY x.votes DESC) AS rank "
                "     FROM season_standings_at(s.id, now()) x) st "
                "     ON st.candidate_id = rc.id "
                "WHERE rc.node_id = ANY(%s) AND rc.retired_at IS NULL AND rc.joined_at <= now() "
                "  AND r.status <> 'archived' "
                "ORDER BY (r.main_topic_id IS NOT NULL AND r.dimension_id IS NOT NULL), c.slug, r.slug",
                (ids,),
            ).fetchall() if ids else []
            # Cuántos rankings tiene cada nodo que no es candidato: los que
            # cuelgan de él y, si no es una comunidad (que ya tiene los suyos),
            # aquellos donde compite lo que hay dentro. "Flores" no tiene
            # rankings propios, pero sus flores sí compiten (defecto M2).
            anchored = conn.execute(
                "WITH RECURSIVE inside(root, node) AS ("
                "  SELECT n.id, n.id FROM nodes n "
                "  WHERE n.id = ANY(%(ids)s) AND n.kind NOT IN ('galaxy', 'candidate') "
                "  UNION "
                "  SELECT i.root, e.from_node FROM inside i JOIN edges e ON e.to_node = i.node "
                "  WHERE e.valid_to IS NULL AND e.type = 'belongs-to'), "
                "found AS ("
                "  SELECT n.id AS node, r.id AS topic FROM nodes n "
                "  JOIN topics r ON (r.category_id = n.id OR r.dimension_id = n.id) "
                "  WHERE n.id = ANY(%(ids)s) AND r.status <> 'archived' "
                "  UNION "
                # La vista de galaxias se lee una vez: dentro del JOIN se calculaba completa por cada par de
                # nodo y tema, y una búsqueda corta ocupaba la base casi un segundo.
                "  SELECT g.id, r.id FROM topic_galaxies g JOIN topics r ON r.id = g.topic_id "
                "  WHERE g.id = ANY(%(ids)s) AND r.status <> 'archived' "
                "  UNION "
                "  SELECT i.root, r.id FROM inside i "
                "  JOIN nodes c ON c.id = i.node AND c.kind = 'candidate' AND c.retired_at IS NULL "
                "  JOIN topic_candidates rc ON rc.node_id = c.id AND rc.retired_at IS NULL AND rc.joined_at <= now() "
                "  JOIN topics r ON r.id = rc.topic_id AND r.status <> 'archived') "
                "SELECT node AS id, count(*) AS topics FROM found GROUP BY node",
                {"ids": ids},
            ).fetchall() if ids else []
        counts = {a["id"]: a["topics"] for a in anchored}
        by_node: dict[int, list[dict]] = {}
        for p in places:
            node_id = p.pop("node_id")
            p["votes"] = None if p["votes"] is None else _num(p["votes"])
            by_node.setdefault(node_id, []).append(p)
        candidates, others = [], []
        for n in nodes:
            node_id = n.pop("id")
            if n["kind"] == "candidate" or node_id in by_node:
                candidates.append({**n, "topics": by_node.get(node_id, [])})
            else:
                others.append({**n, "topics": counts.get(node_id, 0)})
        return {"query": query, "topics": topics, "candidates": candidates, "nodes": others}

    def trends(self, days: int = 7, limit: int = 6) -> dict:
        """Lo que está en tendencia, con su podio de hoy y el miembro que más
        lugares subió en los últimos `days` días. Los votos pagados no calientan
        nada: ningún orden del sitio se compra.

        El orden sigue el puntaje de tendencia (paradigma.py, docs/PORTADA.md):
        votos y fans recientes que pierden la mitad cada pocas horas, más un
        extra si cambió el líder y un empujón a los temas nuevos. El Gran
        Ranking no entra: se muestra aparte.
        """
        since = datetime.now(timezone.utc) - timedelta(days=days)
        params = {
            "since": since, "limit": limit,
            "half": paradigma.TREND_HALF_LIFE_HOURS * 3600.0,
            "fan_weight": paradigma.TREND_FAN_WEIGHT,
            "bonus": paradigma.TREND_LEADER_BONUS,
            "boost": paradigma.TREND_NEW_BOOST,
            "new_days": float(paradigma.TREND_NEW_DAYS),
            "gc": paradigma.SITE_GALAXY, "gr": paradigma.GRAND_RANKING,
        }
        with self.pool.connection() as conn:
            rows = conn.execute(
                "WITH cur AS ("
                "  SELECT s.id, s.topic_id, s.number, s.ends_at FROM seasons s "
                "  WHERE s.starts_at <= now() AND (s.ends_at IS NULL OR s.ends_at > now())), "
                "recent AS ("
                "  SELECT v.topic_id, sum(v.weight) AS votes, count(DISTINCT v.wallet_id) AS fans, "
                "         max(v.cast_at) AS last_vote_at, "
                "         sum(v.weight * power(0.5, GREATEST(0, extract(epoch FROM now() - v.cast_at)) "
                "             / %(half)s)) AS vote_heat "
                "  FROM votes v WHERE v.accepted AND v.kind = 'free' AND v.cast_at >= %(since)s GROUP BY v.topic_id), "
                "fan_heat AS ("
                "  SELECT topic_id, sum(power(0.5, GREATEST(0, extract(epoch FROM now() - last_at)) "
                "             / %(half)s)) AS heat "
                "  FROM (SELECT v.topic_id, v.wallet_id, max(v.cast_at) AS last_at FROM votes v "
                "        WHERE v.accepted AND v.kind = 'free' AND v.cast_at >= %(since)s GROUP BY v.topic_id, v.wallet_id) w "
                "  GROUP BY topic_id), "
                "base AS ("
                "  SELECT c.slug::text AS galaxy, c.name AS galaxy_name, r.slug::text AS topic, "
                "         r.title, d.slug::text AS dimension, d.name AS dimension_name, "
                "         cur.id AS season_id, cur.number AS season, cur.ends_at AS season_ends_at, "
                "         COALESCE(recent.votes, 0) AS recent_votes, COALESCE(recent.fans, 0) AS recent_fans, "
                "         recent.last_vote_at, (r.main_topic_id IS NOT NULL AND r.dimension_id IS NOT NULL) AS is_dimension, "
                "         (SELECT COALESCE(sum(v.weight), 0) FROM votes v WHERE v.season_id = cur.id "
                "            AND v.accepted AND v.kind = 'free' AND v.replaced_at IS NULL) AS votes, "
                "         COALESCE(recent.vote_heat, 0) + %(fan_weight)s * COALESCE(fan_heat.heat, 0) AS heat, "
                "         (leader_now.candidate_id IS NOT NULL AND leader_then.candidate_id IS NOT NULL "
                "          AND leader_now.candidate_id <> leader_then.candidate_id) AS leader_changed, "
                "         GREATEST(0, 1 - extract(epoch FROM now() - r.created_at) / 86400.0 / %(new_days)s) "
                "           AS newness "
                "  FROM topics r JOIN topic_galaxies c ON c.topic_id = r.id "
                "  LEFT JOIN nodes d ON d.id = r.dimension_id "
                "  LEFT JOIN cur ON cur.topic_id = r.id LEFT JOIN recent ON recent.topic_id = r.id "
                "  LEFT JOIN fan_heat ON fan_heat.topic_id = r.id "
                # El líder de hoy, y el de hace 24 horas según la historia de
                # posiciones (quien tomó el primer lugar más recientemente).
                "  LEFT JOIN LATERAL (SELECT st.candidate_id FROM season_standings_at(cur.id, now()) st "
                "       WHERE st.position = 1 AND st.votes > 0 LIMIT 1) leader_now ON true "
                "  LEFT JOIN LATERAL (SELECT h.candidate_id FROM position_history h "
                "       WHERE h.season_id = cur.id AND h.position = 1 AND h.votes > 0 "
                "         AND h.at <= now() - interval '24 hours' "
                "       ORDER BY h.at DESC, h.id DESC LIMIT 1) leader_then ON true "
                # El que agrupa regiones no entra: los votos se mueven en sus hermanos.
                "  WHERE r.status <> 'archived' AND NOT (c.slug = %(gc)s AND r.slug = %(gr)s) "
                "    AND NOT EXISTS (SELECT 1 FROM topics h WHERE h.main_topic_id = r.id AND h.region_id IS NOT NULL)) "
                "SELECT galaxy, galaxy_name, topic, title, dimension, dimension_name, season_id, "
                "       season, season_ends_at, recent_votes, recent_fans, last_vote_at, votes, "
                "       leader_changed, newness > 0 AS is_new, "
                "       heat * (1 + CASE WHEN leader_changed THEN %(bonus)s ELSE 0 END) "
                "         + %(boost)s * newness AS score "
                "FROM base "
                "ORDER BY score DESC, recent_votes DESC, votes DESC, last_vote_at DESC NULLS LAST, "
                "         is_dimension, galaxy, topic "
                "LIMIT %(limit)s",
                params,
            ).fetchall()
            for row in rows:
                season_id = row.pop("season_id")
                standing = conn.execute(
                    "SELECT n.slug::text AS candidate, n.name, st.position, st.votes, "
                    "       (SELECT h.position FROM position_history h WHERE h.season_id = %(s)s "
                    "          AND h.candidate_id = st.candidate_id AND h.at <= %(since)s "
                    "        ORDER BY h.at DESC, h.id DESC LIMIT 1) AS then_position, "
                    "       (SELECT h.position FROM position_history h WHERE h.season_id = %(s)s "
                    "          AND h.candidate_id = st.candidate_id "
                    "        ORDER BY h.at, h.id LIMIT 1) AS first_position "
                    "FROM season_standings_at(%(s)s, now()) st JOIN nodes n ON n.id = st.node_id "
                    "ORDER BY st.position",
                    {"s": season_id, "since": since},
                ).fetchall() if season_id else []
                row["podium"] = [
                    {"candidate": s["candidate"], "name": s["name"], "position": s["position"],
                     "votes": _num(s["votes"])}
                    for s in standing[:3]
                ]
                mover = None
                for s in standing:
                    before = s["then_position"] or s["first_position"]
                    if before and before - s["position"] > (mover["gain"] if mover else 0):
                        mover = {"candidate": s["candidate"], "name": s["name"], "from": before,
                                 "to": s["position"], "gain": before - s["position"]}
                row["mover"] = mover
                row["recent_votes"], row["votes"] = _num(row["recent_votes"]), _num(row["votes"])
                row["last_vote"] = _unix(row.pop("last_vote_at"))
                if self.only_owner:
                    row["last_vote"] = _unix(self._last_payment(conn, row["topic"]))
                row["season_ends_at"] = _iso(row["season_ends_at"])
                row["score"] = round(float(row["score"]), 3)
        return {"days": days, "since": _iso(since), "topics": rows}

    @staticmethod
    def _last_payment(conn: Connection, topic: str | None = None) -> datetime | None:
        """Cuándo llegó el último pago de voto, haya contado o no: eso ya lo dice el ledger."""
        return conn.execute("SELECT max(close_time) AS at FROM chain_votes WHERE %(t)s::text IS NULL OR topic = %(t)s",
                            {"t": topic}).fetchone()["at"]

    def home(self) -> dict:
        """La portada: el Gran Ranking de categorías, cada una con su tema
        más votado y quién va primero en él, y el pulso para la fiesta.

        `topic` es None si el catálogo todavía no tiene Gran Ranking.
        """
        gc, gr = paradigma.SITE_GALAXY, paradigma.GRAND_RANKING
        info = self.topic_info(gr)
        if info is None:
            return {"galaxy": gc, "topic": None, "rows": []}
        rows = self.ranking(gr) or []
        with self.pool.connection() as conn:
            rid = self._topic(conn, gr)["id"]
            season = self._season(conn, rid)
            pulse = conn.execute(
                "SELECT max(v.cast_at) AS last_vote_at, "
                "       COALESCE(sum(v.weight) FILTER (WHERE v.kind = 'free' AND v.cast_at >= now() - interval '10 minutes'), 0) "
                "         AS votes_10m "
                "FROM votes v WHERE v.accepted AND v.topic_id = %s",
                (rid,),
            ).fetchone()
            site = conn.execute(
                "SELECT max(v.cast_at) AS at FROM votes v WHERE v.accepted"
            ).fetchone()
            if self.only_owner:
                pulse["last_vote_at"], site["at"] = self._last_payment(conn, gr), self._last_payment(conn)
            categories = {}
            if rows:
                found = conn.execute(
                    "SELECT DISTINCT ON (a.slug) a.slug::text AS category, c.slug::text AS galaxy, "
                    "       r.slug::text AS topic, r.title, cur.id AS season_id, "
                    "       (SELECT count(*) FROM topics x WHERE x.category_id = r.category_id "
                    "          AND x.status <> 'archived') AS topics, "
                    "       (SELECT COALESCE(sum(v.weight), 0) FROM votes v WHERE v.season_id = cur.id "
                    "          AND v.accepted AND v.kind = 'free' AND v.replaced_at IS NULL) AS votes "
                    "FROM topics r JOIN nodes a ON a.id = r.category_id "
                    "JOIN topic_galaxies c ON c.topic_id = r.id "
                    "LEFT JOIN seasons cur ON cur.topic_id = r.id AND cur.starts_at <= now() "
                    "     AND (cur.ends_at IS NULL OR cur.ends_at > now()) "
                    # Un tema que se despide solo tiene rankings archivados: se muestra el último.
                    "WHERE a.slug = ANY(%s) AND (r.main_topic_id IS NULL OR r.region_id IS NOT NULL) "
                    "ORDER BY a.slug, r.status = 'archived', votes DESC, r.created_at, r.slug",
                    ([row["candidate"] for row in rows],),
                ).fetchall()
                for t in found:
                    leader = conn.execute(
                        "SELECT n.slug::text AS candidate, n.name, st.votes "
                        "FROM season_standings_at(%s, now()) st JOIN nodes n ON n.id = st.node_id "
                        "WHERE st.position = 1 AND st.votes > 0 LIMIT 1",
                        (t["season_id"],),
                    ).fetchone() if t["season_id"] else None
                    categories[t["category"]] = {
                        "galaxy": t["galaxy"], "topic": t["topic"], "title": t["title"],
                        "votes": _num(t["votes"]), "topics": t["topics"],
                        "leader": None if leader is None else {
                            "candidate": leader["candidate"], "name": leader["name"],
                            "votes": _num(leader["votes"])},
                    }
            # Los temas que salieron hace poco, para la fiesta de despedida.
            departed = conn.execute(
                "SELECT n.slug::text AS candidate, n.name, rc.retired_at, st.position, st.votes "
                "FROM topic_candidates rc JOIN nodes n ON n.id = rc.node_id "
                # Cómo iba justo antes de salir.
                "LEFT JOIN LATERAL (SELECT x.position, x.votes "
                "     FROM season_standings_at(%s, rc.retired_at - interval '1 microsecond') x "
                "     WHERE x.candidate_id = rc.id) st ON true "
                "WHERE rc.topic_id = %s AND rc.retired_at <= now() "
                "  AND rc.retired_at > now() - make_interval(hours => %s) "
                "ORDER BY rc.retired_at DESC, n.slug",
                (season["id"] if season else None, rid, int(paradigma.FAREWELL_RECENT_HOURS)),
            ).fetchall()
        for row in rows:
            row["category"] = categories.get(row["candidate"])
        return {
            "galaxy": gc, "topic": gr, "title": info["title"], "description": info["description"],
            "season": season["number"] if season else None,
            "season_starts_at": _iso(season["starts_at"]) if season else None,
            "season_ends_at": _iso(season["ends_at"]) if season else None,
            "rows": rows,
            "total_votes": _num(sum(Decimal(str(r["votes"])) for r in rows)),
            "last_vote": _unix(pulse["last_vote_at"]),
            "votes_last_10m": _num(pulse["votes_10m"]),
            "site_last_vote": _unix(site["at"]),
            "farewell_hours": paradigma.FAREWELL_HOURS,
            "departed": [{
                "candidate": d["candidate"], "name": d["name"], "left_at": _unix(d["retired_at"]),
                "last_position": d["position"], "votes": _num(d["votes"]),
            } for d in departed],
        }

    def radar(self, topic: str, view: str = "today", kept: Callable = lambda read, *args: read(*args)) -> dict | None:
        """Cada candidato visto en el tema principal y en sus dimensiones.

        Un eje por tema de la familia (el principal primero). El valor es
        qué parte de los votos de ese tema tiene el candidato (0 a 100).

        Sale entero de otras dos lecturas: con `kept` las toma de la memoria (public_memory.py).
        """
        info = kept(self.topic_info, topic)
        if info is None:
            return None
        head = kept(self.topic_info, info["main"]) if info["dimension"] and info["main"] else info
        family = [head, *head["dimensions"]]
        axes, tables = [], []
        for member in family:
            rows = kept(self.ranking, member["topic"], view, None) or []
            total = sum(r["votes"] for r in rows)
            axes.append({"topic": member["topic"], "title": member["title"],
                         "dimension": member["dimension"],
                         "label": member["dimension_name"] or "Main", "total": total})
            tables.append({r["candidate"]: r for r in rows})
        own = kept(self.ranking, topic, view, None) or []
        candidates = []
        for row in own:
            cells = [t.get(row["candidate"]) for t in tables]
            candidates.append({
                "candidate": row["candidate"], "name": row["name"],
                "values": [0 if c is None or not axis["total"] else round(100 * c["votes"] / axis["total"], 1)
                           for c, axis in zip(cells, axes)],
                "positions": [None if c is None else c["position"] for c in cells],
            })
        return {"view": view, "axes": axes, "candidates": candidates}
