"""La pena para quien finge ser muchos (granjas de wallets).

Decidido por el fundador el 19 de diciembre de 2026, en la revisión de
ataques ("Sí, apruebo ambos", "sujeta a ajustes sobre revisiones
subsecuentes, seguimos en alpha"):

- Los términos prohíben fingir ser muchos (granjas de wallets, bots, cuentas
  falsas) y permiten gastar mucho desde la propia wallet a precio creciente.
- "solo habra una advertencia luego castigo sin remedio": el equipo advierte
  a cada wallet del grupo (lo ve al entrar al foro) y, si sigue, el admin la
  expulsa. Expulsada, sus votos gratis y pagados dejan de contar (desde
  siempre: se recalcula todo), no puede escribir en el foro y su dirección
  lleva una marca pública. La cuenta que fondeó al grupo puede ir a la lista
  negra: los votos de toda wallet fondeada por ella dejan de contar.

La detección es una ayuda para el equipo, no un castigo automático: agrupa
las wallets que votaron por la cuenta que las fondeó (público en XRPL). Un
exchange o el grifo de Testnet fondean a miles de fans reales, así que esas
cuentas se anotan como comunes (VR_FONDEADORES_COMUNES) y no forman grupo.

No se guarda IP ni huella del navegador (decisión vigente del 17 de
diciembre de 2026; cambiarla es del fundador y necesita abogado).

Los números son provisionales, como el resto del paradigma. docs/SANCIONES.md.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Callable

from psycopg_pool import ConnectionPool

from .forum import _ADDRESS, Forum, ForumError, _iso, _now, _text

log = logging.getLogger(__name__)

# Un grupo se muestra al equipo desde tantas wallets con el mismo origen. PROVISIONAL.
MIN_CLUSTER = 3
# Cuántos orígenes se leen de la cadena en cada pasada, para no saturar el nodo.
FUNDERS_PER_REFRESH = 25
# Wallets de quien ya se quiere saber el origen: las que votaron y las que
# usaron el reporte de un toque (quick_reports.py).
_KNOWN_WALLETS = (
    "(SELECT chain, address, first_seen_at FROM wallets UNION ALL "
    " SELECT m.chain, m.address, m.created_at FROM forum_members m "
    " WHERE EXISTS (SELECT 1 FROM quick_reports q WHERE q.member_id = m.id) "
    " AND NOT EXISTS (SELECT 1 FROM wallets v WHERE v.chain = m.chain AND v.address = m.address))"
)
# Cuántos grupos y wallets por grupo se muestran.
MAX_CLUSTERS = 50
MAX_WALLETS_SHOWN = 40


def funder_from_account_tx(address: str, result: dict) -> str | None:
    """La cuenta que fondeó a `address`, leída de su transacción más vieja.

    En XRPL toda cuenta nace de un pago de otra. Si el nodo ya no guarda esa
    transacción (historia recortada), no se sabe: None.
    """
    txs = result.get("transactions") if isinstance(result, dict) else None
    if not txs:
        return None
    first = txs[0]
    tx = first.get("tx_json") or first.get("tx") or {}
    if tx.get("TransactionType") != "Payment" or tx.get("Destination") != address:
        return None
    meta = first.get("meta") or {}
    created = any(
        (node.get("CreatedNode") or {}).get("LedgerEntryType") == "AccountRoot"
        for node in meta.get("AffectedNodes", []) if isinstance(node, dict)
    )
    sender = tx.get("Account")
    if not created or not isinstance(sender, str) or sender == address:
        return None
    return sender


class Sanctions:
    def __init__(self, pool: ConnectionPool, forum: Forum, *,
                 rebuild: Callable[[], dict] | None = None,
                 fetch_account_tx: Callable[[str], dict] | None = None,
                 common_funders: tuple[str, ...] = (),
                 min_cluster: int = MIN_CLUSTER) -> None:
        self.pool = pool
        self.forum = forum
        self.chain = forum.chain
        # Recalcula los votos desde la bitácora (Store.rebuild): la expulsión es retroactiva.
        self.rebuild = rebuild
        # Lee las transacciones más viejas de una cuenta (para saber quién la fondeó).
        self.fetch_account_tx = fetch_account_tx
        self.common_funders = frozenset(common_funders)
        self.min_cluster = min_cluster

    # ================= Lo que ve cada quien =================

    def status_of(self, address: str) -> dict | None:
        """La sanción pública de una wallet, o None. La razón de una advertencia
        la ve solo la propia wallet (ver `mine`)."""
        with self.pool.connection() as conn:
            row = conn.execute(
                "SELECT s.warned_at, s.banned_at, "
                "       EXISTS (SELECT 1 FROM wallet_funders f JOIN funder_blacklist b "
                "               ON b.chain = f.chain AND b.funder = f.funder "
                "               WHERE f.chain = %(c)s AND f.address = %(a)s) AS blacklisted_funder "
                "FROM (SELECT 1) one LEFT JOIN wallet_sanctions s ON s.chain = %(c)s AND s.address = %(a)s",
                {"c": self.chain, "a": address},
            ).fetchone()
        if row["banned_at"] is not None or row["blacklisted_funder"]:
            return {"status": "banned", "since": _iso(row["banned_at"])}
        return None

    def mine(self, address: str) -> dict | None:
        """Lo que la propia wallet ve al entrar al foro: su advertencia (con la
        regla que rompió) o su expulsión."""
        with self.pool.connection() as conn:
            row = conn.execute(
                "SELECT warned_at, warn_reason, banned_at, ban_reason FROM wallet_sanctions "
                "WHERE chain = %s AND address = %s",
                (self.chain, address),
            ).fetchone()
        public = self.status_of(address)
        if public is not None:
            return {**public, "reason": (row or {}).get("ban_reason") or ""}
        if row is not None and row["warned_at"] is not None:
            return {"status": "warned", "since": _iso(row["warned_at"]), "reason": row["warn_reason"] or ""}
        return None

    # ================= El equipo =================

    def overview(self, actor: dict | None, now: datetime | None = None) -> dict:
        """Grupos de wallets con el mismo origen, sanciones y lista negra (equipo)."""
        self.forum._require(actor, "moderator", now)
        with self.pool.connection() as conn:
            clusters = conn.execute(
                "SELECT f.funder, count(*) AS wallets, "
                "       (array_agg(f.address ORDER BY f.address))[1:%(shown)s] AS addresses, "
                "       min(w.first_seen_at) AS first_seen, max(w.first_seen_at) AS last_seen, "
                "       (SELECT count(*) FROM votes v JOIN wallets vw ON vw.id = v.wallet_id "
                "        JOIN wallet_funders vf ON vf.chain = vw.chain AND vf.address = vw.address "
                "        WHERE vf.chain = f.chain AND vf.funder = f.funder AND v.accepted AND v.kind = 'free') AS free_votes, "
                "       (SELECT count(*) FROM votes v JOIN wallets vw ON vw.id = v.wallet_id "
                "        JOIN wallet_funders vf ON vf.chain = vw.chain AND vf.address = vw.address "
                "        WHERE vf.chain = f.chain AND vf.funder = f.funder AND v.accepted AND v.kind = 'paid') AS paid_votes, "
                "       EXISTS (SELECT 1 FROM funder_blacklist b WHERE b.chain = f.chain AND b.funder = f.funder) "
                "         AS blacklisted "
                "FROM wallet_funders f JOIN wallets w ON w.chain = f.chain AND w.address = f.address "
                "WHERE f.chain = %(c)s AND f.funder IS NOT NULL AND NOT (f.funder = ANY(%(common)s)) "
                "GROUP BY f.chain, f.funder HAVING count(*) >= %(min)s "
                "ORDER BY count(*) DESC, f.funder LIMIT %(max)s",
                {"c": self.chain, "common": list(self.common_funders), "min": self.min_cluster,
                 "max": MAX_CLUSTERS, "shown": MAX_WALLETS_SHOWN},
            ).fetchall()
            sanctions = conn.execute(
                "SELECT address, warned_at, warn_reason, banned_at, ban_reason, case_label FROM wallet_sanctions "
                "WHERE chain = %s ORDER BY COALESCE(banned_at, warned_at) DESC LIMIT 500",
                (self.chain,),
            ).fetchall()
            blacklist = conn.execute(
                "SELECT funder, reason, created_at FROM funder_blacklist WHERE chain = %s ORDER BY created_at DESC",
                (self.chain,),
            ).fetchall()
            pending = conn.execute(
                f"SELECT count(*) AS n FROM {_KNOWN_WALLETS} w WHERE w.chain = %s AND NOT EXISTS "
                "(SELECT 1 FROM wallet_funders f WHERE f.chain = w.chain AND f.address = w.address)",
                (self.chain,),
            ).fetchone()["n"]
        return {
            "clusters": [{
                "funder": c["funder"], "wallets": c["wallets"], "addresses": list(c["addresses"] or []),
                "first_seen": _iso(c["first_seen"]), "last_seen": _iso(c["last_seen"]),
                "free_votes": c["free_votes"], "paid_votes": c["paid_votes"], "blacklisted": c["blacklisted"],
            } for c in clusters],
            "sanctions": [{
                "address": s["address"], "warned_at": _iso(s["warned_at"]), "warn_reason": s["warn_reason"],
                "banned_at": _iso(s["banned_at"]), "ban_reason": s["ban_reason"], "case": s["case_label"],
            } for s in sanctions],
            "blacklist": [{"funder": b["funder"], "reason": b["reason"], "created_at": _iso(b["created_at"])}
                          for b in blacklist],
            # Wallets que votaron y cuyo origen aún no se leyó de la cadena.
            "funders_pending": pending,
            "min_cluster": self.min_cluster,
            "common_funders": sorted(self.common_funders),
        }

    def refresh_funders(self, actor: dict | None, limit: int = FUNDERS_PER_REFRESH,
                        now: datetime | None = None) -> dict:
        """Lee de la cadena quién fondeó a las wallets que votaron o reportaron y aún no se sabe."""
        self.forum._require(actor, "moderator", now)
        if self.fetch_account_tx is None:
            raise ForumError(503, "chain_unavailable", "This server can't read the chain right now")
        with self.pool.connection() as conn:
            todo = [r["address"] for r in conn.execute(
                f"SELECT w.address FROM {_KNOWN_WALLETS} w WHERE w.chain = %s AND NOT EXISTS "
                "(SELECT 1 FROM wallet_funders f WHERE f.chain = w.chain AND f.address = w.address) "
                "ORDER BY w.first_seen_at LIMIT %s",
                (self.chain, max(1, min(limit, 100))),
            )]
        found = failed = 0
        for address in todo:
            try:
                funder = funder_from_account_tx(address, self.fetch_account_tx(address))
            except Exception:  # el nodo no respondió: se intenta en la siguiente pasada
                log.warning("No pude leer el origen de %s", address, exc_info=True)
                failed += 1
                continue
            with self.pool.connection() as conn:
                conn.execute(
                    "INSERT INTO wallet_funders (chain, address, funder, checked_at) VALUES (%s, %s, %s, %s) "
                    "ON CONFLICT (chain, address) DO UPDATE SET funder = EXCLUDED.funder, checked_at = EXCLUDED.checked_at",
                    (self.chain, address, funder, _now(now)),
                )
            found += funder is not None
        # Si una wallet nueva resultó fondeada por una cuenta de la lista negra,
        # sus votos dejan de contar: se recalcula.
        if found and self._touches_blacklist(todo):
            self._recount()
        return {"checked": len(todo) - failed, "with_funder": found, "failed": failed}

    def _touches_blacklist(self, addresses: list[str]) -> bool:
        with self.pool.connection() as conn:
            return conn.execute(
                "SELECT EXISTS (SELECT 1 FROM wallet_funders f JOIN funder_blacklist b "
                "ON b.chain = f.chain AND b.funder = f.funder WHERE f.chain = %s AND f.address = ANY(%s)) AS hit",
                (self.chain, addresses),
            ).fetchone()["hit"]

    def warn(self, actor: dict | None, addresses: list[str], reason: str, case: str = "",
             now: datetime | None = None) -> dict:
        """La única advertencia: cada wallet del grupo la ve al entrar al foro.
        Sus votos siguen contando. El registro público dice a cuántas wallets se
        advirtió, sin direcciones ni motivo; el equipo lo lee completo."""
        now = _now(now)
        actor = self.forum._require(actor, "moderator", now)
        reason = _text(reason, "The reason", 3, 500)
        addresses = self._addresses(addresses)
        warned = 0
        with self.pool.connection() as conn:
            for address in addresses:
                row = conn.execute(
                    "INSERT INTO wallet_sanctions (chain, address, warned_at, warn_reason, case_label, updated_by) "
                    "VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT (chain, address) DO UPDATE SET "
                    "warned_at = COALESCE(wallet_sanctions.warned_at, EXCLUDED.warned_at), "
                    "warn_reason = COALESCE(wallet_sanctions.warn_reason, EXCLUDED.warn_reason) "
                    "WHERE wallet_sanctions.warned_at IS NULL RETURNING address",
                    (self.chain, address, now, reason, case[:120], actor["id"]),
                ).fetchone()
                warned += row is not None
            self.forum._log(conn, now, actor, "warn_wallets", "wallet", None, reason,
                            {"addresses": addresses, "case": case[:120], "new": warned})
        return {"warned": warned, "already": len(addresses) - warned}

    def ban(self, actor: dict | None, addresses: list[str], reason: str, case: str = "",
            funder: str | None = None, require_warning: bool = True, now: datetime | None = None) -> dict:
        """La expulsión, sin segunda oportunidad. Solo el admin.

        Pide que cada wallet ya tenga su advertencia (salvo `require_warning`
        apagado, para un caso evidente que el admin decida). Con `funder`, esa
        cuenta va también a la lista negra. Después se recalcula todo, porque
        los votos de una wallet expulsada dejan de contar desde siempre.
        """
        now = _now(now)
        actor = self.forum._require(actor, "admin", now)
        reason = _text(reason, "The reason", 3, 500)
        addresses = self._addresses(addresses, allow_empty=funder is not None)
        if funder is not None and not _ADDRESS.match(funder):
            raise ForumError(422, "bad_address", "That funder doesn't look like an XRPL address")
        if funder is not None and funder in self.common_funders:
            raise ForumError(409, "common_funder", "That account funds many real fans (exchange or faucet): it can't be blacklisted")
        if any(a in self.forum.admin_wallets for a in addresses):
            raise ForumError(403, "is_admin", "The admin can't be banned")
        with self.pool.connection() as conn:
            if require_warning and addresses:
                unwarned = [r["a"] for r in conn.execute(
                    "SELECT a FROM unnest(%s::text[]) a WHERE NOT EXISTS (SELECT 1 FROM wallet_sanctions s "
                    "WHERE s.chain = %s AND s.address = a AND s.warned_at IS NOT NULL)",
                    (addresses, self.chain),
                )]
                if unwarned:
                    raise ForumError(409, "not_warned",
                                     f"Warn these wallets first: {', '.join(unwarned[:5])}"
                                     + ("…" if len(unwarned) > 5 else ""))
            for address in addresses:
                conn.execute(
                    "INSERT INTO wallet_sanctions (chain, address, banned_at, ban_reason, case_label, updated_by) "
                    "VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT (chain, address) DO UPDATE SET "
                    "banned_at = COALESCE(wallet_sanctions.banned_at, EXCLUDED.banned_at), "
                    "ban_reason = COALESCE(wallet_sanctions.ban_reason, EXCLUDED.ban_reason), "
                    "case_label = EXCLUDED.case_label, updated_by = EXCLUDED.updated_by",
                    (self.chain, address, now, reason, case[:120], actor["id"]),
                )
                # Fuera del foro también: sus sesiones abiertas se cierran.
                conn.execute(
                    "UPDATE forum_sessions s SET revoked_at = %s FROM forum_members m "
                    "WHERE m.id = s.member_id AND m.chain = %s AND m.address = %s AND s.revoked_at IS NULL",
                    (now, self.chain, address),
                )
            if funder is not None:
                conn.execute(
                    "INSERT INTO funder_blacklist (chain, funder, reason, created_at, created_by) "
                    "VALUES (%s, %s, %s, %s, %s) ON CONFLICT (chain, funder) DO NOTHING",
                    (self.chain, funder, reason, now, actor["id"]),
                )
            self.forum._log(conn, now, actor, "ban_wallets", "wallet", None, reason,
                            {"addresses": addresses, "case": case[:120], "funder": funder})
        summary = self._recount()
        return {"banned": len(addresses), "funder_blacklisted": funder is not None, "recount": summary}

    def lift(self, actor: dict | None, address: str, reason: str, now: datetime | None = None) -> dict:
        """Deshacer una sanción puesta por error (solo el admin). La pena es
        definitiva para quien sí la merece; esto es para equivocaciones del
        equipo, como un grupo mal armado. Queda en el registro."""
        now = _now(now)
        actor = self.forum._require(actor, "admin", now)
        reason = _text(reason, "The reason", 3, 500)
        with self.pool.connection() as conn:
            row = conn.execute(
                "DELETE FROM wallet_sanctions WHERE chain = %s AND address = %s RETURNING banned_at",
                (self.chain, address),
            ).fetchone()
            if row is None:
                raise ForumError(404, "not_found", "That wallet has no sanction")
            self.forum._log(conn, now, actor, "lift_sanction", "wallet", None, reason,
                            # Qué se quitó: una advertencia no se cuenta en público (forum.log).
                            {"address": address, "was": "banned" if row["banned_at"] is not None else "warned"})
        return {"lifted": True, "recount": self._recount() if row["banned_at"] is not None else None}

    def unlist(self, actor: dict | None, funder: str, reason: str, now: datetime | None = None) -> dict:
        """Sacar una cuenta de la lista negra por error (solo el admin)."""
        now = _now(now)
        actor = self.forum._require(actor, "admin", now)
        reason = _text(reason, "The reason", 3, 500)
        with self.pool.connection() as conn:
            row = conn.execute("DELETE FROM funder_blacklist WHERE chain = %s AND funder = %s RETURNING funder",
                               (self.chain, funder)).fetchone()
            if row is None:
                raise ForumError(404, "not_found", "That account isn't on the blacklist")
            self.forum._log(conn, now, actor, "unlist_funder", "wallet", None, reason, {"funder": funder})
        return {"unlisted": True, "recount": self._recount()}

    # ================= Ayudas =================

    @staticmethod
    def _addresses(addresses: list[str], allow_empty: bool = False) -> list[str]:
        clean = sorted({(a or "").strip() for a in addresses or [] if (a or "").strip()})
        if not clean and not allow_empty:
            raise ForumError(422, "no_wallets", "Name at least one wallet")
        if len(clean) > 500:
            raise ForumError(422, "too_many", "At most 500 wallets at a time")
        bad = [a for a in clean if not _ADDRESS.match(a)]
        if bad:
            raise ForumError(422, "bad_address", f"That doesn't look like an XRPL address: {bad[0]}")
        return clean

    def _recount(self) -> dict | None:
        if self.rebuild is None:
            return None
        started = datetime.now(timezone.utc)
        summary = self.rebuild()
        log.info("Recalculado por una sanción en %.1f s: %s",
                 (datetime.now(timezone.utc) - started).total_seconds(), summary)
        return summary
