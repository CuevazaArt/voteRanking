"""Las imágenes de los fans contra PostgreSQL de verdad y un almacén en memoria."""

from __future__ import annotations

import io
import threading
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from conftest import vote
from voteranking_indexer import images as module
from voteranking_indexer.api import create_app
from voteranking_indexer.config import Settings
from voteranking_indexer.forum import Forum, ForumError
from voteranking_indexer.images import ImageRules, Images, prepare
from voteranking_indexer.storage import PUBLIC_CACHE_SECONDS, R2Storage

ADMIN = "rFundadorAdminXXXXXXXXXXXXXXX"
MOD = "rModeradoraXXXXXXXXXXXXXXXXXXX"
ANA = "rFanAnaXXXXXXXXXXXXXXXXXXXXXXX"
LEO = "rFanLeoXXXXXXXXXXXXXXXXXXXXXXX"
NOW = datetime.now(timezone.utc).replace(microsecond=0)
OLD = NOW - timedelta(days=20)
SITE = "https://images.example.org"
RULES = ImageRules()


class Memory:
    """Un almacén de mentira: lo mismo que R2, en dos diccionarios."""

    def __init__(self) -> None:
        self.files: dict[tuple[str, str], bytes] = {}
        self.down = False

    def _up(self) -> None:
        if self.down:
            raise OSError("no contesta")

    def put(self, place, key, data):
        self._up()
        self.files[place, key] = data

    def get(self, place, key):
        self._up()
        return self.files[place, key]

    def delete(self, place, key):
        self._up()
        self.files.pop((place, key), None)

    def places(self) -> list[str]:
        return sorted(place for place, _ in self.files)


def picture(size=(400, 300), color=(200, 40, 90), fmt="JPEG", **save) -> bytes:
    out = io.BytesIO()
    Image.new("RGB", size, color).save(out, fmt, **save)
    return out.getvalue()


def fails(call, *args, **kwargs) -> str:
    with pytest.raises(ForumError) as exc:
        call(*args, **kwargs)
    return exc.value.code


@pytest.fixture
def storage():
    return Memory()


@pytest.fixture
def forum(store, magos):
    # Ana y Leo votaron con un voto contado; así pueden subir imágenes.
    assert store.record_vote(vote("A1", ANA, "merlin", "2026-07-02 10:00"))
    assert store.record_vote(vote("L1", LEO, "faust", "2026-07-02 11:00"))
    return Forum(store.pool, admin_wallets=(ADMIN,))


@pytest.fixture
def images(forum, storage):
    return Images(forum.pool, forum, storage=storage, base_url=SITE, kinds=("avatar", "fan_art"))


def enter(forum, address, since=OLD) -> dict:
    with forum.pool.connection() as conn:
        token = forum._open_session(conn, address, "receipt", since)["token"]
    return {**forum.session(token, since), "token": token}


def new_post(forum, member) -> int:
    return forum.create_thread(member, "discussion", "Drawing contest", "Look at my wizard", now=NOW)["posts"][0]["id"]


def seen(images, forum, post_id, viewer) -> dict | None:
    with forum.pool.connection() as conn:
        tid = conn.execute("SELECT thread_id FROM forum_posts WHERE id = %s", (post_id,)).fetchone()["thread_id"]
    posts = forum.thread(tid, viewer)["posts"]
    images.attach(posts, viewer)
    return next(p for p in posts if p["id"] == post_id).get("image")


# ================= El archivo =================

def test_what_we_keep_is_a_new_file_without_hidden_data():
    exif = Image.Exif()
    exif[0x010F] = "MarcaDeCamara"
    exif.get_ifd(0x8825)[2] = (19.0, 25.0, 57.0)  # GPS: una latitud de ejemplo
    original = picture((900, 600), exif=exif, comment=b"secreto")
    assert b"MarcaDeCamara" in original and b"secreto" in original
    kept = prepare(original, "fan_art", RULES)
    assert b"MarcaDeCamara" not in kept.data and b"secreto" not in kept.data
    again = Image.open(io.BytesIO(kept.data))
    assert again.format == "WEBP" and dict(again.getexif()) == {}
    assert not {"exif", "xmp", "icc_profile", "comment"} & set(again.info)
    assert (kept.width, kept.height) == (900, 600)


