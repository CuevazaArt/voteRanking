"""La cuenta del fan: apodo y rango de edad (docs/CUENTA.md).

Decidido por el fundador el 21 de diciembre de 2026:

- "Apodo y avatar": el sitio muestra un apodo en lugar de la dirección. El
  primero sale al azar y es amable ("Violet Axolotl"); se puede cambiar y se
  puede borrar, y al borrarlo sale otro al azar. Es comodidad, no anonimato:
  los votos siguen siendo públicos en XRPL y la página lo dice.
- "13 y 18": 13 años para tener cuenta y 18 para pagar, sujeto a la revisión
  del abogado. Se guarda el rango, nunca la edad. Mirar no pide nada.

Qué alcanza a frenar esto y qué no. La web pide permiso a este servidor justo
antes de cada pago (`payment_permit`), y sin haber dicho 18 o más no lo da.
Pero un pago directo a la cuenta del proyecto desde cualquier wallet no pasa
por la web ni por este servidor, y la edad es la que la persona dice: nadie la
comprueba. El lector sigue contando esos pagos con las reglas de siempre.
"""

from __future__ import annotations

import re
import secrets
import unicodedata
from datetime import datetime, timedelta

from psycopg import Connection, errors

# PROVISIONALES, sujetas a la revisión del abogado.
ACCOUNT_MIN_AGE = 13
PAY_MIN_AGE = 18
MAX_AGE = 120
# Lo único que se guarda de la edad: 13 a 17, o 18 o más (`age_range`).
AGE_RANGES = ("teen", "adult")
# Quien se equivocó, o cumplió 18, puede contestar otra vez pasado este tiempo.
AGE_AGAIN = timedelta(days=30)
# Los gustos que caben en una cuenta (docs/CUENTA.md).
MAX_TASTES = 3
# Espera entre un apodo escrito y el siguiente. Borrarlo se puede siempre.
NICKNAME_AGAIN = timedelta(hours=24)
NICKNAME_MIN, NICKNAME_MAX = 3, 24

ADJECTIVES = (
    "Amber", "Aqua", "Autumn", "Bouncy", "Brave", "Breezy", "Bright", "Bubbly", "Calm", "Cheerful", "Clever",
    "Copper", "Coral", "Cosmic", "Cozy", "Crimson", "Curious", "Dancing", "Dapper", "Dazzling", "Dreamy",
    "Eager", "Electric", "Emerald", "Festive", "Fluffy", "Friendly", "Gentle", "Giggly", "Glowing", "Golden",
    "Happy", "Humming", "Indigo", "Jolly", "Jumping", "Kind", "Lively", "Lucky", "Lunar", "Magenta", "Mellow",
    "Merry", "Minty", "Misty", "Nimble", "Peachy", "Playful", "Polite", "Quick", "Quiet", "Radiant", "Rosy",
    "Ruby", "Scarlet", "Shiny", "Silver", "Singing", "Snowy", "Solar", "Sparkly", "Speedy", "Starry", "Sunny",
    "Swift", "Teal", "Thoughtful", "Turquoise", "Velvet", "Violet", "Warm", "Whistling", "Witty", "Zesty",
)
ANIMALS = (
    "Alpaca", "Armadillo", "Axolotl", "Badger", "Beaver", "Bison", "Bluebird", "Bunny", "Butterfly", "Capybara",
    "Cardinal", "Chameleon", "Chinchilla", "Condor", "Coyote", "Cricket", "Dolphin", "Dragonfly", "Falcon",
    "Ferret", "Finch", "Firefly", "Flamingo", "Fox", "Gecko", "Hare", "Hedgehog", "Heron", "Hummingbird",
    "Iguana", "Jaguar", "Kestrel", "Kingfisher", "Koala", "Ladybug", "Lemur", "Llama", "Lynx", "Macaw",
    "Manatee", "Marmot", "Meerkat", "Narwhal", "Ocelot", "Octopus", "Orca", "Otter", "Owl", "Panda", "Pangolin",
    "Parrot", "Pelican", "Penguin", "Puffin", "Quetzal", "Quokka", "Raccoon", "Robin", "Salamander", "Seahorse",
    "Seal", "Sparrow", "Squirrel", "Starfish", "Swallow", "Tapir", "Toucan", "Turtle", "Vicuna", "Walrus",
    "Whale", "Wombat", "Woodpecker", "Zebra",
)

# Nadie se hace pasar por el equipo ni por las marcas que usamos. Se busca
# dentro de la llave del apodo, así "The V0teRanking Team" tampoco pasa.
_TEAM_WORDS = (
    "voteranking", "admin", "moderator", "moderador", "moderacion", "moderation", "official", "oficial", "support",
    "soporte", "staff", "helpdesk", "xaman", "xumm", "xrpl", "xrpledger", "ripple",
)
_TEAM_EXACT = ("mod", "mods", "team", "theteam", "equipo", "system", "sistema", "root", "owner", "founder", "fundador",
               "ceo", "xrp", "anonymous", "deleted", "運営", "公式", "管理者", "운영자", "관리자", "공식")
