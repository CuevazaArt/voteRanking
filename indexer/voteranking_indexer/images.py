"""Las imágenes de los fans: foto de avatar y fan art (docs/IMAGENES.md).

Decidido por el fundador el 21 de diciembre de 2026: se guardan en Cloudflare
R2, la foto es opcional y borrable, revisa él solo durante la alpha y todo
sigue APAGADO hasta que él abra la cuenta, tenga un dominio propio y encienda
ahí el filtro contra material de abuso infantil.

El recorrido de una imagen:

1. El fan marca que es suya y la sube. Se comprueba qué archivo es de verdad,
   se recorta o achica y se vuelve a dibujar en un archivo nuevo: los datos
   ocultos del original (cámara, fecha, ubicación) se quedan fuera, y el
   original no se guarda.
2. Espera en un cubo sin dirección pública. La ven su autor y quien revisa.
3. Si se aprueba, pasa al cubo público con el nombre de quien la hizo. Si no,
   su archivo se borra.
"""

from __future__ import annotations

import io
import logging
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from threading import Lock

from psycopg import Connection, errors
from psycopg_pool import ConnectionPool

from .forum import Forum, ForumError
from .limpio import clean_text
from .storage import Storage

log = logging.getLogger(__name__)

KINDS = ("avatar", "fan_art")
# Por qué no se publica o se quita. "child_abuse" sella el archivo.
REASONS = ("other_people", "sexual", "logo", "copy", "personal_data", "hate", "child_abuse", "other")
SEAL = "child_abuse"
# La versión del texto que el fan marca al subir (docs/legal/borrador-imagenes.md).
# Si el texto cambia, cambia también esto: así se sabe qué leyó cada quien.
DECLARATION = "2026-12-21"
TYPES = ("image/jpeg", "image/png", "image/webp")
_FORMATS = ("JPEG", "PNG", "WEBP")


@dataclass(frozen=True)
class ImageRules:
    """Todos los números de las imágenes, en un solo lugar. PROVISIONALES."""

    # Vercel corta en 4.5 MB lo que pasa por la web: no se puede subir mucho más.
    max_bytes: int = 4 * 1024 * 1024
    # Una imagen chica en bytes puede abrirse enorme en memoria.
    max_pixels: int = 25_000_000
    min_side: int = 128
    # Imágenes por fan en 24 horas, sumando fotos y fan art.
    per_day: int = 3
    # Quién puede subir: la misma antigüedad que pide un reporte para contar.
    min_age_days: int = 7
    min_counted_votes: int = 1
    # Con tantas en espera no se aceptan más: revisa una sola persona.
    max_waiting: int = 200
    # Cuántas aprobadas necesita un fan para publicar sin espera. None: en la
    # alpha todas esperan (la propuesta para después es 3).
    trusted_after: int | None = None
    # Quién revisa. "Yo solo por ahora": en la alpha, nada más el admin.
    reviewer: str = "admin"
    avatar_side: int = 256
    fan_art_side: int = 1600
    quality: int = 82
    alt: tuple[int, int] = (3, 200)


@dataclass(frozen=True)
class Picture:
    data: bytes
    width: int
    height: int


# De una en una: abrir una imagen grande ocupa mucha memoria y el servidor es chico.
_one_at_a_time = Lock()


def prepare(data: bytes, kind: str, rules: ImageRules) -> Picture:
    """La imagen lista para guardar: otra, dibujada desde los puntos de color de
    la original. De una animación queda el primer cuadro."""
    if len(data) > rules.max_bytes:
        raise ForumError(413, "image_too_big", f"The image is over {rules.max_bytes // 1024 // 1024} MB")
    if not _one_at_a_time.acquire(timeout=20):
        raise ForumError(503, "images_busy", "Too many images are arriving right now. Try again in a moment.")
    try:
        return _redraw(data, kind, rules)
    finally:
        _one_at_a_time.release()