def test_the_phone_photo_comes_out_upright_and_the_avatar_square():
    exif = Image.Exif()
    exif[0x0112] = 6  # guardada de lado
    assert prepare(picture((800, 400), exif=exif), "fan_art", RULES).height == 800
    kept = prepare(picture((3000, 1500)), "avatar", RULES)
    assert (kept.width, kept.height) == (256, 256)


def test_a_big_drawing_is_reduced_and_transparency_is_flattened():
    kept = prepare(picture((3200, 1600), fmt="PNG"), "fan_art", RULES)
    assert (kept.width, kept.height) == (1600, 800)
    see_through = io.BytesIO()
    Image.new("RGBA", (200, 200), (255, 0, 0, 0)).save(see_through, "PNG")
    flat = Image.open(io.BytesIO(prepare(see_through.getvalue(), "fan_art", RULES).data))
    assert flat.mode == "RGB" and min(flat.getpixel((5, 5))) > 250  # el rojo escondido no pasa


def test_only_real_jpg_png_and_webp_get_in():
    for fmt in ("JPEG", "PNG", "WEBP"):
        assert prepare(picture(fmt=fmt), "fan_art", RULES).data[8:12] == b"WEBP"
    for bad in (b"", b"GIF89a" + b"0" * 200, b"<svg xmlns='http://www.w3.org/2000/svg'/>", picture(fmt="GIF"),
                picture(fmt="TIFF"), picture()[:200], b"\xff\xd8\xff" + b"<script>" * 40):
        assert fails(prepare, bad, "fan_art", RULES) == "image_bad"


def test_sizes_that_do_not_fit_are_refused():
    assert fails(prepare, b"x" * (RULES.max_bytes + 1), "avatar", RULES) == "image_too_big"
    assert fails(prepare, picture((100, 900)), "avatar", RULES) == "image_too_small"
    # Pocos bytes, muchísimos puntos: se rechaza antes de abrirla.
    assert fails(prepare, picture((9000, 9000), fmt="PNG"), "avatar", RULES) == "image_too_large"
    assert not module._one_at_a_time.locked()


def test_a_broken_color_profile_does_not_stop_the_image():
    assert prepare(picture(icc_profile=b"no soy un perfil"), "fan_art", RULES).width == 400


# ================= Subir =================

def test_everything_waits_and_only_its_author_and_the_admin_see_it(images, forum, storage):
    ana, leo, admin = enter(forum, ANA), enter(forum, LEO), enter(forum, ADMIN)
    post = new_post(forum, ana)
    up = images.upload(ana, "fan_art", picture(), declared=True, alt="  A wizard\n on a hill ", post_id=post, now=NOW)
    assert up["status"] == "waiting" and up["alt"] == "A wizard on a hill" and "url" not in up
    assert storage.places() == ["review"]
    assert seen(images, forum, post, None) is None and seen(images, forum, post, leo) is None
    assert seen(images, forum, post, ana)["status"] == "waiting"
    assert seen(images, forum, post, admin)["status"] == "waiting"
    assert images.file(ana, up["id"]) == images.file(admin, up["id"]) == next(iter(storage.files.values()))
    assert fails(images.file, leo, up["id"]) == fails(images.file, None, up["id"]) == "not_found"


def test_in_the_alpha_only_the_admin_reviews(images, forum):
    ana, admin = enter(forum, ANA), enter(forum, ADMIN)
    forum.set_role(admin, MOD, "moderator")
    mod = enter(forum, MOD)
    up = images.upload(ana, "avatar", picture(), declared=True, now=NOW)
    for who in (ana, mod, None):
        with pytest.raises(ForumError):
            images.tray(who)
        with pytest.raises(ForumError):
            images.decide(who, up["id"], "publish")
    assert fails(images.file, mod, up["id"]) == "not_found"
    assert images.tray(admin)["counts"] == {"waiting": 1, "published": 0, "sealed": 0}


