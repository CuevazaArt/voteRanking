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
from functools import partial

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
        "en": "Your Boost for {name} in “{topic}”. It costs {cost}, can't be moved, and doesn't change the ranking.",
        "es": "Tu Empujón para {name} en «{topic}». Cuesta {cost}, no se puede mover y no cambia el ranking.",
        "pt": "Seu Empurrão para {name} em “{topic}”. Custa {cost}, não pode ser movido e não muda o ranking.",
        "de": "Dein Schub für {name} bei „{topic}“. Er kostet {cost}, lässt sich nicht verschieben und ändert das Ranking nicht.",
        "ja": "「{topic}」で{name}をひと押しします。{cost}かかり、あとから移せず、順位は変わりません。",
        "ko": "“{topic}”에서 {name}을(를) 밀어줘요. {cost}가 들고, 나중에 옮길 수 없으며 순위는 바뀌지 않아요.",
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

# Entrar y votar con una sola firma: dice las dos cosas, porque aprobarla también abre
# la cuenta en el sitio que la pidió. La advertencia va al final y nunca se recorta.
_VOTE_SIGN_IN = {
    "en": "Your vote for {name} in “{topic}”, and the same signature signs you in to voteRanking ({site}). No price: just the "
          "network minimum ({cost}, test money). Approve it only if you just tapped Vote there yourself.",
    "es": "Tu voto por {name} en «{topic}», y con la misma firma entras a voteRanking ({site}). No tiene precio: solo el "
          "mínimo de la red ({cost}, dinero de prueba). Apruébalo solo si tú acabas de tocar Votar ahí.",
    "pt": "Seu voto em {name} em “{topic}”, e com a mesma assinatura você entra no voteRanking ({site}). Não tem preço: só o "
          "mínimo da rede ({cost}, dinheiro de teste). Aprove só se você mesmo acabou de tocar em Votar lá.",
    "de": "Deine Stimme für {name} bei „{topic}“; dieselbe Signatur meldet dich bei voteRanking an ({site}). Kein Preis: nur "
          "das Netzminimum ({cost}, Testgeld). Bestätige nur, wenn du dort gerade selbst auf Abstimmen getippt hast.",
    "ja": "「{topic}」で{name}に投票し、同じ署名でvoteRanking（{site}）にログインします。値段はなく、ネットワークの最低額"
          "（{cost}、テスト用のお金）だけです。いまご自身で投票を押した場合だけ承認してください。",
    "ko": "“{topic}”에서 {name}에 투표하고, 같은 서명으로 voteRanking({site})에 로그인해요. 가격은 없고 네트워크 최소 금액"
          "({cost}, 테스트용 돈)만 결제돼요. 방금 직접 투표를 누른 경우에만 승인하세요.",
}


# La entrada al sorteo (draws.py, docs/SORTEO.md). Dice a qué sorteo entra y con cuántos
# boletos, que su wallet queda en la lista pública, que el sitio no cobra y que el premio
# no tiene valor en dinero: lo que Juan pidió dejar claro (26 de diciembre de 2026).
# Lucky Draw, Treasure y Season Crown son nombres propios: no se traducen.
_DRAW = {
    "en": "You enter the Lucky Draw: {draw}. Tickets: {n}. Your wallet shows on the public list. voteRanking charges "
          "nothing: the network asks for a minimum payment of {cost}. The prize has no cash value.",
    "es": "Entras al Lucky Draw: {draw}. Boletos: {n}. Tu wallet sale en la lista pública. voteRanking no cobra "
          "nada: la red solo pide un pago mínimo de {cost}. El premio no tiene valor en dinero.",
    "pt": "Você entra no Lucky Draw: {draw}. Bilhetes: {n}. Sua carteira aparece na lista pública. O voteRanking "
          "não cobra nada: a rede só pede o mínimo de {cost}. O prêmio não tem valor em dinheiro.",
    "de": "Du nimmst am Lucky Draw teil: {draw}. Lose: {n}. Deine Wallet steht in der öffentlichen Liste. "
          "voteRanking verlangt nichts: nur die Mindestzahlung des Netzwerks von {cost}. Der Preis hat keinen Geldwert.",
    "ja": "Lucky Drawに参加します：{draw}。チケット：{n}枚。あなたのウォレットは公開の参加リストに載ります。voteRankingは料金を"
          "取りません。ネットワークの最低額{cost}だけ支払います。賞品に金銭的な価値はありません。",
    "ko": "Lucky Draw에 참가해요: {draw}. 티켓: {n}장. 내 지갑이 공개 참가 목록에 표시돼요. voteRanking은 요금을 받지 않아요. "
          "네트워크 최소 금액 {cost}만 결제돼요. 상품에는 금전적 가치가 없어요.",
}
# Cómo se nombra cada sorteo dentro de esa frase. `day` es la fecha de cierre, como 2027-01-04.
_DRAW_NAME = {
    "weekly": {
        "en": "Weekly Treasure, list closes {day}", "es": "Weekly Treasure, la lista cierra el {day}",
        "pt": "Weekly Treasure, a lista fecha em {day}", "de": "Weekly Treasure, Schluss am {day}",
        "ja": "Weekly Treasure（リスト締め切り：{day}）", "ko": "Weekly Treasure(목록 마감: {day})",
    },
    "topic": {
        "en": "Topic Treasure of “{topic}”", "es": "Topic Treasure de «{topic}»", "pt": "Topic Treasure de “{topic}”",
        "de": "Topic Treasure zu „{topic}“", "ja": "「{topic}」のTopic Treasure", "ko": "“{topic}”의 Topic Treasure",
    },
    "crown": {
        "en": "Season {season} Crown", "es": "Season Crown de la temporada {season}", "pt": "Season Crown da temporada {season}",
        "de": "Season Crown der Saison {season}", "ja": "シーズン{season}のSeason Crown", "ko": "시즌 {season}의 Season Crown",
    },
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


def vote_sign_in(site: str, *, drops: int, lang: str | None, name: str, topic: str) -> str:
    """El texto de quien entra votando. Dice más cosas que un voto: si no cabe, lo que se
    recorta son los nombres, nunca de qué sitio es ni la advertencia."""
    lang = lang if lang in _VOTE_SIGN_IN else BASE_LANG
    text = partial(_VOTE_SIGN_IN[lang].format, site=site, cost=price(drops, lang))
    room = MAX_LETTERS - len(text(name="", topic=""))
    name, topic = _short(name, 50), _short(topic, 55)
    if len(name) + len(topic) > room:
        topic = _short(topic, max(room - len(name), room // 2))
        name = _short(name, room - len(topic))
    return text(name=name, topic=topic)


def draw_entry(kind: str, *, lang: str | None, tickets: int, drops: int, day: str, season: int | None = None,
               topic: str = "") -> str:
    """El texto de una entrada al sorteo: semanal (`weekly`), la pieza de un tema (`topic`) o la
    Season Crown (`crown`). Si no cabe, lo que se recorta es el nombre del tema."""
    lang = lang if lang in _DRAW else BASE_LANG
    joiner = "" if lang == "ja" else " "

    def whole(topic_name: str) -> str:
        name = "Season Crown" if kind == "crown" and not season else _DRAW_NAME[kind][lang].format(
            day=day, season=season, topic=topic_name)
        return joiner.join([_DRAW[lang].format(draw=name, n=tickets, cost=price(drops, lang)), _TEST[lang]])

    room = MAX_LETTERS - len(whole(""))
    return whole(_short(topic, max(room, 8)) if topic else "")[:MAX_LETTERS]