def _redraw(data: bytes, kind: str, rules: ImageRules) -> Picture:
    from PIL import Image, ImageOps

    side = rules.avatar_side if kind == "avatar" else rules.fan_art_side
    try:
        # Se mira qué es de verdad, no qué dice ser: solo se intentan estos formatos.
        im = Image.open(io.BytesIO(data), formats=_FORMATS)
        width, height = im.size
        if width * height > rules.max_pixels:
            raise ForumError(422, "image_too_large", "The image has too many pixels")
        if min(width, height) < rules.min_side:
            raise ForumError(422, "image_too_small", f"The image needs at least {rules.min_side} pixels on each side")
        im.draft("RGB", (side, side))  # un JPEG grande se abre ya reducido
        im.load()
        im = ImageOps.exif_transpose(im)  # la foto del celular, derecha
        im = _flat_srgb(im)
        if kind == "avatar":
            im = ImageOps.fit(im, (side, side), Image.Resampling.LANCZOS)
        else:
            im.thumbnail((side, side), Image.Resampling.LANCZOS)
        clean = Image.new("RGB", im.size)
        clean.paste(im)
        out = io.BytesIO()
        clean.save(out, "WEBP", quality=rules.quality, method=4)
    except ForumError:
        raise
    except Image.DecompressionBombError as exc:
        raise ForumError(422, "image_too_large", "The image has too many pixels") from exc
    except Exception as exc:  # un archivo roto o preparado a propósito falla de muchas formas
        log.info("Imagen rechazada: %s", type(exc).__name__)
        raise ForumError(422, "image_bad", "That file isn't a JPG, PNG, or WebP image we can open") from exc
    return Picture(out.getvalue(), *clean.size)


def _flat_srgb(im):
    """Colores normales para la web y sin transparencia: lo que ve quien revisa
    es lo mismo que verán todos."""
    from PIL import Image, ImageCms

    alpha = im.convert("RGBA").getchannel("A") if im.has_transparency_data else None
    profile = im.info.get("icc_profile")
    rgb = None
    if profile and im.mode in ("RGB", "RGBA", "CMYK"):
        try:
            source = im.convert("RGB") if im.mode == "RGBA" else im
            rgb = ImageCms.profileToProfile(source, ImageCms.ImageCmsProfile(io.BytesIO(profile)),
                                            ImageCms.createProfile("sRGB"), outputMode="RGB")
        except (ImageCms.PyCMSError, OSError, ValueError):
            pass  # un perfil roto no impide ver la imagen
    if rgb is None:
        rgb = im.convert("RGB")
    if alpha is None:
        return rgb
    flat = Image.new("RGB", rgb.size, "white")
    flat.paste(rgb, mask=alpha)
    return flat


def _now(now: datetime | None) -> datetime:
    return (now or datetime.now(timezone.utc)).astimezone(timezone.utc)


def _iso(value: datetime | None) -> str | None:
    return None if value is None else value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


