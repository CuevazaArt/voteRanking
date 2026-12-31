# Challenges between fans and public profile

**On the site they are on for everyone since December 29, 2026. In the code they come switched off by default.** Without `VR_SOCIAL` in the reader, the site shows no button, the pages return 404 and nothing is requested or stored.

On December 27, 2026 it was chosen to build them together, without merging the PR.

## The names

They were chosen on December 27, 2026.

- **voterTrove** is the public profile. One word, with that capital letter, the same in the six languages.
- **"Who's with me?"**, **"You in?"** and **"Same pick?"** are the three phrases of the challenges. Each challenge carries one and it does not change: the challenger and their friend read the same one on the page, in the title, in the text that is sent and in the image when it is shared. Nothing rotates on the screen.

| Language | 1 | 2 | 3 |
| --- | --- | --- | --- |
| English | Who's with me? | You in? | Same pick? |
| Spanish | ¿Quién está conmigo? | ¿Te sumas? | ¿Coincidimos? |
| Portuguese | Quem está comigo? | Você topa? | Mesma escolha? |
| German | Wer hält zu mir? | Bist du dabei? | Gleiche Wahl? |
| Japanese | 味方はだれ？ | 一緒にどう？ | 推しは同じ？ |
| Korean | 나랑 같은 편은 누구? | 너도 함께할래? | 우리 같은 선택? |

Outside English they are drafts ([IDIOMAS.md](IDIOMAS.md)).

**Which phrase a challenge gets** comes from the challenge's code (`fraseDelReto`, `lib/social.ts`): the code is already random, so nothing is stored and the three come up evenly. Before the link is created there is no code yet, and the box says "Challenge a friend". The image is the vote card with `?ask=1`, `2` or `3`: it carries the number of the phrase, not the code.

The texts are in `nombres`, in each file of `frontend/lib/i18n/social/`. They do not go in any address, table or other phrase, and a test guards this (`lib/social.test.ts`). Adding or removing a phrase, or changing their order, changes the phrase of the challenges that already exist.

## What it is

- **Profile:** a fan's page, at `/fan/{code}`. It is born closed. It is opened in the account sheet and shows up to four parts, each with its own switch, all switched off at the start.
- **Challenge:** "I voted for this, what about you?". After voting a link is created, `/challenge/{code}`, and the person sends it however they like. Whoever opens it votes as usual and, if they want, sends their answer back.

## What was decided

| Subject | Decision |
| --- | --- |
| Parts of the profile | All four: Jury Room, season seals, shelf and votes |
| Shelf | It changes depending on who is looking: each person sees only the forms they have already reached. Without a session, everything is in shadow |
| Address | A random code. Neither the nickname nor the wallet |
| Challenges | With a notice for the challenger, and 30 days of life |
| Hidden votes | The fan can challenge, after being told beforehand what will be seen |
| Moved vote | The challenge keeps the vote the fan had when they made it, and says so: on the page, in the preview of the link, in the image and in the notice before creating it (decided on December 30, 2026). It is not updated: the friend would read a different challenge from the one they were sent. After moving the vote, "Challenge a friend" makes another link with the new one |
| Later | Corners, activity, following and duel night wait for about 50 active fans per week. They are not built |

## What was decided while building

They are the most cautious option. They can be changed with a new decision.

1. **With hidden votes, the profile only shows the Jury Room.** The shelf, the seals and the votes come from the votes.
2. **Ages 13 to 17** cannot open a profile, cannot challenge and cannot send an answer with their name. They can open the link, vote and see whether they match. "Visible only with a session" was not chosen because that difference would reveal the age.
3. **The answer is sent with a tap**, never by itself when voting.
4. Up to 10 new challenges a day, 40 answers a day and the 100 newest answers of each challenge.

## The hidden vote takes precedence

| Moment | What happens |
| --- | --- |
| Switching on a part that comes from the votes, with the votes hidden | The reader answers `votes_hidden` and does not switch it on |
| Hiding the votes | Those three parts are switched off, and the fan's challenges and the answers the fan sent are deleted. The switch says so beforehand |
| Showing them again | Nothing switches on by itself |
| Challenging or answering with hidden votes | `show_anyway` is needed: the site sends it only after the fan reads what will be seen and taps "Show just this vote" |
| Each read | `votes_hidden` is checked again. A challenge without that yes stops being read even if it stayed in the database |

