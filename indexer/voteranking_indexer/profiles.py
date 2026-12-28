"""El perfil público de un fan (docs/RETOS_Y_PERFIL.md). APAGADO sin VR_SOCIAL.

Decidido el 26 de diciembre de 2026: cuatro partes, cada una con su
interruptor y todas apagadas al empezar; la dirección es un código al azar; la
estantería se ve según quien mira. Cómo se cuida:

1. **Solo quien quiso.** Sin fila en `fan_profiles` no hay página. Cerrarla la borra.
2. **El voto oculto manda.** La estantería, los sellos y los votos salen de los votos:
   con los votos ocultos no se pueden prender, ocultarlos las apaga (Forum.set_votes_hidden)
   y aquí se vuelve a mirar en cada lectura.
3. **Nada de más.** No sale la wallet, ni la edad, ni los Boosts, ni cuántos votos van en un
   sello. Una parte apagada va vacía y no dice por qué.
4. **La misma respuesta para todo lo que no se ve.** Un código que no existe, un perfil
   cerrado y una cuenta sancionada contestan igual.
"""

from __future__ import annotations

import secrets
from datetime import datetime

from psycopg import Connection, errors

from .forum import BANNED_SQL, Forum, ForumError, _now
from .missions import RULES as MISSION_RULES
from .store import _iso

PARTS = ("jury", "seasons", "shelf", "votes")
# Las que salen de los votos y no pueden vivir con ellos ocultos.
FROM_VOTES = ("seasons", "shelf", "votes")
# Sin 0, 1, i, l ni o: se confunden al dictarlos. Doce letras son unos 10^17 códigos.
LETTERS = "23456789abcdefghjkmnpqrstuvwxyz"
CODE_SIZE = 12
# Cuánto cabe en cada parte. PROVISIONAL.
POSTS_SHOWN = 5
SEALS_SHOWN = 24
VOTES_SHOWN = 24
_ON = {"1", "true", "si", "sí"}

# El miembro `m`, ¿puede tener algo público de esto? Adulto, con la cuenta abierta y sin sanción.
PRESENT = ("m.nickname IS NOT NULL AND m.age_range = 'adult' AND m.forum_banned_at IS NULL "
           "AND NOT " + BANNED_SQL.format(c="m.chain", a="m.address"))


class Social:
    """El interruptor: "" apagado, "1" para todos, o una lista de wallets para probarlo antes.

    Con la lista, solo ellas abren perfil y crean retos; los lee cualquiera con el enlace."""

    def __init__(self, mode: str = "") -> None:
        mode = (mode or "").strip()
        self.everyone = mode.lower() in _ON
        self.wallets = frozenset() if self.everyone else frozenset(
            w.strip() for w in mode.split(",") if w.strip().startswith("r"))
        self.enabled = self.everyone or bool(self.wallets)

    def wants(self, address: str | None) -> bool:
        return self.everyone or address in self.wallets

    def check(self) -> None:
        if not self.enabled:
            raise ForumError(404, "not_found", "That page doesn't exist")

    def owner(self, forum: Forum, member: dict | None, now: datetime) -> dict:
        """Quien puede abrir su perfil o retar: cuenta completa, sin sanción y de 18 o más.

        De 13 a 17 no: es la opción más cautelosa, y se puede cambiar con una decisión nueva. El motivo se le dice
        solo a su dueño; hacia afuera nadie sabe por qué alguien no tiene perfil."""
        self.check()
        member = forum._writer(member, now)
        if not self.wants(member["address"]):
            raise ForumError(404, "not_found", "That page doesn't exist")
        grown_up(member)
        return member


def grown_up(member: dict) -> None:
    if member.get("age_range") != "adult":
        raise ForumError(403, "social_age", "This isn't available for this account. Your vote still counts.")


def new_code() -> str:
    return "".join(secrets.choice(LETTERS) for _ in range(CODE_SIZE))


def is_code(value: str) -> bool:
    return len(value) == CODE_SIZE and all(c in LETTERS for c in value)


def avatar_seed(address: str) -> int:
    """El número del que sale la criatura (dados(), frontend/lib/avatar.ts), para dibujar la misma
    sin mandar la dirección. Quien ya tiene una dirección puede comprobar si es la suya: no es un
    disfraz, igual que el apodo."""
    h = 2166136261
    for c in f"avatar:{address}":
        h = ((h ^ ord(c)) * 16777619) & 0xFFFFFFFF
    return h