def test_who_can_upload(images, forum, store):
    ana, new = enter(forum, ANA), enter(forum, LEO, since=NOW - timedelta(days=2))
    no_votes = enter(forum, MOD)
    assert fails(images.upload, None, "avatar", picture(), declared=True) == "login_required"
    assert fails(images.upload, ana, "avatar", picture(), declared=False, now=NOW) == "image_not_declared"
    assert fails(images.upload, new, "avatar", picture(), declared=True, now=NOW) == "images_new"
    assert fails(images.upload, no_votes, "avatar", picture(), declared=True, now=NOW) == "images_new"
    assert fails(images.upload, {**ana, "age_range": None}, "avatar", picture(), declared=True, now=NOW) == "age_required"
    images.upload(new, "avatar", picture(), declared=True, now=NOW + timedelta(days=6))


def test_three_a_day_even_if_removed(images, forum, storage):
    ana = enter(forum, ANA)
    for _ in range(3):
        images.upload(ana, "avatar", picture(), declared=True, now=NOW)
    assert storage.places() == ["review"]  # cada foto nueva reemplaza a la que esperaba
    images.withdraw(ana, "avatar", now=NOW)
    assert storage.files == {}
    assert fails(images.upload, ana, "avatar", picture(), declared=True, now=NOW) == "images_day"
    images.upload(ana, "avatar", picture(), declared=True, now=NOW + timedelta(hours=25))


def test_the_line_has_an_end(images, forum):
    images.rules = ImageRules(max_waiting=1)
    images.upload(enter(forum, ANA), "avatar", picture(), declared=True, now=NOW)
    assert fails(images.upload, enter(forum, LEO), "avatar", picture(), declared=True, now=NOW) == "images_full"


def test_fan_art_hangs_from_a_post_of_ones_own(images, forum, storage):
    ana, leo = enter(forum, ANA), enter(forum, LEO)
    post = new_post(forum, ana)
    send = lambda who, post_id, alt="A wizard": images.upload(  # noqa: E731
        who, "fan_art", picture(), declared=True, alt=alt, post_id=post_id, now=NOW)
    assert fails(send, leo, post) == "not_found"
    assert fails(send, ana, 999_999) == "not_found"
    assert fails(send, ana, post, " ") == "image_alt"
    send(ana, post)
    assert fails(send, ana, post) == "image_exists"
    assert storage.places() == ["review"]


# ================= Revisar =================

def test_approved_goes_public_and_leaves_the_private_bucket(images, forum, storage):
    ana, admin = enter(forum, ANA), enter(forum, ADMIN)
    post = new_post(forum, ana)
    up = images.upload(ana, "fan_art", picture(), declared=True, alt="A wizard", post_id=post, now=NOW)
    done = images.decide(admin, up["id"], "publish", now=NOW)
    assert storage.places() == ["public"]
    key = next(iter(storage.files))[1]
    assert key.startswith("fan-art/") and ANA not in key
    assert done["url"] == f"{SITE}/{key}" == seen(images, forum, post, None)["url"]
    assert fails(images.decide, admin, up["id"], "publish", now=NOW) == "image_decided"
    assert images.sweep(NOW + timedelta(days=1)) == 0 and storage.places() == ["public"]  # lo vivo no se barre


def test_rejected_is_erased_and_only_its_author_knows_why(images, forum, storage):
    ana, admin = enter(forum, ANA), enter(forum, ADMIN)
    post = new_post(forum, ana)
    up = images.upload(ana, "fan_art", picture(), declared=True, alt="A wizard", post_id=post, now=NOW)
    assert fails(images.decide, admin, up["id"], "reject", "because", now=NOW) == "bad_reason"
    images.decide(admin, up["id"], "reject", "logo", now=NOW)
    assert storage.files == {}
    assert seen(images, forum, post, ana) == {"id": up["id"], "status": "rejected", "reason": "logo"}
    assert seen(images, forum, post, None) is None
    assert not [e for e in forum.log() if e["target_kind"] == "image"]  # no llegó a publicarse: no se anuncia
    images.upload(ana, "fan_art", picture(), declared=True, alt="Another one", post_id=post, now=NOW)


