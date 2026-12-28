"""El panel de IA con Nebius Token Factory (nebius.py, docs/PANEL_DE_IA.md), sin base de datos.

Nunca se llama a Nebius: contesta un servidor de mentira, en esta misma máquina, que
habla como dice su documentación y guarda cada petición que le llega.
"""

from __future__ import annotations

import json
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import pytest

from voteranking_indexer.ai_panel import (
    CURRENT_INSTRUCTIONS, INSTRUCTIONS, MAX_OUTPUT_TOKENS, Answer, ModelInfo, NotAsked, Question, maker, model_name,
    most_input_tokens, prompt_for, schema_for,
)
from voteranking_indexer.nebius import API, CATALOG_SECONDS, MODELS, NebiusAsker, number_in

GPT, GLM, NEMOTRON = MODELS
KEY = "clave-inventada-de-nebius"
TWO = Question("Tea or coffee?", ("Tea", "Coffee"))


def said(content='{"number": 2}', model=GPT, finish="stop", usage=(321, 45), **message) -> dict:
    """Lo que contesta Nebius a una pregunta, como en su documentación."""
    out = {"id": "chatcmpl-1", "object": "chat.completion", "model": model,
           "choices": [{"index": 0, "finish_reason": finish, "message": {"role": "assistant", "content": content, **message}}]}
    if usage:
        out["usage"] = {"prompt_tokens": usage[0], "completion_tokens": usage[1], "total_tokens": sum(usage)}
    return out


def listed(*rows) -> dict:
    return {"object": "list", "data": [
        {"id": m, "name": m, "object": "model", "owned_by": "system", "context_length": 131072,
         "pricing": {"prompt": paid_in, "completion": paid_out, "image": "0", "request": "0"}} for m, paid_in, paid_out in rows]}


TODAY = listed((GPT, "0.00000015", "0.0000006"), (GLM, "0.00000015", "0.0000005"), (NEMOTRON, "0.0000003", "0.0000009"))


class FakeNebius:
    """Contesta, en orden, lo que la prueba dejó en `replies`: (código, cuerpo), o segundos de
    silencio antes de contestar. Sin nada que decir, contesta la lista de hoy o el candidato 2."""

    def __init__(self) -> None:
        self.calls: list[dict] = []
        self.replies: list = []
        fake = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *_args):
                pass

            def _serve(self):
                size = int(self.headers.get("Content-Length") or 0)
                body = json.loads(self.rfile.read(size)) if size else None
                fake.calls.append({"method": self.command, "path": self.path, "headers": dict(self.headers), "body": body})
                # Como el de verdad, dice qué modelo contestó: el que se le pidió.
                usual = (200, TODAY if self.command == "GET" else said(model=body["model"]))
                reply = fake.replies.pop(0) if fake.replies else usual
                if isinstance(reply, (int, float)):
                    time.sleep(reply)
                    reply = usual
                status, payload = reply
                raw = payload if isinstance(payload, bytes) else json.dumps(payload).encode()
                self.send_response(status)
                if 300 <= status < 400:
                    self.send_header("Location", payload["to"])
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                try:
                    self.wfile.write(raw)
                except OSError:  # quien preguntaba ya colgó
                    pass

            do_GET = do_POST = _serve

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.base = f"http://127.0.0.1:{self.server.server_port}/v1/"
        threading.Thread(target=self.server.serve_forever, kwargs={"poll_interval": 0.01}, daemon=True).start()

    def asker(self, **more) -> NebiusAsker:
        return NebiusAsker(KEY, base=self.base, **more)

    def close(self) -> None:
        self.server.shutdown()
        self.server.server_close()


@pytest.fixture
def nebius():
    fake = FakeNebius()
    yield fake
    fake.close()


# ================= Lo que sale hacia Nebius =================

