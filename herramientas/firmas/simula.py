"""Cuántas personas pueden firmar a la vez, con un Xaman de mentira (docs/AVISOS_DE_XAMAN.md).

    cd indexer && python ../herramientas/firmas/simula.py

No habla con Xaman ni con el sitio: usa el reloj de la simulación y el código de verdad del
lector (xaman_watch.py). Cada persona pide un voto, tarda en firmarlo y su página pregunta
cada 5 segundos, como la de verdad (lib/wallets/solicitud.ts). Lo que supone está en `Mundo`.
"""

from __future__ import annotations

import hashlib
import heapq
import hmac
import json
import random
import statistics
import sys
import uuid as uuids
from collections import deque
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "indexer"))

from voteranking_indexer.xaman_watch import XamanDown, XamanWatch  # noqa: E402

SECRET = "0c7a4e1f-1111-4222-8333-944455566677"
POLL = 5.0
MINUTES = 10


class Xaman:
    """Admite `limit` llamadas por minuto, y dentro de ellas `creates` solicitudes nuevas."""

    def __init__(self, world: "Mundo") -> None:
        self.w, self.calls, self.creates = world, deque(), deque()
        self.total = self.refused_create = self.refused_look = 0
        self.requests: dict[str, dict] = {}

    def _pass(self, window: deque, limit: float) -> bool:
        while window and window[0] <= self.w.now - 60:
            window.popleft()
        return len(window) < limit

    def _count(self) -> None:
        self.total += 1
        if not self._pass(self.calls, self.w.limit):
            raise XamanDown(429)
        self.calls.append(self.w.now)

    def create(self, body: dict) -> dict:
        try:
            self._count()
            if not self._pass(self.creates, self.w.creates):
                raise XamanDown(429)
        except XamanDown:
            self.refused_create += 1
            raise
        self.creates.append(self.w.now)
        uuid = str(uuids.UUID(int=self.w.dice.getrandbits(128)))
        self.requests[uuid] = {"meta": {"signed": False, "resolved": False}, "response": {},
                               "custom_meta": body["custom_meta"], "payload": {"tx_type": "Payment"}}
        return {"uuid": uuid}

    def get(self, uuid: str) -> dict:
        try:
            self._count()
        except XamanDown:
            self.refused_look += 1
            raise
        return self.requests[uuid]

    def sign(self, uuid: str) -> None:
        self.requests[uuid].update(meta={"signed": True, "resolved": True},
                                   response={"account": "r", "txid": "F" * 64, "dispatched_result": "tesSUCCESS"})


class AsBefore:
    """El lector de antes: cada pregunta de la página era una pregunta a Xaman."""

    def __init__(self, api: Xaman) -> None:
        self.create = api.create
        self._get = api.get

    def get(self, uuid: str, *, moved: bool = False) -> dict:
        return self._get(uuid)