def test_a_published_image_can_be_taken_down(images, forum, storage):
    ana, admin = enter(forum, ANA), enter(forum, ADMIN)
    up = images.upload(ana, "avatar", picture(), declared=True, now=NOW)
    images.decide(admin, up["id"], "publish", now=NOW)
    images.decide(admin, up["id"], "remove", "other_people", now=NOW)
    assert storage.files == {} and images.avatars([ANA]) == {}
    entry = forum.log()[0]
    assert (entry["action"], entry["details"]) == ("image_removed", {"category": "other_people"})
    assert ANA not in str(entry)
    assert images.photo(ana)["latest"]["reason"] == "other_people"


@pytest.mark.parametrize("published", [False, True])
def test_possible_child_abuse_is_sealed_not_shown_and_not_erased(images, forum, storage, published):
    ana, admin = enter(forum, ANA), enter(forum, ADMIN)
    up = images.upload(ana, "avatar", picture(), declared=True, now=NOW)
    if published:
        images.decide(admin, up["id"], "publish", now=NOW)
    images.decide(admin, up["id"], "remove" if published else "reject", "child_abuse", now=NOW)
    images.sweep(NOW + timedelta(days=400))
    assert storage.places() == ["review"]
    assert fails(images.file, admin, up["id"]) == "not_found"
    assert images.avatars([ANA]) == {} and images.tray(admin)["images"] == []
    assert images.tray(admin)["counts"]["sealed"] == 1
    assert images.photo(ana)["latest"] == {"id": up["id"], "status": "rejected", "reason": "other"}
    assert "child_abuse" not in str(forum.log())
    assert fails(images.upload, ana, "avatar", picture(), declared=True, now=NOW + timedelta(days=9)) == "images_blocked"
    forum.delete_account(ana, NOW)
    images.sweep(NOW)
    with forum.pool.connection() as conn:
        assert conn.execute("SELECT sealed_from FROM fan_images").fetchone()["sealed_from"] == ANA
    assert storage.places() == ["review"]


def test_the_new_photo_replaces_the_old_one_only_when_approved(images, forum, storage):
    ana, admin = enter(forum, ANA), enter(forum, ADMIN)
    first = images.upload(ana, "avatar", picture(), declared=True, now=NOW)
    images.decide(admin, first["id"], "publish", now=NOW)
    old = images.avatars([ANA, LEO])
    second = images.upload(ana, "avatar", picture(color=(1, 2, 3)), declared=True, now=NOW)
    assert images.avatars([ANA]) == old and list(old) == [ANA]
    assert images.photo(ana)["latest"]["status"] == "waiting"
    images.decide(admin, second["id"], "publish", now=NOW)
    assert images.avatars([ANA]) != old and storage.places() == ["public"]
    images.withdraw(ana, "avatar", now=NOW)
    assert storage.files == {} and images.photo(ana) == {"url": None, "latest": None}


def test_the_wait_can_be_lifted_later_for_fans_with_good_ones(images, forum, storage):
    ana, admin = enter(forum, ANA), enter(forum, ADMIN)
    images.rules = ImageRules(trusted_after=1)
    first = images.upload(ana, "avatar", picture(), declared=True, now=NOW)
    assert first["status"] == "waiting"
    images.decide(admin, first["id"], "publish", now=NOW)
    second = images.upload(ana, "avatar", picture(), declared=True, now=NOW)
    assert second["status"] == "published"
    images.decide(admin, second["id"], "remove", "logo", now=NOW)
    assert images.upload(ana, "avatar", picture(), declared=True, now=NOW)["status"] == "waiting"


