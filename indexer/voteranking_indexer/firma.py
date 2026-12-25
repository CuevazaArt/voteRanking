"""Lo que se lee en Xaman al firmar: por quién se vota y cuánto cuesta.

Xaman lo enseña arriba de todo, bajo el nombre voteRanking (`custom_meta.instruction`,
hasta 280 letras). Sin esto solo dice "Payment" y la nota `{"t":"best-dessert","c":"baklava"}`,
que un fan no entiende (visto en las capturas de Juan del 25 de diciembre de 2026).

Los textos van en los idiomas del sitio (idiomas.py). Solo hay solicitudes en redes de
prueba (receipts.py): por eso todos dicen que el dinero es de prueba. **Antes de la red
principal hay que quitar esa frase.**
"""

from __future__ import annotations

from decimal import Decimal

from .idiomas import BASE_LANG

MAX_LETTERS = 280

_FREE = {
    "en": "It has no price: the network only asks for a minimum payment of {cost}.",
    "es": "No tiene precio: la red solo pide un pago mínimo de {cost}.",
    "pt": "Não tem preço: a rede só pede um pagamento mínimo de {cost}.",
    "de": "Sie hat keinen Preis: Das Netzwerk verlangt nur eine Mindestzahlung von {cost}.",
    "ja": "票に値段はありません。ネットワークの最低額{cost}だけ支払います。",
    "ko": "투표에는 가격이 없어요. 네트워크 최소 금액 {cost}만 결제돼요.",
}
_TEST = {
    "en": "This is test money, with no real value.",
    "es": "Es dinero de prueba, sin valor real.",
    "pt": "É dinheiro de teste, sem valor real.",
    "de": "Das ist Testgeld ohne echten Wert.",
    "ja": "テスト用のお金で、実際の価値はありません。",
    "ko": "테스트용 돈이라 실제 가치는 없어요.",
}
_FIRST = {
    "vote": {
        "en": "Your vote for {name} in “{topic}”.",
        "es": "Tu voto por {name} en «{topic}».",
        "pt": "Seu voto em {name} em “{topic}”.",
        "de": "Deine Stimme für {name} bei „{topic}“.",
        "ja": "「{topic}」で{name}に投票します。",
        "ko": "“{topic}”에서 {name}에 투표해요.",
    },
    "move": {
        "en": "Move your vote to {name} in “{topic}”.",
        "es": "Mueves tu voto a {name} en «{topic}».",
        "pt": "Você move seu voto para {name} em “{topic}”.",
        "de": "Du verschiebst deine Stimme zu {name} bei „{topic}“.",
        "ja": "「{topic}」の票を{name}に移します。",
        "ko": "“{topic}”의 표를 {name}(으)로 옮겨요.",
    },
    "boost": {
        "en": "Your Boost for {name} in “{topic}”. It costs {cost} and can't be moved.",
        "es": "Tu Empujón para {name} en «{topic}». Cuesta {cost} y no se puede mover.",
        "pt": "Seu Empurrão para {name} em “{topic}”. Custa {cost} e não pode ser movido.",
        "de": "Dein Schub für {name} bei „{topic}“. Er kostet {cost} und lässt sich nicht verschieben.",
        "ja": "「{topic}」で{name}をひと押しします。{cost}かかり、あとから移せません。",
        "ko": "“{topic}”에서 {name}을(를) 밀어줘요. {cost}가 들고, 나중에 옮길 수 없어요.",
    },
    "support": {
        "en": "Your support for voteRanking: {cost}. It isn't a vote and changes no ranking.",
        "es": "Tu apoyo a voteRanking: {cost}. No es un voto y no cambia ningún ranking.",
        "pt": "Seu apoio ao voteRanking: {cost}. Não é um voto e não muda nenhum ranking.",
        "de": "Deine Unterstützung für voteRanking: {cost}. Sie ist keine Stimme und ändert kein Ranking.",
        "ja": "voteRankingへの応援：{cost}。投票ではなく、ランキングは変わりません。",
        "ko": "voteRanking 응원: {cost}. 투표가 아니며 순위는 바뀌지 않아요.",
    },
}
_SIGN_IN = {
    "en": "Sign in to voteRanking ({site}). It's free. Approve it only if you just tapped Connect there yourself.",
    "es": "Entras a voteRanking ({site}). Es gratis. Apruébalo solo si tú acabas de tocar Conectar ahí.",
    "pt": "Você entra no voteRanking ({site}). É grátis. Aprove só se você mesmo acabou de tocar em Conectar lá.",
    "de": "Du meldest dich bei voteRanking an ({site}). Es ist kostenlos. Bestätige nur, wenn du dort gerade selbst auf Verbinden getippt hast.",
    "ja": "voteRanking（{site}）にログインします。無料です。いまご自身で「接続」を押した場合だけ承認してください。",
    "ko": "voteRanking({site})에 로그인해요. 무료예요. 방금 직접 연결을 누른 경우에만 승인하세요.",
}


def price(drops: int, lang: str) -> str:
    """1500 drops -> "0.0015 XRP", con el signo decimal de cada idioma."""
    text = f"{Decimal(drops) / 1_000_000:f}"
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    return f"{text.replace('.', ',') if lang in ('pt', 'de') else text} XRP"


def _short(text: str, most: int) -> str:
    text = " ".join(text.split())
    return text if len(text) <= most else f"{text[:most - 1].rstrip()}…"


def reading(kind: str, *, drops: int, lang: str | None, name: str = "", topic: str = "") -> str:
    """El texto de un voto (`vote`), un cambio de voto (`move`), un Empujón (`boost`) o un apoyo (`support`)."""
    lang = lang if lang in _TEST else BASE_LANG
    parts = [_FIRST[kind][lang], *([_FREE[lang]] if kind in ("vote", "move") else []), _TEST[lang]]
    # Los nombres van recortados: el texto entero cabe siempre.
    said = {"name": _short(name, 50), "topic": _short(topic, 55), "cost": price(drops, lang)}
    return ("" if lang == "ja" else " ").join(parts).format(**said)[:MAX_LETTERS]


def sign_in(site: str, lang: str | None) -> str:
    return _SIGN_IN.get(lang or "", _SIGN_IN[BASE_LANG]).format(site=site)
