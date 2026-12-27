"""Clean Count: los casos de quien finge ser muchos, del aviso a la página pública.

Decidido por el fundador el 27 de diciembre de 2026 (docs/CLEAN_COUNT.md):

1. **Una sola invitación, privada.** Vale hasta el cierre de la temporada; la
   siguiente empieza limpia. Mientras tanto los votos siguen contando.
2. **Si el grupo se detiene**, el admin deja un voto por tema para todos juntos
   (engine.py, regla 11). No se publica nada.
3. **Si reincide**, el admin lo expulsa (sanciones.py) y publica el caso. Son dos
   actos suyos, a mano: nada se publica solo.
4. **Si fue un error**, los votos vuelven y, si el caso ya era público, la
   corrección queda a la vista.

La página del caso (Unmasked) enseña las wallets expulsadas, nunca una solo
advertida. Las de cuentas que dijeron tener de 13 a 17 años se cuentan en el total
y no se enseñan. Nombra el tema y el candidato que recibió los votos del grupo,
nunca qué votó cada wallet (docs/VOTO_OCULTO.md). Se quita al cerrar la temporada.

Apagado mientras no exista VR_CLEAN_COUNT=1. sanciones.py llama aquí.
"""

from __future__ import annotations

from datetime import datetime

from psycopg import Connection
from psycopg_pool import ConnectionPool

from . import paradigma
from .engine import GROUP_ONE_VOTE, SANCTIONED
from .forum import ForumError, _iso, _now

# Las mañas de la galería pública (frontend, CleanCount). Cada caso dice cuál fue.
TRICKS = ("crowd", "choir", "cardboard")

# ¿La cuenta de esta wallet dijo tener de 13 a 17 años?
_TEEN = ("EXISTS (SELECT 1 FROM forum_members tm WHERE tm.chain = {c} AND tm.address = {a} "
         "AND tm.age_range = 'teen')")
# Las wallets de un caso que siguen en él y de verdad están expulsadas: lo único que se enseña.
_PROVEN = ("clean_case_wallets cw JOIN clean_cases c ON c.id = cw.case_id AND cw.lifted_at IS NULL "
           "JOIN wallet_sanctions s ON s.chain = c.chain AND s.address = cw.address AND s.banned_at IS NOT NULL ")
# Lo que se corrigió se lee hasta el cierre, y por lo menos los mismos días que estuvo publicado.
_STILL_SHOWN = "GREATEST(c.expires_at, k.at + (k.at - c.published_at)) > %(now)s"


def season_now(conn: Connection, now: datetime) -> dict:
    """La temporada que corre: la que comparten más temas abiertos. Si ninguno
    tiene fecha de cierre, la del calendario (paradigma.py)."""
    row = conn.execute(
        "SELECT s.number, s.starts_at, s.ends_at FROM seasons s JOIN topics t ON t.id = s.topic_id "
        "WHERE s.starts_at <= %(now)s AND s.ends_at > %(now)s AND (t.archived_at IS NULL OR t.archived_at > %(now)s) "
        "GROUP BY s.number, s.starts_at, s.ends_at ORDER BY count(*) DESC, s.ends_at LIMIT 1", {"now": now}).fetchone()
    if row is not None:
        return row
    starts, number = paradigma._parse(paradigma.FIRST_SEASON_STARTS_AT), 1
    while (ends := paradigma.add_months(starts, paradigma.SEASON_MONTHS)) <= now:
        starts, number = ends, number + 1
    return {"number": number, "starts_at": starts, "ends_at": ends}