class Mundo:
    """`together`: cuántas personas están firmando en todo momento, durante 10 minutos.
    `mode`: "antes", "sin aviso" (el código nuevo sin la dirección puesta) o "con aviso".
    La mitad firma en su celular: su página duerme mientras tanto y mira al volver, 2 segundos
    después. La otra mitad está en la computadora, con el canal de Xaman abierto. `lost` es la
    parte de los avisos, y de los mensajes de ese canal, que se pierde."""

    def __init__(self, together: int, mode: str, *, limit: float = 60, creates: float = 1e9, lost: float = 0.02, seed: int = 7) -> None:
        self.now, self.limit, self.creates, self.lost = 0.0, limit, creates, lost
        self.mode, self.dice = mode, random.Random(seed)
        self.xaman = Xaman(self)
        self.reader = AsBefore(self.xaman) if mode == "antes" else XamanWatch(self.xaman, secret=SECRET, clock=lambda: self.now)
        self.events: list = []
        self.n = 0
        self.waits: list[float] = []  # de firmar a que la página lo sepa
        self.never = 0
        for _ in range(together):
            self.at(self.dice.uniform(0, 45), self.arrive)

    def at(self, delay: float, what, *args) -> None:
        self.n += 1
        heapq.heappush(self.events, (self.now + delay, self.n, what, args))

    def run(self) -> "Mundo":
        while self.events:
            self.now, _, what, args = heapq.heappop(self.events)
            what(*args)
        return self

    # ---- Una persona ----

    def arrive(self) -> None:
        if self.now > MINUTES * 60:
            return
        try:
            uuid = self.reader.create({"txjson": {"TransactionType": "Payment"}, "custom_meta": {"identifier": "p"}, "options": {}})["uuid"]
        except XamanDown:
            self.at(10, self.arrive)  # "Try again in a moment": lo vuelve a tocar
            return
        me = {"uuid": uuid, "phone": self.dice.random() < 0.5, "signed": None, "knows": False, "awake": True}
        if me["phone"]:
            me["awake"] = False
        self.at(self.dice.triangular(15, 120, 35), self.sign, me)
        self.at(POLL, self.poll, me)

    def sign(self, me: dict) -> None:
        me["signed"] = self.now
        self.xaman.sign(me["uuid"])
        if self.mode == "con aviso" and self.dice.random() >= self.lost:
            self.at(self.dice.uniform(0.3, 2), self.notice, me["uuid"])
        if me["phone"]:
            self.at(2, self.back, me)
        elif self.dice.random() >= self.lost:
            self.at(0.3, self.ask, me, True)

    def back(self, me: dict) -> None:
        me["awake"] = True
        self.ask(me, True)

    def notice(self, uuid: str) -> None:
        body = json.dumps({"payloadResponse": {"payload_uuidv4": uuid, "signed": True, "txid": "F" * 64}}, separators=(",", ":")).encode()
        seal = hmac.new(SECRET.replace("-", "", 1).encode(), b"1" + body, hashlib.sha1).hexdigest()
        assert self.reader.notice("1", seal, body)

    def poll(self, me: dict) -> None:
        if me["knows"]:
            return
        if me["signed"] and self.now - me["signed"] > 600:
            self.never += 1
            self.at(0, self.arrive)
            return
        if me["awake"]:
            self.ask(me, False)
        self.at(POLL, self.poll, me)

    def ask(self, me: dict, moved: bool) -> None:
        if me["knows"]:
            return
        try:
            seen = self.reader.get(me["uuid"], moved=moved)
        except XamanDown:
            return
        if seen["meta"]["signed"]:
            me["knows"] = True
            self.waits.append(self.now - me["signed"])
            self.at(self.dice.uniform(0, 3), self.arrive)  # llega otra persona en su lugar


def line(w: Mundo) -> str:
    waits = sorted(w.waits) or [0.0]
    asked = (w.xaman.total - w.xaman.refused_create) / max(1, len(w.waits))
    return (f"{len(w.waits) / MINUTES:7.1f} {asked:9.1f} {w.xaman.total / MINUTES:9.0f} {w.xaman.refused_create:9d} {w.xaman.refused_look:8d}"
            f" {statistics.median(waits):8.1f} {waits[int(len(waits) * .95)]:8.1f} {waits[-1]:8.1f} {w.never:8d}")


def main() -> None:
    print("firman a la vez | votos/min  llam/voto  llam/min  negados: pedir, mirar | espera: media, 95%, máx (s) | sin saber")
    for title, limits in (("Xaman admite 60 llamadas por minuto (su día más estricto)", {"limit": 60}),
                          ("Xaman admite 200", {"limit": 200}),
                          ("Xaman admite 200, y 30 solicitudes nuevas por minuto", {"limit": 200, "creates": 30})):
        print(f"\n{title}")
        for mode in ("antes", "sin aviso", "con aviso"):
            for together in (1, 4, 8, 16, 25, 50, 100):
                print(f"{mode:9} {together:4d} {line(Mundo(together, mode, **limits).run())}")
    print("\nSe pierden todos los mensajes del canal y la mitad de los avisos; admite 60")
    for together in (4, 16, 25):
        print(f"con aviso {together:4d} {line(Mundo(together, 'con aviso', limit=60, lost=0.5).run())}")


if __name__ == "__main__":
    main()
