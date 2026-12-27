"""El sorteo de piezas únicas: Lucky Draw y sus Treasures (docs/SORTEO.md).

Diseño elegido por Juan el 26 de diciembre de 2026, con sus 18 elecciones.
APAGADO de origen: sin `VR_SORTEO=1` no se anuncia ningún sorteo, no se lee
ninguna entrada y la web no lo enseña.

Cómo funciona, en cinco pasos:

1. **Se anuncia.** Hay un sorteo por semana (la lista cierra el lunes a las
   00:00 UTC) y, al cierre de cada temporada, uno por cada tema abierto (Topic
   Treasure) y uno más (Season Crown).
2. **El fan entra con una firma.** Un pago de 1 drop a la cuenta del proyecto,
   firmado en Xaman, con dos notas: la que dice a qué sorteo entra
   (`voteRanking/draw/v1`) y el boleto dibujado con letras
   (`voteRanking/ticket/v1`). Una firma por sorteo. El sitio no cobra nada.
3. **Se cierra la lista.** Cuentan las entradas validadas antes del cierre, la
   primera de cada wallet. Cada 3 semanas de la temporada en que el fan siguió algún
   tema dan un boleto (follows.py; palabras de Juan, 27 de diciembre de 2026: "Cada
   tres semanas"); los Boosts no dan boletos. Esa cuenta no sale entera de la red,
   porque los toques y los mensajes no están ahí: por eso la lista publica cuántas
   semanas lleva cada wallet que entra, nunca en qué temas. Hace falta que el primer voto
   contado de la wallet tenga 7 días. Las wallets con el mismo origen cuentan
   como una persona y las expulsadas quedan fuera. Con menos de 5 personas no
   hay sorteo y nada se acumula. La lista se publica con su huella.
4. **La red elige.** El ledger de la suerte es el ledger de cierre más 1000
   (cerca de una hora). Su huella, junto con la de la lista, señala un boleto.
   Cualquiera puede repetir la cuenta.
5. **Nace la pieza.** La misma huella que señaló al ganador pinta su Treasure:
   una pieza 1 de 1 que vive en su Trove. No es un token, no se transfiere y no
   tiene valor económico.

Los números viven en `DrawRules` y son provisionales. Cada sorteo guarda los
suyos al anunciarse, porque van escritos en el boleto que firma cada fan.

Cuidado con las horas de Neon (store.py): `tick` casi nunca toca la base. Guarda
en memoria cuándo toca el siguiente cierre y, mientras espera un ledger, le
pregunta a la red y no a la base.
"""

from __future__ import annotations

import hashlib
import hmac
import logging
import threading
from collections import Counter
from dataclasses import asdict, dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Any, Callable

from psycopg import Connection
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

from . import engine, firma
from .actas import memo as note_memo
from .arte import MEMOS_LIMIT, memos_size
from .chains import ChainDrawEntry
from .follows import season_weeks
from .forum import BANNED_SQL, Forum, ForumError, same_person_sql
from .idiomas import BASE_LANG
from .memo import MEMO_TYPE_DRAW, MEMO_TYPE_TICKET, build_draw_memo, is_draw_id, to_hex
from .traduccion import clean_lang

log = logging.getLogger(__name__)

# Con esto empiezan el texto de la lista y la cuenta del ganador.
LIST_PREFIX = "voteRanking/draw/v1"
# La nota del acta de un cierre de temporada.
MEMO_TYPE_RECORD = "voteRanking/record/v1"
RECORD_PREFIX = "voteRanking/record/v1"
# La entrada es un pago del mínimo de la red, como el voto gratis. No es un precio.
ENTRY_DROPS = 1
# Cuántos ledgers tiene la entrada para entrar a la red (xaman.py, LEDGERS_TO_ENTER).
LEDGERS_TO_ENTER = 100
WIDTH = 38
# Si la red ya no guarda el ledger que hace falta, el sorteo se anula pasado este tiempo.
GIVE_UP = timedelta(days=3)
# Cuántas veces se intenta firmar un acta antes de dejarla para una persona.
RECORD_ATTEMPTS = 5
# Cada cuánto se vuelve a intentar firmar un acta que no se pudo firmar.
SIGN_AGAIN = timedelta(minutes=10)
# Un acta mandada se da por perdida cuando la red ya pasó su último ledger por este
# margen. El margen evita firmar otra mientras un nodo atrasado aún no ve la primera.
RECORD_MARGIN = 8
# Cuántos sorteos terminados enseña la lista pública.
RECENT = 20
# Los nombres de las piezas salen de la huella: uno de 16 por 16.
ADJECTIVES = ("Amber", "Velvet", "Lucky", "Midnight", "Golden", "Coral", "Electric", "Quiet", "Wild", "Silver",
              "Radiant", "Hidden", "Bright", "Wandering", "First", "Dancing")
THINGS = ("Comet", "Lantern", "Compass", "Feather", "Crown", "Tide", "Ember", "Kite", "Garden", "Orbit", "Mask",
          "Drum", "Harbor", "Prism", "Seed", "Bell")
MONTHS = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")

# Por qué una entrada firmada no entró a la lista.
NO_TICKET = "no_ticket"        # no junta las semanas de un boleto
TOO_NEW = "too_new"            # su primer voto contado todavía no tiene los días que se piden
NOT_IN_TOPIC = "not_in_topic"  # la pieza de un tema es para quien votó en ese tema
BANNED = "banned"              # wallet expulsada por fingir ser muchos
SAME_PERSON = "same_person"    # otra wallet con el mismo origen entró antes
NOT_FROM_SITE = "not_from_site"  # el pago no nació de una solicitud del sitio (solo si la regla lo pide)
# Por qué un sorteo se anuló.
NOT_ENOUGH = "not_enough_people"
LEDGER_GONE = "ledger_unavailable"
NETWORK_RESET = "network_reset"


@dataclass(frozen=True)
class DrawRules:
    """Los números del sorteo. PROVISIONALES: Juan los dejó así el 26 de diciembre de 2026."""

    weeks_per_ticket: int = 3    # semanas de la temporada siguiendo algún tema por cada boleto
    min_people: int = 5          # con menos personas no hay sorteo
    first_vote_days: int = 7     # antigüedad del primer voto contado de la wallet
    wait_ledgers: int = 1000     # del ledger de cierre al de la suerte: cerca de una hora
    # Con cuántos días se anuncian los sorteos del cierre de temporada. Son hasta
    # 44 firmas, así que abren antes que el semanal. Este número no lo eligió Juan.
    season_close_days: int = 14
    # Desde el sitio solo entra una cuenta que dijo tener 18 años o más. Tampoco
    # lo eligió Juan: es el lado prudente mientras lo decide (docs/SORTEO.md).
    adults_only: bool = True
    # Qué entrada vale. Juan eligió el 27 de diciembre de 2026: "Solo las del sitio". Vale
    # la que nació de una solicitud del sitio y trae su sello. Un pago mandado directo a
    # la red con la nota del sorteo no participa: no se borra ni se sanciona, y sale en la
    # lista de quienes firmaron, marcado como fuera. Apagado, valdría cualquier pago.
    site_entries_only: bool = True


def _utc(value: datetime | None) -> datetime:
    return (value or datetime.now(timezone.utc)).astimezone(timezone.utc)


def iso(value: datetime | None) -> str | None:
    """2027-01-04T00:00:00Z. Así va escrita la hora en la lista y en el acta."""
    return None if value is None else _utc(value).strftime("%Y-%m-%dT%H:%M:%SZ")