class Images:
    """Sin almacén o sin `kinds`, apagado: no se sube, no se ve y no se dice."""

    def __init__(self, pool: ConnectionPool, forum: Forum, *, storage: Storage | None = None,
                 base_url: str = "", kinds: tuple[str, ...] = (), rules: ImageRules | None = None) -> None:
        self.pool = pool
        self.forum = forum
        self.storage = storage
        self.base_url = base_url.rstrip("/")
        self.kinds = tuple(k for k in KINDS if k in kinds) if storage is not None and base_url else ()
        self.rules = rules or ImageRules()

    # ================= Lo que la web pregunta =================

    def describe(self) -> dict | None:
        """Qué se puede subir y con qué límites. None: apagado."""
        if not self.kinds:
            return None
        return {"kinds": list(self.kinds), "types": list(TYPES), "max_bytes": self.rules.max_bytes,
                "per_day": self.rules.per_day, "min_age_days": self.rules.min_age_days,
                "min_side": self.rules.min_side, "all_reviewed": self.rules.trusted_after is None,
                "reviewer": self.rules.reviewer}

    def offer(self, member: dict | None) -> dict | None:
        """Lo mismo, y si esta persona puede subir ahora: `blocked` dice por qué no."""
        out = self.describe()
        if out is None or member is None:
            return out
        try:
            with self.pool.connection() as conn:
                self._check(conn, member, "avatar", None, _now(None))
            return {**out, "blocked": None}
        except ForumError as exc:
            return {**out, "blocked": exc.code}

    def _on(self, kind: str) -> Storage:
        if kind not in self.kinds or self.storage is None:
            raise ForumError(404, "images_off", "Images aren't available yet")
        return self.storage

    def _reviews(self, viewer: dict | None) -> bool:
        return viewer is not None and viewer["role"] in ("admin", self.rules.reviewer)

    def _url(self, key: str) -> str:
        return f"{self.base_url}/{key}"

    def _own_state(self, row: dict) -> dict:
        """Lo que su autor ve de su imagen."""
        status = row["status"]
        out = {"id": row["id"], "status": "rejected" if status == "sealed" else status}
        if status in ("rejected", "removed", "sealed"):
            # De lo sellado no se da el motivo.
            out["reason"] = "other" if status == "sealed" else row["reason"]
        else:
            out.update(width=row["width"], height=row["height"], alt=row["alt"])
        if status == "published":
            out["url"] = self._url(row["object_key"])
        return out

    def photo(self, member: dict | None) -> dict | None:
        """La foto de quien pregunta: la publicada y, si hay, la última que mandó."""
        if member is None or "avatar" not in self.kinds:
            return None
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT id, status, object_key, width, height, alt, reason FROM fan_images "
                "WHERE member_id = %s AND kind = 'avatar' ORDER BY id DESC", (member["id"],)).fetchall()
        published = next((r for r in rows if r["status"] == "published"), None)
        # Si lo último ya es lo publicado, o lo quitó, no hay nada más que decir.
        latest = rows[0] if rows and rows[0]["status"] not in ("published", "withdrawn") else None
        return {"url": self._url(published["object_key"]) if published else None,
                "latest": self._own_state(latest) if latest else None}

    def avatars(self, addresses: list[str]) -> dict[str, str]:
        """La foto publicada de varias wallets con cuenta. Es pública."""
        if "avatar" not in self.kinds or not addresses:
            return {}
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT m.address, i.object_key FROM fan_images i JOIN forum_members m ON m.id = i.member_id "
                "WHERE i.kind = 'avatar' AND i.status = 'published' AND m.nickname IS NOT NULL "
                "AND m.chain = %s AND m.address = ANY(%s)", (self.forum.chain, addresses)).fetchall()
        return {r["address"]: self._url(r["object_key"]) for r in rows}

    def attach(self, posts: list[dict], viewer: dict | None) -> None:
        """Le pone su fan art a cada mensaje que ya va a salir. Lo oculto o
        retirado no lo lleva, y lo que espera solo lo ven su autor y quien revisa."""
        if "fan_art" not in self.kinds or not posts:
            return
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT DISTINCT ON (post_id) id, post_id, status, object_key, width, height, alt, reason "
                "FROM fan_images WHERE post_id = ANY(%s) AND status <> 'withdrawn' ORDER BY post_id, id DESC",
                ([p["id"] for p in posts],)).fetchall()
        by_post = {r["post_id"]: r for r in rows}
        reviews = self._reviews(viewer)
        for post in posts:
            row = by_post.get(post["id"])
            if row is None or post["deleted"] or post["removed"] or (post["hidden"] and not reviews):
                continue
            if row["status"] == "published" or post["mine"] or (reviews and row["status"] == "waiting"):
                post["image"] = self._own_state(row)

    # ================= Subir y quitar =================

    def upload(self, member: dict | None, kind: str, data: bytes, *, declared: bool, alt: str = "",
               post_id: int | None = None, now: datetime | None = None) -> dict:
        now = _now(now)
        storage = self._on(kind)
        member = self.forum._writer(member, now)
        if not declared:
            raise ForumError(422, "image_not_declared", "Confirm that the image is yours before uploading it")
        alt = " ".join(clean_text(alt).split()) if kind == "fan_art" else ""
        low, high = self.rules.alt
        if kind == "fan_art" and not low <= len(alt) <= high:
            raise ForumError(422, "image_alt", f"Describe the image in {low} to {high} characters")
        with self.pool.connection() as conn:
            self._check(conn, member, kind, post_id, now)
        picture = prepare(data, kind, self.rules)
        key = f"{kind.replace('_', '-')}/{secrets.token_hex(16)}.webp"
        # Se anota para borrar antes de crearlo: si algo se corta, no queda suelto.
        with self.pool.connection() as conn:
            self._trash(conn, "review", key, now + timedelta(hours=1))
        self._try(storage.put, "review", key, picture.data)
        try:
            with self.pool.connection() as conn:
                conn.execute("SELECT id FROM forum_members WHERE id = %s FOR UPDATE", (member["id"],))
                self._check(conn, member, kind, post_id, now)
                if kind == "avatar":  # una foto nueva reemplaza a la que esperaba
                    self._drop(conn, "member_id = %s AND kind = 'avatar' AND status = 'waiting'", (member["id"],), now)
                row = conn.execute(
                    "INSERT INTO fan_images (member_id, kind, post_id, object_key, width, height, alt, "
                    "declared_at, declaration, created_at) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING id",
                    (member["id"], kind, post_id, key, picture.width, picture.height, alt, now, DECLARATION, now),
                ).fetchone()
                trusted = self._trusted(conn, member)
        except (ForumError, errors.IntegrityError) as exc:
            with self.pool.connection() as conn:
                self._trash(conn, "review", key, now)
            self.sweep(now)
            if isinstance(exc, ForumError):
                raise
            raise ForumError(409, "image_exists", "That post already has an image") from exc
        if trusted:
            self._publish(row["id"], None, now)
        self.sweep(now)
        return self._one(row["id"])

    def _check(self, conn: Connection, member: dict, kind: str, post_id: int | None, now: datetime) -> None:
        """¿Puede este fan subir esta imagen ahora?"""
        rules = self.rules
        state = conn.execute(
            "SELECT m.created_at, "
            "(SELECT count(*) FROM votes v JOIN wallets w ON w.id = v.wallet_id "
            " WHERE w.chain = m.chain AND w.address = m.address AND v.accepted) AS votes, "
            "(SELECT count(*) FROM fan_images i WHERE i.member_id = m.id AND i.created_at > %s) AS today, "
            "EXISTS (SELECT 1 FROM fan_images i WHERE i.member_id = m.id AND i.status = 'sealed') AS sealed, "
            "(SELECT count(*) FROM fan_images i WHERE i.status = 'waiting') AS waiting "
            "FROM forum_members m WHERE m.id = %s", (now - timedelta(days=1), member["id"])).fetchone()
        if state is None or state["sealed"]:
            raise ForumError(403, "images_blocked", "This wallet can't upload images")
        if member["role"] != "admin" and (
                state["created_at"] > now - timedelta(days=rules.min_age_days)
                or state["votes"] < rules.min_counted_votes):
            raise ForumError(403, "images_new", f"To upload images, your account needs {rules.min_age_days} days "
                                                "and at least one counted vote")
        if state["today"] >= rules.per_day:
            raise ForumError(429, "images_day", f"You can upload {rules.per_day} images a day. Come back tomorrow.")
        if state["waiting"] >= rules.max_waiting:
            raise ForumError(503, "images_full", "There are many images waiting for review. Try again tomorrow.")
        if kind == "avatar":
            return
        post = conn.execute(
            "SELECT p.author_id, t.locked_at, "
            "EXISTS (SELECT 1 FROM fan_images i WHERE i.post_id = p.id AND i.status IN ('waiting', 'published')) AS has "
            "FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id WHERE p.id = %s "
            "AND p.deleted_at IS NULL AND p.hidden_at IS NULL AND p.folded_at IS NULL AND t.hidden_at IS NULL",
            (post_id,)).fetchone()
        if post is None or post["author_id"] != member["id"]:
            raise ForumError(404, "not_found", "That post isn't yours or was already removed")
        if post["locked_at"] is not None:
            raise ForumError(409, "locked", "This thread is closed to replies")
        if post["has"]:
            raise ForumError(409, "image_exists", "That post already has an image")

    def _trusted(self, conn: Connection, member: dict) -> bool:
        """Si ya se ganó publicar sin espera. En la alpha, nadie."""
        if self.rules.trusted_after is None or member.get("review_required_at") is not None:
            return False
        good = conn.execute(
            "SELECT count(*) FILTER (WHERE decided_by IS NOT NULL AND status IN ('published', 'withdrawn')) AS yes, "
            "count(*) FILTER (WHERE status = 'removed') AS removed FROM fan_images WHERE member_id = %s",
            (member["id"],)).fetchone()
        return good["removed"] == 0 and good["yes"] >= self.rules.trusted_after

    def withdraw(self, member: dict | None, kind: str, post_id: int | None = None,
                 now: datetime | None = None) -> None:
        """El fan quita su imagen: el archivo se borra de verdad, publicado o no.
        Funciona siempre, también en pausa o con las subidas apagadas."""
        now = _now(now)
        member = self.forum._require(member)
        with self.pool.connection() as conn:
            gone = self._drop(conn, "member_id = %s AND kind = %s AND post_id IS NOT DISTINCT FROM %s "
                                    "AND status IN ('waiting', 'published')", (member["id"], kind, post_id), now)
        if not gone:
            raise ForumError(404, "not_found", "There's no image to remove")
        self.sweep(now)

    # ================= Revisar =================

    _ROW = (
        "SELECT i.id, i.kind, i.status, i.object_key, i.width, i.height, i.alt, i.reason, i.created_at, "
        "i.decided_at, i.post_id, p.thread_id, left(p.body, 280) AS excerpt, m.address AS author, m.nickname "
        "FROM fan_images i LEFT JOIN forum_members m ON m.id = i.member_id LEFT JOIN forum_posts p ON p.id = i.post_id "
    )

    def _out(self, row: dict) -> dict:
        out = {"id": row["id"], "kind": row["kind"], "status": row["status"], "width": row["width"],
               "height": row["height"], "alt": row["alt"], "created_at": _iso(row["created_at"]),
               "decided_at": _iso(row["decided_at"]), "author": row["author"], "nickname": row["nickname"],
               "post_id": row["post_id"], "thread_id": row["thread_id"], "excerpt": row["excerpt"] or ""}
        if row["status"] == "published":
            out["url"] = self._url(row["object_key"])
        return out

    def _one(self, image_id: int) -> dict:
        with self.pool.connection() as conn:
            return self._out(conn.execute(self._ROW + "WHERE i.id = %s", (image_id,)).fetchone())

    def _reviewer(self, actor: dict | None, now: datetime) -> dict:
        return self.forum._require(actor, self.rules.reviewer, now)

    def tray(self, actor: dict | None, status: str = "waiting", before: int | None = None,
             limit: int = 20, now: datetime | None = None) -> dict:
        """La bandeja: lo que espera, de lo más viejo a lo más nuevo; lo publicado, al revés."""
        self._reviewer(actor, _now(now))
        limit = max(1, min(limit, 50))
        newest = status == "published"
        with self.pool.connection() as conn:
            counts = conn.execute("SELECT count(*) FILTER (WHERE status = 'waiting') AS waiting, "
                                  "count(*) FILTER (WHERE status = 'published') AS published, "
                                  "count(*) FILTER (WHERE status = 'sealed') AS sealed FROM fan_images").fetchone()
            rows = conn.execute(
                self._ROW + "WHERE i.status = %s AND (%s::bigint IS NULL OR i.id < %s) "
                f"ORDER BY i.id {'DESC' if newest else 'ASC'} LIMIT %s",
                ("published" if newest else "waiting", before, before, limit)).fetchall()
        return {"on": list(self.kinds), "counts": dict(counts), "reasons": list(REASONS),
                "images": [self._out(r) for r in rows]}

    def file(self, viewer: dict | None, image_id: int) -> bytes:
        """El archivo de una imagen en espera, para su autor o para quien revisa.
        Lo sellado no se le entrega a nadie desde aquí."""
        with self.pool.connection() as conn:
            row = conn.execute("SELECT member_id, kind, object_key FROM fan_images WHERE id = %s AND status = 'waiting'",
                               (image_id,)).fetchone()
        if row is None or viewer is None or not (self._reviews(viewer) or row["member_id"] == viewer["id"]):
            raise ForumError(404, "not_found", "That image doesn't exist")
        return self._try(self._on(row["kind"]).get, "review", row["object_key"])

    def decide(self, actor: dict | None, image_id: int, decision: str, reason: str = "",
               now: datetime | None = None) -> dict:
        """`publish` o `reject` lo que espera; `remove` lo ya publicado."""
        now = _now(now)
        actor = self._reviewer(actor, now)
        if decision == "publish":
            self._publish(image_id, actor, now)
        elif reason not in REASONS:
            raise ForumError(422, "bad_reason", "Choose a reason from the list")
        elif reason == SEAL:
            self._seal(image_id, "waiting" if decision == "reject" else "published", actor, now)
        else:
            was, status = ("waiting", "rejected") if decision == "reject" else ("published", "removed")
            with self.pool.connection() as conn:
                if not self._drop(conn, "id = %s AND status = %s", (image_id, was), now, status, actor, reason):
                    raise self._decided()
        if decision == "remove":
            # Lo que estuvo a la vista y se quitó queda en el registro público, sin
            # decir de quién era ni, si se selló, por qué.
            with self.pool.connection() as conn:
                self.forum._log(conn, now, actor, "image_removed", "image", image_id, "",
                                {} if reason == SEAL else {"category": reason})
        self.sweep(now)
        return self._one(image_id)

    @staticmethod
    def _decided() -> ForumError:
        return ForumError(409, "image_decided", "That image was already decided or its author removed it")

    def _publish(self, image_id: int, actor: dict | None, now: datetime) -> None:
        with self.pool.connection() as conn:
            row = conn.execute("SELECT kind, object_key FROM fan_images WHERE id = %s AND status = 'waiting'",
                               (image_id,)).fetchone()
            if row is None:
                raise self._decided()
            self._trash(conn, "public", row["object_key"], now + timedelta(hours=1))
        storage = self._on(row["kind"])
        self._try(storage.put, "public", row["object_key"], self._try(storage.get, "review", row["object_key"]))
        with self.pool.connection() as conn:
            image = conn.execute("SELECT member_id FROM fan_images WHERE id = %s AND status = 'waiting' FOR UPDATE",
                                 (image_id,)).fetchone()
            if image is None:  # su autor la quitó mientras tanto
                self._trash(conn, "public", row["object_key"], now)
            else:
                if row["kind"] == "avatar":  # la foto anterior se va
                    self._drop(conn, "member_id = %s AND kind = 'avatar' AND status = 'published'", (image["member_id"],), now)
                conn.execute("UPDATE fan_images SET status = 'published', decided_at = %s, decided_by = %s WHERE id = %s",
                             (now, actor["id"] if actor else None, image_id))
                self._trash(conn, "review", row["object_key"], now)
        if image is None:
            self.sweep(now)
            raise self._decided()

    def _seal(self, image_id: int, was: str, actor: dict | None, now: datetime) -> None:
        """Posible abuso infantil: deja de verse y se queda en el cubo sin
        dirección. No se borra, porque la ley puede pedir conservarlo para la
        denuncia, y no se vuelve a mostrar (docs/IMAGENES.md)."""
        with self.pool.connection() as conn:
            row = conn.execute("SELECT object_key FROM fan_images WHERE id = %s AND status = %s",
                               (image_id, was)).fetchone()
            if row is None:
                raise self._decided()
            if was == "published":
                self._trash(conn, "review", row["object_key"], now + timedelta(hours=1))
        if was == "published":
            if self.storage is None:
                raise ForumError(404, "images_off", "Images aren't available yet")
            self._try(self.storage.put, "review", row["object_key"],
                      self._try(self.storage.get, "public", row["object_key"]))
        with self.pool.connection() as conn:
            sealed = conn.execute(
                "UPDATE fan_images i SET status = 'sealed', reason = %s, decided_at = %s, decided_by = %s, "
                "sealed_from = (SELECT address FROM forum_members m WHERE m.id = i.member_id) "
                "WHERE id = %s AND status = %s RETURNING id",
                (SEAL, now, actor["id"] if actor else None, image_id, was)).fetchone()
            if sealed is None:
                raise self._decided()
            self._trash(conn, "public", row["object_key"], now)

    # ================= Borrar de verdad =================

    @staticmethod
    def _trash(conn: Connection, place: str, key: str, due: datetime) -> None:
        conn.execute("INSERT INTO image_trash (place, object_key, due_at) VALUES (%s, %s, %s) "
                     "ON CONFLICT (place, object_key) DO UPDATE SET due_at = EXCLUDED.due_at", (place, key, due))

    def _drop(self, conn: Connection, where: str, args: tuple, now: datetime, status: str = "withdrawn",
              actor: dict | None = None, reason: str = "") -> int:
        """Deja sin archivo las imágenes que cumplan `where` y anota sus archivos para borrarse."""
        rows = conn.execute(f"SELECT id, status, object_key FROM fan_images WHERE {where} FOR UPDATE", args).fetchall()
        for r in rows:
            self._trash(conn, "public" if r["status"] == "published" else "review", r["object_key"], now)
            conn.execute("UPDATE fan_images SET status = %s, object_key = NULL, alt = '', reason = %s, "
                         "decided_at = COALESCE(%s, decided_at), decided_by = COALESCE(%s, decided_by) WHERE id = %s",
                         (status, reason, now if actor else None, actor["id"] if actor else None, r["id"]))
        return len(rows)

    # Un archivo anotado que resultó estar en uso no se borra.
    _IN_USE = ("EXISTS (SELECT 1 FROM fan_images i WHERE i.object_key = x.object_key AND "
               "CASE WHEN x.place = 'public' THEN i.status = 'published' ELSE i.status IN ('waiting', 'sealed') END)")

    def sweep(self, now: datetime | None = None) -> int:
        """La limpieza: quita las imágenes de mensajes retirados y de cuentas
        borradas, y borra los archivos anotados. Corre al arrancar y después de
        cada cambio. Si el almacén no contesta, lo pendiente queda para la próxima."""
        if self.storage is None:
            return 0
        now = _now(now)
        try:
            return self._sweep(self.storage, now)
        except Exception:
            log.exception("La limpieza de imágenes no terminó; se repite en el siguiente cambio")
            return 0

    def _sweep(self, storage: Storage, now: datetime) -> int:
        with self.pool.connection() as conn:
            # El equipo retiró el mensaje por abuso infantil: su imagen se sella.
            to_seal = conn.execute(
                "SELECT i.id, i.status FROM fan_images i JOIN forum_posts p ON p.id = i.post_id "
                "WHERE i.status IN ('waiting', 'published') AND p.removed_at IS NOT NULL AND EXISTS ("
                " SELECT 1 FROM moderation_log l WHERE l.action = 'remove' AND l.target_kind = 'post' "
                " AND l.target_id = p.id AND l.details->>'category' = %s)", (SEAL,)).fetchall()
        for row in to_seal:
            self._seal(row["id"], row["status"], None, now)
        with self.pool.connection() as conn:
            self._drop(conn, "status IN ('waiting', 'published') AND ("
                             " EXISTS (SELECT 1 FROM forum_posts p WHERE p.id = post_id AND p.deleted_at IS NOT NULL) "
                             # Sin apodo no hay cuenta: se cerró o se borró (account.py).
                             " OR NOT EXISTS (SELECT 1 FROM forum_members m WHERE m.id = member_id AND m.nickname IS NOT NULL))",
                       (), now)
            # Lo quitado por su autor se recuerda solo mientras cuenta para el límite del día.
            conn.execute("DELETE FROM fan_images WHERE status = 'withdrawn' AND created_at < %s "
                         "AND decided_by IS NULL", (now - timedelta(days=2),))
            conn.execute(f"DELETE FROM image_trash x WHERE due_at <= %s AND {self._IN_USE}", (now,))
            due = conn.execute("SELECT place, object_key FROM image_trash WHERE due_at <= %s LIMIT 200", (now,)).fetchall()
        for row in due:
            storage.delete(row["place"], row["object_key"])
            with self.pool.connection() as conn:
                conn.execute("DELETE FROM image_trash WHERE place = %s AND object_key = %s",
                             (row["place"], row["object_key"]))
        return len(due)

    @staticmethod
    def _try(call, *args):
        """Una llamada al almacén, con un error que la web entiende si no contesta."""
        try:
            return call(*args)
        except Exception as exc:
            log.warning("El almacén de imágenes no contestó: %s", type(exc).__name__)
            raise ForumError(503, "images_down", "Image storage isn't responding. Try again in a moment.") from exc
