# The AI Panel of each topic

> **SWITCHED OFF.** It is switched on with `VR_PANEL=1` on the server and a spending cap (`VR_PANEL_MES_USD`), after its sentence is added to the privacy notice (section 7). Without both, or without a key, it does not appear in any topic and nothing else changes. Switching it on costs money, so it is a pending decision.

In each topic, the favorite that each of three AI models gave, apart from what the fans voted. Decided on December 27, 2026: build it directly, with three models from the same provider that the translation already uses, and with each one giving its favorite only once.

Since December 28, 2026 the three models can instead be **open models served by Nebius Token Factory** (section 11). It is chosen with one variable; if the variable is not touched, everything stays as it was decided. A shorter page, for readers who arrive from outside: [AI_PANEL_ON_NEBIUS.md](AI_PANEL_ON_NEBIUS.md).

**They are not votes.** They add no votes or points, they do not touch the ranking, the missions or the Piece Draw, and they do not reach the network.

## 1. What the fan sees

| Moment | What the fan sees on the topic page |
| --- | --- |
| Before voting | *We asked 3 AI models for their favorite here. Vote first, then see if they agree with you.* No button and no favorites |
| After voting | The *See their picks* button appears by itself, without reloading |
| On tapping it | The three favorites with the name of each model and, below it, who made it; how many match the fan's free vote and who is first among the fans |
| *How we asked* | Who serves the models, the question and the instructions exactly as they were sent, the exact model, the date and the order in which each one saw the candidates |

- It goes between the voting list and the positions chart, in today's view of the current season.
- It has no numbers, bars or podium, so that nobody reads it as a count. The three robots are drawings of the site, not anyone's logo.
- An archived topic that still has a panel opens without voting: there is nothing left to influence there.
- If a model chose not to answer or did not answer, the panel says so. If none gave a favorite, the panel is not shown.
- The favorites are requested when the button is tapped. The page never waits for them, and if they fail it says so and lets the fan try again.

### Why after voting

The point is to compare what people choose with what an AI chooses. If someone votes for what the AI said, that comparison no longer says anything, and the site would also have moved votes. That is why it is shown afterwards.

It is a veil, not a lock: the reader answers with the favorites to anyone who asks for them at its public address, the same as the rest of the topic's data.

## 2. What it means, and what it does not

It is **what each model answered once**, on that day and with that order. It is not a ranking by the AI or a stable opinion. In the simulation of December 26, 2026, when the question was repeated the first place changed in about 3 of every 10 topics. The site says so in the panel, in the six languages.

If the team asks again, the site says how many times the question has been asked in the season. That way it cannot be repeated silently until the wanted result comes out.

## 3. How the question is asked

- One question per topic, model and season. When a new season opens, the question is asked again. The reader checks this every hour, in its own thread.
- The candidates are **shuffled**, with a different order for each model, and the order is stored.
- The model answers with **a number** from the list. The shape of the answer allows nothing else, and the reader checks that the number exists: only a candidate that is in the topic is stored.
- The instructions are the same for all models, with any provider. Since December 28, 2026 their last line also states the shape of the answer (`{"number": N}`), for a model that does not receive it separately. Each answer stores which instructions it was requested with.
- If it answers something unusable, it is tried up to three times, with one hour between attempts; after that it stays as *No answer*. If it chooses not to answer, it stays as *Chose not to answer* and no further attempt is made.
- Another model never answers in its place.
- The question is not asked in a topic that groups regions (it receives no votes), or with fewer than 2 or more than 60 candidates.
- A candidate that enters later does not trigger another question. The site says that the models did not see it.

### What the fans write is data

The AI receives the topic's question and **the names** of the candidates, in JSON and separate from the instructions, which say that nothing in there is an order. **The descriptions are not sent.** The symbols that could close that block and the invisible characters are replaced or removed. Even if a name managed to convince the model, the only thing that can come out is the number of a candidate.

Nothing about the fans is sent: no votes, no wallets, no comments.

## 4. Models and cost

| Model | Per million tokens, input / output |
| --- | --- |
| `claude-opus-5-6` | 4 / 20 USD |
| `claude-sonnet-5-6` | 2 / 10 USD |
| `claude-haiku-5-5` | 0.10 / 0.50 USD |

List prices from the provider's documentation, read on December 27, 2026. They are in `KNOWN`, in `ai_panel.py`; with a model that is not there the panel does not switch on, because it would not know how much it spends. The Nebius models and prices are in section 11.