def sha256_hex(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


# ================= La cuenta que cualquiera puede repetir =================

def seal_of(draw_key: str, address: str) -> str:
    """El sello de una wallet en un sorteo: HMAC-SHA256 con la llave del sorteo (sus bytes)
    sobre la dirección de la wallet, y de eso los primeros 16 caracteres en hexadecimal.
    Con la llave publicada al cerrar, cualquiera lo recalcula."""
    return hmac.new(bytes.fromhex(draw_key), address.encode(), hashlib.sha256).hexdigest()[:16]


def ticket_ids(entry_tx: str, tickets: int) -> list[str]:
    """Los boletos de una entrada: el pago que la firmó y un número desde 1."""
    return [f"{entry_tx}:{k}" for k in range(1, tickets + 1)]


def list_text(draw_id: str, closes_at: datetime, tickets: list[str]) -> str:
    """El texto de la lista publicada: una primera línea que dice de qué sorteo es y
    cuántos boletos tiene, y después un boleto por renglón, en orden."""
    ordered = sorted(tickets)
    return "\n".join([f"{LIST_PREFIX}|{draw_id}|{iso(closes_at)}|{len(ordered)}", *ordered])


def seed_text(draw_id: str, list_hash: str, ledger_hash: str, attempt: int = 1) -> str:
    return f"{LIST_PREFIX}|{draw_id}|{list_hash}|{ledger_hash.upper()}|{attempt}"


def pick(draw_id: str, list_hash: str, ledger_hash: str, tickets: int, attempt: int = 1) -> tuple[int, str]:
    """El lugar del boleto ganador (desde 0) y la huella que lo señaló.

    Se juntan el sorteo, la huella de la lista, la del ledger de la suerte y el
    número de intento; la huella SHA-256 de ese texto, leída como un número, se
    divide entre el número de boletos, y el resto es el lugar."""
    if tickets < 1:
        raise ValueError("No hay boletos")
    found = sha256_hex(seed_text(draw_id, list_hash, ledger_hash, attempt))
    return int(found, 16) % tickets, found


def piece_name(piece_hash: str) -> str:
    """El nombre de una pieza, que sale de su huella: "Golden Lantern"."""
    raw = bytes.fromhex(piece_hash)
    return f"{ADJECTIVES[raw[26] % 16]} {THINGS[raw[27] % 16]}"


def first_ledger_at_or_after(fetch: Callable[[int | None], dict | None], when: int, latest: dict | None = None) -> int | None:
    """El primer ledger que cerró a la hora `when` (segundos Unix) o después.

    Es el ledger de cierre de una lista: una entrada cuenta si su ledger cerró
    antes. Se busca preguntando a la red por ledgers sueltos, partiendo a la mitad.
    None si la red todavía no llega a esa hora, o si ya no guarda esos ledgers."""
    latest = latest or fetch(None)
    if latest is None or latest["close_time"] < when:
        return None
    high = latest["index"]
    # Un ledger cierra cada 3 o 4 segundos: se empieza a buscar cerca de la hora.
    step = max(8, (latest["close_time"] - when) // 3 + 8)
    while True:
        low = high - step
        if low < 1:
            return None
        seen = fetch(low)
        if seen is None:
            return None
        if seen["close_time"] < when:
            break
        high, step = low, step * 2
    while high - low > 1:
        middle = (low + high) // 2
        seen = fetch(middle)
        if seen is None:
            return None
        if seen["close_time"] < when:
            low = middle
        else:
            high = middle
    return high


# ================= El boleto dibujado con letras =================

def _row(text: str) -> str:
    return "|" + ("  " + text)[:WIDTH].ljust(WIDTH) + "|"


def _day(when: datetime) -> str:
    when = _utc(when)
    return f"{MONTHS[when.month - 1]} {when.day}, {when.year}"


def draw_title(kind: str, closes_at: datetime, season: int | None = None, topic: str = "") -> str:
    """Cómo se llama un sorteo en el boleto, en inglés y solo con letras ASCII."""
    if kind == "weekly":
        return f"Week of {_day(closes_at)}"
    if kind == "crown":
        return f"Season {season} Crown" if season else "Season Crown"
    return f"Topic: {topic}"


def ticket_text(*, draw_id: str, title: str, address: str, weeks: int, tickets: int, closes_at: datetime,
                wait_ledgers: int, stub_rows: int = 8) -> str:
    """El boleto de una entrada: dice el sorteo, cuántos boletos y semanas lleva la wallet,
    cuándo cierra la lista, cómo se elige el ledger de la suerte, que el sitio no cobra
    y que el premio no tiene valor en dinero. Así la firma de cada fan también da fe de
    las reglas con las que entró. El talón del centro sale de la wallet y del sorteo."""
    rule, signs = "-" * WIDTH, " .:*+o"
    closes = _utc(closes_at)
    lines = [f".{rule}.", _row("voteRanking  *  LUCKY DRAW"), _row(title), f"|{rule}|",
             _row("I enter this draw of my own will."),
             _row(f"Tickets: {tickets}   My weeks: {weeks}"),
             _row(f"List closes {_day(closes)}, {closes:%H:%M} UTC"),
             _row(f"Lucky ledger: closing ledger +{wait_ledgers}"),
             _row("voteRanking charges nothing."),
             _row("The prize has no cash value."), f"|{rule}|"]
    base = sha256_hex(f"entry|{address}|{draw_id}").upper()
    for r in range(stub_rows):
        seed = sha256_hex(f"{base}|{r}")
        half = "".join(signs[int(ch, 16) % 6] for ch in seed[:18])
        lines.append(f"| {half}{half[::-1]} |")
    if stub_rows:
        lines.append(f"|{rule}|")
    admit = f"ADMIT ONE FAN  *  {tickets} {'TICKET' if tickets == 1 else 'TICKETS'}"
    lines += ["|" + admit.center(WIDTH) + "|", f"'{rule}'", "Signed by my wallet. Good luck!".center(WIDTH + 2).rstrip()]
    return "\n".join(lines)


def entry_memos(*, draw_id: str, title: str, address: str, weeks: int, tickets: int, closes_at: datetime,
                wait_ledgers: int, seal: str = "") -> list[dict]:
    """Las dos notas de una entrada: el boleto, que es lo que se lee al firmar, y la que
    dice a qué sorteo entra, que es la que lee el lector. Entre las dos no pasan del
    kilobyte que admite la red: si el boleto no cabe, se le quitan renglones al talón."""
    machine = build_draw_memo(draw_id, seal)
    for stub_rows in range(8, -1, -1):
        text = ticket_text(draw_id=draw_id, title=title, address=address, weeks=weeks, tickets=tickets,
                           closes_at=closes_at, wait_ledgers=wait_ledgers, stub_rows=stub_rows)
        ticket = {"Memo": {"MemoType": to_hex(MEMO_TYPE_TICKET), "MemoData": text.encode("ascii").hex().upper()}}
        if memos_size([ticket, machine]) <= MEMOS_LIMIT:
            return [ticket, machine]
    return [machine]


# ================= La imagen del acta =================
# Elegido por Juan el 27 de diciembre de 2026: "el acta en sí con lo necesario y en sí
# mismo una imagen para celebrarlo". Primero van los datos, completos y comprobables; la
# imagen llena lo que sobra de la nota. Si no cabe todo, se achica la imagen, nunca el dato.
# El dibujo es propio: una corona hecha con letras, con confeti que sale de la huella del
# acta, así que cada cierre de temporada tiene el suyo.

_CROWN = (
    "      o       <>      <>       o",
    "      |\\      /\\      /\\      /|",
    "      | \\    /  \\    /  \\    / |",
    "      |  \\  /    \\  /    \\  /  |",
    "      |   \\/      \\/      \\/   |",
    "      |  {a}    {b}   <>   {b}    {a}  |",
    "      |________________________|",
    "      '========================'",
)
_SMALL_CROWN = (
    "         \\  /\\    /\\    /\\  /",
    "          \\/__\\__/__\\__/__\\/",
)
# Cuántos renglones de confeti lleva, como mucho, la imagen más grande.
MAX_CONFETTI = 12


def _confetti(seed: str, row: int) -> str:
    """Un renglón de confeti, igual de un lado que del otro. Sale de la huella del acta."""
    signs = "  .   *    +  o   '   "
    found = sha256_hex(f"{seed}|confetti|{row}")
    half = "".join(signs[int(found[i:i + 2], 16) % len(signs)] for i in range(0, WIDTH, 2))
    return (half + half[::-1]).rstrip() or "*".center(WIDTH).rstrip()


def celebrations(season: int | None, seed: str):
    """Las imágenes posibles para un acta, de la más grande a la más chica. La última es
    no llevar imagen. Todas son letras ASCII de 38 de ancho como mucho."""
    found = sha256_hex(f"{seed}|crown")
    jewels = "o*+x"
    crown = [row.format(a=jewels[int(found[0], 16) % 4], b=jewels[int(found[1], 16) % 4]) for row in _CROWN]
    closed = (f"~ * ~  SEASON {season} IS CLOSED  ~ * ~" if season else "~ * ~  THE SEASON IS CLOSED  ~ * ~").center(WIDTH).rstrip()
    thanks = "Thank you, fans. On to the next one!".center(WIDTH).rstrip()
    for confetti in range(MAX_CONFETTI, -1, -1):
        above = [_confetti(seed, n) for n in range(0, confetti, 2)]
        below = [_confetti(seed, n) for n in range(1, confetti, 2)]
        yield "\n".join([*above, *crown, closed, thanks, *below])
    yield "\n".join([*crown, closed])
    yield "\n".join([*_SMALL_CROWN, closed])
    yield closed
    yield ""


def _last_row(seed: str, room: int, row: int) -> str:
    """Un renglón más de confeti, centrado y tan ancho como quepa en `room` bytes. Si no
    cabe ni uno corto, nada. Empieza y acaba en un signo: no deja espacios de sobra."""
    width = min(WIDTH, 2 * room - WIDTH) // 2 * 2
    if width < 6:
        return ""
    signs = " .  *  +  o ' "
    found = sha256_hex(f"{seed}|last|{row}")
    half = "*" + "".join(signs[int(found[i:i + 2], 16) % len(signs)] for i in range(0, width - 2, 2))
    return " " * ((WIDTH - width) // 2) + half + half[::-1]


def record_note(data: str, seed: str, season: int | None) -> str:
    """La nota completa de un acta: los datos y, debajo, la imagen más grande que quepa
    con ellos en la misma nota. Lo que todavía sobre se llena con confeti, hasta donde
    quepa un renglón: el espacio de la nota ya está pagado. El acta va sola en su transacción."""
    def size(text: str) -> int:
        return memos_size([note_memo(MEMO_TYPE_RECORD, text)])

    for art in celebrations(season, seed):
        text = f"{data}\n{art}" if art else data
        if size(text) > MEMOS_LIMIT:
            continue
        for row in range(MEMOS_LIMIT // 8 if art else 0):
            more = _last_row(seed, MEMOS_LIMIT - size(text) - 1, row)
            if not more or size(f"{text}\n{more}") > MEMOS_LIMIT:
                break
            text = f"{text}\n{more}"
        return text
    return data


def note_parts(data: str, note: str) -> dict:
    """Cuántos bytes ocupa cada parte de la nota de un acta, como los mide la red."""
    whole = memos_size([note_memo(MEMO_TYPE_RECORD, note)])
    art = len(note.encode()) - len(data.encode())
    return {"data": len(data.encode()), "art": art, "type": len(MEMO_TYPE_RECORD.encode()),
            "overhead": whole - len(note.encode()) - len(MEMO_TYPE_RECORD.encode()), "total": whole, "limit": MEMOS_LIMIT}


# ================= Lo que el lector guarda de la cadena =================

def record_entry(conn: Connection, entry: ChainDrawEntry) -> bool:
    """Guarda una entrada leída de la cadena. False si ya estaba.

    Aquí va lo que el sorteo necesita de ella. La transacción entera, con el boleto
    dibujado y su firma, queda en `chain_transactions` como la de cualquier otra
    transacción nuestra (migración 0040), esté el sorteo encendido o no.

    Una entrada archivada que se vuelve a leer de la red (tras un `resync` a mano)
    vuelve a ser de la red de hoy."""
    at = datetime.fromtimestamp(entry.close_time, timezone.utc)
    wallet = conn.execute("SELECT id FROM wallets WHERE chain = %s AND address = %s", (entry.chain, entry.wallet)).fetchone()
    if wallet is None:
        wallet = conn.execute("INSERT INTO wallets (chain, address, first_seen_at) VALUES (%s, %s, %s) RETURNING id",
                              (entry.chain, entry.wallet, at)).fetchone()
    row = conn.execute(
        "INSERT INTO chain_draw_entries (chain, tx_hash, block, tx_index, close_time, wallet_id, amount, draw, seal, tx_result) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) "
        "ON CONFLICT (chain, tx_hash) DO UPDATE SET reset_id = NULL WHERE chain_draw_entries.reset_id IS NOT NULL "
        "RETURNING tx_hash",
        (entry.chain, entry.tx_hash, entry.block, entry.index, at, wallet["id"], entry.amount, entry.draw,
         entry.seal, entry.result),
    ).fetchone()
    return row is not None


def archive_entries(conn: Connection) -> int:
    """La red se olvidó (Store.forget_chain): las entradas leídas quedan archivadas, sin
    borrarse, y los sorteos que esperaban un ledger de esa red se anulan. Se llama
    después de `engine.archive_votes`, que anota el reinicio. Devuelve cuántas entradas
    quedaron archivadas."""
    reset = conn.execute("SELECT max(id) AS id FROM chain_resets").fetchone()["id"]
    if reset is None:
        return 0
    kept = conn.execute("UPDATE chain_draw_entries SET reset_id = %s WHERE reset_id IS NULL", (reset,)).rowcount
    conn.execute("UPDATE draws SET state = 'void', void_reason = %s WHERE state = 'closed'", (NETWORK_RESET,))
    return kept


# ================= El sorteo =================

@dataclass
class _Agenda:
    """Lo que el sorteo espera, guardado en memoria para no despertar la base."""

    wake: datetime | None = None                             # el próximo cierre o anuncio, por reloj
    closing: list[datetime] = field(default_factory=list)    # listas que ya debían cerrar
    lucky: list[int] = field(default_factory=list)           # ledgers de la suerte que se esperan
    record: dict | None = None                               # un acta ya enviada, por confirmar
    sign_at: datetime | None = None                          # cuándo se intenta firmar un acta que falta


class Draws:
    def __init__(self, pool: ConnectionPool, forum: Forum, *, enabled: bool = False, rules: DrawRules | None = None,
                 cursor: Callable[[], int | None] | None = None,
                 fetch_ledger: Callable[[int | None], dict | None] | None = None,
                 fetch_account_tx: Callable[[str], dict] | None = None,
                 common_funders: tuple[str, ...] = (), signer: Any | None = None, secret: str = "",
                 clock: Callable[[], datetime] | None = None) -> None:
        self.pool = pool
        self.forum = forum
        self.chain = forum.chain
        self.enabled = bool(enabled)
        self.rules = rules or DrawRules()
        # Hasta qué ledger leyó el lector (Store.last_block): una lista no se cierra
        # hasta que el lector pasó el ledger de cierre.
        self.cursor = cursor or (lambda: None)
        # Un ledger validado de la red: {"index", "hash", "close_time"}. Sin número, el último.
        self.fetch_ledger = fetch_ledger
        # La transacción más vieja de una cuenta, para saber quién la fondeó (sanciones.py).
        self.fetch_account_tx = fetch_account_tx
        self.common_funders = tuple(sorted(common_funders))
        self._person = same_person_sql(self.common_funders, alias="w")
        # Quien firma las actas (actas.py). Sin él, las actas se guardan sin firmar.
        self.signer = signer
        # La hora de este servidor. Solo decide cuándo se mira; lo que cuenta lo dice la red.
        self.clock = clock or (lambda: datetime.now(timezone.utc))
        # Con esto se sella cada entrada que arma el sitio (`seal`).
        self._seal_key = hashlib.sha256(f"voteranking-sorteo:{secret}".encode()).digest()
        self._lock = threading.Lock()
        self._agenda: _Agenda | None = None
        self._closing_ledgers: dict[datetime, int] = {}
        self._ledger_hashes: dict[int, str] = {}

    # ---- Lo público ----

    def config(self) -> dict:
        """Las reglas, sin nada de nadie. Con esto y con la red, cualquiera rehace una lista."""
        return {
            "enabled": self.enabled, "chain": self.chain, "project_account": self.forum.project_account,
            "rules": asdict(self.rules), "entry_drops": ENTRY_DROPS,
            "memo_type": MEMO_TYPE_DRAW, "ticket_memo_type": MEMO_TYPE_TICKET, "list_prefix": LIST_PREFIX,
            "record_memo_type": MEMO_TYPE_RECORD,
            # La wallet que firma las actas, para saber cuáles son auténticas. Vacía: aún no existe.
            "record_account": getattr(self.signer, "address", None),
            # Las cuentas que fondean a muchos fans distintos y no unen a nadie.
            "common_funders": list(self.common_funders),
        }

    def draw_key(self, draw_id: str) -> str:
        """La llave de los sellos de un sorteo, en hexadecimal. Sale del sorteo y de un secreto
        del servidor. Es secreta mientras la lista está abierta; al cerrar se publica."""
        return hmac.new(self._seal_key, f"draw\n{draw_id}".encode(), hashlib.sha256).hexdigest()

    def seal(self, draw_id: str, address: str) -> str:
        """El sello de una entrada que arma el sitio. Va en la nota que lee el lector y dice
        que el pago nació de una solicitud del sitio para esa wallet y ese sorteo."""
        return seal_of(self.draw_key(draw_id), address)

    def _on(self) -> None:
        if not self.enabled:
            raise ForumError(404, "draws_off", "The Lucky Draw isn't open on this server")

    _COLUMNS = (
        "d.id, d.kind, d.state, d.void_reason, d.opens_at, d.closes_at, d.season_number, d.season_ends_at, "
        "d.weeks_per_ticket, d.min_people, d.first_vote_days, d.wait_ledgers, d.site_entries_only, d.seal_commit, d.seal_key, "
        "d.closed_at, d.closing_ledger, "
        "d.lucky_ledger, d.entries, d.people, d.tickets, d.list_hash, d.drawn_at, d.ledger_hash, d.attempt, "
        "d.piece_hash, d.winning_position, d.winning_ticket, d.topic_id, t.slug::text AS topic, t.title AS topic_title, "
        "ww.address AS winner, tr.name AS piece_name, "
        "(SELECT count(DISTINCT e.wallet_id) FROM chain_draw_entries e WHERE e.chain = d.chain AND e.draw = d.id "
        " AND e.reset_id IS NULL AND e.tx_result = 'tesSUCCESS' AND e.amount >= %(drops)s AND e.close_time < d.closes_at) AS signed, "
        # La pieza de un tema lleva el candidato del voto ganador, salvo que quien ganó oculte sus votos.
        "CASE WHEN EXISTS (SELECT 1 FROM forum_members hm WHERE hm.chain = d.chain AND hm.address = ww.address "
        "                  AND hm.votes_hidden) THEN NULL ELSE cn.slug::text END AS candidate, "
        "CASE WHEN EXISTS (SELECT 1 FROM forum_members hm WHERE hm.chain = d.chain AND hm.address = ww.address "
        "                  AND hm.votes_hidden) THEN NULL ELSE cn.name END AS candidate_name, "
        # Una pieza ganada por una wallet que después fue expulsada se retira.
        "(ww.address IS NOT NULL AND " + BANNED_SQL.format(c="d.chain", a="ww.address") + ") AS withdrawn"
    )
    _FROM = (
        "FROM draws d LEFT JOIN topics t ON t.id = d.topic_id LEFT JOIN wallets ww ON ww.id = d.winner_wallet_id "
        "LEFT JOIN treasures tr ON tr.draw_id = d.id LEFT JOIN topic_candidates tc ON tc.id = tr.candidate_id "
        "LEFT JOIN nodes cn ON cn.id = tc.node_id "
    )

    @staticmethod
    def _out(row: dict) -> dict:
        out = {
            "id": row["id"], "kind": row["kind"], "state": row["state"], "void_reason": row["void_reason"],
            "opens_at": iso(row["opens_at"]), "closes_at": iso(row["closes_at"]), "season": row["season_number"],
            "topic": {"slug": row["topic"], "title": row["topic_title"]} if row["topic"] else None,
            "rules": {k: row[k] for k in ("weeks_per_ticket", "min_people", "first_vote_days", "wait_ledgers",
                                          "site_entries_only")},
            # Mientras está abierto: cuántas wallets han firmado. Al cerrar: cuántas contaron.
            "entries": row["entries"] if row["entries"] is not None else row["signed"],
            "people": row["people"], "tickets": row["tickets"], "list_hash": row["list_hash"],
            # La huella de la llave de los sellos, desde el anuncio, y la llave, desde el cierre.
            "seal_commit": row["seal_commit"], "seal_key": row["seal_key"],
            "closing_ledger": row["closing_ledger"], "lucky_ledger": row["lucky_ledger"],
            "ledger_hash": row["ledger_hash"], "drawn_at": iso(row["drawn_at"]), "winner": None, "treasure": None,
        }
        if row["state"] == "drawn":
            out["winner"] = {"wallet": row["winner"], "ticket": row["winning_ticket"], "position": row["winning_position"],
                             "attempt": row["attempt"], "withdrawn": row["withdrawn"]}
            out["treasure"] = {
                "hash": row["piece_hash"], "name": row["piece_name"], "kind": row["kind"], "season": row["season_number"],
                "candidate": ({"slug": row["candidate"], "name": row["candidate_name"]} if row["candidate"] else None),
            }
        return out

    def overview(self) -> dict:
        """Los sorteos abiertos, los que esperan su ledger y los últimos que terminaron."""
        if not self.enabled:
            return {"enabled": False, "open": [], "waiting": [], "recent": [], "records": []}
        with self.pool.connection() as conn:
            live = conn.execute(
                f"SELECT {self._COLUMNS} {self._FROM} WHERE d.chain = %(c)s AND d.state IN ('open', 'closed') "
                "ORDER BY d.closes_at, d.kind <> 'weekly', d.kind <> 'crown', d.id",
                {"c": self.chain, "drops": ENTRY_DROPS}).fetchall()
            done = conn.execute(
                f"SELECT {self._COLUMNS} {self._FROM} WHERE d.chain = %(c)s AND d.state IN ('drawn', 'void') "
                "ORDER BY d.closes_at DESC, d.kind <> 'crown', d.kind <> 'weekly', d.id LIMIT %(n)s",
                {"c": self.chain, "drops": ENTRY_DROPS, "n": RECENT}).fetchall()
            records = self._records(conn)
        return {**self.config(),
                "open": [self._out(r) for r in live if r["state"] == "open"],
                "waiting": [self._out(r) for r in live if r["state"] == "closed"],
                "recent": [self._out(r) for r in done], "records": records}

    def detail(self, draw_id: str) -> dict | None:
        """Un sorteo con todo lo que hace falta para repetir su cuenta: quién entró, con
        cuántas semanas y boletos, la lista publicada y el texto que señaló al ganador."""
        if not self.enabled or not is_draw_id(draw_id):
            return None
        with self.pool.connection() as conn:
            row = conn.execute(f"SELECT {self._COLUMNS}, d.list_text {self._FROM} WHERE d.chain = %(c)s AND d.id = %(id)s",
                               {"c": self.chain, "id": draw_id, "drops": ENTRY_DROPS}).fetchone()
            if row is None:
                return None
            out = self._out(row)
            if row["state"] == "open":
                # Todavía no hay lista: las entradas firmadas hasta ahora, como están en la red.
                signed = conn.execute(
                    "SELECT DISTINCT ON (e.wallet_id) w.address AS wallet, e.tx_hash AS tx, e.close_time AS at "
                    "FROM chain_draw_entries e JOIN wallets w ON w.id = e.wallet_id WHERE e.chain = %s AND e.draw = %s "
                    "AND e.reset_id IS NULL AND e.tx_result = 'tesSUCCESS' AND e.amount >= %s AND e.close_time < %s "
                    "ORDER BY e.wallet_id, e.close_time, e.block, e.tx_index, e.tx_hash",
                    (self.chain, draw_id, ENTRY_DROPS, row["closes_at"])).fetchall()
                out["entrants"] = [{"wallet": s["wallet"], "tx": s["tx"], "at": iso(s["at"]), "weeks": None,
                                    "tickets": None, "left_out": None, "seal": None} for s in sorted(signed, key=lambda s: s["at"])]
            else:
                entrants = conn.execute(
                    "SELECT w.address AS wallet, n.tx_hash AS tx, n.entered_at AS at, n.weeks, n.tickets, n.left_out, "
                    "e.seal FROM draw_entrants n JOIN wallets w ON w.id = n.wallet_id "
                    "LEFT JOIN chain_draw_entries e ON e.chain = %s AND e.tx_hash = n.tx_hash WHERE n.draw_id = %s "
                    "ORDER BY n.entered_at, n.tx_hash", (self.chain, draw_id)).fetchall()
                out["entrants"] = [{**e, "at": iso(e["at"])} for e in entrants]
            out["list"] = row["list_text"].split("\n")[1:] if row["list_text"] else []
            out["list_text"] = row["list_text"]
            out["seed"] = (seed_text(draw_id, row["list_hash"], row["ledger_hash"], row["attempt"])
                           if row["state"] == "drawn" else None)
            out["record"] = next((r for r in self._records(conn) if r["closes_at"] == out["closes_at"]), None) \
                if row["kind"] != "weekly" else None
        return out

    @staticmethod
    def _records(conn: Connection) -> list[dict]:
        rows = conn.execute("SELECT closes_at, text, hash, memo, note, season_number, account, tx_hash, validated_at, ledger "
                            "FROM draw_records ORDER BY closes_at DESC LIMIT 12").fetchall()
        return [{"closes_at": iso(r["closes_at"]), "text": r["text"], "hash": r["hash"], "account": r["account"],
                 # La nota como se firmó: los datos y su imagen. Sin firmar todavía, como quedaría.
                 "note": r["note"] or record_note(r["memo"], r["hash"], r["season_number"]),
                 # Solo cuenta como escrita en la red cuando la red la validó.
                 "tx": r["tx_hash"] if r["validated_at"] is not None else None,
                 "ledger": r["ledger"], "validated_at": iso(r["validated_at"])} for r in rows]

    # ---- Lo de cada fan ----

    def _standing(self, conn: Connection, wallet_ids: list[int], at: datetime) -> dict[int, dict]:
        """Lo que se sabe de cada wallet a la hora `at`: cuántas semanas de la temporada en
        curso siguió algún tema, en qué temas tiene voto propio vigente, desde cuándo vota,
        si está expulsada y de qué persona es. Los Boosts no entran en la cuenta."""
        rows = conn.execute(
            "SELECT w.id, w.address, "
            "  ARRAY(SELECT v.topic_id FROM votes v JOIN seasons s ON s.id = v.season_id "
            "        WHERE v.wallet_id = w.id AND v.accepted AND v.kind = 'free' AND v.cast_at < %(at)s "
            "        AND (v.replaced_at IS NULL OR v.replaced_at >= %(at)s) "
            "        AND s.starts_at < %(at)s AND (s.ends_at IS NULL OR s.ends_at >= %(at)s)) AS topics, "
            "  (SELECT min(v.cast_at) FROM votes v WHERE v.wallet_id = w.id AND v.accepted) AS first_vote_at, "
            "  " + BANNED_SQL.format(c="w.chain", a="w.address") + " AS banned, "
            "  " + self._person + " AS person "
            "FROM wallets w WHERE w.id = ANY(%(ids)s)",
            {"at": at, "ids": wallet_ids}).fetchall()
        weeks = season_weeks(conn, self.chain, [r["address"] for r in rows], at)
        return {r["id"]: {**r, "weeks": weeks[r["address"]]} for r in rows}

    def _tickets(self, draw: dict, standing: dict) -> tuple[int, str | None]:
        """Con cuántos boletos entra una wallet a un sorteo, o por qué no entra."""
        if standing["banned"]:
            return 0, BANNED
        first = standing["first_vote_at"]
        if first is None or first > draw["closes_at"] - timedelta(days=draw["first_vote_days"]):
            return 0, NO_TICKET if first is None else TOO_NEW
        earned = standing["weeks"] // draw["weeks_per_ticket"]
        if draw["kind"] == "topic":
            # La pieza de un tema: quienes votaron en ese tema y tienen boleto. Uno por persona.
            if draw["topic_id"] not in standing["topics"]:
                return 0, NOT_IN_TOPIC
            earned = min(earned, 1)
        return (earned, None) if earned else (0, NO_TICKET)

    def mine(self, member: dict | None, now: datetime | None = None) -> dict:
        """Lo que ve cada fan con su sesión: sus semanas, sus boletos, a qué sorteos
        ya entró o puede entrar, y sus Treasures."""
        self._on()
        member = self.forum._require(member)
        now = _utc(now or self.clock())
        with self.pool.connection() as conn:
            wallet = conn.execute("SELECT id FROM wallets WHERE chain = %s AND address = %s",
                                  (self.chain, member["address"])).fetchone()
            draws = conn.execute(
                f"SELECT {self._COLUMNS} {self._FROM} WHERE d.chain = %(c)s AND d.state = 'open' "
                "ORDER BY d.closes_at, d.kind <> 'weekly', d.kind <> 'crown', d.id",
                {"c": self.chain, "drops": ENTRY_DROPS}).fetchall()
            standing = self._standing(conn, [wallet["id"]], now).get(wallet["id"]) if wallet else None
            standing = standing or {"weeks": 0, "topics": [], "first_vote_at": None, "banned": False}
            entered = {r["draw"]: r for r in conn.execute(
                "SELECT DISTINCT ON (e.draw) e.draw, e.tx_hash, e.close_time FROM chain_draw_entries e "
                "WHERE e.chain = %s AND e.wallet_id = %s AND e.reset_id IS NULL AND e.tx_result = 'tesSUCCESS' "
                "AND e.amount >= %s ORDER BY e.draw, e.close_time, e.block, e.tx_index",
                (self.chain, wallet["id"], ENTRY_DROPS)).fetchall()} if wallet else {}
            won = conn.execute(
                f"SELECT {self._COLUMNS} {self._FROM} WHERE d.chain = %(c)s AND d.state = 'drawn' AND ww.address = %(a)s "
                "ORDER BY d.closes_at DESC, d.id", {"c": self.chain, "a": member["address"], "drops": ENTRY_DROPS}).fetchall()
            # La pieza es de quien la ve: su candidato sí se le enseña, aunque oculte sus votos.
            own_candidates = {r["draw_id"]: r for r in conn.execute(
                "SELECT tr.draw_id, n.slug::text AS slug, n.name FROM treasures tr JOIN topic_candidates tc ON tc.id = tr.candidate_id "
                "JOIN nodes n ON n.id = tc.node_id WHERE tr.chain = %s AND tr.address = %s",
                (self.chain, member["address"])).fetchall()}
        age_ok = not self.rules.adults_only or member.get("age_range") == "adult"
        out = []
        for row in draws:
            tickets, why = self._tickets(row, standing)
            if why is None and not age_ok:
                why = "adults_only" if member.get("age_range") else "age_required"
            mine = entered.get(row["id"])
            out.append({**self._out(row), "mine": {
                "entered": mine is not None, "tx": mine["tx_hash"] if mine else None,
                "tickets": tickets, "can_enter": mine is None and why is None and now < row["closes_at"], "why_not": why}})
        treasures = []
        for row in won:
            piece = self._out(row)
            own = own_candidates.get(row["id"])
            if own is not None:
                piece["treasure"]["candidate"] = {"slug": own["slug"], "name": own["name"]}
            treasures.append(piece)
        first = standing["first_vote_at"]
        return {
            "weeks": standing["weeks"], "weeks_per_ticket": self.rules.weeks_per_ticket,
            "tickets": standing["weeks"] // self.rules.weeks_per_ticket,
            "first_vote_at": iso(first), "banned": standing["banned"], "votes_hidden": bool(member.get("votes_hidden")),
            "adults_only": self.rules.adults_only, "draws": out, "treasures": treasures,
        }

    def entry_request(self, member: dict | None, draw_id: str, lang: str | None = None,
                      now: datetime | None = None, names: Callable[[str, str | None], str] | None = None) -> tuple[dict, str]:
        """La transacción de una entrada y lo que se lee al firmarla en Xaman.

        Es el mismo molde del voto sin precio: un pago de 1 drop a la cuenta del
        proyecto. Lleva la wallet de quien entra, porque el boleto dice sus semanas y sus
        boletos. Lo que cuenta es lo que lleve al cerrar la lista."""
        self._on()
        member = self.forum._require(member)
        now = _utc(now or self.clock())
        project = self.forum.project_account
        if not project:
            raise ForumError(503, "no_chain", "The project account isn't set up")
        if not is_draw_id(draw_id):
            raise ForumError(404, "no_draw", "That draw doesn't exist")
        if self.rules.adults_only and member.get("age_range") != "adult":
            if member.get("age_range") is None:
                raise ForumError(403, "age_required", "Tell us your age to use your account")
            raise ForumError(403, "draw_adults_only", "The Lucky Draw is for accounts of 18 or older")
        with self.pool.connection() as conn:
            draw = conn.execute(
                "SELECT d.*, t.slug::text AS topic, t.title AS topic_title FROM draws d LEFT JOIN topics t ON t.id = d.topic_id "
                "WHERE d.chain = %s AND d.id = %s", (self.chain, draw_id)).fetchone()
            if draw is None:
                raise ForumError(404, "no_draw", "That draw doesn't exist")
            if draw["state"] != "open" or now >= draw["closes_at"]:
                raise ForumError(409, "draw_closed", "The list of that draw is already closed")
            wallet = conn.execute("SELECT id FROM wallets WHERE chain = %s AND address = %s",
                                  (self.chain, member["address"])).fetchone()
            standing = self._standing(conn, [wallet["id"]], now).get(wallet["id"]) if wallet else None
            if standing is None:
                raise ForumError(409, "draw_no_ticket", "You need weeks following a topic to earn a ticket")
            if conn.execute(
                    "SELECT 1 FROM chain_draw_entries WHERE chain = %s AND draw = %s AND wallet_id = %s AND reset_id IS NULL "
                    "AND tx_result = 'tesSUCCESS' AND amount >= %s", (self.chain, draw_id, wallet["id"], ENTRY_DROPS)).fetchone():
                raise ForumError(409, "draw_entered", "You're already in that draw")
        tickets, why = self._tickets(draw, standing)
        if why == BANNED:
            raise ForumError(403, "banned", "This wallet was banned for pretending to be many people")
        if why == TOO_NEW:
            raise ForumError(409, "draw_too_new", f"Your first counted vote has to be {draw['first_vote_days']} days old "
                                                  "when the list closes")
        if why == NOT_IN_TOPIC:
            raise ForumError(409, "draw_not_in_topic", "This Treasure is for fans who voted in that topic")
        if why is not None:
            raise ForumError(409, "draw_no_ticket", f"Every {draw['weeks_per_ticket']} weeks following a topic earn a ticket")
        title = draw_title(draw["kind"], draw["closes_at"], draw["season_number"], draw["topic"] or "")
        memos = entry_memos(draw_id=draw_id, title=title, address=member["address"], weeks=standing["weeks"],
                            tickets=tickets, closes_at=draw["closes_at"], wait_ledgers=draw["wait_ledgers"],
                            seal=self.seal(draw_id, member["address"]))
        tx = {"TransactionType": "Payment", "Account": member["address"], "Destination": project,
              "Amount": str(ENTRY_DROPS), "Memos": memos, "LastLedgerSequence": LEDGERS_TO_ENTER}
        lang = clean_lang(lang) or BASE_LANG
        topic = draw["topic_title"] or ""
        if topic and names is not None:
            try:
                topic = names(topic, lang)
            except Exception:  # el nombre traducido es una ayuda: sin él va el original
                log.warning("No se pudo traducir el tema de un sorteo", exc_info=True)
        reading = firma.draw_entry(draw["kind"], lang=lang, tickets=tickets, drops=ENTRY_DROPS,
                                   day=_utc(draw["closes_at"]).date().isoformat(), season=draw["season_number"], topic=topic)
        return tx, reading

    # ---- Anunciar ----

    @staticmethod
    def next_weekly_close(now: datetime) -> datetime:
        """El próximo lunes a las 00:00 UTC, siempre después de `now`."""
        now = _utc(now)
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        return start + timedelta(days=(7 - start.weekday()) % 7 or 7)

    def _season_at(self, conn: Connection, at: datetime) -> tuple[int | None, datetime | None]:
        """La temporada que corre cuando cierra una lista: su número y cuándo termina."""
        rows = conn.execute(
            "SELECT s.number, s.ends_at FROM seasons s JOIN topics t ON t.id = s.topic_id "
            "WHERE s.starts_at < %(at)s AND (s.ends_at IS NULL OR s.ends_at >= %(at)s) AND t.archived_at IS NULL",
            {"at": at}).fetchall()
        if not rows:
            return None, None
        number = Counter(r["number"] for r in rows).most_common(1)[0][0]
        ends = [r["ends_at"] for r in rows if r["ends_at"] is not None]
        return number, min(ends) if ends else None

    def _announce(self, conn: Connection, draw_id: str, kind: str, opens_at: datetime, closes_at: datetime,
                  topic_id: int | None = None, season: tuple[int | None, datetime | None] = (None, None)) -> bool:
        r = self.rules
        return conn.execute(
            "INSERT INTO draws (id, chain, kind, topic_id, season_number, season_ends_at, opens_at, closes_at, "
            "weeks_per_ticket, min_people, first_vote_days, wait_ledgers, site_entries_only, seal_commit) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING",
            (draw_id, self.chain, kind, topic_id, season[0], season[1], opens_at, closes_at,
             r.weeks_per_ticket, r.min_people, r.first_vote_days, r.wait_ledgers, r.site_entries_only,
             # La huella de la llave de los sellos, publicada desde el anuncio.
             sha256_hex(self.draw_key(draw_id)))).rowcount > 0

    def plan(self, conn: Connection, now: datetime) -> int:
        """Anuncia los sorteos que tocan: el semanal que sigue y, cuando falta poco para
        que cierre una temporada, la pieza de cada tema abierto y la Season Crown."""
        made = 0
        until = now + timedelta(days=self.rules.season_close_days)
        closing = conn.execute(
            "SELECT s.ends_at, s.number, t.id AS topic_id, t.slug::text AS slug FROM seasons s JOIN topics t ON t.id = s.topic_id "
            "WHERE s.starts_at <= %(now)s AND s.ends_at > %(now)s AND s.ends_at <= %(until)s AND t.archived_at IS NULL "
            # Un tema que agrupa a sus hermanos por región no recibe votos: no tiene pieza.
            "AND NOT EXISTS (SELECT 1 FROM topics h WHERE h.main_topic_id = t.id AND h.region_id IS NOT NULL) "
            "ORDER BY s.ends_at, t.slug", {"now": now, "until": until}).fetchall()
        for ends_at in sorted({r["ends_at"] for r in closing}):
            day = f"{_utc(ends_at):%Y-%m-%d}"
            topics = [r for r in closing if r["ends_at"] == ends_at]
            season = (Counter(r["number"] for r in topics).most_common(1)[0][0], ends_at)
            made += self._announce(conn, f"crown-{day}", "crown", now, ends_at, season=season)
            for r in topics:
                made += self._announce(conn, f"topic-{day}-{r['slug']}", "topic", now, ends_at, r["topic_id"], (r["number"], ends_at))
        weekly = self.next_weekly_close(now)
        # El lunes en que cierra una temporada no hay sorteo semanal: ese día son los del cierre.
        season_close = conn.execute(
            "SELECT 1 FROM seasons s JOIN topics t ON t.id = s.topic_id WHERE s.ends_at = %s AND t.archived_at IS NULL LIMIT 1",
            (weekly,)).fetchone()
        if season_close is None:
            made += self._announce(conn, f"weekly-{weekly:%Y-%m-%d}", "weekly", now, weekly, season=self._season_at(conn, weekly))
        return made

    def _next_plan(self, conn: Connection, now: datetime) -> datetime | None:
        """Cuándo habrá algo nuevo que anunciar: al abrirse la ventana del próximo cierre de temporada."""
        row = conn.execute(
            "SELECT min(s.ends_at) AS at FROM seasons s JOIN topics t ON t.id = s.topic_id WHERE s.ends_at > %s "
            "AND t.archived_at IS NULL AND NOT EXISTS (SELECT 1 FROM draws d WHERE d.kind = 'crown' AND d.closes_at = s.ends_at)",
            (now + timedelta(days=self.rules.season_close_days),)).fetchone()
        return row["at"] - timedelta(days=self.rules.season_close_days) if row["at"] is not None else None

    # ---- Cerrar la lista ----

    def _read_funders(self, addresses: list[str]) -> None:
        """Lee de la red quién fondeó a las wallets que entraron y todavía no se sabe.
        Las del mismo origen cuentan como una persona. Si el nodo no lo dice, cada una cuenta sola."""
        if self.fetch_account_tx is None or not addresses:
            return
        from .sanciones import funder_from_account_tx

        with self.pool.connection() as conn:
            todo = [r["a"] for r in conn.execute(
                "SELECT a FROM unnest(%s::text[]) a WHERE NOT EXISTS (SELECT 1 FROM wallet_funders f "
                "WHERE f.chain = %s AND f.address = a)", (addresses, self.chain))]
        for address in todo:
            try:
                funder = funder_from_account_tx(address, self.fetch_account_tx(address))
            except Exception:  # el nodo no respondió: esa wallet cuenta sola
                log.warning("No pude leer el origen de %s", address, exc_info=True)
                continue
            with self.pool.connection() as conn:
                conn.execute("INSERT INTO wallet_funders (chain, address, funder) VALUES (%s, %s, %s) "
                             "ON CONFLICT (chain, address) DO NOTHING", (self.chain, address, funder))

    def _entries(self, conn: Connection, draw: dict) -> list[dict]:
        """Las entradas que cuentan: validadas antes del cierre, la primera de cada wallet.

        Si la regla del sorteo pide que la entrada nazca de una solicitud del sitio, cuenta
        la primera que trae su sello; la wallet que solo mandó pagos directos sale en la
        lista de quienes firmaron, marcada como fuera (`from_site` en falso)."""
        rows = conn.execute(
            "SELECT e.wallet_id, e.tx_hash, e.close_time, e.block, e.tx_index, e.seal, w.address "
            "FROM chain_draw_entries e JOIN wallets w ON w.id = e.wallet_id "
            "WHERE e.chain = %s AND e.draw = %s AND e.reset_id IS NULL AND e.tx_result = 'tesSUCCESS' AND e.amount >= %s "
            "AND e.close_time < %s ORDER BY e.close_time, e.block, e.tx_index, e.tx_hash",
            (self.chain, draw["id"], ENTRY_DROPS, draw["closes_at"])).fetchall()
        first: dict[int, dict] = {}
        for row in rows:
            row["from_site"] = hmac.compare_digest(row["seal"], self.seal(draw["id"], row["address"]))
            kept = first.get(row["wallet_id"])
            if kept is None or (draw["site_entries_only"] and row["from_site"] and not kept["from_site"]):
                first[row["wallet_id"]] = row
        return list(first.values())

    def close(self, conn: Connection, draw: dict, closing_ledger: int, now: datetime) -> str:
        """Cierra la lista de un sorteo: quién entró, con cuántos boletos, la lista con su
        huella y el ledger de la suerte. Devuelve cómo quedó: 'closed' o 'void'."""
        entries = self._entries(conn, draw)
        standing = self._standing(conn, [e["wallet_id"] for e in entries], draw["closes_at"])
        order = lambda e: (e["close_time"], e["block"], e["tx_index"], e["tx_hash"])  # noqa: E731
        people: dict[str, dict] = {}
        rows = []
        for e in sorted(entries, key=order):
            s = standing[e["wallet_id"]]
            tickets, why = self._tickets(draw, s)
            if draw["site_entries_only"] and not e["from_site"] and why != BANNED:
                tickets, why = 0, NOT_FROM_SITE
            if tickets and s["person"] in people:
                # Mismo origen, una sola persona: entra la wallet que firmó primero.
                tickets, why = 0, SAME_PERSON
            if tickets:
                people[s["person"]] = e
            rows.append((draw["id"], e["wallet_id"], e["tx_hash"], e["close_time"], s["weeks"], tickets, s["person"], why))
        conn.execute("DELETE FROM draw_entrants WHERE draw_id = %s", (draw["id"],))
        with conn.cursor() as cur:
            cur.executemany(
                "INSERT INTO draw_entrants (draw_id, wallet_id, tx_hash, entered_at, weeks, tickets, person, left_out) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s, %s)", rows)
        tickets = [t for r in rows for t in ticket_ids(r[2], r[5])]
        text = list_text(draw["id"], draw["closes_at"], tickets)
        void = NOT_ENOUGH if len(people) < draw["min_people"] else None
        conn.execute(
            "UPDATE draws SET state = %s, void_reason = %s, closed_at = %s, closing_ledger = %s, lucky_ledger = %s, "
            "entries = %s, people = %s, tickets = %s, list_text = %s, list_hash = %s, seal_key = %s WHERE id = %s",
            ("void" if void else "closed", void, now, closing_ledger, closing_ledger + draw["wait_ledgers"],
             len(rows), len(people), len(tickets), text, sha256_hex(text),
             # Cerrada la lista, la llave de sus sellos ya no es secreta: se publica.
             self.draw_key(draw["id"]), draw["id"]))
        return "void" if void else "closed"

    # ---- El ledger de la suerte ----

    def draw(self, conn: Connection, draw: dict, ledger_hash: str, now: datetime) -> dict:
        """Señala al ganador con la huella del ledger de la suerte y hace nacer su pieza."""
        tickets = draw["list_text"].split("\n")[1:]
        owners = {r["tx_hash"]: r for r in conn.execute(
            "SELECT n.tx_hash, n.wallet_id, n.person, w.address FROM draw_entrants n JOIN wallets w ON w.id = n.wallet_id "
            "WHERE n.draw_id = %s AND n.tickets > 0", (draw["id"],)).fetchall()}
        already: set[str] = set()
        if draw["kind"] == "weekly":
            # Una Weekly Treasure por persona y temporada: quien ya ganó cede su turno
            # y la cuenta sigue con el intento siguiente.
            already = {r["winner_person"] for r in conn.execute(
                "SELECT winner_person FROM draws WHERE chain = %s AND kind = 'weekly' AND state = 'drawn' AND id <> %s "
                "AND season_ends_at IS NOT DISTINCT FROM %s", (self.chain, draw["id"], draw["season_ends_at"])).fetchall()}
            if all(o["person"] in already for o in owners.values()):
                already = set()  # si ya ganaron todos, nadie cede
        attempt = 1
        while True:
            position, found = pick(draw["id"], draw["list_hash"], ledger_hash, len(tickets), attempt)
            winner = owners[tickets[position].rsplit(":", 1)[0]]
            if winner["person"] not in already or attempt >= 10_000:
                break
            attempt += 1
        candidate = None
        if draw["kind"] == "topic":
            # El candidato que respaldaba el voto ganador cuando cerró la lista.
            row = conn.execute(
                "SELECT v.candidate_id FROM votes v JOIN seasons s ON s.id = v.season_id WHERE v.wallet_id = %(w)s "
                "AND v.topic_id = %(t)s AND v.accepted AND v.kind = 'free' AND v.cast_at < %(at)s "
                "AND (v.replaced_at IS NULL OR v.replaced_at >= %(at)s) AND s.starts_at < %(at)s "
                "AND (s.ends_at IS NULL OR s.ends_at >= %(at)s) ORDER BY v.cast_at DESC LIMIT 1",
                {"w": winner["wallet_id"], "t": draw["topic_id"], "at": draw["closes_at"]}).fetchone()
            candidate = row["candidate_id"] if row else None
        conn.execute(
            "UPDATE draws SET state = 'drawn', drawn_at = %s, ledger_hash = %s, attempt = %s, piece_hash = %s, "
            "winning_position = %s, winning_ticket = %s, winner_wallet_id = %s, winner_person = %s WHERE id = %s",
            (now, ledger_hash.upper(), attempt, found, position, tickets[position], winner["wallet_id"], winner["person"],
             draw["id"]))
        conn.execute(
            "INSERT INTO treasures (draw_id, chain, address, kind, piece_hash, name, topic_id, candidate_id, won_at) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT (draw_id) DO NOTHING",
            (draw["id"], self.chain, winner["address"], draw["kind"], found, piece_name(found), draw["topic_id"], candidate, now))
        return {"draw": draw["id"], "winner": winner["address"], "ticket": tickets[position], "attempt": attempt}

    # ---- El acta del cierre de temporada ----

    @staticmethod
    def record_text(closes_at: datetime, draws: list[dict]) -> str:
        """Lo que dice el acta de un cierre de temporada: un renglón por sorteo, con la
        huella de su lista y su resultado. Cualquiera lo rehace con lo que publica el sitio."""
        lines = [f"{RECORD_PREFIX}|season-close|{iso(closes_at)}|{len(draws)}"]
        for d in sorted(draws, key=lambda d: d["id"]):
            lines.append("|".join(str(x if x is not None else "-") for x in (
                d["id"], d["state"], d["tickets"], d["list_hash"], d["lucky_ledger"], d["ledger_hash"], d["winning_ticket"])))
        return "\n".join(lines)

    @staticmethod
    def record_memo(closes_at: datetime, draws: list[dict], text_hash: str) -> str:
        """Los datos de la nota del acta, en letras que cualquiera lee: lo necesario para
        comprobar el cierre. La imagen que la celebra va debajo (`record_note`)."""
        crown = next((d for d in draws if d["kind"] == "crown"), None)
        drawn = [d for d in draws if d["state"] == "drawn"]
        season = next((d["season_number"] for d in draws if d["season_number"]), None)
        lucky = next((d for d in draws if d["lucky_ledger"]), None)
        lines = [f"voteRanking  *  SEASON {season} RECORD" if season else "voteRanking  *  SEASON RECORD",
                 f"Season close: {iso(closes_at)}",
                 f"Draws: {len(draws)}  Drawn: {len(drawn)}  No draw: {len(draws) - len(drawn)}",
                 f"Entries: {sum(d['entries'] or 0 for d in draws)}  Tickets: {sum(d['tickets'] or 0 for d in draws)}"]
        if lucky:
            lines.append(f"Lucky ledger: {lucky['lucky_ledger']}")
        if drawn:
            lines.append(f"Ledger hash: {drawn[0]['ledger_hash']}")
        lines.append(f"Record SHA-256: {text_hash}")
        if crown is not None:
            lines.append(f"Season Crown list SHA-256: {crown['list_hash'] or '-'}")
            lines.append(f"Season Crown winning ticket: {crown['winning_ticket'] or 'no draw'}")
        lines.append("Prizes have no cash value. voteRanking charges nothing.")
        return "\n".join(lines)

    def _write_records(self, conn: Connection) -> int:
        """Guarda el acta de cada cierre de temporada cuyos sorteos ya terminaron todos."""
        made = 0
        for row in conn.execute(
                "SELECT d.closes_at FROM draws d WHERE d.chain = %s AND d.kind <> 'weekly' "
                "AND NOT EXISTS (SELECT 1 FROM draw_records r WHERE r.closes_at = d.closes_at) "
                "GROUP BY d.closes_at HAVING bool_and(d.state IN ('drawn', 'void'))", (self.chain,)).fetchall():
            draws = conn.execute("SELECT * FROM draws WHERE chain = %s AND kind <> 'weekly' AND closes_at = %s",
                                 (self.chain, row["closes_at"])).fetchall()
            text = self.record_text(row["closes_at"], draws)
            found = sha256_hex(text)
            season = next((d["season_number"] for d in draws if d["season_number"]), None)
            made += conn.execute(
                "INSERT INTO draw_records (closes_at, chain, season_number, text, hash, memo) VALUES (%s, %s, %s, %s, %s, %s) "
                "ON CONFLICT DO NOTHING",
                (row["closes_at"], self.chain, season, text, found, self.record_memo(row["closes_at"], draws, found))).rowcount
        return made

    def _sign_records(self, latest: dict | None, now: datetime) -> int:
        """Firma y manda las actas que faltan, y confirma las que ya se mandaron.

        La firma se guarda antes de mandarla: si el servidor se cae a medias, al volver
        manda la misma y no otra. Sin wallet de actas, no hace nada."""
        if self.signer is None:
            return 0
        done = 0
        with self.pool.connection() as conn:
            pending = conn.execute("SELECT * FROM draw_records WHERE chain = %s AND validated_at IS NULL AND attempts < %s "
                                   "ORDER BY closes_at", (self.chain, RECORD_ATTEMPTS)).fetchall()
        for record in pending:
            try:
                if record["tx_hash"] is not None:
                    status = self.signer.status(record["tx_hash"])
                    if status.get("validated") and status.get("result") == "tesSUCCESS":
                        with self.pool.connection() as conn:
                            conn.execute("UPDATE draw_records SET validated_at = %s, ledger = %s WHERE closes_at = %s",
                                         (now, status.get("ledger"), record["closes_at"]))
                            self._keep_record_copy(conn, record["tx_hash"], status, now)
                        done += 1
                        continue
                    expired = (latest is not None and record["last_ledger"] is not None
                               and latest["index"] > record["last_ledger"] + RECORD_MARGIN)
                    if not status.get("validated") and not expired:
                        # Sigue en camino: se manda otra vez la misma firma, por si no llegó.
                        self.signer.submit((record["tx"] or {}).get("blob", ""))
                        continue
                # Los datos primero; la imagen llena lo que sobre de la nota.
                note = record_note(record["memo"], record["hash"], record["season_number"])
                prepared = self.signer.prepare(MEMO_TYPE_RECORD, note)
                with self.pool.connection() as conn:
                    conn.execute(
                        "UPDATE draw_records SET account = %s, tx_hash = %s, last_ledger = %s, submitted_at = %s, "
                        "attempts = attempts + 1, tx = %s, note = %s WHERE closes_at = %s",
                        (self.signer.address, prepared["tx_hash"], prepared["last_ledger"], now,
                         Jsonb({"tx_json": prepared["tx_json"], "blob": prepared["blob"]}), note, record["closes_at"]))
                self.signer.submit(prepared["blob"])
            except Exception:  # se intenta otra vez en la vuelta siguiente
                log.exception("No se pudo firmar el acta del cierre %s", iso(record["closes_at"]))
        return done

    def _keep_record_copy(self, conn: Connection, tx_hash: str, status: dict, now: datetime) -> None:
        """La copia completa del acta ya validada, junto a la de las demás transacciones
        nuestras (`chain_transactions`, migración 0040). El acta la firma otra wallet y no
        pasa por la cuenta del proyecto: el lector no la ve, así que se copia aquí."""
        entry = status.get("entry")
        if not isinstance(entry, dict):
            return
        closed = status.get("closed_at")
        conn.execute(
            "INSERT INTO chain_transactions (chain, tx_hash, block, tx_index, close_time, note, entry) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s) ON CONFLICT (chain, tx_hash) DO NOTHING",
            (self.chain, tx_hash, status.get("ledger") or 0, status.get("index") or 0,
             datetime.fromtimestamp(closed, timezone.utc) if isinstance(closed, int) else now, MEMO_TYPE_RECORD, Jsonb(entry)))

    # ---- La vuelta del reloj ----

    def _latest(self) -> dict | None:
        if self.fetch_ledger is None:
            return None
        try:
            return self.fetch_ledger(None)
        except Exception:
            log.warning("No se pudo leer el último ledger", exc_info=True)
            return None

    def _ledger_hash(self, index: int) -> str | None:
        if index not in self._ledger_hashes and self.fetch_ledger is not None:
            try:
                seen = self.fetch_ledger(index)
            except Exception:
                log.warning("No se pudo leer el ledger %d", index, exc_info=True)
                seen = None
            if seen is not None:
                self._ledger_hashes[index] = seen["hash"]
        return self._ledger_hashes.get(index)

    def _closing_ledger(self, closes_at: datetime, latest: dict | None) -> int | None:
        if closes_at not in self._closing_ledgers and self.fetch_ledger is not None and latest is not None:
            try:
                found = first_ledger_at_or_after(self.fetch_ledger, int(closes_at.timestamp()), latest)
            except Exception:
                log.warning("No se pudo buscar el ledger de cierre", exc_info=True)
                found = None
            if found is not None:
                self._closing_ledgers[closes_at] = found
        return self._closing_ledgers.get(closes_at)

    def _something_ready(self, agenda: _Agenda, now: datetime) -> tuple[bool, dict | None]:
        """¿Ya pasó en la red lo que se esperaba? Solo le pregunta a la red, no a la base."""
        if agenda.wake is not None and now >= agenda.wake:
            return True, None
        if agenda.sign_at is not None and now >= agenda.sign_at and self.signer is not None:
            return True, None
        if not (agenda.closing or agenda.lucky or agenda.record):
            return False, None
        latest = self._latest()
        if latest is None:
            return False, None
        if agenda.lucky and latest["index"] >= min(agenda.lucky):
            return True, latest
        cursor = self.cursor()
        for closes_at in agenda.closing:
            if now >= closes_at + GIVE_UP:
                return True, latest
            ledger = self._closing_ledger(closes_at, latest)
            if ledger is not None and cursor is not None and cursor >= ledger:
                return True, latest
        if agenda.record is not None and self.signer is not None:
            try:
                status = self.signer.status(agenda.record["tx_hash"])
            except Exception:
                status = {}
            if status.get("validated") or latest["index"] > (agenda.record["last_ledger"] or 0) + RECORD_MARGIN:
                return True, latest
        return False, latest

    def tick(self, now: datetime | None = None) -> dict:
        """Una vuelta: anuncia lo que toca, cierra las listas que ya vencieron, sortea las
        que ya tienen su ledger de la suerte y firma las actas. Devuelve qué hizo.

        Está hecha para llamarse seguido: mientras no pasa nada, no toca la base."""
        out = {"announced": 0, "closed": 0, "void": 0, "drawn": 0, "records": 0}
        if not self.enabled:
            return out
        now = _utc(now or self.clock())
        with self._lock:
            latest = None
            if self._agenda is not None:
                ready, latest = self._something_ready(self._agenda, now)
                if not ready:
                    return out
            latest = latest or self._latest()
            self._pass(now, latest, out)
        return out

    def _pass(self, now: datetime, latest: dict | None, out: dict) -> None:
        cursor = self.cursor()
        with self.pool.connection() as conn:
            out["announced"] += self.plan(conn, now)
            due = conn.execute("SELECT * FROM draws WHERE chain = %s AND state = 'open' AND closes_at <= %s "
                               "ORDER BY closes_at, id", (self.chain, now)).fetchall()
        # 1. Cerrar las listas que ya vencieron, cuando el lector ya pasó su ledger de cierre.
        for closes_at in sorted({d["closes_at"] for d in due}):
            batch = [d for d in due if d["closes_at"] == closes_at]
            ledger = self._closing_ledger(closes_at, latest)
            if ledger is None or cursor is None or cursor < ledger:
                if now >= closes_at + GIVE_UP:
                    with self.pool.connection() as conn:
                        conn.execute("UPDATE draws SET state = 'void', void_reason = %s, closed_at = %s "
                                     "WHERE chain = %s AND state = 'open' AND closes_at = %s",
                                     (LEDGER_GONE, now, self.chain, closes_at))
                    out["void"] += len(batch)
                continue
            with self.pool.connection() as conn:
                addresses = sorted({e["address"] for d in batch for e in self._entries(conn, d)})
            self._read_funders(addresses)
            with self.pool.connection() as conn:
                engine.lock(conn)  # mientras se cierra, no entra ningún voto
                for d in batch:
                    out[self.close(conn, d, ledger, now)] += 1
        # 2. Sortear las listas cuyo ledger de la suerte ya cerró.
        with self.pool.connection() as conn:
            waiting = conn.execute("SELECT * FROM draws WHERE chain = %s AND state = 'closed' ORDER BY closes_at, id",
                                   (self.chain,)).fetchall()
        for d in waiting:
            if latest is None or latest["index"] < d["lucky_ledger"]:
                continue
            found = self._ledger_hash(d["lucky_ledger"])
            with self.pool.connection() as conn:
                if found is not None:
                    self.draw(conn, d, found, now)
                    out["drawn"] += 1
                elif now >= d["closed_at"] + GIVE_UP:
                    conn.execute("UPDATE draws SET state = 'void', void_reason = %s WHERE id = %s", (LEDGER_GONE, d["id"]))
                    out["void"] += 1
        # 3. Las actas de los cierres de temporada.
        with self.pool.connection() as conn:
            self._write_records(conn)
        out["records"] += self._sign_records(latest, now)
        # 4. Qué se espera ahora. De aquí en adelante, la vuelta mira esto y no la base.
        with self.pool.connection() as conn:
            out["announced"] += self.plan(conn, now)  # cerrado el semanal, se anuncia el que sigue
            open_ = conn.execute("SELECT closes_at FROM draws WHERE chain = %s AND state = 'open'", (self.chain,)).fetchall()
            lucky = conn.execute("SELECT DISTINCT lucky_ledger FROM draws WHERE chain = %s AND state = 'closed'",
                                 (self.chain,)).fetchall()
            records = conn.execute("SELECT tx_hash, last_ledger FROM draw_records WHERE chain = %s AND validated_at IS NULL "
                                   "AND attempts < %s ORDER BY closes_at", (self.chain, RECORD_ATTEMPTS)).fetchall()
            planning = self._next_plan(conn, now)
        ahead = [d["closes_at"] for d in open_ if d["closes_at"] > now] + ([planning] if planning else [])
        sent = next((r for r in records if r["tx_hash"] is not None), None)
        self._agenda = _Agenda(
            wake=min(ahead) if ahead else None,
            closing=sorted({d["closes_at"] for d in open_ if d["closes_at"] <= now}),
            lucky=[r["lucky_ledger"] for r in lucky],
            record=dict(sent) if sent else None,
            # Un acta que no se pudo firmar se intenta otra vez más tarde, no en cada vuelta.
            sign_at=now + SIGN_AGAIN if any(r["tx_hash"] is None for r in records) else None)


def run_forever(draws: Draws, every: float = 30.0, stop: threading.Event | None = None) -> None:
    """La vuelta del sorteo, sin parar. Un error no la detiene: se intenta en la siguiente."""
    stop = stop or threading.Event()
    while not stop.is_set():
        try:
            done = draws.tick()
            if any(done.values()):
                log.info("Sorteo: %s", done)
        except Exception:
            log.exception("Error en la vuelta del sorteo")
        stop.wait(every)
