# The proposal assistant

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

> **SWITCHED OFF and PROVISIONAL.** It is switched on with `VR_ASISTENTE=1` and a key on the server. The reasons, the phrases, the caps and the model are starting values and are still to be decided (section 8). The phrases in the six languages are drafts and are not legal advice.

Approved on December 22, 2026 as stage 1: to guide whoever proposes something, without them having to know about laws. It runs in the reader, with the same AI provider as the translation (`TRADUCCION.md`). **It decides nothing:** what is green still goes through the usual curation, and what is red can always be seen by a person.

## 1. What the fan sees

The fan writes a proposal (a new ranking in the Jury Room, or a candidate in a ranking) and sends it as always. Before it is published, the assistant reads it:

| Light | What it tells the fan | What the fan can do |
| --- | --- | --- |
| Green | *You're all set, your proposal is in!* | Nothing more: it is already published |
| Yellow, with a corrected version | *This version works*, and the version | Use it, publish their own as it is, or change their text |
| Yellow, without a version | *The team will look at this one* | Publish it, or change their text |
| Red | *This one can't go in*, one line of why and another of how it could go in | Ask for a person to look at it, use the alternative if there is one, or change their text |

- What is yellow is published through the usual path and the team receives a note. It never gets stuck.
- What the fan asked a person to look at appears below the form with its answer. The site sends no notifications: the fan has to come back and look.
- If the assistant is switched off, out of quota or does not answer, the proposal **is published as before** and the fan is told.
- The *Why?* link does not appear until the public rules page exists (`PAGINA_DE_REGLAS` in `frontend/lib/asistente.ts`).

## 2. What the team sees

In **Moderation → Proposal assistant**, moderators and admin only:

- **Waiting for a person:** what is red that a fan asked to have reviewed. *Let it in* publishes it **under the name of whoever wrote it**; *Keep it out* does not. Both ask for a reason, which that person reads and which stays in the public log. The log does not say what was being proposed.
- **Notes on what's posted:** what is yellow that is already in the forum, with the assistant's note, what the person had written if they accepted the correction, and the suggested label *Sensitive*. The label is a written suggestion; it changes nothing by itself.
- How many reviews there have been in the month.

## 3. The reasons

The AI only picks one reason from this list. **The table sets the light, not the AI** (`indexer/voteranking_indexer/proposal_rules.py`), and the phrases come from the site's dictionaries. That way it never writes legal explanations on its own.

| Light | Reasons |
| --- | --- |
| Green | `idea` (ideas, facts, nature, things that belong to everyone), `public_domain` (public-domain works and folk tales) |
| Yellow | `owned_work` (a work, character, team or brand that someone owns), `brand_name` (a name that is also a trademark), `fan_work`, `living_culture`, `historical_person`, `sensitive_topic`, `off_topic`, `unclear`, `unsure` (it does not recognize it; also alcohol, tobacco and betting) |
| Red | `copied_work`, `fake_official`, `living_person`, `private_person`, `investment`, `party_politics`, `living_religion`, `people_group`, `ongoing_tragedy`, `health_advice`, `self_harm`, `prohibited` |

To change a light or a reason: the table `REASONS`, the list `MOTIVOS` of the site and the phrases in `frontend/lib/i18n/`. A test fails if they stop matching. When the rules change, `RULES_VERSION` is raised, so that old answers are not reused.

`self_harm` is not treated as a strike: the phrase speaks to the person and invites them to seek help today.

## 4. Security

- The fan's text is data: it goes separately from the instructions, and the answer has a fixed shape. Two of the test cases try to give it orders.
- The browser does not send the light. On publishing, the reader looks up the review by the fingerprint of the text and stops what is red even if someone skips the page. What was never reviewed goes through: the assistant gives guidance, it is not a gate.
- A correction is discarded if it does not meet the forum's length limits.

## 5. What is sent and what is stored

The AI receives the title, the text, the language and, if it is a candidate, the question of its ranking. **Never the wallet:** if the text contains addresses, keys or email addresses, they are deleted first.

| What is stored | Provisional period |
| --- | --- |
| What was reviewed and never published | 30 days |
| What was published and what the team decided | 180 days |
| The count of reviews, for the caps | 62 days |

What is waiting for a person does not expire. Whoever deletes their account also deletes their reviews.

**Privacy notice.** Today it does not mention this. Before switching on, one line is needed; this is a proposal, pending a decision and the lawyer's review, **not applied**: *"When you propose something, an AI provider (Anthropic) reads the text to tell you whether it fits. It doesn't receive your wallet. We keep the result for up to 180 days."*

## 6. Variables

| Variable | Provisional | What it is for |
| --- | --- | --- |
| `VR_ASISTENTE` | empty | `1` switches it on |
| `VR_ASISTENTE_CLAVE` | empty | The key; if empty, it uses `VR_TRADUCIR_CLAVE` |
| `VR_ASISTENTE_MODELO` | `claude-haiku-5-5` | The model |
| `VR_ASISTENTE_POR_DIA` | 10 | Reviews per wallet every 24 hours |
| `VR_ASISTENTE_MES` | 3000 | Reviews among everyone per month |

One review costs about 0.0004 USD with that model: 3,000 are around 1 USD per month. The same proposal is not paid for twice. It is a calculation with list prices, still without an invoice to confirm it.

## 7. Switching on, measuring and switching off

1. **Measure first.** With the key set: `python -m voteranking_indexer asistente probar`. It runs the 38 cases of `asistente_casos.json` through the real model, says which ones it got wrong and costs a couple of cents.
2. Publish the line of the privacy notice.
3. Set `VR_ASISTENTE=1` on the server. The site finds out by itself.
4. To switch it off, remove the variable. What is waiting for a person stays in Moderation.

The tests (`indexer/tests/test_asistente.py`, `frontend/lib/asistente.test.ts`, `frontend/navegador/asistente.test.ts`) use a fake reviewer and never call the provider.

## 8. Pending decisions

The model and the key; the caps; the list of reasons and their phrases; when it is switched on and for whom; the periods of section 5; the public rules page and the line of the privacy notice.

## 9. Limits

- It gets things wrong in both directions: it lets through owned things that it does not know, and it holds back free things.
- It recognizes what is famous; it does not consult trademark registries.
- It only reads the text of the proposal. It does not see images, comments, or what is edited after publishing.
- If the team lets in a proposal that had an image, it is published without the image.
- An automatic filter is a form of prior review: what effect it has on the site's liability is a question for the lawyer.
- The periodic supervisor is not here. The classifier (`review()` in `proposal_rules.py`) does not depend on the forum, so that it can be reused.