With the 43 topics of the founding catalog, one round is **129 questions per season**:

| If each answer uses | The season costs |
| --- | --- |
| 100 tokens | about 0.28 USD |
| 500 tokens | about 0.81 USD |
| 2,000 tokens, the limit they are allowed | about 2.78 USD |

It is a calculation with list prices, without an invoice to confirm it. `python -m voteranking_indexer panel` works it out again with today's topics, and it spends nothing.

## 5. The caps

Before each question, **the most it could cost** is set aside; when the answer arrives, what it actually cost is kept. If the amount set aside does not fit in the month's cap, the question is not asked. An answer that is lost stays counted at the amount set aside, so the spending does not go over the cap even if the service restarts in the middle of a question. The month is the UTC month.

With a cap of 1 USD the first round may not be completed that month and may continue in the next one. With 2 USD it fits, if the answers are short or medium.

## 6. Variables

| Variable | If it is missing | What it is for |
| --- | --- | --- |
| `VR_PANEL` | off | `1` switches it on |
| `VR_PANEL_MES_USD` | **off** | Spending cap per month, in dollars. It has no default value: it has to be written |
| `VR_PANEL_CLAVE` | uses `VR_TRADUCIR_CLAVE` | The Anthropic key. Secret: the secrets manager first. Not used with Nebius |
| `VR_PANEL_MES_PREGUNTAS` | 200 | Cap on questions per month |
| `VR_PANEL_MODELOS` | the provider's three | The models, separated by commas |
| `VR_PANEL_PROVEEDOR` | `anthropic` | Who serves the models: `anthropic` or `nebius`. With any other word the panel stays off |
| `VR_NEBIUS_CLAVE` | **off** with Nebius | The Nebius Token Factory key. Secret: the secrets manager first. It is the only one that is sent to Nebius |

## 7. Switching on, asking again and switching off

1. **First, the privacy notice.** Switching it on includes publishing in its section 5 that the site counts who opens the panel, in `frontend/lib/legales/` (six languages) and in `docs/legal/privacidad.md`. The sentence is not there while the panel stays off, so that the notice does not talk about something that does not exist. In the list of what is counted, after "share":

   | Language | What is added |
   | --- | --- |
   | en | open a topic's AI Panel |
   | es | abres el Panel de IA de un tema |
   | pt | abre o Painel de IA de um tema |
   | de | das KI-Panel eines Themas öffnest |
   | ja | テーマのAIパネルを開く操作 |
   | ko | 주제의 AI 패널 열기 |

2. On the server, in the reader's variables, add `VR_PANEL=1` and `VR_PANEL_MES_USD=2`. With the translation key already set, no other key is needed. With Nebius, also add `VR_PANEL_PROVEEDOR=nebius` and `VR_NEBIUS_CLAVE` (section 11).
3. The reader starts by itself, topic by topic. Each panel appears when its three models have finished.
4. To ask again for one topic: `python -m voteranking_indexer panel otra-vez <topic>`. It spends three questions. The earlier answers stay visible until the three new ones are in.
5. To switch it off, remove `VR_PANEL`. It disappears from the topics and what was answered stays stored.

If it is switched on and something is missing, the reader says so in its log at startup.

## 8. Knowing whether people like it

With the measurement permission ([MEDICION.md](MEDICION.md)), opening the panel counts as `ai_panel_open`. The detail says only `voted` or `closed`: it does not carry who the fan voted for or what came out. The privacy notice does not name it yet: its sentence is published at switch-on (section 7, step 1). The team's summary includes `ai_panel` with how many visitors voted and how many of them opened it.

These signals were adopted on December 27, 2026, to review them when the first season of the beta closes: if **1 of every 4** of those who vote opens it, it stays; if **fewer than 1 of every 10** opens it, it is removed. They are starting numbers, with no data behind them.

```sql
SELECT count(*) AS votaron, count(*) FILTER (WHERE abrio) AS lo_abrieron FROM (
  SELECT bool_or(name = 'ai_panel_open') AS abrio FROM measure_events
  WHERE created_at > now() - interval '30 days'
  GROUP BY visitor_hash HAVING bool_or(name IN ('vote_free', 'vote_paid'))) v;
```

## 9. Code

