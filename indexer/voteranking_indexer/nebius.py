"""Los modelos abiertos que sirve Nebius Token Factory, para el panel de IA (docs/PANEL_DE_IA.md).

El panel puede preguntarle a tres modelos de Anthropic (ai_panel.py) o a tres modelos
abiertos servidos por Nebius. Aquí está lo segundo, y solo eso:

- **Directo.** Se llama a la API de Token Factory, que habla como la de OpenAI, sin
  intermediarios, sin pasar por ningún proxy y sin seguir redirecciones: la clave no sale
  hacia ningún otro sitio. No hace falta ninguna librería.
- **El precio es el de Nebius.** Su lista de modelos trae el precio de cada uno. Se lee de
  ahí (no cobra) y no se copia aquí: un modelo que no está en la lista, o que no trae
  precio, no se usa, porque sin precio no hay tope de gasto que valga.
- **Una pregunta es una.** Sin reintentos. Si el modelo no acepta la forma de respuesta
  que se le pide, Nebius rechaza la petición sin cobrarla, y se le pide de un modo más
  simple; lo que conteste se revisa igual.
- **Nunca contesta otro en su lugar.** Si la respuesta dice que contestó otro modelo, no
  se le atribuye a este.

Nadie ha llamado todavía a la API de verdad con este código: está escrito con su
documentación (docs.tokenfactory.nebius.com, leída el 28 de diciembre de 2026) y probado
contra un servidor de mentira que contesta como ella dice.
"""

from __future__ import annotations

import json
import logging
import math
import re
import threading
import time
import urllib.error
import urllib.request
from typing import Callable

from .ai_panel import (
    CURRENT_INSTRUCTIONS, INSTRUCTIONS, MAX_OUTPUT_TOKENS, Answer, ModelInfo, NotAsked, Question, model_name,
    most_input_tokens, prompt_for, schema_for,
)

log = logging.getLogger(__name__)

API = "https://api.tokenfactory.nebius.com/v1/"

# Tres modelos de tres casas distintas, para que no sean tres opiniones parecidas. Sus
# identificadores salen de la documentación de Nebius del 28 de diciembre de 2026; cuáles
# sigue ofreciendo lo dice su lista, y `python -m voteranking_indexer panel` la consulta.
# Se cambian con VR_PANEL_MODELOS, sin tocar el código.
MODELS = ("openai/gpt-oss-120b", "zai-org/GLM-5.3-Flash", "nvidia/Nemotron-3.5-Super-VL")

TIMEOUT = 90.0
# Cada cuánto se vuelve a leer la lista de modelos y precios.
CATALOG_SECONDS = 6 * 3600.0
# Una respuesta más larga que esto no es la de una pregunta del panel.
MAX_BODY = 4_000_000

_THINKING = re.compile(r"<think>.*?</think>", re.S)


class _NoRedirects(urllib.request.HTTPRedirectHandler):
    """Una redirección mandaría la clave a otro sitio: no se sigue, y cuenta como error."""

    def redirect_request(self, *args, **kwargs):
        return None


def number_in(content: object) -> int | None:
    """El número que contestó el modelo: `{"number": 2}` o `2`, y nada más alrededor.
    Lo que haya pensado antes entre <think> no cuenta. Cualquier otra cosa no sirve."""
    if not isinstance(content, str):
        return None
    text = _THINKING.sub("", content).strip()
    if text.startswith("```") and text.endswith("```"):
        text = text.strip("`").removeprefix("json").strip()
    try:
        data = json.loads(text)
    except ValueError:
        return None
    if isinstance(data, dict):
        data = data.get("number")
    return data if type(data) is int else None


def _price(value: object) -> float | None:
    """Dólares por millón de tokens, de los dólares por token de la lista. None si no sirve."""
    try:
        usd = float(value) * 1_000_000  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return None
    return round(usd, 6) if math.isfinite(usd) and usd > 0 else None