# ================= Borrar de verdad =================

def test_the_image_goes_with_its_post(images, forum, storage):
    ana, admin = enter(forum, ANA), enter(forum, ADMIN)
    post = new_post(forum, ana)
    up = images.upload(ana, "fan_art", picture(), declared=True, alt="A wizard", post_id=post, now=NOW)
    images.decide(admin, up["id"], "publish", now=NOW)
    forum.moderate(admin, "post", post, "hide", "let me check", now=NOW)
    assert seen(images, forum, post, None) is None and storage.places() == ["public"]
    forum.moderate(admin, "post", post, "restore", "it is fine", now=NOW)
    assert seen(images, forum, post, None)["url"]
    forum.delete_own_post(ana, post, now=NOW)
    assert seen(images, forum, post, ana) is None
    images.sweep(NOW)
    assert storage.files == {}


def test_a_post_removed_for_child_abuse_seals_its_image(images, forum, storage):
    ana, admin = enter(forum, ANA), enter(forum, ADMIN)
    post = new_post(forum, ana)
    up = images.upload(ana, "fan_art", picture(), declared=True, alt="A wizard", post_id=post, now=NOW)
    images.decide(admin, up["id"], "publish", now=NOW)
    forum.moderate(admin, "post", post, "remove", "reported", category="child_abuse", now=NOW)
    images.sweep(NOW)
    assert storage.places() == ["review"] and images.tray(admin)["counts"]["sealed"] == 1


def test_closing_the_account_erases_its_images(images, forum, storage):
    ana, admin = enter(forum, ANA), enter(forum, ADMIN)
    post = new_post(forum, ana)  # con un mensaje escrito, su fila se queda
    images.decide(admin, images.upload(ana, "avatar", picture(), declared=True, now=NOW)["id"], "publish", now=NOW)
    images.upload(ana, "fan_art", picture(), declared=True, alt="A wizard", post_id=post, now=NOW)
    leo = enter(forum, LEO)  # sin nada escrito, se borra entera
    images.upload(leo, "avatar", picture(), declared=True, now=NOW)
    assert len(storage.files) == 3
    forum.delete_account(ana, NOW)
    forum.delete_account(leo, NOW)
    images.sweep(NOW)
    assert storage.files == {}


def test_if_the_storage_does_not_answer_nothing_is_lost(images, forum, storage):
    ana, admin = enter(forum, ANA), enter(forum, ADMIN)
    storage.down = True
    assert fails(images.upload, ana, "avatar", picture(), declared=True, now=NOW) == "images_down"
    storage.down = False
    up = images.upload(ana, "avatar", picture(), declared=True, now=NOW)
    storage.down = True
    assert fails(images.decide, admin, up["id"], "publish", now=NOW) == "images_down"
    images.withdraw(ana, "avatar", now=NOW)  # quitarla funciona igual: el archivo se borra después
    assert len(storage.files) == 1
    storage.down = False
    images.sweep(NOW)
    assert storage.files == {}


def test_a_file_cut_halfway_is_swept_later(images, forum, storage, monkeypatch):
    ana = enter(forum, ANA)

    def cut(*_args):
        raise KeyboardInterrupt

    monkeypatch.setattr(images, "_trusted", cut)
    with pytest.raises(KeyboardInterrupt):
        images.upload(ana, "avatar", picture(), declared=True, now=NOW)
    assert storage.places() == ["review"]
    images.sweep(NOW + timedelta(minutes=5))
    assert storage.places() == ["review"]  # podría ser una subida en curso
    images.sweep(NOW + timedelta(hours=2))
    assert storage.files == {}


# ================= Apagado, y la API =================

READY = dict(images=("avatar", "fan_art"), images_filter_on=True, images_url=SITE, r2_account="cuenta",
             r2_bucket_review="vr-revision", r2_bucket_public="vr-publico", r2_key_id="id", r2_secret="secreta")