class Profiles:
    def __init__(self, forum: Forum, social: Social | None = None) -> None:
        self.forum = forum
        self.pool = forum.pool
        self.chain = forum.chain
        self.social = social or Social()

    # ---- Lo que decide su dueño ----

    def mine(self, member: dict | None) -> dict:
        self.social.check()
        member = self.forum._require(member)
        with self.pool.connection() as conn:
            row = conn.execute("SELECT * FROM fan_profiles WHERE member_id = %s", (member["id"],)).fetchone()
        return self._own(member, row)

    def _own(self, member: dict, row: dict | None) -> dict:
        return {"available": self.social.wants(member["address"]) and member.get("age_range") == "adult",
                "open": row is not None, "code": row and row["code"],
                "parts": {p: bool(row and row[p]) for p in PARTS}, "votes_hidden": bool(member.get("votes_hidden"))}

    def open(self, member: dict | None, now: datetime | None = None) -> dict:
        now = _now(now)
        member = self.social.owner(self.forum, member, now)
        for _ in range(5):
            try:
                with self.pool.connection() as conn:
                    conn.execute("INSERT INTO fan_profiles (member_id, code, opened_at) VALUES (%s, %s, %s) "
                                 "ON CONFLICT (member_id) DO NOTHING", (member["id"], new_code(), now))
                break
            except errors.UniqueViolation:  # el código ya era de alguien
                continue
        return self.mine(member)

    def close(self, member: dict | None) -> dict:
        """Cerrarlo se puede siempre, también con una sanción."""
        self.social.check()
        member = self.forum._require(member)
        with self.pool.connection() as conn:
            conn.execute("DELETE FROM fan_profiles WHERE member_id = %s", (member["id"],))
        return self._own(member, None)

    def show(self, member: dict | None, part: str, on: bool, now: datetime | None = None) -> dict:
        """Prende o apaga una parte. Apagar se puede siempre."""
        if part not in PARTS:
            raise ForumError(422, "bad_part", "That part doesn't exist")
        if on:
            member = self.social.owner(self.forum, member, _now(now))
        else:
            self.social.check()
            member = self.forum._require(member)
        with self.pool.connection() as conn:
            # La base manda, no la sesión: pudo ocultar sus votos en otra pestaña hace un segundo.
            hidden = conn.execute("SELECT votes_hidden FROM forum_members WHERE id = %s FOR SHARE",
                                  (member["id"],)).fetchone()["votes_hidden"]
            if on and hidden and part in FROM_VOTES:
                raise ForumError(409, "votes_hidden", "Your votes are hidden on voteRanking, so this part can't be shown. "
                                                      "Show them again first.")
            row = conn.execute(f"UPDATE fan_profiles SET {part} = %s WHERE member_id = %s RETURNING *",
                               (on, member["id"])).fetchone()
        if row is None and on:
            raise ForumError(409, "profile_closed", "Open your page first")
        return self._own({**member, "votes_hidden": hidden}, row)

    # ---- Lo que ven los demás ----

    def codes(self, addresses: list[str]) -> dict[str, str]:
        """El código del perfil de quienes lo tienen abierto, para enlazar su nombre."""
        if not self.social.enabled or not addresses:
            return {}
        with self.pool.connection() as conn:
            rows = conn.execute("SELECT m.address, p.code FROM fan_profiles p JOIN forum_members m ON m.id = p.member_id "
                                f"WHERE m.chain = %s AND m.address = ANY(%s) AND {PRESENT}",
                                (self.chain, addresses)).fetchall()
        return {r["address"]: r["code"] for r in rows if self.social.wants(r["address"])}

    def read(self, code: str, viewer: dict | None = None) -> dict:
        """La página de un fan. `address` va aparte: la API lo cambia por la foto y no sale."""
        self.social.check()
        missing = ForumError(404, "not_found", "That page doesn't exist")
        if not is_code(code):
            raise missing
        with self.pool.connection() as conn:
            row = conn.execute("SELECT p.*, m.address, m.nickname, m.votes_hidden FROM fan_profiles p "
                               f"JOIN forum_members m ON m.id = p.member_id WHERE p.code = %s AND m.chain = %s AND {PRESENT}",
                               (code, self.chain)).fetchone()
            if row is None or not self.social.wants(row["address"]):
                raise missing
            on = {p: row[p] and not (row["votes_hidden"] and p in FROM_VOTES) for p in PARTS}
            who = row["member_id"]
            return {
                "code": row["code"], "nickname": row["nickname"], "avatar": avatar_seed(row["address"]),
                "address": row["address"], "mine": viewer is not None and viewer["id"] == who,
                "jury": self._jury(conn, who) if on["jury"] else None,
                "seasons": self._seals(conn, who) if on["seasons"] else None,
                "shelf": self._shelf(conn, who, viewer) if on["shelf"] else None,
                "votes": self._votes(conn, row["address"]) if on["votes"] else None,
            }

    def _jury(self, conn: Connection, member_id: int) -> list[dict]:
        """Sus mensajes que ya ve todo el mundo, primero los más apoyados. Apoya una persona,
        no una wallet, y nunca él mismo ni una wallet expulsada."""
        person, author = self.forum._SAME_PERSON, self.forum._SAME_PERSON.replace("rm.", "m.")
        rows = conn.execute(
            "SELECT p.id, p.thread_id, t.kind, p.lang, p.created_at, left(p.body, 280) AS excerpt, "
            "r.slug::text AS topic, r.title, n.slug::text AS backs, n.name, s.people "
            "FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id JOIN forum_members m ON m.id = p.author_id "
            "LEFT JOIN topics r ON r.id = t.topic_id LEFT JOIN topic_candidates rc ON rc.id = p.backs_id "
            "LEFT JOIN nodes n ON n.id = rc.node_id "
            f"JOIN LATERAL (SELECT count(DISTINCT {person}) AS people FROM forum_reactions fx "
            "  JOIN forum_members rm ON rm.id = fx.member_id "
            f"  WHERE fx.post_id = p.id AND {person} <> {author} "
            "  AND NOT " + BANNED_SQL.format(c="rm.chain", a="rm.address") + ") s ON true "
            f"WHERE p.author_id = %s AND t.hidden_at IS NULL AND {self.forum._PUBLIC.format(p='p')} AND p.removed_at IS NULL "
            "ORDER BY s.people DESC, p.id DESC LIMIT %s", (member_id, POSTS_SHOWN)).fetchall()
        return [{"id": x["id"], "thread_id": x["thread_id"], "kind": x["kind"], "lang": x["lang"],
                 "created_at": _iso(x["created_at"]), "excerpt": x["excerpt"], "support": x["people"],
                 "topic": x["topic"] and {"topic": x["topic"], "title": x["title"]},
                 # El favorito que él mismo dijo defender en el mensaje. No sale de sus votos.
                 "backs": x["backs"] and {"candidate": x["backs"], "name": x["name"]}} for x in rows]

    @staticmethod
    def _seals(conn: Connection, member_id: int) -> list[dict]:
        """Sus sellos de temporada. El dato guardado dice cuántos votos dio, y eso incluye los
        Boosts: aquí no sale."""
        rows = conn.execute("SELECT data FROM fan_seals WHERE member_id = %s AND kind = 'season' "
                            "ORDER BY key DESC LIMIT %s", (member_id, SEALS_SHOWN)).fetchall()
        return [{k: r["data"].get(k) for k in ("season", "closed", "topics")} for r in rows]

    @staticmethod
    def _shelf(conn: Connection, member_id: int, viewer: dict | None) -> list[dict]:
        """Sus piezas, "según quien mira": la forma sale solo si quien mira ya llegó a esa etapa
        de esa pieza. Si no, `stage` va vacío y la web dibuja una sombra. Sin sesión, todo es sombra."""
        def top(who: int) -> dict[str, int]:
            return {r["piece"]: r["stage"] for r in conn.execute(
                "SELECT piece, max(stage) AS stage FROM fan_stages WHERE member_id = %s GROUP BY piece", (who,)).fetchall()}

        own = top(member_id)
        seen = own if viewer and viewer["id"] == member_id else top(viewer["id"]) if viewer else {}
        out = []
        for piece in MISSION_RULES["pieces"]:
            stage = min(own.get(piece["id"], 0), len(piece["stages"]))
            if stage:
                out.append({"piece": piece["id"], "branch": piece["branch"],
                            "stage": stage if seen.get(piece["id"], 0) >= stage else None})
        return out

    def _votes(self, conn: Connection, address: str) -> dict:
        """Sus votos propios de la temporada que corre. Nunca los Boosts ni lo que gastó."""
        rows = conn.execute(
            "SELECT r.slug::text AS topic, r.title, n.slug::text AS candidate, n.name, count(*) OVER () AS total "
            "FROM votes v JOIN wallets w ON w.id = v.wallet_id JOIN seasons s ON s.id = v.season_id "
            "JOIN topics r ON r.id = v.topic_id JOIN topic_candidates rc ON rc.id = v.candidate_id "
            "JOIN nodes n ON n.id = rc.node_id WHERE w.chain = %s AND w.address = %s AND v.accepted "
            "AND v.kind = 'free' AND v.replaced_at IS NULL AND s.starts_at <= now() AND (s.ends_at IS NULL OR s.ends_at > now()) "
            "AND r.status <> 'archived' AND (rc.retired_at IS NULL OR rc.retired_at > now()) "
            "ORDER BY v.cast_at DESC, v.tx_hash LIMIT %s", (self.chain, address, VOTES_SHOWN)).fetchall()
        return {"total": rows[0]["total"] if rows else 0,
                "rows": [{k: r[k] for k in ("topic", "title", "candidate", "name")} for r in rows]}