class NebiusAsker:
    """Pregunta con la API de Nebius Token Factory."""

    served_by = "Nebius Token Factory"

    def __init__(self, api_key: str, base: str = API, timeout: float = TIMEOUT,
                 clock: Callable[[], float] = time.monotonic) -> None:
        self._key = api_key
        self._base = base.rstrip("/") + "/"
        # La clave solo viaja cifrada. Sin cifrar, solo hacia esta misma máquina, en las pruebas.
        if not self._base.startswith(("https://", "http://127.0.0.1:", "http://localhost:")):
            raise ValueError("La API de Nebius se llama por https")
        self._timeout = timeout
        self._clock = clock
        self._opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), _NoRedirects())
        self._lock = threading.Lock()
        self._catalog: dict[str, ModelInfo | None] | None = None
        self._read_at = 0.0
        # Desde qué forma de pedir aceptó la pregunta cada modelo (FORMS): no se vuelve a probar lo que rechazó.
        self._form: dict[str, int] = {}

    def __repr__(self) -> str:  # la clave nunca sale en un registro
        return f"NebiusAsker({self._base})"

    # ---- La petición ----

    def _send(self, method: str, path: str, body: dict | None = None) -> tuple[int, object]:
        """(código, lo que contestó). De un error solo se devuelve el código: su texto puede
        traer datos de la cuenta. Lanza NotAsked si la petición no llegó a salir; si se corta
        después, deja pasar el error, porque ya no se sabe si la atendieron."""
        headers = {"Authorization": f"Bearer {self._key}", "Accept": "application/json"}
        data = None
        if body is not None:
            data = json.dumps(body, ensure_ascii=False).encode()
            headers["Content-Type"] = "application/json"
        request = urllib.request.Request(self._base + path, data=data, headers=headers, method=method)
        try:
            with self._opener.open(request, timeout=self._timeout) as response:
                status, raw = response.status, response.read(MAX_BODY + 1)
        except urllib.error.HTTPError as exc:
            exc.close()
            return exc.code, None
        except urllib.error.URLError as exc:
            raise NotAsked("sin conexión con Nebius") from exc
        if len(raw) > MAX_BODY:
            raise ValueError("Nebius contestó algo demasiado largo")
        return status, json.loads(raw)

    # ---- La lista de modelos y sus precios ----

    def catalog(self) -> dict[str, ModelInfo | None]:
        """Los modelos que ofrece Nebius hoy, cada uno con su precio (None: no lo trae).
        Leerla no cuesta. Si no se puede leer, no se pregunta nada: NotAsked."""
        with self._lock:
            now = self._clock()
            if self._catalog is not None and now - self._read_at < CATALOG_SECONDS:
                return self._catalog
            try:
                status, data = self._send("GET", "models?verbose=true")
            except NotAsked:
                raise
            except Exception as exc:  # noqa: BLE001 - leer la lista no cobra: cualquier corte es "no atendió"
                raise NotAsked("la lista de modelos de Nebius se cortó") from exc
            if status != 200:
                raise NotAsked(f"la lista de modelos de Nebius: {status}")
            rows = data.get("data") if isinstance(data, dict) else None
            if not isinstance(rows, list):
                raise NotAsked("la lista de modelos de Nebius no se entiende")
            found: dict[str, ModelInfo | None] = {}
            for row in rows:
                if not isinstance(row, dict) or not isinstance(row.get("id"), str):
                    continue
                pricing = row.get("pricing") if isinstance(row.get("pricing"), dict) else {}
                paid_in, paid_out = _price(pricing.get("prompt")), _price(pricing.get("completion"))
                priced = paid_in is not None and paid_out is not None
                found[row["id"]] = ModelInfo(model_name(row["id"]), paid_in, paid_out) if priced else None
            self._catalog, self._read_at = found, now
            return found

    def info(self, model: str) -> ModelInfo | None:
        """El precio del modelo según Nebius. None: no está en su lista, o está sin precio."""
        return self.catalog().get(model)

    def listed(self, model: str) -> bool:
        return model in self.catalog()

    # ---- La pregunta ----

    @staticmethod
    def forms(question: Question) -> list[dict]:
        """De la forma más segura a la más simple. La primera obliga a contestar un número de
        la lista y pide pensar poco; un modelo que no la acepta la rechaza sin cobrar."""
        shape = {"type": "json_schema", "json_schema": {"name": "pick", "strict": True, "schema": schema_for(question)}}
        return [{"response_format": shape, "reasoning_effort": "low"}, {"response_format": shape}, {}]

    def ask(self, model: str, question: Question) -> Answer:
        body = {
            "model": model,
            "max_tokens": MAX_OUTPUT_TOKENS,
            "messages": [{"role": "system", "content": INSTRUCTIONS[CURRENT_INSTRUCTIONS]},
                         {"role": "user", "content": prompt_for(question)}],
        }
        forms = self.forms(question)
        form = min(self._form.get(model, 0), len(forms) - 1)
        while True:
            status, data = self._send("POST", "chat/completions", {**body, **forms[form]})
            # 400 y 422: no aceptó la petición así, y no la cobró. Se le pide de la forma que sigue.
            if status in (400, 422) and form + 1 < len(forms):
                form += 1
                continue
            break
        if status != 200:
            raise NotAsked(f"{model}: {status}")
        self._form[model] = form
        return self._answer(model, question, data)

    @staticmethod
    def _answer(model: str, question: Question, data: object) -> Answer:
        if not isinstance(data, dict):
            raise ValueError("Nebius contestó algo que no se entiende")
        usage = data.get("usage") if isinstance(data.get("usage"), dict) else {}
        spent_in, spent_out = usage.get("prompt_tokens"), usage.get("completion_tokens")
        if not (type(spent_in) is int and type(spent_out) is int and spent_in >= 0 and spent_out >= 0):
            # Sin la cuenta de tokens se anota lo más que pudo gastar: el tope nunca se queda corto.
            spent_in, spent_out = most_input_tokens(question), MAX_OUTPUT_TOKENS
        used = dict(model=data["model"] if isinstance(data.get("model"), str) else "",
                    input_tokens=spent_in, output_tokens=spent_out)
        choices = data.get("choices")
        choice = choices[0] if isinstance(choices, list) and choices and isinstance(choices[0], dict) else {}
        message = choice.get("message") if isinstance(choice.get("message"), dict) else {}
        if choice.get("finish_reason") == "content_filter" or message.get("refusal"):
            return Answer(None, declined=True, **used)
        # Si contestó otro modelo, la web diría una mentira: no se le atribuye a este.
        if choice.get("finish_reason") != "stop" or used["model"].lower() != model.lower():
            return Answer(None, **used)
        number = number_in(message.get("content"))
        valid = number is not None and 1 <= number <= len(question.names)
        return Answer(number if valid else None, **used)
