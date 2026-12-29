# The workshop for each vote's art

It builds the pieces that the server writes in the second note of each vote and leaves them in `indexer/voteranking_indexer/arte_del_voto.json`. What that art is, its rules and how it is switched on: [docs/ARTE_DEL_VOTO.md](../../docs/ARTE_DEL_VOTO.md).

It does not run on GitHub or on the server: it is used by hand when the catalog or a drawing changes, and its result goes up in a PR. The reader's tests (`indexer/tests/test_arte.py`) check that there is a piece for each possible vote, that they all fit and how much they fill.

## How it is used

```
pip install numpy pillow cairosvg        # only on the machine of whoever builds the pieces
python herramientas/arte/arma.py go octopus   # shows those candidates' pieces, without saving
python herramientas/arte/arma.py --guardar go octopus   # rebuilds only those and changes them in the file
python herramientas/arte/arma.py              # builds them all and rewrites arte_del_voto.json (several minutes)
python -m unittest discover -s herramientas/arte -v   # the frame's tests, without installing anything
```

The shapes are measured with a fixed-width font. Xaman shows the notes in Ubuntu Mono Bold, and the published pieces were built with it; `ARTE_LETRA` says where the font file is. With another font, or another version of the libraries, some signs at the edges may change: what counts is the published file.

## The pieces of the art with a QR

The QR inside the vote ([docs/QR_DEL_VOTO.md](../../docs/QR_DEL_VOTO.md)) has its own pieces, one per vote, in `indexer/voteranking_indexer/arte_del_voto_qr.json`:

```
pip install numpy pillow cairosvg qrcode
python herramientas/arte/arma_qr.py octopus go   # shows those candidates' pieces, without saving
python herramientas/arte/arma_qr.py              # builds them all (several minutes)
```

`qr.py` makes the QR and turns it into bits and half blocks; `arma_qr.py` builds each piece: the usual art with the space left by the QR's note, which goes apart, in bits. Until December 28, 2026 there was another form, with the QR in letters next to a small portrait: its pieces are no longer built, but the file keeps that QR, because one vote was left written that way and the reader recognizes it by it. The reader's tests (`indexer/tests/test_qr_del_voto.py`) check that each QR leads to voteranking.app and that everything fits.

## The thank-you drawing for support

There is only one and it is made by hand ([docs/APOYO.md](../../docs/APOYO.md)). To change it, without installing anything:

```
python herramientas/arte/gracias.py nuevo.txt   # checks it and leaves it in the reader and on the site
```

## What each file does

| File | What it does |
| --- | --- |
| `arma.py` | Reads the founding catalogs, works out how many bytes each vote leaves free and builds its piece: phrase, title, party bunting, portrait and motto. |
| `taller2.py`, `taller.py` | The portrait: separates the site's own drawing into patches of color, writes the main patch with the letters of the name and gives each of the others a texture different from its neighbors'. |
| `retrato.py`, `letras.py`, `base.py` | The patches of color, the shape of each sign and the SVG drawing without the sheet that frames it. |
| `a_mano.py` | Portraits made by hand, for drawings that are nothing but fine lines: the Big Dipper, with its lines written with the letters of the name. |
| `qr.py`, `arma_qr.py` | The QR that leads to the site and the pieces of the art that goes with it (above). |
| `gracias.py` | Checks the thank-you drawing for support and copies it to the two places that use it (above). |
| `marco.py` | For whoever has no drawing of their own: the name in large letters, each one written with its own letter, inside a frame with party bunting and confetti. |

## Rules that take care of the pieces

- Only printable ASCII, 38 letters wide at most, with no spaces at the end of the lines.
- In a portrait, the only letters are those of the candidate's name.
- They come only from the site's drawings (`frontend/public/candidates`) and the catalog's texts. Nothing written by fans.
- They follow the site's base: party bunting and confetti. No symbols of a particular season of the year ([docs/DISFRACES.md](../../docs/DISFRACES.md)): a vote stays written forever.
- A word of more than nine letters does not fit in large letters: it is split where it sounds (`PARTE` in `marco.py`). A new candidate with a word like that needs its entry there.
