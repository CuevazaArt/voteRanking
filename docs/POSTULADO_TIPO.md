# The candidate and its card

> Version 0, December 14, 2026. What is marked **[To be decided]** is waiting for an answer.

> **Words:** those in [GLOSARIO.md](GLOSARIO.md). What this document used to call a "postulado" is a **candidate**, and its label is the **card**. In the catalog files the card is still written in `attrs.postulado`. Today a "postulado" is a proposal that is not voted on yet.

A **candidate** is what competes in a topic, with its complete card. It was defined this way on December 14, 2026: it contains or can contain a title, a very carefully chosen poetic text that is part of its main card, a representative image, and the animation and the sounds that go with it. Every candidate starts at 0 votes.

"Animation", said in a generic way, means **enriching the charts and the celebration** of the vote, unless something else is specified (that is how it was defined).

## 1. Its parts

| Part | What it is | Where it lives today | Limit | Required? |
|---|---|---|---|---|
| Slug | The short name that travels in the memo of each vote (`python`, `ajolote`) | `nodes.slug` | lowercase letters, numbers and hyphens, up to 64 | Yes. **Permanent** from the first vote |
| Official title | What is read first ("Axolotl", "The hash function") | `candidate_cards.title` (and `nodes.name` follows it) | 48 characters, so that it fits on a phone card | Yes |
| Motto | The poetic text that defines the candidate and is part of its card | `candidate_cards.motto` | 140 characters | Yes, in order to be shown |
| Place in the glossary | Where it falls within the organization (section 2) | relations of the network and topics | — | Yes |
| Image | A single representative image, for now. It can be animated, but it does not have to be | `candidate_cards.image` | — | Its description, yes; the file comes later |
| Animation | Its color accent in the charts and in the party; it can ask for an animation of its own | `candidate_cards.animation` | — | No: it inherits the topic's |
| Sound | Its motif: a few notes of its own that play in the party | `candidate_cards.sound` | from 1 to 8 notes | No: it inherits the topic's timbre |
| Notices | What the staff must review before showing it (trademarks, living culture, images with their own rules) | `candidate_cards.notices` | closed list | No |
| Status | `borrador` (draft) while texts are missing or there are notices; `listo` (ready) when it can be shown | `candidate_cards.status` | — | Yes |
| Votes | They are not stored in the candidate: they come from the chain. They start at 0 | derived data | — | — |

### The image

```json
"imagen": {
  "describe": "Lo que debe mostrar la imagen, para quien la dibuje",
  "alt": "Texto alternativo para lectores de pantalla",
  "fuente": "propia | dominio-publico | licencia",
  "archivo": "dirección del archivo, cuando exista",
  "estado": "por-hacer | lista"
}
```

- No official logo, mascot, poster or photo (see [content and takedown](legal/contenido-y-retiro.md)).
- Without alternative text it is not shown: this is part of priority number one, accessibility.
- While there is no file, the site shows the name with a generic voteRanking design, as the content policy already says.

### The animation and the sound

- **From the topic** comes the base: an animation *preset* (the shape of the party: `codigo-que-cae`, `constelacion`, `vapor`…) and a sound timbre (`sine`, `triangle`, `square`, `sawtooth`, the four of Web Audio).
- **From the candidate** comes its accent: a color (`#RRGGBB`) for its bars, its confetti and its seal, and a motif of 1 to 8 notes, written as degrees (from 1 to 8) of the same C major scale that the fanfare in `frontend/lib/sound.ts` already uses. That way each candidate sounds different without a single audio file to license.
- A candidate can ask for its own preset in `animacion.preset`; if it does not, it uses the topic's.
- The usual rules still apply: the sound starts switched on (for now) and is switched off with the button in the header, pausing animations (or "reduce motion") removes the animation, and color is never the only signal.
- The initial accent and motif were generated from the slug, so that each candidate has its own from the start; the staff can change them.

## 2. Its place in the glossary