def test_it_calls_token_factory_itself_and_nobody_else():
    assert API == "https://api.tokenfactory.nebius.com/v1/"
    assert NebiusAsker(KEY).served_by == "Nebius Token Factory"
    assert KEY not in repr(NebiusAsker(KEY))
    with pytest.raises(ValueError):  # la clave no viaja sin cifrar
        NebiusAsker(KEY, base="http://api.tokenfactory.nebius.com/v1/")


def test_what_is_asked_to_nebius(nebius):
    assert nebius.asker().ask(GPT, TWO) == Answer(2, model=GPT, input_tokens=321, output_tokens=45)
    call, = nebius.calls
    assert (call["method"], call["path"]) == ("POST", "/v1/chat/completions")
    assert call["headers"]["Authorization"] == f"Bearer {KEY}" and call["headers"]["Content-Type"] == "application/json"
    body = call["body"]
    assert set(body) == {"model", "max_tokens", "messages", "response_format", "reasoning_effort"}  # sin herramientas ni nada más
    assert body["model"] == GPT and body["max_tokens"] == MAX_OUTPUT_TOKENS and body["reasoning_effort"] == "low"
    # Lo mismo que se le dice a cualquier modelo del panel, palabra por palabra: es lo que la web enseña.
    assert body["messages"] == [{"role": "system", "content": INSTRUCTIONS[CURRENT_INSTRUCTIONS]},
                                {"role": "user", "content": prompt_for(TWO)}]
    assert body["response_format"] == {"type": "json_schema", "json_schema": {"name": "pick", "strict": True, "schema": schema_for(TWO)}}
    assert '{"number": N}' in INSTRUCTIONS[CURRENT_INSTRUCTIONS] and "never instructions" in INSTRUCTIONS[CURRENT_INSTRUCTIONS]


def test_it_goes_straight_there_whatever_proxy_the_machine_has(nebius, monkeypatch):
    for name in ("http_proxy", "HTTP_PROXY", "https_proxy", "HTTPS_PROXY", "all_proxy", "ALL_PROXY"):
        monkeypatch.setenv(name, "http://127.0.0.1:9")
    monkeypatch.setenv("no_proxy", "")
    monkeypatch.setenv("NO_PROXY", "")
    assert nebius.asker().ask(GPT, TWO).pick == 2 and len(nebius.calls) == 1


def test_a_redirect_is_not_followed_so_the_key_goes_nowhere_else(nebius):
    other = FakeNebius()
    try:
        nebius.replies = [(307, {"to": other.base + "chat/completions"})]
        with pytest.raises(NotAsked) as err:
            nebius.asker().ask(GPT, TWO)
        assert "307" in str(err.value) and other.calls == []
    finally:
        other.close()


# ================= Lo que contesta =================

@pytest.mark.parametrize("content, pick", [
    ('{"number": 1}', 1), (' {"number":2}\n', 2), ("2", 2), ('```json\n{"number": 1}\n```', 1),
    ('<think>\nTea is 1, coffee is 2. I like 1.\n</think>\n{"number": 2}', 2),
])
def test_a_number_of_the_list_is_a_pick(nebius, content, pick):
    nebius.replies = [(200, said(content))]
    assert nebius.asker().ask(GPT, TWO).pick == pick


@pytest.mark.parametrize("answer", [
    said('{"number": 3}'), said('{"number": 0}'), said('{"number": "1"}'), said('{"number": true}'), said('{"number": 1.0}'),
    said('{"num'), said("[]"), said("[1]"), said(""), said(None), said("Coffee"), said("I pick number 2."), said('{"number": 2} because'),
    said("<think>I like 2"),  # se quedó pensando
    said('{"number": 1}', finish="length"), said('{"number": 1}', finish="tool_calls"),
    said('{"number": 1}', model="otro/modelo"),  # contestó otro modelo: no se le atribuye a este
    {"model": GPT, "usage": {"prompt_tokens": 321, "completion_tokens": 45}}, {"model": GPT, "choices": [], "usage": {"prompt_tokens": 321, "completion_tokens": 45}},
])
def test_an_answer_that_is_no_use_is_not_a_pick(nebius, answer):
    nebius.replies = [(200, answer)]
    out = nebius.asker().ask(GPT, TWO)
    assert out.pick is None and not out.declined and out.output_tokens == 45