A part that is switched off arrives empty and does not say why: someone who hides their votes and someone who simply did not want to show them look the same. Challenges and answers created with that yes show **one** vote, and nothing more.

## What never appears

- The **wallet** and the **age**. The avatar is drawn with a number that comes from the address (`avatar_seed`, `numeroDe`), not with the address itself. Someone who already has an address can check whether it is that fan's, the same as with the nickname. That someone has a profile or challenges says that they answered 18 or older.
- **Boosts** and money spent. The season seal does not say how many votes the fan cast either.
- **How far** a piece in shadow got. The shadow always uses the first form.
- **How many answered** a challenge. Only the challenger sees that.
- The **nickname in the preview** of a link. Both pages ask not to appear in search engines and are not kept in the CDN.
- **Measurement** records `/fan/:code` and `/challenge/:code`, so as not to know who visited whom.

A code that does not exist, a closed page, an account that is banned or has no permission to write, and the feature switched off all answer the same 404. The team does receive the address in `wallet`, to handle a report.

There are no messages and no free text: a challenge is a topic and a candidate, and the reader reads them from the challenger's own vote. It does not take the page's word either for who the person answering voted for.

## What is stored

Migration `0090`: `fan_profiles`, `fan_challenges` and `fan_challenge_answers`.

| What | When it is deleted |
| --- | --- |
| The profile | When it is closed. If it is opened again, it has another code and everything switched off |
| A challenge and its answers | When it is canceled, and after 30 days (`Forum.forget_expired`, every hour). Once expired it stops being read at that moment |
| An answer | When whoever sent it removes it |
| Everything | When the account is deleted or if the age changes to 13 to 17 |

Two things stay in the browser: `vr-reto-abierto`, the challenge that someone opened and has not answered, and `vr-retos-vistos`, how far the challenger has seen their answers. The server knows neither of them.

## The pieces

| Where | What it does |
| --- | --- |
| `indexer/voteranking_indexer/profiles.py` | The switch (`Social`), who is allowed, the profile and its parts |
| `indexer/voteranking_indexer/challenges.py` | Creating, reading, answering and canceling challenges |
| `Forum._forget_social` | What is deleted when the votes are hidden, the age changes or the account is deleted |
| `frontend/lib/social.ts` | The data and what the browser remembers |
| `components/MiPerfil.tsx` | The switches in the account |
| `components/PerfilPublico.tsx` | A fan's page |
| `components/RetoAbierto.tsx` | The page the friend opens. "I'm with X" is the usual prepared vote ([AGENTES.md](AGENTES.md)) |
| `components/Retos.tsx`, `useMisRetos.ts` | Challenging, sending the answer, the notice and the list in Trove |

| Reader route | Who |
| --- | --- |
| `GET /jury-room/profiles/{code}` | Anyone. With a session, the shelf depends on who is looking |
| `GET` and `POST /jury-room/account/profile` | Its owner |
| `GET /jury-room/challenges/{code}` | Anyone |
| `POST` and `DELETE /jury-room/challenges/{code}/answer` | Whoever answers |
| `GET` and `POST /jury-room/account/challenges`, `DELETE …/{code}` | The challenger |

The name of someone who opened their page is a link in the Jury Room, the comments and the Fan Ranking.

## Switching it on

1. On the server, `VR_SOCIAL=<your wallet>`: only that wallet opens a profile and challenges, and anyone can read its links. With several wallets, separate them with commas.
2. Try it on a phone with Xaman: challenge, open the link from another account, vote and answer.
3. `VR_SOCIAL=1` opens it to everyone. Empty, everything switches off on restart and what was stored stays where it was.

Still missing: native review of the Japanese, Korean, Portuguese and German, and the privacy notice naming this data. Nothing counts the active fans per week yet.

## Tests

- `indexer/tests/test_perfil_y_retos.py`: every rule here, against PostgreSQL. `test_voto_oculto.py` also goes through all the public reads.
- `frontend/lib/social.test.ts` and `frontend/compilado/retos.test.ts`: the logic and the compiled pages, in the six languages.
- `frontend/navegador/retos.test.ts`: the full journey in Chromium, with accessibility and screenshots.