# Una lista corta de personas muy conocidas. No puede ser completa: lo que
# falte lo corrige el equipo con "reset nickname".
_FAMOUS = (
    "elon musk", "donald trump", "joe biden", "barack obama", "kamala harris", "vladimir putin", "xi jinping",
    "volodymyr zelensky", "claudia sheinbaum", "lopez obrador", "javier milei", "nayib bukele", "lula da silva",
    "pope leo", "pope francis", "papa francisco", "king charles", "greta thunberg", "bill gates", "jeff bezos",
    "mark zuckerberg", "tim cook", "sam altman", "vitalik buterin", "satoshi nakamoto", "changpeng zhao",
    "brad garlinghouse", "chris larsen", "david schwartz", "joel katz", "jed mccaleb", "wietse wind",
    "taylor swift", "beyonce", "rihanna", "shakira", "bad bunny", "karol g", "rosalia", "peso pluma", "luis miguel",
    "billie eilish", "ariana grande", "lady gaga", "justin bieber", "ed sheeran", "dua lipa", "selena gomez",
    "bruno mars", "kanye west", "blackpink", "jungkook", "anitta", "lionel messi", "cristiano ronaldo", "neymar",
    "kylian mbappe", "lebron james", "michael jordan", "serena williams", "roger federer", "rafael nadal",
    "shohei ohtani", "canelo alvarez", "checo perez", "lewis hamilton", "max verstappen", "mrbeast", "pewdiepie",
    "ibai llanos", "auronplay", "elrubius", "oprah winfrey", "tom cruise", "leonardo dicaprio", "keanu reeves",
    "hayao miyazaki", "guillermo del toro",
)
# Letras que se leen igual que otra. "l", "i" y "1" se confunden entre sí.
_LOOKALIKE = str.maketrans({"0": "o", "1": "i", "l": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b"})
# Las letras que usan los seis idiomas del sitio. Fuera quedan, por ejemplo,
# el cirílico y el griego, que tienen letras idénticas a las nuestras.
_SCRIPTS = ("LATIN", "HIRAGANA", "KATAKANA", "CJK UNIFIED", "HANGUL", "IDEOGRAPHIC")
_LIKE_ADDRESS = re.compile(r"^r[1-9A-HJ-NP-Za-km-z]{19,}$")


class NicknameError(ValueError):
    """El apodo no se puede usar. `code` lo traduce la web."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


def nickname_key(name: str) -> str:
    """Lo que hace iguales a dos apodos que se leen igual."""
    text = unicodedata.normalize("NFKD", unicodedata.normalize("NFKC", name).casefold())
    # Se quitan los acentos latinos, pero no las marcas de sonido del japonés
    # (か y が son sílabas distintas), que NFC vuelve a juntar con su letra.
    letters = "".join(c for c in text if c.isalnum() or c in "\u3099\u309a")
    return unicodedata.normalize("NFC", letters.translate(_LOOKALIKE))


_TEAM_KEYS = tuple(nickname_key(w) for w in _TEAM_WORDS)
_TEAM_EXACT_KEYS = frozenset(nickname_key(w) for w in _TEAM_EXACT)
_FAMOUS_KEYS = tuple(nickname_key(w) for w in _FAMOUS)


def clean_nickname(raw: str) -> str:
    """El apodo listo para guardar, o NicknameError si no se puede usar."""
    name = " ".join(unicodedata.normalize("NFKC", raw or "").split())
    if not NICKNAME_MIN <= len(name) <= NICKNAME_MAX:
        raise NicknameError("nickname_length", f"A nickname has {NICKNAME_MIN} to {NICKNAME_MAX} characters")
    for c in name:
        if c in " -'" or c.isascii() and c.isdigit():
            continue
        # Los acentos ya vienen dentro de su letra (NFKC): uno suelto no pasa.
        if not (c.isalpha() or c == "ー") or not unicodedata.name(c, "").startswith(_SCRIPTS):
            raise NicknameError("nickname_letters", "A nickname uses letters, numbers, spaces, and hyphens")
    key = nickname_key(name)
    if len(key) < 2 or not any(c.isalpha() for c in name):
        raise NicknameError("nickname_letters", "A nickname needs some letters")
    if _LIKE_ADDRESS.match(name):
        raise NicknameError("nickname_taken", "A nickname can't look like a wallet address")
    if key in _TEAM_EXACT_KEYS or any(w in key for w in _TEAM_KEYS) or any(w in key for w in _FAMOUS_KEYS):
        raise NicknameError("nickname_reserved", "That nickname could pass for the team or a well-known person")
    return name


def random_nickname(numbered: bool = False) -> str:
    name = f"{secrets.choice(ADJECTIVES)} {secrets.choice(ANIMALS)}"
    if numbered or len(name) > NICKNAME_MAX:
        return f"{secrets.choice([a for a in ANIMALS if len(a) <= 9])} {secrets.randbelow(9000) + 1000}"
    return name


def assign_nickname(conn: Connection, member_id: int, now: datetime) -> str:
    """Le pone a un miembro un apodo al azar que nadie más tenga."""
    for attempt in range(40):
        name = random_nickname(numbered=attempt >= 20)
        try:
            with conn.transaction():
                conn.execute(
                    "UPDATE forum_members SET nickname = %s, nickname_key = %s, nickname_custom = false, "
                    "nickname_set_at = %s WHERE id = %s", (name, nickname_key(name), now, member_id))
            return name
        except errors.UniqueViolation:
            continue
    raise RuntimeError("No quedó ningún apodo libre")  # 40 choques seguidos: no pasa


def age_goes_down(before: str | None, after: str | None) -> bool:
    """¿Lo que contesta ahora es menos de lo que ya había dicho? Nadie cumple años al revés."""
    order = (None, *AGE_RANGES)
    return before is not None and order.index(after) < order.index(before)


def age_range(years: int) -> str | None:
    """El rango que se guarda, o None si no alcanza para tener cuenta."""
    if years < ACCOUNT_MIN_AGE:
        return None
    return "adult" if years >= PAY_MIN_AGE else "teen"