The title is not classified by hand in a field: it falls into its place through its relations in the network ([DATOS_EN_RED.md](DATOS_EN_RED.md)), and that gives it nuances in the votes.

1. **Taxonomy:** the candidate *belongs to* a category, a class or a type, and that one in turn belongs to a galaxy. It can hang from several parents. Example: Lisp belongs to "Functional languages" and also to "Veteran languages".
2. **Topics where it competes:** the main topic and its **sibling dimensions**. Python competes in "What is the best language?" and also in "most elegant", "fastest", "most readable" and "most dreaded"; each dimension is a complete topic with its own votes, and its radar comes from there.
3. **Free links:** *is related to*, with no hierarchy. Mercury (the element) is related to Mercury (the planet); the hash function, to the hash table. That way the network crosses galaxies.

The levels of the project's glossary that are not yet used in the catalogs (grade, level) are left for when the subvalues of the vote are defined.

## 3. Example

```json
{
  "kind": "candidate", "slug": "ajolote", "name": "Ajolote",
  "description": "Sonrisa de agua dulce. Se niega a crecer y sabe volver a hacerse a sí mismo.",
  "attrs": {"postulado": {
    "v": 0, "estado": "borrador", "textos": "listos",
    "imagen": {"describe": "Ilustración de Ajolote en su hábitat", "alt": "Un ajolote rosado, con branquias como plumas, en un canal de Xochimilco.", "fuente": "propia", "estado": "por-hacer"},
    "animacion": {"acento": "#13A3C9"},
    "sonido": {"motivo": [3, 5, 8]}
  }}
}
```

The motto (`description`) and the alternative text are already written (`"textos": "listos"`); the candidate stays in `borrador` until the staff approves it. The writing criteria are in [CATALOGOS.md](CATALOGOS.md), section 6.

## 4. Automatic check

`indexer/voteranking_indexer/postulado.py` checks a catalog before loading it: slugs, classes, relations without cycles, dimensions properly tied to their main topic, at least 2 candidates per topic, title and motto limits, and that a `listo` candidate has a motto, alternative text and no pending notice.

```
python -m voteranking_indexer check voteranking_indexer/fundacion/cripto-y-codigo.json voteranking_indexer/fundacion/opinion-general.json
```

`check` does not need a database. `seed` runs the same check and loads nothing if it finds problems.

## 5. Where it is stored: with history

On December 14, 2026 the card **with history** was chosen, like everything else for now. The migration `0006_etiquetas_con_historia.sql` adds:

- **`candidate_cards`:** one row per version of each candidate's card (title, motto, image, animation, sound, notices, status), with where it came from (catalog, forum or staff), who proposed it, who decided it, the reason and its dates `valid_from` and `valid_to`. Only one version in force per candidate.
- **`topic_presentations`:** the same for the presentation of each topic (animation preset, timbre and image).
- Versions are not edited or deleted: they are only closed, once. A `ready` card cannot have notices or an empty motto.
- The view `current_candidate_cards` gives the card in force for each candidate.

In the catalogs the card is still written in `attrs.postulado`, because it is convenient to edit. On loading, `catalog.load` moves it to `candidate_cards` and does not leave it in the node; if nothing changed, it does not create another version. The functions are `set_card`, `current_card`, `retire_card` and `set_presentation`, in `catalog.py`.

## 6. Other decisions that are waiting [To be decided]

- **Founding round of the catalog.** Today `catalog.load` does not record rounds. The proposal is that, when a topic arrives with `ronda_fundadora`, the loader records round 1 as already closed by the staff and stores the text and the fingerprint of its list, the same as the forum does when it closes a list. That way the fingerprint of the pre-curated catalog can also be published on XRPL. It is code, not a migration: the table `topic_rounds` already exists.
- **Showing the card on the site.** The API does not yet deliver the motto, the image or the sound of each candidate. It is the next step, now on top of `candidate_cards`.
