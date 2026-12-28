# The AI Panel on Nebius Token Factory

> **Off.** The AI Panel is built and tested, and it is switched off on the live site. Nobody has called the real Nebius API with this code yet: it follows the Token Factory documentation as read on December 28, 2026, and it is tested against a stand-in server. Turning it on spends money, so the founder decides when.

The full guide, in Spanish, is [PANEL_DE_IA.md](PANEL_DE_IA.md). This page covers the part that runs on Nebius.

## What the AI Panel is

On voteRanking, fans vote on the order of things: the best programming language, the most fascinating planet. The AI Panel asks three AI models the same question, once per topic and season, and shows each model's favorite next to what the fans chose.

- **You vote first.** The panel opens after your vote, so a model's pick can't sway it.
- **They are not votes.** A model's pick never enters the count, the points or the ranking, and it never reaches the ledger.
- **It says how it asked.** The fan can read the question and the instructions word for word, the exact model, the date, and the order in which each model saw the candidates.

## Why open models

With Nebius Token Factory the three models come from three different makers. A panel of three models from one maker tends to agree with itself. Three models that different teams trained is a more interesting thing to compare with a crowd.

The defaults are `openai/gpt-oss-120b`, `zai-org/GLM-5.3-Flash` and `nvidia/Nemotron-3.5-Super-VL`. Changing them is one setting, `VR_PANEL_MODELOS`, with no code change.

## How it uses Nebius Token Factory

The code is in [`indexer/voteranking_indexer/nebius.py`](../indexer/voteranking_indexer/nebius.py).

**1. One direct call per question.** The reader service sends one request to `https://api.tokenfactory.nebius.com/v1/chat/completions` for each model and topic. There is no SDK, no router and no proxy in between, and redirects are not followed, so the API key goes to Token Factory and nowhere else.

**2. The spending cap uses Nebius' own prices.** Before asking, the reader reads Token Factory's model list (`GET /v1/models?verbose=true`), which carries each model's price. With that price it sets aside the most the question could cost. If that doesn't fit in the month's cap, it doesn't ask. When the answer arrives, it keeps what the question really cost, from the token counts in the response.

- A model that is not in the list, or has no price, is not asked. No price means no cap.
- When Nebius retires a model, the panel stops asking it and says so in its log. It never lets another model answer in its place.

**3. The answer can only be a candidate.** The request asks for structured output: a JSON schema whose only valid values are the numbers of the candidates shown. The reader checks the number again before saving anything.

Not every open model accepts that request. One that doesn't rejects it without charging, and the reader asks again in a simpler way. In the simplest way, only an answer that is the number and nothing else counts. Anything else is saved as "No answer".

## What goes to Nebius

The topic's question and the names of its candidates, in English, as JSON, apart from the instructions. Candidate names are written by people, so the instructions say that nothing inside them is an order, and the characters that could close that block are escaped.

Nothing about fans is sent: no votes, no wallets, no comments, no descriptions.

## Run it

The site runs without the panel. To turn the panel on with Nebius, set these in the reader's environment (see [`indexer/.env.example`](../indexer/.env.example)):

| Setting | Value |
| --- | --- |
| `VR_PANEL` | `1` |
| `VR_PANEL_PROVEEDOR` | `nebius` |
| `VR_NEBIUS_CLAVE` | Your Token Factory API key |
| `VR_PANEL_MES_USD` | The month's spending cap in dollars, for example `2`. It has no default on purpose |

Check it before spending anything:

```bash
cd indexer
python -m voteranking_indexer panel
```

It reads Token Factory's model list, which is free, and prints whether each of the three models is offered today, its price, and what one round of questions would cost.

Then start the reader as usual (`python -m voteranking_indexer serve`). It asks topic by topic, in the background. A topic shows its panel when its three models have answered.

## Test it

```bash
cd indexer
pytest tests/test_nebius.py        # the calls to Token Factory, against a stand-in server; needs no database
pytest tests/test_panel_de_ia.py   # the panel itself, against PostgreSQL
```

The tests never call Nebius. They cover what is sent, which answers count, what happens when a model refuses the response format, the price list, and that a call that fails charges nothing.

## What is not known yet

- Whether these three models accept the structured output request, and how many tokens they use before answering.
- The real cost. With prices seen on a third-party comparison site on December 21, 2026, one round over the 43 founding topics would cost under 0.25 USD. No invoice confirms it.
- How often the models agree with the fans. That is the point of the panel, and it needs real answers.