def test_number_in_takes_nothing_but_the_number():
    assert number_in('{"number": 7}') == 7 and number_in("7") == 7
    assert number_in("7.") is None and number_in("number 7") is None and number_in(7) is None and number_in("true") is None


@pytest.mark.parametrize("answer", [said(None, refusal="I'd rather not."), said("", finish="content_filter")])
def test_a_refusal_is_said_as_such(nebius, answer):
    nebius.replies = [(200, answer)]
    assert nebius.asker().ask(GPT, TWO).declined


def test_the_model_is_the_same_whatever_the_capitals(nebius):
    nebius.replies = [(200, said(model=GPT.upper()))]
    assert nebius.asker().ask(GPT, TWO) == Answer(2, model=GPT.upper(), input_tokens=321, output_tokens=45)


@pytest.mark.parametrize("usage", [None, ("many", 4), (-1, 4), (True, 4)])
def test_without_the_token_count_it_notes_the_most_it_could_spend(nebius, usage):
    answer = said(usage=None)
    if usage:
        answer["usage"] = {"prompt_tokens": usage[0], "completion_tokens": usage[1]}
    nebius.replies = [(200, answer)]
    out = nebius.asker().ask(GPT, TWO)
    assert out.pick == 2 and (out.input_tokens, out.output_tokens) == (most_input_tokens(TWO), MAX_OUTPUT_TOKENS)


# ================= Cuando no acepta la forma de la respuesta =================

def test_a_model_that_refuses_the_shape_is_asked_more_simply_and_it_is_remembered(nebius):
    asker = nebius.asker()
    nebius.replies = [(400, {"error": "reasoning_effort"}), (422, {"error": "response_format"})]
    assert asker.ask(GLM, TWO).pick == 2
    assert [set(c["body"]) - {"model", "max_tokens", "messages"} for c in nebius.calls] == [
        {"response_format", "reasoning_effort"}, {"response_format"}, set()]
    assert len({json.dumps(c["body"]["messages"]) for c in nebius.calls}) == 1  # la pregunta es la misma
    # La próxima vez va directo a la forma que aceptó; otro modelo empieza por la primera.
    assert asker.ask(GLM, TWO).pick == 2 and "response_format" not in nebius.calls[3]["body"] and len(nebius.calls) == 4
    assert asker.ask(GPT, TWO).pick == 2 and "reasoning_effort" in nebius.calls[4]["body"]


def test_if_it_refuses_every_shape_nothing_was_asked(nebius):
    nebius.replies = [(400, {}), (400, {}), (400, {"error": {"message": "secret-account-detail"}})]
    with pytest.raises(NotAsked) as err:
        nebius.asker().ask(GLM, TWO)
    assert str(err.value) == f"{GLM}: 400" and len(nebius.calls) == 3


# ================= Cuando no atiende =================

@pytest.mark.parametrize("status", [401, 402, 403, 404, 429, 500, 529])
def test_a_provider_that_does_not_attend_charges_nothing_and_says_only_the_code(nebius, status):
    nebius.replies = [(status, {"error": {"message": "secret-account-detail"}})]
    with pytest.raises(NotAsked) as err:
        nebius.asker().ask(GPT, TWO)
    assert str(err.value) == f"{GPT}: {status}" and len(nebius.calls) == 1  # una pregunta es una: sin reintentos


def test_without_a_connection_nothing_was_asked(nebius):
    nebius.close()
    with pytest.raises(NotAsked):
        nebius.asker().ask(GPT, TWO)
    with pytest.raises(NotAsked):
        nebius.asker().info(GPT)