- Reader: `ai_panel.py`, `nebius.py` (the call to Nebius Token Factory), the table `ai_panel_asks` (migration 0080), `GET /topics/{topic}/ai-panel`, and `ai_panel` in `/topics/{topic}/info` when there is something to show.
- Site: `components/PanelDeIA.tsx`, `lib/panel.ts`, `app/panel.css` and the `panel` phrases of `lib/i18n/`.
- Tests: `indexer/tests/test_panel_de_ia.py`, `indexer/tests/test_nebius.py`, `frontend/lib/panel.test.ts` and `frontend/navegador/panel.test.ts`. They use made-up answers and never call the provider.

## 10. Limits

- Nobody has yet seen a real answer from the models to these questions.
- Three models from the same provider can resemble each other: they are not three independent opinions. With Nebius they come from three different makers, and even so they are not three people.
- The order in which the candidates are shown has an influence. Shuffling spreads that effect, it does not remove it, and with a single question it cannot be measured.
- When the provider retires a model, its questions stop being answered until `VR_PANEL_MODELOS` is changed. When a model is changed, the season's topics are completed with the new one.
- The phrases in Japanese, Korean, Portuguese and German are drafts without native review.

## 11. With open models, through Nebius Token Factory

On December 28, 2026 it was agreed to add a second AI provider, in order to present the panel at the Nebius AI Builder Hackathon. Its rules require the project to call the Nebius Token Factory API **directly, without going through an intermediary**.

It is still what was decided: three models served by a single provider. What changes is that this provider serves open models from several makers, so the panel can bring together three that were not made by the same company.

### What changes for the fan

- Below the name of each model it says who made it.
- In *How we asked* it says who serves them: *The models are served by Nebius Token Factory.*
- Nothing else. It is still shown after voting, and they are still not votes.

### The three models

| Model | Who made it |
| --- | --- |
| `openai/gpt-oss-120b` | OpenAI |
| `zai-org/GLM-5.3-Flash` | Z.ai |
| `nvidia/Nemotron-3.5-Super-VL` | NVIDIA |

Their identifiers come from the Nebius documentation, read on December 28, 2026. They are changed with `VR_PANEL_MODELOS`, without touching the code. Nebius retires models every month and does not redirect requests to the replacement: when it retires one, another has to be put there.

### The price is read from Nebius, it is not copied here

Before asking, the reader reads the Nebius model list, which includes the price of each one. Reading it costs nothing. With that price it sets aside the most the question can cost, the same as with the other models (section 5).

- A model that **is not in the list**, or that is listed **without a price**, is not used. The other two are still asked, and the topic does not show the panel until all three are in.
- If the list cannot be read, nothing is asked and it is tried again in 15 minutes.
- The list is read again every 6 hours.

On a site that compares providers, on December 21, 2026 the three cost between 0.15 and 0.30 USD per million input tokens and between 0.50 and 0.90 for output. With those prices, one round through the 43 topics would cost **less than 0.25 USD** even if every answer reached the limit. It is a calculation with third-party prices, without an invoice to confirm it.

### How it is asked

- One request per question to `https://api.tokenfactory.nebius.com/v1/chat/completions`, with no libraries, without going through any proxy and without following redirects. The key goes only to that address.
- It carries the same instructions and the same question as with any model, and asks for the answer in the shape that allows only a number from the list.
- Not all open models accept that shape. One that does not accept it rejects the request without charging for it, and it is asked in a simpler way: first without asking it to think little, then without the shape. In that last case only an answer that is the number and nothing else is valid.
- If the answer says that another model answered, it is not attributed to this one.
- If Nebius does not send the token count, the most it could have spent is recorded.

### Switching it on with Nebius

1. Open the account at Nebius Token Factory and create a key. Whoever administers the project opens the account.
2. Store the key in the secrets manager as `VR_NEBIUS_CLAVE`, and from there take it to the server. Never in a chat or in the repository.
3. Before spending anything, in the reader: `python -m voteranking_indexer panel`. It says whether the three models are in the Nebius list, with their price, and how much one round would cost.
4. If one is missing, put another in `VR_PANEL_MODELOS`.
5. The steps of section 7, with `VR_PANEL_PROVEEDOR=nebius`.

To go back to the earlier models, remove `VR_PANEL_PROVEEDOR`. What the Nebius models answered stays stored and stops being shown.

### What remains to be seen

- **Nobody has called Nebius with this code.** It is written from its documentation and tested against a stand-in server that answers as the documentation says. The first real call is step 3, which spends nothing.
- It has not been seen whether these three models accept the shape of the answer, or how much they write before answering.
- The prices above do not come from Nebius.
- Nebius receives the topic's question and the names of the candidates, the same as any model of the panel (section 3). Nothing about the fans is sent.
