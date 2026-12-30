# The art of each vote

> Written on December 25, 2026. **On the site it is on for everyone since December 29, 2026:** every vote made on the site carries its art together with the QR, through the QR's switch ([QR_DEL_VOTO.md](QR_DEL_VOTO.md), section 4). **In the code it comes switched off by default.** This can change at any time.

Each vote is an XRPL payment with a note (memo) that says who it is for. All the notes of a payment together can weigh up to 1,024 bytes, and the vote's note uses fewer than 100. On December 25 the request was to use that space, which is already paid for: it is the project's policy to use its resources up to their limit. The art must be about the vote's topic and fill the available space with quality.

What was done: each vote carries a **second note**, plain text only, with the candidate drawn with the letters of its name.

> On top of this goes the same art with a QR pointing to the site in a separate note, which is how votes go today ([QR_DEL_VOTO.md](QR_DEL_VOTO.md)).

```
         I voted for Octopus
   What is the most amazing animal?
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
               ,,OCTO,,
            ,PUSOCTOPUSOC,
   \,`     TOP===USOCTOPUSO
          CTO;;PUSOCTOPUSOCT
         ,OPUSOCTOPUSOCTOPUS,     ")
         OCTOPUSOCTOPUSOCTOPU
         SOCT@@%OPUSOC%@@TOPU
         _SOC@_ ]TOPU[ _@SOC_
     TOPUSOCTOPUSOCTOPUSOCTOPUSOC
   TOPU"`  SOCTOPUSOCTOPUSO  `"CTOP
 ,USO    ,CTOPUSOCTOPUSOCTOP,    USO;
 CTO    PUSO CTOPUSOCTOPU SOCT    OPU
 SOC ,~TOP  USO CTOPUS OCT  OPU   SOC
 "TOP%=US   OCT OPUSOC TOP   USOCTOP"
  `USOCT    OPU  SOCT  OPU    SOCTO`
     `PUS  OCTO  "PU'  SOCT  OPU`
      `SOCTOPUSO,    ,CTOPUSOCT`
        `OP"  USOCTOPUSO  "CT`
                 "  "
 Three hearts, eight arms that think
for themselves and no bone to hold it
                back.
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
voteRanking.app  season 1  2026-12-25
```

That text weighs 891 bytes. With the vote's note, the payment carries 977 of the 1,024 that the network allows.

> Support is not a vote and does not carry this art: it carries a thank-you drawing, the same for everyone ([APOYO.md](APOYO.md#the-thank-you-drawing)).

## 1. The rules

1. **The count does not change.** The reader only reads the note `voteRanking/v2` (`memo.py`), which goes first and is not touched. It ignores the art note (`voteRanking/art/v1`). A payment that only carries art is not a vote.
2. **The vote never fails because of the art.** If the piece does not exist, does not fit, is not ASCII or something breaks while building it, the vote is requested without it (`arte.py`, `WalletRequests._art`). The season for the seal is remembered for ten minutes: the art does not add a query to each vote. Building the note takes about 7 millionths of a second.
3. **Only our own pieces.** They come from the site's own drawings and from the catalog texts, made in advance (`herramientas/arte`). Never free text from fans.
4. **Testnet only**, like everything else for now.
5. **Switched off by default** in the code (section 5). On the site it goes with the QR.

## 2. Why it is text 38 characters wide

The first idea was to store the drawing compressed, in tones. That changed after reading Xaman's public code (version 5.5.0), because the fan sees each note **before signing**:

- A note that is text is shown as it is, in a fixed-width font (Ubuntu Mono Bold) and with no limit on the number of lines.
- A note that is not valid text comes out as a wall of letters and digits (its hexadecimal).
- On a test phone about 44 characters fit per line; on an iPhone, about 40. That is why each piece is 38 wide.
- Xaman does not add notes to the payment it signs. Its service fee, when it charges one, goes in a separate payment.

This way the fan sees their drawing on the signing screen, in Trove and in any explorer that reads notes as text. Only printable ASCII is used: the official explorer turns each byte into one character, without UTF-8, and also joins the lines into a single one, so there the first sentence reads well and the drawing comes out run together.

## 3. What a piece contains

| Part | Where it comes from |
| --- | --- |
| `I voted for …` and the title of the topic, in English | The catalog. It goes first so that it can be read even where the drawing comes out run together. |
| Bunting `\/\/\/` | The site's base: party bunting and confetti. |
| The portrait | The candidate's own drawing (`frontend/public/candidates`). The main patch is written with the letters of its name; each of the other patches gets a texture different from its neighbors; the edges get the symbol whose shape fits best. In the whole portrait there are no letters other than those of the name. |
| The motto | The candidate's description in the catalog. |
| More bunting and the seal | The server adds them when it requests the signature: the bunting fills what is left over, and the seal says `voteRanking.app`, the season and the date (UTC). |

The 82 that have no drawing of their own (57 candidates and the 25 categories) carry **their name in large letters inside a frame**, each large letter written with its own letter. A word of more than nine letters does not fit and is split where the break is heard (CRYPTO-GRAPHY).

The pieces follow the site's base and carry no symbols of a season: on December 23 it was chosen that the cut-paper banners appear only with Verbena ([DISFRACES.md](DISFRACES.md)), and a vote stays written forever.

This style was chosen on December 25, and the progress sheet was seen and approved.

## 4. How much fits and how much it fills

The network measures the notes once they are serialized: each note with its wrapper (2 bytes) and, for each field, its marker, its length and its data. Going over 1,024 means losing the payment (*"The memo exceeds the maximum allowed size"*). The rule is in the network's public code (`isMemoOkay`, in `STTx.cpp`) and `arte.memos_size` repeats it; a test compares it with the official encoder.

- The vote's note weighs 20 bytes plus its text: from 47 to 92, counting the 8 that are added when the vote is moved.
- The art note weighs 24 bytes plus its text. The text is left with between 907 and 952 bytes, depending on the topic and the candidate.
- There is one piece for each of the 393 possible votes, made to fit its space. The one that fills the least uses 93%, and on average they fill 99%. The heaviest note reaches exactly 1,024.
- `best-editor/vs-code` is the only piece without a motto: its name takes three lines of large letters.

`indexer/tests/test_arte.py` checks that each possible vote has its piece, that it also fits when the vote is moved, and that the fill does not drop below 92%.

## 5. How it is switched on

With the reader's variable `VR_ARTE_DEL_VOTO`, on the server:

| Value | What happens |
| --- | --- |
| empty or not set | The default. No vote carries art because of this switch. |
| one or more wallets, separated by commas | Only the votes of those wallets carry art. This is useful to see it on a phone before opening it. |
| `1` | All votes carry art. |

**On the site, today, the art goes on through the other switch:** `VR_QR_DEL_VOTO` is `1`, so every vote carries the art with its QR whatever the value of this one ([QR_DEL_VOTO.md](QR_DEL_VOTO.md), section 4). If a vote's QR piece cannot go, this switch decides whether it still carries the art on its own.

It is not in the server's configuration file on purpose: every change to that file applies its values again. There is art only when the server requests the signatures (`VR_XAMAN_API_SECRET`, [CUENTA.md](CUENTA.md)); on the old path, in which the browser builds the payment, votes go without art.

To try it on a phone: put the test wallet there, wait for the reader to restart, and vote. Xaman shows the drawing before signing and Trove shows it afterwards.

## 6. Where it is seen

- **In Xaman, when signing:** the second note, below the vote's note.
- **In Trove:** each vote with a payment has "See the art in this vote" (`components/ArteDelVoto.tsx`), only for the accounts whose votes carry art (`account.vote_art` in `/jury-room/me`). The browser does not ask the network: it asks the reader, at `GET /votes/{chain}/{tx}/art`. The reader reads it from the chain once, only from payments that it has already counted or rejected as votes, and keeps it in memory. For a screen reader the drawing is an image with its description.
- **In an explorer:** like any note of the payment.

## 7. How the pieces are rebuilt

With `herramientas/arte` (its [README](../herramientas/arte/README.md)), by hand, when the catalog or a drawing changes. The result is `indexer/voteranking_indexer/arte_del_voto.json` and it goes up in a PR. Until then, a new candidate without a piece gets its votes without art.

## 8. What is still to be checked

- **Xaman on a real phone:** on December 28, 2026 a vote with its art was seen in Xaman, on Android, in the form with the QR in letters that was dropped that same day ([QR_DEL_VOTO.md](QR_DEL_VOTO.md), section 7). For the art in plain characters it is still to be seen that the width is enough, that it respects line breaks, and how it looks with the light theme.
- **How each explorer shows the two notes.** That vote of December 28 is a real payment on Testnet that carries them.
- With many long notes, the signing screen gets taller: the button to sign ends up at the bottom.