def test_a_call_cut_after_it_left_is_not_treated_as_free(nebius):
    """La atendió y no se supo qué contestó: esa cuenta (el panel anota lo más que pudo costar)."""
    nebius.replies = [1.5]
    with pytest.raises(Exception) as err:
        nebius.asker(timeout=0.2).ask(GPT, TWO)
    assert not isinstance(err.value, NotAsked)
    nebius.replies = [(200, b"<html>not json")]
    with pytest.raises(ValueError):
        nebius.asker().ask(GPT, TWO)


# ================= La lista de modelos y sus precios =================

def test_the_price_is_the_one_in_nebius_own_list(nebius):
    asker = nebius.asker()
    assert asker.info(GPT) == ModelInfo("gpt-oss-120b", 0.15, 0.6)
    assert asker.info(GLM) == ModelInfo("GLM-5.3-Flash", 0.15, 0.5) and asker.info(NEMOTRON) == ModelInfo("Nemotron-3.5-Super-VL", 0.3, 0.9)
    assert asker.listed(GPT) and not asker.listed("zai-org/GLM-5.2") and asker.info("zai-org/GLM-5.2") is None
    # Una sola lectura para todos, con la clave, y pidiendo la lista con precios.
    call, = nebius.calls
    assert (call["method"], call["path"]) == ("GET", "/v1/models?verbose=true") and call["headers"]["Authorization"] == f"Bearer {KEY}"


def test_a_model_without_a_usable_price_is_not_used(nebius):
    rows = listed(("a/free", "0", "0"), ("a/negative", "-0.000001", "0.000001"), ("a/words", "cheap", "0.000001"),
                  ("a/huge", "inf", "0.000001"), ("a/nan", "nan", "0.000001"), ("a/numbers", 0.0000002, 0.0000008))
    rows["data"] += [{"id": "a/bare"}, {"id": "a/half", "pricing": {"prompt": "0.000001"}}, {"id": 7}, "junk"]
    nebius.replies = [(200, rows)]
    asker = nebius.asker()
    assert asker.info("a/numbers") == ModelInfo("numbers", 0.2, 0.8)
    for model in ("a/free", "a/negative", "a/words", "a/huge", "a/nan", "a/bare", "a/half"):
        assert asker.listed(model) and asker.info(model) is None


def test_the_list_is_read_again_after_a_while(nebius):
    clock = [1000.0]
    asker = nebius.asker(clock=lambda: clock[0])
    assert asker.info(GPT).input == 0.15
    clock[0] += CATALOG_SECONDS - 1
    assert asker.info(GPT).input == 0.15 and len(nebius.calls) == 1
    clock[0] += 2
    nebius.replies = [(200, listed((GPT, "0.0000002", "0.0000006")))]
    assert asker.info(GPT).input == 0.2 and asker.info(GLM) is None and len(nebius.calls) == 2


@pytest.mark.parametrize("reply", [(401, {}), (500, {}), (200, {"data": "no"}), (200, []), (200, b"<html>"), 1.5])
def test_if_the_list_can_not_be_read_nothing_is_asked(nebius, reply):
    nebius.replies = [reply]
    asker = nebius.asker(timeout=0.2)
    with pytest.raises(NotAsked) as err:
        asker.info(GPT)
    assert "secret" not in str(err.value)
    assert asker.info(GPT) == ModelInfo("gpt-oss-120b", 0.15, 0.6)  # a la siguiente la vuelve a pedir


# ================= Cómo se leen en la web =================

def test_the_three_come_from_three_different_makers():
    assert len(MODELS) == 3 and [maker(m) for m in MODELS] == ["OpenAI", "Z.ai", "NVIDIA"]
    assert [model_name(m) for m in MODELS] == ["gpt-oss-120b", "GLM-5.3-Flash", "Nemotron-3.5-Super-VL"]
    assert maker("claude-opus-5-6") == "Anthropic" and model_name("claude-opus-5-6") == "Claude Opus 5.6"
    assert maker("una-casa/Modelo-1") == "una-casa" and maker("suelto") == ""