class CleanCases:
    def __init__(self, pool: ConnectionPool, chain: str, *, enabled: bool = False) -> None:
        self.pool = pool
        self.chain = chain
        self.enabled = enabled

    # ================= Lo que sanciones.py anota =================

    def invite(self, conn: Connection, now: datetime, addresses: list[str], funder: str | None) -> int:
        """El caso de este grupo: el que ya estaba abierto (mismas wallets o mismo
        origen) o uno nuevo. Quien llega después entra al mismo, sin otro plazo."""
        row = conn.execute(
            "SELECT c.id FROM clean_cases c WHERE c.chain = %(c)s AND c.expires_at > %(now)s AND c.banned_at IS NULL "
            "AND (c.funder = %(f)s OR EXISTS (SELECT 1 FROM clean_case_wallets cw WHERE cw.case_id = c.id "
            "     AND cw.lifted_at IS NULL AND cw.address = ANY(%(a)s))) ORDER BY c.id DESC LIMIT 1",
            {"c": self.chain, "now": now, "f": funder, "a": addresses}).fetchone()
        case = row["id"] if row else conn.execute(
            "INSERT INTO clean_cases (chain, funder, opened_at, expires_at) VALUES (%s, %s, %s, %s) RETURNING id",
            (self.chain, funder, now, season_now(conn, now)["ends_at"])).fetchone()["id"]
        self._add(conn, case, now, addresses)
        return case

    def _add(self, conn: Connection, case: int, now: datetime, addresses: list[str]) -> None:
        conn.execute(
            "INSERT INTO clean_case_wallets (case_id, address, joined_at, unlisted) "
            f"SELECT %(case)s, a, %(now)s, {_TEEN.format(c='%(c)s', a='a')} FROM unnest(%(a)s::text[]) a "
            "ON CONFLICT (case_id, address) DO UPDATE SET lifted_at = NULL, "
            "  unlisted = clean_case_wallets.unlisted OR EXCLUDED.unlisted",
            {"case": case, "now": now, "c": self.chain, "a": addresses})

    def close(self, conn: Connection, now: datetime, addresses: list[str], funder: str | None) -> int:
        """Anota la expulsión y los votos que se le quitan al grupo. Corre antes del recálculo."""
        case = self.invite(conn, now, addresses, funder)
        conn.execute("UPDATE clean_cases SET banned_at = COALESCE(banned_at, %s) WHERE id = %s", (now, case))
        conn.execute("DELETE FROM clean_case_votes WHERE case_id = %s AND address = ANY(%s)", (case, addresses))
        conn.execute(
            "INSERT INTO clean_case_votes (case_id, address, candidate_id, votes) "
            "SELECT c.id, w.address, v.candidate_id, count(*) FROM clean_cases c "
            "JOIN wallets w ON w.chain = c.chain AND w.address = ANY(%s) "
            "JOIN votes v ON v.wallet_id = w.id JOIN seasons s ON s.id = v.season_id "
            "JOIN chain_votes cv ON cv.chain = v.chain AND cv.tx_hash = v.tx_hash "
            # Los del orden oficial que contaban, y los que ya no por el voto único del grupo. De
            # estos no se guarda si eran pagados: lo dice el monto, como en `overview`.
            "WHERE c.id = %s AND v.candidate_id IS NOT NULL AND v.replaced_at IS NULL "
            "AND ((v.accepted AND v.kind = 'free') OR (v.reason = %s AND cv.amount < s.cost_unit)) "
            "AND s.starts_at < c.expires_at AND (s.ends_at IS NULL OR s.ends_at > c.opened_at) "
            "GROUP BY c.id, w.address, v.candidate_id", (addresses, case, GROUP_ONE_VOTE))
        return case

    def one_vote(self, conn: Connection, now: datetime, case_id: int) -> dict:
        """El grupo se detuvo: cuenta como una persona, un voto por tema."""
        case = self._live(conn, now, case_id)
        if case["banned_at"] is not None:
            raise ForumError(409, "case_closed", "This group was already banned")
        if case["one_vote_at"] is not None:
            raise ForumError(409, "case_done", "This group already counts as one vote per topic")
        conn.execute("UPDATE clean_cases SET one_vote_at = %s WHERE id = %s", (now, case_id))
        return case

    def lift(self, conn: Connection, now: datetime, addresses: list[str]) -> bool:
        """Fue un error: estas wallets salen de su caso. True si hay que recalcular.
        Si el caso era público, la corrección queda a la vista."""
        rows = conn.execute(
            "UPDATE clean_case_wallets cw SET lifted_at = %(now)s FROM clean_cases c "
            "WHERE c.id = cw.case_id AND c.chain = %(c)s AND cw.address = ANY(%(a)s) AND cw.lifted_at IS NULL "
            "AND (c.expires_at > %(now)s OR c.banned_at IS NOT NULL) "
            "RETURNING cw.case_id, cw.address, c.one_vote_at IS NOT NULL AS one_vote, c.published_at IS NOT NULL AS public",
            {"now": now, "c": self.chain, "a": addresses}).fetchall()
        for case in sorted({r["case_id"] for r in rows if r["public"]}):
            out = [r["address"] for r in rows if r["case_id"] == case]
            conn.execute(
                "INSERT INTO clean_corrections (case_id, at, wallets, votes) VALUES (%(case)s, %(now)s, %(n)s, "
                " (SELECT COALESCE(sum(votes), 0) FROM clean_case_votes WHERE case_id = %(case)s AND address = ANY(%(a)s)))",
                {"case": case, "now": now, "n": len(out), "a": out})
        # Un caso que se quedó sin nadie no probó nada: sus señales tampoco (el sello ya dado se queda).
        conn.execute(
            "UPDATE clean_signals g SET status = 'not_proven' WHERE g.status = 'confirmed' AND g.case_id = ANY(%s) "
            "AND NOT EXISTS (SELECT 1 FROM clean_case_wallets cw WHERE cw.case_id = g.case_id AND cw.lifted_at IS NULL)",
            (sorted({r["case_id"] for r in rows}),))
        return any(r["one_vote"] for r in rows)

    def answer(self, conn: Connection, now: datetime, case_id: int) -> int:
        """Las señales abiertas de los temas del caso acertaron: se confirman y dan su sello."""
        season = season_now(conn, now)
        rows = conn.execute(
            "UPDATE clean_signals g SET status = 'confirmed', answered_at = %(now)s, case_id = %(case)s "
            "WHERE g.status = 'checking' AND g.topic_id IN (SELECT v.topic_id FROM clean_case_wallets cw "
            "  JOIN clean_cases c ON c.id = cw.case_id JOIN wallets w ON w.chain = c.chain AND w.address = cw.address "
            "  JOIN votes v ON v.wallet_id = w.id JOIN seasons s ON s.id = v.season_id "
            "  WHERE c.id = %(case)s AND cw.lifted_at IS NULL AND s.starts_at < c.expires_at "
            "  AND (s.ends_at IS NULL OR s.ends_at > c.opened_at)) "
            # Nadie se gana un sello señalando a su propio grupo.
            "AND NOT EXISTS (SELECT 1 FROM forum_members m JOIN clean_case_wallets own ON own.address = m.address "
            "  WHERE m.id = g.member_id AND own.case_id = %(case)s) RETURNING g.member_id",
            {"now": now, "case": case_id}).fetchall()
        for member in {r["member_id"] for r in rows}:
            conn.execute(
                "INSERT INTO clean_seals (member_id, season_ends_at, season, earned_at) VALUES (%s, %s, %s, %s) "
                "ON CONFLICT DO NOTHING", (member, season["ends_at"], season["number"], now))
        return len(rows)

    def publish(self, conn: Connection, now: datetime, case_id: int, trick: str) -> None:
        if trick not in TRICKS:
            raise ForumError(422, "bad_trick", "Choose which trick it was")
        case = self._live(conn, now, case_id)
        if case["banned_at"] is None:
            raise ForumError(409, "not_banned", "Only a banned group has a public page")
        if case["published_at"] is not None:
            raise ForumError(409, "case_done", "This case is already public")
        if not conn.execute(f"SELECT 1 FROM {_PROVEN} JOIN clean_case_votes cv ON cv.case_id = c.id "
                            "AND cv.address = cw.address WHERE c.id = %s LIMIT 1", (case_id,)).fetchone():
            raise ForumError(409, "no_votes", "This group has no votes to show, so there's nothing to publish")
        conn.execute("UPDATE clean_cases SET published_at = %s, trick = %s WHERE id = %s", (now, trick, case_id))

    def _live(self, conn: Connection, now: datetime, case_id: int) -> dict:
        case = conn.execute("SELECT * FROM clean_cases WHERE id = %s AND chain = %s FOR UPDATE",
                            (case_id, self.chain)).fetchone()
        if case is None:
            raise ForumError(404, "not_found", "That case doesn't exist")
        if case["expires_at"] <= now:
            raise ForumError(409, "season_over", "That season is over: the next one starts clean")
        return case

    def wallets(self, conn: Connection, case_id: int) -> list[str]:
        return [r["address"] for r in conn.execute(
            "SELECT address FROM clean_case_wallets WHERE case_id = %s AND lifted_at IS NULL ORDER BY address", (case_id,))]

    def newcomers(self, conn: Connection, case_id: int, common: list[str]) -> list[str]:
        """Las wallets que votaron, nacieron de la misma cuenta y todavía no están en el caso."""
        return [r["address"] for r in conn.execute(
            "SELECT w.address FROM clean_cases c JOIN wallet_funders f ON f.chain = c.chain AND f.funder = c.funder "
            "JOIN wallets w ON w.chain = f.chain AND w.address = f.address "
            "WHERE c.id = %s AND NOT (c.funder = ANY(%s)) AND NOT EXISTS (SELECT 1 FROM clean_case_wallets cw "
            "  WHERE cw.case_id = c.id AND cw.address = w.address) ORDER BY w.address LIMIT 500", (case_id, common))]

    def group_of(self, conn: Connection, address: str, now: datetime) -> dict | None:
        """El caso abierto de una wallet, para decírselo solo a ella."""
        return conn.execute(
            "SELECT c.id, c.expires_at, c.one_vote_at, (SELECT count(*) FROM clean_case_wallets x "
            "  WHERE x.case_id = c.id AND x.lifted_at IS NULL) AS wallets "
            "FROM clean_case_wallets cw JOIN clean_cases c ON c.id = cw.case_id WHERE c.chain = %s AND cw.address = %s "
            "AND cw.lifted_at IS NULL AND c.expires_at > %s ORDER BY c.id DESC LIMIT 1", (self.chain, address, now)).fetchone()

    # ================= La vista del equipo =================

    def overview(self, conn: Connection, now: datetime, common: list[str]) -> dict:
        """Los casos de esta temporada, con lo que ayuda a decidir."""
        if not self.enabled:
            return {"enabled": False}
        cases = conn.execute(
            "SELECT * FROM clean_cases WHERE chain = %s AND expires_at > %s "
            "AND EXISTS (SELECT 1 FROM clean_case_wallets cw WHERE cw.case_id = clean_cases.id AND cw.lifted_at IS NULL) "
            "ORDER BY id DESC LIMIT 100", (self.chain, now)).fetchall()
        out = []
        for c in cases:
            new = self.newcomers(conn, c["id"], common)
            group = self.wallets(conn, c["id"])
            facts = conn.execute(
                # `again`: votos firmados (no los que esperaban su cuenta) después del aviso en un tema donde ya había votado otra wallet del grupo.
                "WITH mine AS (SELECT v.*, w.address, cv.amount, s.cost_unit, cv.close_time, cv.close_time > %(at)s AS later FROM wallets w "
                "  JOIN votes v ON v.wallet_id = w.id JOIN seasons s ON s.id = v.season_id "
                "  JOIN chain_votes cv ON cv.chain = v.chain AND cv.tx_hash = v.tx_hash "
                "  WHERE w.chain = %(c)s AND w.address = ANY(%(a)s) AND s.starts_at < %(end)s "
                "  AND (s.ends_at IS NULL OR s.ends_at > %(at)s)) "
                "SELECT count(*) FILTER (WHERE later AND EXISTS (SELECT 1 FROM mine o WHERE o.season_id = m.season_id "
                "         AND o.wallet_id <> m.wallet_id AND (o.close_time, o.tx_hash) < (m.close_time, m.tx_hash))) AS again, "
                "       count(*) FILTER (WHERE accepted AND kind = 'free' AND replaced_at IS NULL) AS counted, "
                # Lo pagado en Boosts: se sigue viendo aunque ya no cuenten.
                "       COALESCE(sum(amount) FILTER (WHERE kind = 'paid' OR (reason = ANY(%(out)s) AND amount >= cost_unit)), 0) AS paid, "
                "       count(*) FILTER (WHERE kind = 'paid' OR (reason = ANY(%(out)s) AND amount >= cost_unit)) AS boosts "
                "FROM mine m",
                {"at": c["opened_at"], "end": c["expires_at"], "c": self.chain, "a": group + new,
                 "out": [SANCTIONED, GROUP_ONE_VOTE]}).fetchone()
            hidden = conn.execute(
                "SELECT count(*) AS n FROM clean_case_wallets cw WHERE cw.case_id = %(id)s AND cw.lifted_at IS NULL "
                f"AND (cw.unlisted OR {_TEEN.format(c='%(c)s', a='cw.address')})", {"id": c["id"], "c": self.chain}).fetchone()["n"]
            out.append({
                "id": c["id"], "funder": c["funder"], "opened_at": _iso(c["opened_at"]), "ends_at": _iso(c["expires_at"]),
                "one_vote_at": _iso(c["one_vote_at"]), "banned_at": _iso(c["banned_at"]),
                "published_at": _iso(c["published_at"]), "trick": c["trick"],
                "wallets": len(group), "addresses": group[:40], "not_shown": hidden,
                "newcomers": new[:40], "again": facts["again"], "counted": facts["counted"],
                "boosts": facts["boosts"], "boost_drops": int(facts["paid"]),
                "topics": self._topics(conn, c["id"], proven=False),
            })
        return {"enabled": True, "season_ends_at": _iso(season_now(conn, now)["ends_at"]), "cases": out}

    # ================= Lo público =================

    def _topics(self, conn: Connection, case_id: int, proven: bool = True) -> list[dict]:
        """Los votos quitados, por tema y candidato: la suma del grupo, sin decir de qué wallet."""
        rows = conn.execute(
            "SELECT t.slug::text AS topic, t.title, n.slug::text AS candidate, COALESCE(n.name, n.slug::text) AS name, "
            "       sum(cv.votes)::int AS votes "
            f"FROM {_PROVEN if proven else 'clean_case_wallets cw JOIN clean_cases c ON c.id = cw.case_id AND cw.lifted_at IS NULL '}"
            "JOIN clean_case_votes cv ON cv.case_id = c.id AND cv.address = cw.address "
            "JOIN topic_candidates tc ON tc.id = cv.candidate_id JOIN topics t ON t.id = tc.topic_id "
            "JOIN nodes n ON n.id = tc.node_id WHERE c.id = %s "
            "GROUP BY t.id, t.slug, t.title, n.slug, n.name ORDER BY sum(cv.votes) DESC, t.slug, n.slug", (case_id,)).fetchall()
        topics: dict[str, dict] = {}
        for r in rows:
            t = topics.setdefault(r["topic"], {"topic": r["topic"], "title": r["title"], "votes": 0, "candidates": []})
            t["votes"] += r["votes"]
            t["candidates"].append({"candidate": r["candidate"], "name": r["name"], "votes": r["votes"]})
        return sorted(topics.values(), key=lambda t: -t["votes"])

    def _public(self, conn: Connection, now: datetime, case_id: int | None = None) -> list[dict]:
        """Los casos con página: publicados, de la temporada que corre y con alguien todavía en ellos."""
        rows = conn.execute(
            f"SELECT c.id, c.trick, c.opened_at, c.banned_at, c.published_at, c.expires_at, count(*) AS wallets FROM {_PROVEN}"
            "WHERE c.chain = %(c)s AND c.published_at IS NOT NULL AND c.expires_at > %(now)s "
            "AND (%(id)s::bigint IS NULL OR c.id = %(id)s) GROUP BY c.id ORDER BY c.published_at DESC, c.id DESC LIMIT 200",
            {"c": self.chain, "now": now, "id": case_id}).fetchall()
        out = []
        for r in rows:
            topics = self._topics(conn, r["id"])
            out.append({"id": r["id"], "trick": r["trick"], "wallets": r["wallets"], "votes": sum(t["votes"] for t in topics),
                        "topics": topics, "invited_at": _iso(r["opened_at"]), "closed_at": _iso(r["banned_at"]),
                        "comes_down_at": _iso(r["expires_at"])})
        return out

    def _corrections(self, conn: Connection, now: datetime, case_id: int | None = None) -> list[dict]:
        return [{"id": r["case_id"], "at": _iso(r["at"]), "wallets": r["wallets"], "votes": r["votes"], "days": r["days"]}
                for r in conn.execute(
                    "SELECT k.case_id, k.at, k.wallets, k.votes, "
                    "  GREATEST(1, ceil(extract(epoch FROM k.at - c.published_at) / 86400))::int AS days "
                    "FROM clean_corrections k JOIN clean_cases c ON c.id = k.case_id WHERE c.chain = %(c)s "
                    f"AND {_STILL_SHOWN} AND (%(id)s::bigint IS NULL OR c.id = %(id)s) ORDER BY k.at DESC, k.id DESC LIMIT 200",
                    {"c": self.chain, "now": now, "id": case_id})]

    def board(self, now: datetime | None = None) -> dict:
        """La página Clean Count. Apagado, no dice nada más que eso."""
        if not self.enabled:
            return {"enabled": False}
        now = _now(now)
        with self.pool.connection() as conn:
            season = season_now(conn, now)
            counted = conn.execute(
                "SELECT COALESCE(sum(v.weight), 0)::bigint AS n FROM votes v JOIN seasons s ON s.id = v.season_id "
                "WHERE v.accepted AND v.kind = 'free' AND v.replaced_at IS NULL AND s.starts_at <= %(now)s AND (s.ends_at IS NULL OR s.ends_at > %(now)s)",
                {"now": now}).fetchone()["n"]
            cases, corrections = self._public(conn, now), self._corrections(conn, now)
        return {"enabled": True, "season": {"number": season["number"], "ends_at": _iso(season["ends_at"])},
                "counted": counted, "removed": sum(c["votes"] for c in cases),
                "given_back": sum(k["votes"] for k in corrections), "cases": cases, "corrections": corrections}

    def case(self, case_id: int, now: datetime | None = None) -> dict:
        """La página de un caso (Unmasked): sus wallets expulsadas, o la corrección si fue un error."""
        now = _now(now)
        if self.enabled:
            with self.pool.connection() as conn:
                found = self._public(conn, now, case_id)
                corrections = self._corrections(conn, now, case_id)
                shown = [r["address"] for r in conn.execute(
                    f"SELECT cw.address FROM {_PROVEN}WHERE c.id = %(id)s AND NOT cw.unlisted "
                    f"AND NOT {_TEEN.format(c='c.chain', a='cw.address')} ORDER BY cw.address", {"id": case_id})] if found else []
            if found or corrections:
                case = found[0] if found else {"id": case_id, "wallets": 0, "votes": 0, "topics": []}
                # El total ya cuenta las que no se enseñan. Por qué no se enseñan no se dice.
                return {**case, "shown": shown, "some_not_shown": len(shown) < case["wallets"], "corrections": corrections}
        raise ForumError(404, "not_found", "That case isn't public")