def settings(**changes) -> Settings:
    return Settings(project_account="rProyecto", xrpl_url="", cost_unit_drops=1000, poll_seconds=5, **changes)


def test_it_stays_off_while_a_single_piece_is_missing(monkeypatch):
    assert settings(**READY).images_missing() == []
    for name, empty in (("images", ()), ("images_filter_on", False), ("images_url", ""), ("r2_account", ""),
                        ("r2_bucket_review", ""), ("r2_bucket_public", ""), ("r2_key_id", ""), ("r2_secret", "")):
        assert settings(**{**READY, name: empty}).images_missing(), name
    for url in ("https://pub-123.r2.dev", "http://images.example.org", "https://voteranking.vercel.app",
                "https://images.example.org/fotos"):
        assert settings(**{**READY, "images_url": url}).images_missing(), url
    assert settings(**{**READY, "r2_bucket_public": "vr-revision"}).images_missing()
    for name in ("VR_IMAGENES", "VR_IMAGENES_FILTRO", "VR_R2_CLAVE_SECRETA"):
        monkeypatch.delenv(name, raising=False)
    fresh = Settings.from_env()
    assert fresh.images == () and fresh.image_storage() is None and fresh.images_trusted_after is None
    monkeypatch.setenv("VR_IMAGENES_FILTRO", "1")
    assert Settings.from_env().images_filter_on is False  # hay que escribir "encendido"
    assert "secreta" not in repr(settings(**READY))


def client(forum, store, images=None, **changes) -> TestClient:
    return TestClient(create_app(store, settings(**changes), forum=forum, images=images))


def auth(member) -> dict:
    return {"Authorization": f"Bearer {member['token']}"}


def test_off_nothing_can_be_uploaded_and_nothing_is_offered(forum, store):
    api = client(forum, store)
    ana = enter(forum, ANA, since=NOW)
    me = api.get("/jury-room/me", headers=auth(ana)).json()
    assert me["account"]["images"] is None and me["member"]["photo"] is None
    res = api.post("/jury-room/account/photo?declared=true", content=picture(), headers=auth(ana))
    assert (res.status_code, res.json()["error"]) == (404, "images_off")


def test_the_whole_trip_through_the_api(images, forum, store, storage):
    api = client(forum, store, images)
    ana, admin = enter(forum, ANA, since=NOW - timedelta(days=8)), enter(forum, ADMIN, since=NOW)
    offered = api.get("/jury-room/me", headers=auth(ana)).json()["account"]["images"]
    assert offered["kinds"] == ["avatar", "fan_art"] and offered["per_day"] == 3 and offered["all_reviewed"]
    assert offered["blocked"] is None
    leo = enter(forum, LEO, since=NOW)
    assert api.get("/jury-room/me", headers=auth(leo)).json()["account"]["images"]["blocked"] == "images_new"
    assert api.post("/jury-room/account/photo", content=picture(), headers=auth(ana)).json()["error"] == "image_not_declared"
    big = api.post("/jury-room/account/photo?declared=true", content=b"x" * (RULES.max_bytes + 1), headers=auth(ana))
    assert (big.status_code, big.json()["error"]) == (413, "image_too_big")
    sent = api.post("/jury-room/account/photo?declared=true", content=picture(), headers=auth(ana)).json()["photo"]
    assert sent["url"] is None and sent["latest"]["status"] == "waiting"
    tid = api.post("/jury-room/threads", json={"title": "Drawing contest", "body": "Look"}, headers=auth(ana)).json()["id"]
    post = api.get(f"/jury-room/threads/{tid}").json()["posts"][0]["id"]
    art = api.post(f"/jury-room/posts/{post}/image?declared=true&alt=A%20wizard", content=picture(), headers=auth(ana))
    assert art.json()["status"] == "waiting"
    assert "image" not in api.get(f"/jury-room/threads/{tid}").json()["posts"][0]

    tray = api.get("/jury-room/moderation/images", headers=auth(admin)).json()
    assert [i["kind"] for i in tray["images"]] == ["avatar", "fan_art"]
    assert api.get("/jury-room/moderation/images", headers=auth(ana)).status_code == 403
    for i in tray["images"]:
        file = api.get(f"/jury-room/images/{i['id']}/file", headers=auth(admin))
        assert file.headers["content-type"] == "image/webp" and "no-store" in file.headers["cache-control"]
        assert api.get(f"/jury-room/images/{i['id']}/file").status_code == 404
        api.post(f"/jury-room/moderation/images/{i['id']}", json={"decision": "publish"}, headers=auth(admin))
    assert api.get("/identities", params={"v": "2", "wallets": f"{ANA},{LEO}"}).json()["identities"][ANA]["photo"].startswith(SITE)
    assert api.get(f"/jury-room/threads/{tid}").json()["posts"][0]["image"]["url"].startswith(SITE)

    assert api.delete("/jury-room/account/photo", headers=auth(ana)).json()["photo"] == {"url": None, "latest": None}
    assert "photo" not in api.get("/identities", params={"v": "2", "wallets": ANA}).json()["identities"][ANA]
    api.delete(f"/jury-room/posts/{post}", headers=auth(ana))
    assert storage.files == {}


def test_deleting_the_account_from_the_site_erases_its_photo(images, forum, store, storage):
    ana = enter(forum, ANA)
    images.upload(ana, "avatar", picture(), declared=True, now=NOW)
    assert client(forum, store, images).delete("/jury-room/account", headers=auth(ana)).json() == {"member": None}
    assert storage.files == {}


def test_under_13_the_account_and_its_photo_go_away(images, forum, store, storage):
    api = client(forum, store, images)
    ana = enter(forum, ANA, since=NOW - timedelta(days=40))
    images.upload(ana, "avatar", picture(), declared=True, now=NOW)
    with forum.pool.connection() as conn:  # contestó hace más de 30 días
        conn.execute("UPDATE forum_members SET age_set_at = %s", (NOW - timedelta(days=40),))
        conn.execute("UPDATE forum_sessions SET expires_at = %s", (NOW + timedelta(days=1),))
    assert api.post("/jury-room/account/age", json={"years": 12}, headers=auth(ana)).json() == {"member": None}
    assert storage.files == {}


# ================= El adaptador de R2, contra un S3 de mentira =================

def test_the_r2_adapter_speaks_s3():
    files, headers = {}, {}

    class Fake(BaseHTTPRequestHandler):
        def do_PUT(self):
            files[self.path] = self.rfile.read(int(self.headers["Content-Length"]))
            headers[self.path] = dict(self.headers)
            self._answer(200)

        def do_GET(self):
            self._answer(200 if self.path in files else 404, files.get(self.path, b""))

        def do_DELETE(self):
            files.pop(self.path, None)
            self._answer(204)

        def _answer(self, status, body=b""):
            self.send_response(status)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *_args):
            pass

    server = HTTPServer(("127.0.0.1", 0), Fake)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        r2 = R2Storage(f"http://127.0.0.1:{server.server_port}", "id", "secreta",
                       {"review": "vr-revision", "public": "vr-publico"})
        r2.put("review", "avatar/a.webp", b"uno")
        r2.put("public", "avatar/a.webp", b"dos")
        assert files == {"/vr-revision/avatar/a.webp": b"uno", "/vr-publico/avatar/a.webp": b"dos"}
        assert r2.get("review", "avatar/a.webp") == b"uno"
        sent = headers["/vr-publico/avatar/a.webp"]
        assert sent["Content-Type"] == "image/webp"
        assert sent["Cache-Control"] == f"public, max-age={PUBLIC_CACHE_SECONDS}"
        assert "no-store" in headers["/vr-revision/avatar/a.webp"]["Cache-Control"]
        assert "secreta" not in str(headers)
        r2.delete("public", "avatar/a.webp")
        r2.delete("public", "avatar/a.webp")
        assert list(files) == ["/vr-revision/avatar/a.webp"]
    finally:
        server.shutdown()
